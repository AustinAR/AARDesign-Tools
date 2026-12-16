import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
cpSync('index.html', 'dist/index.html');
for (const entry of readdirSync('.', { withFileTypes: true })) {
  const name = entry.name;
  if (!entry.isDirectory() || !/^[a-z0-9-]+$/.test(name) || name === 'dist') continue;
  if (name === 'assets' || existsSync(name + '/index.html')) {
    cpSync(name, 'dist/' + name, { recursive: true });
  }
}
