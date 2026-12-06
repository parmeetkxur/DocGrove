import fs from 'node:fs/promises';

const PDF_MAGIC = Buffer.from('%PDF-');
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

export async function hasPdfMagicBytes(filePath: string): Promise<boolean> {
  return hasMagicPrefix(filePath, PDF_MAGIC);
}

export async function hasZipMagicBytes(filePath: string): Promise<boolean> {
  return hasMagicPrefix(filePath, ZIP_MAGIC);
}

async function hasMagicPrefix(filePath: string, prefix: Buffer): Promise<boolean> {
  let handle: fs.FileHandle | undefined;
  try {
    handle = await fs.open(filePath, 'r');
    const buf = Buffer.alloc(prefix.length);
    const { bytesRead } = await handle.read(buf, 0, prefix.length, 0);
    if (bytesRead < prefix.length) return false;
    return buf.equals(prefix);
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

export function isDocxExtension(filename: string): boolean {
  return filename.toLowerCase().endsWith('.docx');
}

export function isDocxMime(mimetype: string): boolean {
  return (
    mimetype ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimetype === 'application/octet-stream'
  );
}
