// Import reviewed, downloaded product assets; this script never fetches URLs.
// Usage: node scripts/import-supplement-photos.mjs ABSOLUTE_REVIEWED_MANIFEST
import { readFile, writeFile, mkdir, copyFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const inputPath = process.argv[2];
if (!inputPath || !path.isAbsolute(inputPath)) throw new Error('Provide an absolute reviewed manifest path');
const input = JSON.parse(await readFile(inputPath, 'utf8'));
const entries = Array.isArray(input) ? input : input.photos ?? input.products;
if (!Array.isArray(entries)) throw new Error('Expected reviewed photo entries');
const catalogue = JSON.parse(await readFile('data/store-supplements.json', 'utf8'));
const sources = new Map(entries.map(entry => [entry.key, entry]));
if (sources.size !== entries.length) throw new Error('Duplicate product keys');
const allowedHosts = new Set(['naturaldoctor.gr', 'www.naturaldoctor.gr', 'meetabstore.ch', 'www.meetabstore.ch']);
const photos = [];
const missing = [];
const assetRoot = await realpath(path.dirname(inputPath));
for (const { key, data } of catalogue.products) {
  const entry = sources.get(key);
  const sourcePage = data.source.match(/https:\/\/\S+/)?.[0];
  if (entry?.status === 'missing' && entry.sourcePage === sourcePage && entry.name === data.name) {
    missing.push({ key, name: data.name, sourcePage, reason: 'Official product image could not be retrieved (HTTP 403). No substitute image used.' });
    continue;
  }
  if (!entry?.localPath || entry.sourcePage !== sourcePage || entry.name !== data.name) throw new Error(`Missing or mismatched reviewed photo: ${key}`);
  const url = new URL(entry.imageSourceUrl);
  // Preserve the observed provenance URL, including legacy HTTP links. Images
  // are local assets; this URL is never used for browser image requests.
  if (!['https:', 'http:'].includes(url.protocol) || !allowedHosts.has(url.hostname) || url.username || url.password) throw new Error(`Untrusted image source: ${key}`);
  const filename = await realpath(entry.localPath);
  const relative = path.relative(assetRoot, filename);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error(`Image outside reviewed asset folder: ${key}`);
  const bytes = await readFile(filename);
  const ext = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg'
    : bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png'
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : null;
  if (!ext || bytes.length < 1000 || bytes.length > 5_000_000) throw new Error(`Invalid or oversized product image: ${key}`);
  photos.push({ key, name: data.name, brand: data.brand, formula: data.formula, catalogueSource: data.source, sourcePage,
    src: `/supplement-photos/${key}.${ext}`, imageSourceUrl: url.href, retrievedOn: '2026-09-11',
    attribution: `Product photo from ${data.brand}'s official store; image rights remain with the respective owner.`,
    verification: entry.verificationNotes ?? entry.verification ?? entry.notes ?? 'Matched to the main product photo on its exact catalogue source page.',
    localPath: filename });
}
// Validate the entire set before writing any generated catalogue output.
await mkdir('public/supplement-photos', { recursive: true });
for (const photo of photos) await copyFile(photo.localPath, 'public' + photo.src);
await writeFile('data/supplement-photos.json', JSON.stringify({ version: 'photos-2026-09-11-v1', photos: photos.map(({localPath, ...photo}) => photo), missing }, null, 2) + '\n');
console.log(`Imported ${photos.length} official product photos; ${missing.length} explicitly unavailable.`);
