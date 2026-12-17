import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

rmSync('dist', { recursive: true, force: true });
cpSync('assets','dist/assets',{recursive:true});
cpSync('brand','dist/brand',{recursive:true});
const origin = 'https://tools.aardesigns.co.uk/';
const layout = readFileSync('templates/layout.html','utf8');
const pages = JSON.parse(readFileSync('templates/pages.json','utf8'));
const urls = [];
for (const [key,page] of Object.entries(pages)) {
  const url = origin + page.path.replace(/index\.html$/, '');
  urls.push(url);
  const assetKey = page.assetKey || key;
  const data = {
    ...page, key: assetKey, url, image: origin+'brand/'+assetKey+'.png',
    content: readFileSync(page.path,'utf8'),
    campaign: key==='tools' ? 'directory' : key,
    parents: key==='tools' ? '' : '<a href="../">Tools</a><span aria-hidden="true">›</span>',
    version: page.version ? page.label+' v'+page.version+' · ' : '',
    script: page.script ? '<script defer src="'+page.script+'"></script>' : ''
  };
  const html = layout.replace(/{{(\w+)}}/g, (_,field) => {
    if (!(field in data)) throw Error('Missing '+field);
    return data[field];
  });
  mkdirSync('dist/'+dirname(page.path),{recursive:true});
  writeFileSync('dist/'+page.path,html);
}
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'sitemap.xml\n');
writeFileSync('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>');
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

// Keep bookmarks from the ramp preview working after its release.
writeFileSync('dist/_redirects','/ramp-alpha /ramp/ 301\n/ramp-alpha/ /ramp/ 301\n/ramp-alpha/index.html /ramp/ 301\n');
