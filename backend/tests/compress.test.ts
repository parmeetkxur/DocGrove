import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { sweepStaleUploads, UPLOADS_DIR } from '../src/utils/file-cleanup';

const MINIMAL_VALID_PDF = Buffer.from(
  `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj
xref
0 4
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
trailer << /Size 4 /Root 1 0 R >>
startxref
190
%%EOF
`,
  'utf8'
);

const CORRUPTED_PDF = Buffer.from('%PDF-1.4\n%%corrupted-stream-data-no-eof', 'utf8');

const ENCRYPTED_PDF_STUB = Buffer.from(
  `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj
3 0 obj << /Filter /Standard /V 2 /R 3 /O <00> /U <00> /P -4 >> endobj
trailer << /Size 4 /Root 1 0 R /Encrypt 3 0 R >>
startxref
160
%%EOF
`,
  'utf8'
);

function hasGhostscript(): boolean {
  const probe = spawnSync(env.gsBinary, ['--version'], {
    stdio: 'ignore',
    windowsHide: true,
  });
  return probe.status === 0;
}

async function assertUploadsClean(): Promise<void> {
  // Allow async stream close cleanup a brief tick to finish unlinking
  await new Promise((r) => setTimeout(r, 50));
  const entries = await fs.readdir(UPLOADS_DIR);
  const leftovers = entries.filter((name) => name !== '.gitkeep');
  assert.deepEqual(leftovers, [], `Expected uploads/ to be clean, found: ${leftovers.join(', ')}`);
}

async function postCompress(
  baseUrl: string,
  fileBuffer: Buffer,
  filename: string,
  mimeType: string,
  level = 'recommended'
): Promise<Response> {
  const form = new FormData();
  const blob = new Blob([new Uint8Array(fileBuffer)], { type: mimeType });
  form.append('file', blob, filename);
  form.append('level', level);

  return fetch(`${baseUrl}/api/compress`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Security, Validation & Cleanup', () => {
  let server: http.Server;
  let baseUrl = '';
  const gsAvailable = hasGhostscript();

  before(async () => {
    await sweepStaleUploads();
    const app = createApp();
    server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await assertUploadsClean();
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string };
    assert.equal(body.status, 'ok');
  });

  it('rejects fake-extension .pdf (invalid magic bytes) with 400 and cleans uploads/', async () => {
    const fakePdf = Buffer.from('MZ\x90\x00This is not a PDF file', 'utf8');
    const res = await postCompress(baseUrl, fakePdf, 'fake.pdf', 'application/pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });

  it('rejects non-.pdf extension with 400 and cleans uploads/', async () => {
    const res = await postCompress(baseUrl, MINIMAL_VALID_PDF, 'notes.txt', 'application/pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_EXTENSION');
    await assertUploadsClean();
  });

  it('rejects 0-byte empty PDF with 400 EMPTY_FILE and cleans uploads/', async () => {
    const res = await postCompress(baseUrl, Buffer.alloc(0), 'empty.pdf', 'application/pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'EMPTY_FILE');
    await assertUploadsClean();
  });

  it('rejects invalid compression level with 400 INVALID_LEVEL and cleans uploads/', async () => {
    const res = await postCompress(
      baseUrl,
      MINIMAL_VALID_PDF,
      'doc.pdf',
      'application/pdf',
      'ultra'
    );
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_LEVEL');
    await assertUploadsClean();
  });

  it('rejects oversized (>50 MB) file with 413 FILE_TOO_LARGE and cleans uploads/', async () => {
    const oversized = Buffer.alloc(51 * 1024 * 1024);
    Buffer.from('%PDF-1.4\n').copy(oversized, 0);
    const res = await postCompress(baseUrl, oversized, 'huge.pdf', 'application/pdf');
    assert.equal(res.status, 413);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'FILE_TOO_LARGE');
    await assertUploadsClean();
  });

  it('handles missing Ghostscript binary gracefully with 500 ENGINE_UNAVAILABLE and cleans uploads/', async (t) => {
    if (gsAvailable) {
      t.skip('Ghostscript is installed locally; real compression test runs instead');
      return;
    }
    const res = await postCompress(baseUrl, MINIMAL_VALID_PDF, 'valid.pdf', 'application/pdf');
    assert.equal(res.status, 500);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
    await assertUploadsClean();
  });

  it('compresses a valid PDF and cleans uploads/', async (t) => {
    if (!gsAvailable) {
      t.skip('Ghostscript (gswin64c/gs) not installed locally; verify on Render or after installing');
      return;
    }
    const res = await postCompress(baseUrl, MINIMAL_VALID_PDF, 'valid.pdf', 'application/pdf');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.ok(Number(res.headers.get('x-original-size')) > 0);
    assert.ok(Number(res.headers.get('x-compressed-size')) > 0);
    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(outBuf.subarray(0, 5).toString('utf8'), '%PDF-');
    await assertUploadsClean();
  });

  it('rejects a corrupted PDF with 422 CORRUPTED_PDF and cleans uploads/', async (t) => {
    if (!gsAvailable) {
      t.skip('Ghostscript (gswin64c/gs) not installed locally; verify on Render or after installing');
      return;
    }
    const res = await postCompress(baseUrl, CORRUPTED_PDF, 'corrupted.pdf', 'application/pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'CORRUPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects a password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async (t) => {
    if (!gsAvailable) {
      t.skip('Ghostscript (gswin64c/gs) not installed locally; verify on Render or after installing');
      return;
    }
    const res = await postCompress(
      baseUrl,
      ENCRYPTED_PDF_STUB,
      'encrypted.pdf',
      'application/pdf'
    );
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });
});
