import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Renders the Kairo app icon from public/kairo-logo.svg (the amber tile shared with
// the Vaulty and Nexo family) and copies it to every place the builds read it from.

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'public', 'kairo-logo.svg');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kairo-icon-'));

try {
  execSync(`npx tauri icon "${source}" --output "${tmp}"`, { cwd: root, stdio: 'ignore' });

  const png = path.join(tmp, 'icon.png');
  const ico = path.join(tmp, 'icon.ico');
  const targets = [
    [png, 'build/icon.png'],
    [ico, 'build/icon.ico'],
    [png, 'public/icon.png'],
    [png, 'src-tauri/icons/icon.png'],
    [ico, 'src-tauri/icons/icon.ico'],
  ];
  for (const [from, to] of targets) {
    const dest = path.join(root, to);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(from, dest);
  }
  console.log('Kairo icon written to build/, public/ and src-tauri/icons/');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
