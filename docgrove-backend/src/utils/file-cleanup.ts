import fs from 'node:fs/promises';
import path from 'node:path';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export async function safeUnlink(filePath: string | undefined): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      console.error('Failed to remove temp file:', code);
    }
  }
}

export async function sweepStaleUploads(dir: string = UPLOADS_DIR): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true });
    const entries = await fs.readdir(dir);
    await Promise.all(
      entries
        .filter((name) => name !== '.gitkeep')
        .map((name) => safeUnlink(path.join(dir, name)))
    );
  } catch (err) {
    console.error('Startup upload sweep failed:', (err as Error).message);
  }
}
