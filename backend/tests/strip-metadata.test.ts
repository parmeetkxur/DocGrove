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

async function generatePdfWithMetadata(encrypted = false): Promise<Buffer> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-strip-in-${Date.now()}.pdf`);
  runPython(
    `
import sys, pymupdf
encrypted, out_path = sys.argv[1] == "1", sys.argv[2]
doc = pymupdf.open()
page = doc.new_page(width=595, height=842)
page.insert_text((72, 72), "Sensitive Metadata Test", fontsize=14)
doc.set_metadata({
    "title": "Secret Title",
    "author": "Jane Doe",
    "subject": "Confidential",
    "keywords": "private, internal",
    "creator": "Custom Creator App",
})
if encrypted:
    doc.save(out_path, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="secret", owner_pw="owner")
else:
    doc.save(out_path)
doc.close()
`,
    [encrypted ? '1' : '0', tmpPath]
  );
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function inspectPdfMetadata(
  buf: Buffer
): Promise<{ pages: number; metadata: Record<string, string>; text: string }> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-strip-out-${Date.now()}.pdf`);
  await fs.writeFile(tmpPath, buf);
  try {
    const out = runPython(
      `
import json, sys, pymupdf
d = pymupdf.open(sys.argv[1])
print(json.dumps({
    "pages": d.page_count,
    "metadata": d.metadata or {},
    "text": d[0].get_text().strip(),
}))
d.close()
`,
      [tmpPath]
    );
    return JSON.parse(out) as {
      pages: number;
      metadata: Record<string, string>;
      text: string;
    };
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

async function postStripMetadata(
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
  return fetch(`${baseUrl}/api/strip-metadata`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Strip Metadata', () => {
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

  it('strips author/title/subject/keywords metadata while preserving pages and cleans uploads/', async () => {
    const pdfBuf = await generatePdfWithMetadata(false);
    const res = await postStripMetadata(baseUrl, pdfBuf, 'annotated.pdf');

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(res.headers.get('x-original-size'), String(pdfBuf.length));
    assert.equal(res.headers.get('x-page-count'), '1');

    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('x-converted-size'), String(outBuf.length));

    const meta = await inspectPdfMetadata(outBuf);
    assert.equal(meta.pages, 1);
    assert.ok(meta.text.includes('Sensitive Metadata Test'));
    assert.equal(meta.metadata.title || '', '');
    assert.equal(meta.metadata.author || '', '');
    assert.equal(meta.metadata.subject || '', '');
    assert.equal(meta.metadata.keywords || '', '');

    await assertUploadsClean();
  });

  it('rejects password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const pdfBuf = await generatePdfWithMetadata(true);
    const res = await postStripMetadata(baseUrl, pdfBuf, 'locked.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects fake-extension .pdf with 400 INVALID_PDF_SIGNATURE and cleans uploads/', async () => {
    const fakePdf = Buffer.from('not a pdf');
    const res = await postStripMetadata(baseUrl, fakePdf, 'fake.pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });
});
