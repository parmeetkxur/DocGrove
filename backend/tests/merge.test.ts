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

async function generatePdf(
  label: string,
  pages = 1,
  encrypted = false
): Promise<Buffer> {
  const tmpPath = path.join(
    os.tmpdir(),
    `docgrove-merge-${Date.now()}-${Math.random().toString(16).slice(2)}.pdf`
  );
  runPython(
    `
import sys, pymupdf
label, pages, encrypted, out_path = sys.argv[1], int(sys.argv[2]), sys.argv[3] == "1", sys.argv[4]
doc = pymupdf.open()
for i in range(pages):
    page = doc.new_page(width=595, height=842)
    page.insert_text((72, 72), f"{label} Page {i + 1}", fontsize=14)
if encrypted:
    doc.save(out_path, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="secret", owner_pw="owner")
else:
    doc.save(out_path)
doc.close()
`,
    [label, String(pages), encrypted ? '1' : '0', tmpPath]
  );
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function inspectPdf(buf: Buffer): Promise<{ pages: number; texts: string[] }> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-merge-out-${Date.now()}.pdf`);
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

async function postMerge(
  baseUrl: string,
  files: Array<{ buf: Buffer; filename: string }>
): Promise<Response> {
  const form = new FormData();
  for (const f of files) {
    form.append(
      'files',
      new Blob([new Uint8Array(f.buf)], { type: 'application/pdf' }),
      f.filename
    );
  }
  return fetch(`${baseUrl}/api/merge`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Merge PDFs', () => {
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

  it('merges multiple valid PDFs in order with accurate headers and cleans uploads/', async () => {
    const pdfA = await generatePdf('AlphaDoc', 1);
    const pdfB = await generatePdf('BetaDoc', 2);

    const res = await postMerge(baseUrl, [
      { buf: pdfA, filename: 'alpha.pdf' },
      { buf: pdfB, filename: 'beta.pdf' },
    ]);

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(res.headers.get('x-original-size'), String(pdfA.length + pdfB.length));
    assert.equal(res.headers.get('x-page-count'), '3');

    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('x-converted-size'), String(outBuf.length));

    const meta = await inspectPdf(outBuf);
    assert.equal(meta.pages, 3);
    assert.ok(meta.texts[0].includes('AlphaDoc Page 1'));
    assert.ok(meta.texts[1].includes('BetaDoc Page 1'));
    assert.ok(meta.texts[2].includes('BetaDoc Page 2'));

    await assertUploadsClean();
  });

  it('rejects fewer than 2 PDFs with 400 MIN_FILES_REQUIRED and cleans uploads/', async () => {
    const pdfA = await generatePdf('SoloDoc', 1);
    const res = await postMerge(baseUrl, [{ buf: pdfA, filename: 'solo.pdf' }]);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'MIN_FILES_REQUIRED');
    await assertUploadsClean();
  });

  it('rejects if any PDF is password-protected with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const pdfA = await generatePdf('PlainDoc', 1);
    const pdfLocked = await generatePdf('LockedDoc', 1, true);
    const res = await postMerge(baseUrl, [
      { buf: pdfA, filename: 'plain.pdf' },
      { buf: pdfLocked, filename: 'locked.pdf' },
    ]);
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects fake-extension .pdf with 400 INVALID_PDF_SIGNATURE and cleans uploads/', async () => {
    const pdfA = await generatePdf('RealDoc', 1);
    const fakePdf = Buffer.from('not a real pdf document');
    const res = await postMerge(baseUrl, [
      { buf: pdfA, filename: 'real.pdf' },
      { buf: fakePdf, filename: 'fake.pdf' },
    ]);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });
});
