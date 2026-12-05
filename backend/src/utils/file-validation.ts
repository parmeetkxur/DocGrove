import fs from 'node:fs/promises';

const PDF_MAGIC = Buffer.from('%PDF-');

export async function hasPdfMagicBytes(filePath: string): Promise<boolean> {
  let handle: fs.FileHandle | undefined;
  try {
    handle = await fs.open(filePath, 'r');
    const buf = Buffer.alloc(PDF_MAGIC.length);
    const { bytesRead } = await handle.read(buf, 0, PDF_MAGIC.length, 0);
    if (bytesRead < PDF_MAGIC.length) return false;
    return buf.equals(PDF_MAGIC);
  } catch {
    return false;
  } finally {
    await handle?.close();
  }
}

export function isPdfExtension(filename: string): boolean {
  return filename.toLowerCase().endsWith('.pdf');
}

export function isPdfMime(mimetype: string): boolean {
  return mimetype === 'application/pdf';
}
