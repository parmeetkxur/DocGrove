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

function generateImage(fmt: 'png' | 'jpeg', width = 240, height = 160): Buffer {
  const b64 = runPython(
    `
import base64, sys, pymupdf
fmt, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
samples = bytes([(i * 7) % 256 for i in range(w * h * 3)])
pix = pymupdf.Pixmap(pymupdf.csRGB, w, h, samples, False)
print(base64.b64encode(pix.tobytes(fmt)).decode("ascii"))
`,
    [fmt, String(width), String(height)]
  );
  return Buffer.from(b64, 'base64');
}

async function inspectPdfPages(buf: Buffer): Promise<number> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-i2p-out-${Date.now()}.pdf`);
  await fs.writeFile(tmpPath, buf);
  try {
    return Number(
      runPython(
        `
import sys, pymupdf
d = pymupdf.open(sys.argv[1])
print(d.page_count)
d.close()
`,
        [tmpPath]
      )
    );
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

async function postImgToPdf(
  baseUrl: string,
  files: Array<{ buf: Buffer; filename: string; mime: string }>
): Promise<Response> {
  const form = new FormData();
  for (const f of files) {
    form.append(
      'files',
      new Blob([new Uint8Array(f.buf)], { type: f.mime }),
      f.filename
    );
  }
  return fetch(`${baseUrl}/api/img-to-pdf`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Img to PDF', () => {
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

  it('converts mixed PNG and JPEG images into a multi-page PDF and cleans uploads/', async () => {
    const pngBuf = generateImage('png', 200, 150);
    const jpgBuf = generateImage('jpeg', 300, 200);

    const res = await postImgToPdf(baseUrl, [
      { buf: pngBuf, filename: 'slide1.png', mime: 'image/png' },
      { buf: jpgBuf, filename: 'slide2.jpg', mime: 'image/jpeg' },
    ]);

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(
      res.headers.get('x-original-size'),
      String(pngBuf.length + jpgBuf.length)
    );
    assert.equal(res.headers.get('x-page-count'), '2');

    const pdfBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(res.headers.get('x-converted-size'), String(pdfBuf.length));
    assert.equal(await inspectPdfPages(pdfBuf), 2);

    await assertUploadsClean();
  });

  it('rejects corrupted image with 422 INVALID_IMAGE and cleans uploads/', async () => {
    const badImg = Buffer.from('not a valid image payload');
    const res = await postImgToPdf(baseUrl, [
      { buf: badImg, filename: 'corrupt.png', mime: 'image/png' },
    ]);
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_IMAGE');
    await assertUploadsClean();
  });

  it('rejects non-image extension with 400 INVALID_EXTENSION and cleans uploads/', async () => {
    const txtBuf = Buffer.from('hello world');
    const res = await postImgToPdf(baseUrl, [
      { buf: txtBuf, filename: 'notes.txt', mime: 'text/plain' },
    ]);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(body.error?.code, 'INVALID_EXTENSION');
    await assertUploadsClean();
  });
});
