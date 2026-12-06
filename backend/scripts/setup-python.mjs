import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const backendDir = process.cwd();
const venvDir = path.join(backendDir, '.venv');
const venvPython = path.join(
  venvDir,
  process.platform === 'win32' ? 'Scripts' : 'bin',
  process.platform === 'win32' ? 'python.exe' : 'python'
);

function canImportPyMuPdf(pythonCmd) {
  const res = spawnSync(pythonCmd, ['-c', 'import pymupdf'], {
    stdio: 'ignore',
    windowsHide: true,
  });
  return res.status === 0;
}

function findSystemPython() {
  const candidates =
    process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
  for (const cmd of candidates) {
    const res = spawnSync(cmd, ['--version'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    if (res.status === 0) return cmd;
  }
  return null;
}

if (fs.existsSync(venvPython) && canImportPyMuPdf(venvPython)) {
  console.log('PyMuPDF already installed in .venv');
  process.exit(0);
}

const sysPython = findSystemPython();
if (!sysPython) {
  console.warn('Warning: Python not found; skipping PyMuPDF installation.');
  process.exit(0);
}

if (canImportPyMuPdf(sysPython)) {
  console.log('PyMuPDF already available on system Python');
  process.exit(0);
}

console.log('Setting up Python venv and installing PyMuPDF...');
const venvRes = spawnSync(sysPython, ['-m', 'venv', '.venv'], {
  cwd: backendDir,
  stdio: 'inherit',
  windowsHide: true,
});

if (venvRes.status === 0 && fs.existsSync(venvPython)) {
  const pipRes = spawnSync(
    venvPython,
    ['-m', 'pip', 'install', '--no-cache-dir', '-r', 'requirements.txt'],
    { cwd: backendDir, stdio: 'inherit', windowsHide: true }
  );
  if (pipRes.status === 0) {
    console.log('PyMuPDF installed in .venv');
    process.exit(0);
  }
}

// Fallback: install directly with system python --user if venv is unavailable
console.log('Falling back to pip install --user...');
const fallbackRes = spawnSync(
  sysPython,
  ['-m', 'pip', 'install', '--user', '--no-cache-dir', '-r', 'requirements.txt'],
  { cwd: backendDir, stdio: 'inherit', windowsHide: true }
);
process.exit(fallbackRes.status ?? 1);
