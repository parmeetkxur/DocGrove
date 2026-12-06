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
  const tmpPath = path.join(os.tmpdir(), `docgrove-p2w-${kind}-${Date.now()}.pdf`);
  runPython(
    `
import sys, pymupdf
kind, out_path = sys.argv[1], sys.argv[2]
doc = pymupdf.open()
page = doc.new_page(width=595, height=842)
page.insert_text((72, 72), "DocGrove PDF to Word Conversion Test", fontsize=14)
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

async function extractDocxText(docxBuf: Buffer): Promise<string> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-p2w-out-${Date.now()}.docx`);
  await fs.writeFile(tmpPath, docxBuf);
  try {
    return runPython(
      `
import sys, docx
d = docx.Document(sys.argv[1])
print("\\n".join(p.text for p in d.paragraphs))
`,
      [tmpPath]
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

async function postPdfToWord(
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
  return fetch(`${baseUrl}/api/pdf-to-word`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — PDF to Word', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    await sweepStaleUploads();
    const app = createApp();
    server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await assertUploadsClean();
  });

  it('converts a valid PDF into a readable .docx with accurate headers and cleans uploads/', async () => {
    const pdfBuf = await generatePdf('text');
    const res = await postPdfToWord(baseUrl, pdfBuf, 'sample.pdf');
    assert.equal(res.status, 200);
    assert.equal(
      res.headers.get('content-type'),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    assert.equal(Number(res.headers.get('x-original-size')), pdfBuf.length);
    assert.equal(Number(res.headers.get('x-page-count')), 1);

    const docxBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(Number(res.headers.get('x-converted-size')), docxBuf.length);
    assert.equal(docxBuf.subarray(0, 2).toString('utf8'), 'PK');

    const text = await extractDocxText(docxBuf);
    assert.ok(text.includes('DocGrove PDF to Word Conversion Test'));
    await assertUploadsClean();
  });

  it('rejects password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const encBuf = await generatePdf('encrypted');
    const res = await postPdfToWord(baseUrl, encBuf, 'locked.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects corrupted PDF with 422 CORRUPTED_PDF and cleans uploads/', async () => {
    const res = await postPdfToWord(
      baseUrl,
      Buffer.from('%PDF-1.4\n%%corrupted', 'utf8'),
      'bad.pdf'
    );
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'CORRUPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects fake-extension .pdf with 400 INVALID_PDF_SIGNATURE and cleans uploads/', async () => {
    const res = await postPdfToWord(
      baseUrl,
      Buffer.from('Not a PDF', 'utf8'),
      'fake.pdf'
    );
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });
});
