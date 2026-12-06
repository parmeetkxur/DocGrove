import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Router, Request, Response } from 'express';
import { env, getPythonProcessEnv } from '../config/env';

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
        env: getPythonProcessEnv(),
      }
    );
    const version = stdout.trim() || null;
    return { available: Boolean(version), version };
  } catch {
    return { available: false, version: null };
  }
}

async function probeGhostscript(): Promise<{
  available: boolean;
  version: string | null;
}> {
  const candidates = process.platform === 'win32' ? ['gswin64c', 'gs'] : ['gs'];
  for (const bin of candidates) {
    try {
      const { stdout } = await execFileAsync(bin, ['--version'], {
        timeout: 2000,
        windowsHide: true,
      });
      const version = stdout.trim() || null;
      if (version) return { available: true, version };
    } catch {
      // Try next binary
    }
  }
  return { available: false, version: null };
}

router.get('/health', async (_req: Request, res: Response) => {
  const [pymupdf, ghostscript] = await Promise.all([
    probePyMuPdf(),
    probeGhostscript(),
  ]);
  res.status(200).json({
    status: 'ok',
    engine: 'pymupdf+ghostscript',
    pymupdf,
    ghostscript,
  });
});

export default router;
