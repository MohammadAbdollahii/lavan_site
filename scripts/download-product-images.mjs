import { readFile, mkdir, writeFile, rename, access } from 'node:fs/promises';
import { productImagesFromHtml, imageExtension } from './product-image-helpers.mjs';

const dataDir = new URL('../data/', import.meta.url);
const targetDir = new URL('../public/images/products/', import.meta.url);
const manifestUrl = new URL('downloaded-product-images.json', dataDir);
const catalog = JSON.parse(await readFile(new URL('products-import.json', dataDir), 'utf8'));
const validIds = new Set(catalog.map(p => p.id));
const matches = new Map();
const failures = [];
async function get(url, maxBytes) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'FarimanShopImageImporter/1.0' } });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const chunks = []; let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Response exceeds size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
// The source store's newest-products listing has three pages.
for (let page = 1; page <= 3; page++) {
  const url = `https://fariman-shop.ir/search/?page=${page}&sort=newest`;
  try {
    const html = (await get(url, 8_000_000)).toString('utf8');
    const found = productImagesFromHtml(html);
    if (!found.size) throw new Error('No product-image links detected; the source markup may have changed');
    for (const [id, image] of found) if (validIds.has(id)) matches.set(id, image);
    console.log(`Page ${page}: ${found.size} product images found.`);
  } catch (error) { failures.push(`Page ${page}: ${error.message}`); }
}
// Preserve previously verified exact-ID links when listings omit an item.
for (const p of catalog) {
  try {
    const url = new URL(p.image);
    if (!matches.has(p.id) && url.protocol === 'https:' && url.hostname === 'fariman-shop.ir' && url.pathname.includes('/product-images/')) matches.set(p.id, url.href);
  } catch { /* local placeholder */ }
}
if (!matches.size) throw new Error('No image matches found. Existing files have not been changed. Check network access.');
await mkdir(targetDir, { recursive: true });
let manifest = {};
try { manifest = JSON.parse(await readFile(manifestUrl, 'utf8')); } catch { /* first run */ }
let downloaded = 0;
for (const [id, source] of matches) {
  if (!/^csv-\d+$/.test(id)) continue;
  const existing = manifest[id];
  if (existing?.source === source && /^\/images\/products\/csv-\d+\.(jpg|png|webp)$/.test(existing?.local || '')) {
    try { await access(new URL('../public' + existing.local, import.meta.url)); continue; } catch { /* download again */ }
  }
  try {
    const bytes = await get(source, 5_000_000);
    const ext = imageExtension(bytes);
    if (!ext) throw new Error('Response is not a supported image');
    const fileName = `${id}.${ext}`;
    await writeFile(new URL(fileName + '.tmp', targetDir), bytes);
    await rename(new URL(fileName + '.tmp', targetDir), new URL(fileName, targetDir));
    manifest[id] = { source, local: `/images/products/${fileName}` };
    downloaded++;
    console.log(`Downloaded ${id}`);
  } catch (error) { failures.push(`${id}: ${error.message}`); }
}
await writeFile(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
const completed = catalog.filter(p => manifest[p.id]?.local).length;
console.log(`Downloaded this run: ${downloaded}. Matched and saved: ${completed}/${catalog.length}. Missing: ${catalog.length - completed}.`);
if (failures.length) { console.error('Errors:\n' + failures.join('\n')); process.exitCode = 1; }
