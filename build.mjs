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


// Only fingerprinted files receive long-lived caching.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
const versions = new Map();
for (const file of readdirSync('dist/assets', {withFileTypes:true})) {
  if (!file.isFile() || !/\.(css|js|png)$/.test(file.name)) continue;
  const src = '/assets/' + file.name;
  const hash = createHash('sha256').update(readFileSync('dist'+src)).digest('hex').slice(0,16);
  const dest = src.replace(/(\.\w+)$/, '.'+hash+'$1');
  renameSync('dist'+src, 'dist'+dest);
  versions.set(src,dest);
}
for (const file of readdirSync('dist',{recursive:true})) {
  if (!file.endsWith('.html')) continue;
  const path = 'dist/'+file;
  const html = readFileSync(path,'utf8');
  writeFileSync(path,html.replace(/(src|href)="(\/assets\/[^"]+)"/g, (match,attr,url) =>
    versions.has(url) ? attr+'="'+versions.get(url)+'"' : match));
}
writeFileSync('dist/_headers', Array.from(versions.values(),url =>
  url+'\n  Cache-Control: public, max-age=31536000, immutable\n').join('\n'));
