import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Router, Request, Response } from 'express';
import { env } from '../config/env';

const execFileAsync = promisify(execFile);
const router = Router();

async function probeGhostscript(): Promise<{
  available: boolean;
  version: string | null;
}> {
  try {
    const { stdout } = await execFileAsync(env.gsBinary, ['--version'], {
      timeout: 2000,
      windowsHide: true,
    });
    const version = stdout.trim() || null;
    return { available: Boolean(version), version };
  } catch {
    return { available: false, version: null };
  }
}

router.get('/health', async (_req: Request, res: Response) => {
  const ghostscript = await probeGhostscript();
  res.status(200).json({
    status: 'ok',
    ghostscript,
  });
});

export default router;
