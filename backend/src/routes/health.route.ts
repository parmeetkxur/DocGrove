import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Router, Request, Response } from 'express';
import { env } from '../config/env';

const execFileAsync = promisify(execFile);
const router = Router();

async function probePyMuPdf(): Promise<{
  available: boolean;
  version: string | null;
}> {
  try {
    const { stdout } = await execFileAsync(
      env.pythonBinary,
      ['-c', 'import pymupdf; print(pymupdf.__version__)'],
      {
        timeout: 3000,
        windowsHide: true,
      }
    );
    const version = stdout.trim() || null;
    return { available: Boolean(version), version };
  } catch {
    return { available: false, version: null };
  }
}

router.get('/health', async (_req: Request, res: Response) => {
  const pymupdf = await probePyMuPdf();
  res.status(200).json({
    status: 'ok',
    engine: 'pymupdf',
    pymupdf,
  });
});

export default router;
