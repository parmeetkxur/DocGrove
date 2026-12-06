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

async function generateDocx(): Promise<Buffer> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-w2p-${Date.now()}.docx`);
  runPython(
    `
import sys, docx
d = docx.Document()
d.add_heading("DocGrove Word to PDF Test", level=1)
p = d.add_paragraph("Hello ")
r = p.add_run("DocGrove")
r.bold = True
t = d.add_table(rows=2, cols=2)
t.cell(0, 0).text = "Col A"
t.cell(0, 1).text = "Col B"
t.cell(1, 0).text = "Val 1"
t.cell(1, 1).text = "Val 2"
d.save(sys.argv[1])
`,
    [tmpPath]
  );
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function extractPdfText(pdfBuf: Buffer): Promise<string> {
  const tmpPath = path.join(os.tmpdir(), `docgrove-w2p-out-${Date.now()}.pdf`);
  await fs.writeFile(tmpPath, pdfBuf);
  try {
    return runPython(
      `
import sys, pymupdf
doc = pymupdf.open(sys.argv[1])
print("\\n".join(p.get_text() for p in doc))
doc.close()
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

async function postWordToPdf(
  baseUrl: string,
  buf: Buffer,
  filename: string,
  mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
): Promise<Response> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buf)], { type: mimeType }), filename);
  return fetch(`${baseUrl}/api/word-to-pdf`, {
    method: 'POST',
    body: form,
  });
}

describe('DocGrove API — Word to PDF', () => {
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

  it('converts a valid .docx into a readable PDF with accurate headers and cleans uploads/', async () => {
    const docxBuf = await generateDocx();
    const res = await postWordToPdf(baseUrl, docxBuf, 'sample.docx');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(Number(res.headers.get('x-original-size')), docxBuf.length);
    assert.ok(Number(res.headers.get('x-page-count')) >= 1);

    const pdfBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(Number(res.headers.get('x-converted-size')), pdfBuf.length);
    assert.equal(pdfBuf.subarray(0, 5).toString('utf8'), '%PDF-');

    const text = await extractPdfText(pdfBuf);
    assert.ok(text.includes('DocGrove Word to PDF Test'));
    assert.ok(text.includes('Val 1'));
    await assertUploadsClean();
  });

  it('rejects corrupted .docx (valid PK header, invalid archive) with 422 CORRUPTED_DOCX', async () => {
    const fakeZip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x01, 0x02]);
    const res = await postWordToPdf(baseUrl, fakeZip, 'broken.docx');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'CORRUPTED_DOCX');
    await assertUploadsClean();
  });

  it('rejects fake-extension .docx with 400 INVALID_DOCX_SIGNATURE and cleans uploads/', async () => {
    const res = await postWordToPdf(
      baseUrl,
      Buffer.from('Not a docx file', 'utf8'),
      'fake.docx'
    );
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_DOCX_SIGNATURE');
    await assertUploadsClean();
  });

  it('rejects non-.docx extension with 400 INVALID_EXTENSION and cleans uploads/', async () => {
    const docxBuf = await generateDocx();
    const res = await postWordToPdf(baseUrl, docxBuf, 'notes.txt');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_EXTENSION');
    await assertUploadsClean();
  });
});
