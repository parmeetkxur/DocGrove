import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { sweepStaleUploads, UPLOADS_DIR } from '../src/utils/file-cleanup';

const CORRUPTED_PDF = Buffer.from('%PDF-1.4\n%%corrupted-stream-data-no-eof', 'utf8');

function runPyMuPdfHelper(script: string, args: string[] = []): string {
  return execFileSync(env.pythonBinary, ['-c', script, ...args], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim();
}

interface PdfInspection {
  page_count: number;
  rects: Array<[number, number]>;
  texts: string[];
  drawings_counts: number[];
  images: Array<{ width: number; height: number; ext: string }>;
}

async function inspectPdf(buf: Buffer): Promise<PdfInspection> {
  const tmpPath = path.join(
    os.tmpdir(),
    `docgrove-inspect-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`
  );
  await fs.writeFile(tmpPath, buf);
  try {
    const out = runPyMuPdfHelper(
      `
import json, sys, pymupdf
doc = pymupdf.open(sys.argv[1])
rects = [[round(p.rect.width, 2), round(p.rect.height, 2)] for p in doc]
texts = [p.get_text().strip() for p in doc]
drawings_counts = [len(p.get_drawings()) for p in doc]
images = []
seen = set()
for p in doc:
    for info in p.get_images(full=True):
        xref = info[0]
        if xref in seen:
            continue
        seen.add(xref)
        img = doc.extract_image(xref)
        images.append({"width": img["width"], "height": img["height"], "ext": img["ext"]})
doc.close()
print(json.dumps({
    "page_count": len(rects),
    "rects": rects,
    "texts": texts,
    "drawings_counts": drawings_counts,
    "images": images,
}))
`,
      [tmpPath]
    );
    return JSON.parse(out) as PdfInspection;
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function generateFixturePdf(kind: string): Promise<Buffer> {
  const tmpPath = path.join(
    os.tmpdir(),
    `docgrove-fixture-${kind}-${Date.now()}.pdf`
  );
  const script = `
import sys, zlib, struct, pymupdf

kind = sys.argv[1]
out_path = sys.argv[2]

def make_png_pixmap(w, h, color_fn, n=3):
    cs = pymupdf.csRGB if n == 3 else pymupdf.csGRAY
    samples = bytearray(w * h * n)
    for y in range(h):
        for x in range(w):
            vals = color_fn(x, y, w, h)
            idx = (y * w + x) * n
            for c in range(n):
                samples[idx + c] = vals[c]
    return pymupdf.Pixmap(cs, w, h, bytes(samples), False)

doc = pymupdf.open()

if kind == "text":
    for i in range(3):
        page = doc.new_page(width=595, height=842)
        for line in range(35):
            page.insert_text((50, 50 + line * 20), f"DocGrove Page {i+1} Line {line+1}: Searchable text preservation test.", fontsize=11)
    doc.save(out_path, deflate=False)

elif kind == "image_heavy":
    page = doc.new_page(width=612, height=792)
    # 1200x1200 color gradient image placed at 3x3 inches => 400 DPI (> 160 DPI threshold)
    pix_color = make_png_pixmap(1200, 1200, lambda x, y, w, h: ((x * 255) // w, (y * 255) // h, ((x + y) * 127) // (w + h)), 3)
    page.insert_image(pymupdf.Rect(50, 50, 266, 266), pixmap=pix_color)
    # 900x900 grayscale image placed at 2.5x2.5 inches => 360 DPI
    pix_gray = make_png_pixmap(900, 900, lambda x, y, w, h: (((x * 7 + y * 13) % 256),), 1)
    page.insert_image(pymupdf.Rect(300, 50, 480, 230), pixmap=pix_gray)
    doc.save(out_path)

elif kind == "medium_dpi_jpeg":
    page = doc.new_page(width=612, height=792)
    # 600x600 high-quality JPEG placed at 4x4 inches => 150 DPI (below 160 threshold)
    pix = make_png_pixmap(600, 600, lambda x, y, w, h: ((x * 255) // w, (y * 255) // h, ((x * 3 + y * 5) % 256)), 3)
    jpg_bytes = pix.tobytes("jpeg", jpg_quality=98)
    page.insert_image(pymupdf.Rect(50, 50, 338, 338), stream=jpg_bytes)
    doc.save(out_path)

elif kind == "scanned":
    page = doc.new_page(width=595, height=842)
    # Full-page 1650x2338 scan (~200-300 DPI)
    pix_scan = make_png_pixmap(1650, 2338, lambda x, y, w, h: (240 if (x // 8 + y // 8) % 2 == 0 else 40,), 1)
    page.insert_image(page.rect, pixmap=pix_scan)
    doc.save(out_path)

elif kind == "mixed":
    page = doc.new_page(width=612, height=792)
    page.insert_text((50, 60), "Mixed Vector, Image, and Searchable Text Document", fontsize=16)
    shape = page.new_shape()
    shape.draw_rect(pymupdf.Rect(50, 80, 250, 180))
    shape.finish(color=(0.1, 0.3, 0.2), fill=(0.8, 0.9, 0.85), width=2)
    shape.commit()
    pix = make_png_pixmap(900, 900, lambda x, y, w, h: ((x * 255) // w, 120, (y * 255) // h), 3)
    page.insert_image(pymupdf.Rect(300, 80, 480, 260), pixmap=pix)
    doc.save(out_path)

elif kind == "optimized":
    page = doc.new_page(width=595, height=842)
    page.insert_text((72, 72), "Already optimized compact PDF", fontsize=12)
    doc.save(out_path, garbage=4, clean=True, deflate=True, use_objstms=True)

elif kind == "large":
    for i in range(6):
        page = doc.new_page(width=595, height=842)
        page.insert_text((50, 50), f"Large PDF Page {i+1}", fontsize=14)
        pix = make_png_pixmap(1200, 1200, lambda x, y, w, h, p=i: (((x + p * 40) * 255) // w % 256, (y * 255) // h, 180), 3)
        page.insert_image(pymupdf.Rect(50, 80, 320, 350), pixmap=pix)
    doc.save(out_path)

elif kind == "encrypted":
    page = doc.new_page(width=595, height=842)
    page.insert_text((72, 72), "Secret encrypted PDF", fontsize=12)
    doc.save(out_path, encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="secret123", owner_pw="owner123")

doc.close()
`;
  runPyMuPdfHelper(script, [kind, tmpPath]);
  try {
    return await fs.readFile(tmpPath);
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function assertUploadsClean(): Promise<void> {
  await new Promise((r) => setTimeout(r, 50));
  const entries = await fs.readdir(UPLOADS_DIR);
  const leftovers = entries.filter((name) => name !== '.gitkeep');
  assert.deepEqual(leftovers, [], `Expected uploads/ to be clean, found: ${leftovers.join(', ')}`);
}

async function postCompress(
  baseUrl: string,
  fileBuffer: Buffer,
  filename: string,
  mimeType = 'application/pdf',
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

describe('DocGrove API — PyMuPDF Compression, Quality & Security', () => {
  let server: http.Server;
  let baseUrl = '';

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

  it('GET /api/health reports PyMuPDF engine available', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      status: string;
      engine: string;
      pymupdf: { available: boolean; version: string | null };
    };
    assert.equal(body.status, 'ok');
    assert.equal(body.engine, 'pymupdf');
    assert.equal(body.pymupdf.available, true);
    assert.ok(body.pymupdf.version);
  });

  it('text-heavy PDF preserves searchable text, pages, and dimensions across all 3 modes', async () => {
    const origBuf = await generateFixturePdf('text');
    const origInfo = await inspectPdf(origBuf);

    for (const level of ['low', 'recommended', 'high'] as const) {
      const res = await postCompress(baseUrl, origBuf, 'text.pdf', 'application/pdf', level);
      assert.equal(res.status, 200);
      assert.equal(Number(res.headers.get('x-original-size')), origBuf.length);
      const outBuf = Buffer.from(await res.arrayBuffer());
      assert.equal(Number(res.headers.get('x-compressed-size')), outBuf.length);
      assert.ok(outBuf.length < origBuf.length, `Expected ${level} to shrink uncompressed text PDF`);

      const outInfo = await inspectPdf(outBuf);
      assert.equal(outInfo.page_count, origInfo.page_count);
      assert.deepEqual(outInfo.rects, origInfo.rects);
      assert.deepEqual(outInfo.texts, origInfo.texts);
    }
    await assertUploadsClean();
  });

  it('image-heavy PDF preserves resolution on low and scales down progressively on recommended/high', async () => {
    const origBuf = await generateFixturePdf('image_heavy');
    const origInfo = await inspectPdf(origBuf);

    const lowRes = await postCompress(baseUrl, origBuf, 'img.pdf', 'application/pdf', 'low');
    assert.equal(lowRes.status, 200);
    const lowBuf = Buffer.from(await lowRes.arrayBuffer());
    const lowInfo = await inspectPdf(lowBuf);
    assert.equal(lowInfo.images.length, origInfo.images.length);
    assert.equal(lowInfo.images[0].width, origInfo.images[0].width);
    assert.equal(lowInfo.images[0].height, origInfo.images[0].height);

    const recRes = await postCompress(baseUrl, origBuf, 'img.pdf', 'application/pdf', 'recommended');
    assert.equal(recRes.status, 200);
    const recBuf = Buffer.from(await recRes.arrayBuffer());
    const recInfo = await inspectPdf(recBuf);
    assert.ok(recInfo.images[0].width < origInfo.images[0].width);
    assert.ok(recBuf.length < origBuf.length);

    const highRes = await postCompress(baseUrl, origBuf, 'img.pdf', 'application/pdf', 'high');
    assert.equal(highRes.status, 200);
    const highBuf = Buffer.from(await highRes.arrayBuffer());
    const highInfo = await inspectPdf(highBuf);
    assert.ok(highInfo.images[0].width <= recInfo.images[0].width);
    assert.ok(highBuf.length < recBuf.length);
    await assertUploadsClean();
  });

  it('medium-DPI (150 DPI) high-bitrate JPEG PDF achieves meaningful reduction on recommended', async () => {
    const origBuf = await generateFixturePdf('medium_dpi_jpeg');
    const res = await postCompress(baseUrl, origBuf, 'med.pdf', 'application/pdf', 'recommended');
    assert.equal(res.status, 200);
    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.ok(
      outBuf.length < origBuf.length * 0.85,
      `Expected >15% reduction, got ${origBuf.length} -> ${outBuf.length}`
    );
    await assertUploadsClean();
  });

  it('scanned PDF compresses cleanly while preserving page dimensions', async () => {
    const origBuf = await generateFixturePdf('scanned');
    const origInfo = await inspectPdf(origBuf);

    const res = await postCompress(baseUrl, origBuf, 'scan.pdf', 'application/pdf', 'recommended');
    assert.equal(res.status, 200);
    const outBuf = Buffer.from(await res.arrayBuffer());
    const outInfo = await inspectPdf(outBuf);
    assert.equal(outInfo.page_count, 1);
    assert.deepEqual(outInfo.rects, origInfo.rects);
    assert.ok(outBuf.length < origBuf.length);
    await assertUploadsClean();
  });

  it('mixed PDF preserves searchable text and vector graphics without rasterizing pages', async () => {
    const origBuf = await generateFixturePdf('mixed');
    const origInfo = await inspectPdf(origBuf);

    const res = await postCompress(baseUrl, origBuf, 'mixed.pdf', 'application/pdf', 'high');
    assert.equal(res.status, 200);
    const outBuf = Buffer.from(await res.arrayBuffer());
    const outInfo = await inspectPdf(outBuf);
    assert.equal(outInfo.page_count, origInfo.page_count);
    assert.deepEqual(outInfo.rects, origInfo.rects);
    assert.deepEqual(outInfo.texts, origInfo.texts);
    assert.ok(outInfo.drawings_counts[0] >= origInfo.drawings_counts[0]);
    await assertUploadsClean();
  });

  it('already-optimized PDF returns accurate size headers without corruption', async () => {
    const origBuf = await generateFixturePdf('optimized');
    const res = await postCompress(baseUrl, origBuf, 'opt.pdf', 'application/pdf', 'low');
    assert.equal(res.status, 200);
    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(Number(res.headers.get('x-original-size')), origBuf.length);
    assert.equal(Number(res.headers.get('x-compressed-size')), outBuf.length);
    const outInfo = await inspectPdf(outBuf);
    assert.equal(outInfo.page_count, 1);
    await assertUploadsClean();
  });

  it('large multi-page PDF compresses cleanly and leaves uploads/ clean', async () => {
    const origBuf = await generateFixturePdf('large');
    const res = await postCompress(baseUrl, origBuf, 'large.pdf', 'application/pdf', 'recommended');
    assert.equal(res.status, 200);
    const outBuf = Buffer.from(await res.arrayBuffer());
    const outInfo = await inspectPdf(outBuf);
    assert.equal(outInfo.page_count, 6);
    assert.ok(outBuf.length < origBuf.length);
    await assertUploadsClean();
  });

  it('rejects password-protected PDF with 422 ENCRYPTED_PDF and cleans uploads/', async () => {
    const encBuf = await generateFixturePdf('encrypted');
    const res = await postCompress(baseUrl, encBuf, 'encrypted.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'ENCRYPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects corrupted PDF with 422 CORRUPTED_PDF and cleans uploads/', async () => {
    const res = await postCompress(baseUrl, CORRUPTED_PDF, 'corrupted.pdf');
    assert.equal(res.status, 422);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'CORRUPTED_PDF');
    await assertUploadsClean();
  });

  it('rejects fake-extension .pdf (invalid magic bytes) with 400 and cleans uploads/', async () => {
    const fakePdf = Buffer.from('MZ\x90\x00This is not a PDF file', 'utf8');
    const res = await postCompress(baseUrl, fakePdf, 'fake.pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_PDF_SIGNATURE');
    await assertUploadsClean();
  });

  it('rejects non-.pdf extension with 400 and cleans uploads/', async () => {
    const validBuf = await generateFixturePdf('optimized');
    const res = await postCompress(baseUrl, validBuf, 'notes.txt');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_EXTENSION');
    await assertUploadsClean();
  });

  it('rejects 0-byte empty PDF with 400 EMPTY_FILE and cleans uploads/', async () => {
    const res = await postCompress(baseUrl, Buffer.alloc(0), 'empty.pdf');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'EMPTY_FILE');
    await assertUploadsClean();
  });

  it('rejects invalid compression level with 400 INVALID_LEVEL and cleans uploads/', async () => {
    const validBuf = await generateFixturePdf('optimized');
    const res = await postCompress(baseUrl, validBuf, 'doc.pdf', 'application/pdf', 'ultra');
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'INVALID_LEVEL');
    await assertUploadsClean();
  });

  it('rejects oversized (>50 MB) file with 413 FILE_TOO_LARGE and cleans uploads/', async () => {
    const oversized = Buffer.alloc(51 * 1024 * 1024);
    Buffer.from('%PDF-1.4\n').copy(oversized, 0);
    const res = await postCompress(baseUrl, oversized, 'huge.pdf');
    assert.equal(res.status, 413);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'FILE_TOO_LARGE');
    await assertUploadsClean();
  });
});
