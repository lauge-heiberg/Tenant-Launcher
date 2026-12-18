#!/usr/bin/env node
// Builds one self-contained HTML file from index.html, css/ and js/.
// Usage: node scripts/build-single-file.mjs [output-path] [version]
// No dependencies. The scripts keep their order and stay separate <script> tags,
// so the single file behaves exactly like the multi-file version.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [out = 'dist/TenantLauncher.html', version = ''] = process.argv.slice(2);
const read = (p) => readFileSync(resolve(root, p), 'utf8');

let html = read('index.html');
let inlined = 0;

html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
  inlined++;
  return `<style>\n${read(href).trimEnd()}\n</style>`;
});

html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
  inlined++;
  const code = read(src).trimEnd();
  if (/<\/script/i.test(code)) throw new Error(`${src} contains "</script", which cannot be inlined safely.`);
  return `<script>\n${code}\n</script>`;
});

if (/(?:href|src)="(?:css|js)\//.test(html)) throw new Error('index.html still points at a local css/ or js/ file.');
if (version) html = html.replace('<!doctype html>', `<!doctype html>\n<!-- TenantLauncher ${version} -->`);

const target = resolve(root, out);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, html);
console.log(`Wrote ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB, ${inlined} files inlined)`);
