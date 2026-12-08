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

async function generatePdf(kind: 'text' | 'encrypted'): Promise<Buffer> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-p2j-${kind}-${Date.now()}.pdf`);
  runPython(
    `
import sys, pymupdf
kind, out_path = sys.argv[1], sys.argv[2]
doc = pymupdf.open()
for i in range(2):
    page = doc.new_page(width=595, height=842)
    page.insert_text((72, 72), f"DocGrove PDF to JPG Page {i + 1}", fontsize=14)
if kind == "encrypted":
    doc.save(out_path, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="secret", owner_pw="owner")
else:
    doc.save(out_path)
doc.close()
`,
    [kind, tmpPath]
  );
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function inspectJpgZip(buf: Buffer): Promise<{ names: string[]; validJpegs: boolean }> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-p2j-out-${Date.now()}.zip`);
  await fs.writeFile(tmpPath, buf);
  try {
    const out = runPython(
      `
import json, sys, zipfile
names = []
valid = True
with zipfile.ZipFile(sys.argv[1], "r") as zf:
    for n in sorted(zf.namelist()):
        names.append(n)
        data = zf.read(n)
        if not data.startswith(b"\\xff\\xd8"):
            valid = False
print(json.dumps({"names": names, "validJpegs": valid}))
`,
      [tmpPath]
    );
    return JSON.parse(out) as { names: string[]; validJpegs: boolean };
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

async function postPdfToJpg(
  baseUrl: string,
  buf: Buffer,
  filename: string
): Promise<Response> {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(buf)], { type: 'application/pdf' }),
    filename
  );
  return fetch(`${baseUrl}/api/pdf-to-jpg`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — PDF to JPG', () => {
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

  it('converts a valid 2-page PDF into a ZIP of JPGs with accurate headers and cleans uploads/', async () => {
    const pdfBuf = await generatePdf('text');
    const res = await postPdfToJpg(baseUrl, pdfBuf, 'sample.pdf');

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/zip');
    assert.equal(res.headers.get('x-original-size'), String(pdfBuf.length));
    assert.equal(res.headers.get('x-page-count'), '2');

    const zipBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('x-converted-size'), String(zipBuf.length));

    const meta = await inspectJpgZip(zipBuf);
    assert.deepEqual(meta.names, ['page-001.jpg', 'page-002.jpg']);
    assert.equal(meta.validJpegs, true);

    await assertUploadsClean();
  });

  it('rejects password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const pdfBuf = await generatePdf('encrypted');
    const res = await postPdfToJpg(baseUrl, pdfBuf, 'locked.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects corrupted PDF with 422 CORRUPTED_PDF and cleans uploads/', async () => {
    const corruptedBuf = Buffer.from('%PDF-1.7\ncorrupted bytes');
    const res = await postPdfToJpg(baseUrl, corruptedBuf, 'broken.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'CORRUPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects fake-extension .pdf with 400 INVALID_PDF_SIGNATURE and cleans uploads/', async () => {
    const fakePdf = Buffer.from('not a pdf');
    const res = await postPdfToJpg(baseUrl, fakePdf, 'fake.pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });
});
