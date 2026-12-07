import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env, getPythonProcessEnv } from '../src/config/env';
import { sweepStaleUploads, UPLOADS_DIR } from '../src/utils/file-cleanup';

function runPython(script: string, args: string[] = []): string {
  return execFileSync(env.pythonBinary, ['-c', script, ...args], {
    encoding: 'utf8',
    windowsHide: true,
    env: getPythonProcessEnv(),
  }).trim();
}

async function generatePdf(pages = 3, encrypted = false): Promise<Buffer> {
  const tmpPath = path.join(
    os.tmpdir(),
    `docgrove-split-in-${Date.now()}-${Math.random().toString(16).slice(2)}.pdf`
  );
  runPython(
    `
import sys, pymupdf
pages, encrypted, out_path = int(sys.argv[1]), sys.argv[2] == "1", sys.argv[3]
doc = pymupdf.open()
for i in range(pages):
    page = doc.new_page(width=595, height=842)
    page.insert_text((72, 72), f"SplitTest Page {i + 1}", fontsize=14)
if encrypted:
    doc.save(out_path, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="secret", owner_pw="owner")
else:
    doc.save(out_path)
doc.close()
`,
    [String(pages), encrypted ? '1' : '0', tmpPath]
  );
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function inspectZip(buf: Buffer): Promise<{ names: string[]; texts: string[] }> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-split-zip-${Date.now()}.zip`);
  await fs.writeFile(tmpPath, buf);
  try {
    const out = runPython(
      `
import json, sys, zipfile, pymupdf
names, texts = [], []
with zipfile.ZipFile(sys.argv[1], "r") as zf:
    for n in sorted(zf.namelist()):
        names.append(n)
        d = pymupdf.open(stream=zf.read(n), filetype="pdf")
        texts.append(d[0].get_text().strip())
        d.close()
print(json.dumps({"names": names, "texts": texts}))
`,
      [tmpPath]
    );
    return JSON.parse(out) as { names: string[]; texts: string[] };
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function inspectPdf(buf: Buffer): Promise<{ pages: number; texts: string[] }> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-split-out-${Date.now()}.pdf`);
  await fs.writeFile(tmpPath, buf);
  try {
    const out = runPython(
      `
import json, sys, pymupdf
d = pymupdf.open(sys.argv[1])
print(json.dumps({"pages": d.page_count, "texts": [p.get_text().strip() for p in d]}))
d.close()
`,
      [tmpPath]
    );
    return JSON.parse(out) as { pages: number; texts: string[] };
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function assertUploadsClean(): Promise<void> {
  await new Promise((r) => setTimeout(r, 50));
  const entries = await fs.readdir(UPLOADS_DIR);
  const leftovers = entries.filter((name) => name !== '.gitkeep');
  assert.deepEqual(leftovers, [], `Expected uploads/ clean, found: ${leftovers.join(', ')}`);
}

async function postSplit(
  baseUrl: string,
  buf: Buffer,
  filename: string,
  mode: string,
  ranges?: string
): Promise<Response> {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(buf)], { type: 'application/pdf' }),
    filename
  );
  form.append('mode', mode);
  if (ranges !== undefined) {
    form.append('ranges', ranges);
  }
  return fetch(`${baseUrl}/api/split`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Split PDF', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    await sweepStaleUploads();
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await sweepStaleUploads();
  });

  it('splits all pages into a ZIP of single-page PDFs and cleans uploads/', async () => {
    const pdf = await generatePdf(3);
    const res = await postSplit(baseUrl, pdf, 'three-pages.pdf', 'all');

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/zip');
    assert.equal(res.headers.get('x-original-size'), String(pdf.length));
    assert.equal(res.headers.get('x-page-count'), '3');

    const zipBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('x-converted-size'), String(zipBuf.length));

    const meta = await inspectZip(zipBuf);
    assert.deepEqual(meta.names, ['page-001.pdf', 'page-002.pdf', 'page-003.pdf']);
    assert.ok(meta.texts[0].includes('SplitTest Page 1'));
    assert.ok(meta.texts[1].includes('SplitTest Page 2'));
    assert.ok(meta.texts[2].includes('SplitTest Page 3'));

    await assertUploadsClean();
  });

  it('extracts custom page range into a single PDF and cleans uploads/', async () => {
    const pdf = await generatePdf(4);
    const res = await postSplit(baseUrl, pdf, 'four-pages.pdf', 'range', '1, 3-4');

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(res.headers.get('x-page-count'), '3');

    const outBuf = Buffer.from(await res.arrayBuffer());
    const meta = await inspectPdf(outBuf);
    assert.equal(meta.pages, 3);
    assert.ok(meta.texts[0].includes('SplitTest Page 1'));
    assert.ok(meta.texts[1].includes('SplitTest Page 3'));
    assert.ok(meta.texts[2].includes('SplitTest Page 4'));

    await assertUploadsClean();
  });

  it('rejects out-of-bounds page range with 400 INVALID_PAGE_RANGE and cleans uploads/', async () => {
    const pdf = await generatePdf(3);
    const res = await postSplit(baseUrl, pdf, 'three-pages.pdf', 'range', '1-10');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_PAGE_RANGE');
    await assertUploadsClean();
  });

  it('rejects password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const pdf = await generatePdf(2, true);
    const res = await postSplit(baseUrl, pdf, 'locked.pdf', 'all');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });
});
