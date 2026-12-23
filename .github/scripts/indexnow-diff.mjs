// Compara o sitemap de antes e depois do deploy e monta o envio só do que é novo, mudou ou saiu.
// Uso: node indexnow-diff.mjs antes.xml depois.xml  (FULL=true envia tudo)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const SITE = 'https://wescley.dev';
const KEY = '82e67b1f7f804861a9f667f8afd6a583';

export function parseSitemap(xml) {
  const urls = new Map();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1].replaceAll('&amp;', '&');
    if (loc) urls.set(loc, block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '');
  }
  return urls;
}

export function urlsToSend(before, after, full = false) {
  if (!after.size) throw new Error('sitemap novo vazio');
  if (full) return [...after.keys()];
  // Sem a foto anterior não há como saber o que mudou: não envia nada.
  if (!before.size) return [];
  const changed = [...after].filter(([url, date]) => before.get(url) !== date).map(([url]) => url);
  return [...changed, ...[...before.keys()].filter((url) => !after.has(url))];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [before, after] = process.argv.slice(2).map((file) => parseSitemap(fs.readFileSync(file, 'utf-8')));
  const urls = urlsToSend(before, after, process.env.FULL === 'true');
  console.error(`IndexNow: ${urls.length} URL(s)\n${urls.join('\n')}`);
  if (!before.size) console.error('::warning::sem sitemap anterior; use a opção indexnow_full se precisar');
  if (urls.length) {
    console.log(JSON.stringify({ host: 'wescley.dev', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }));
  }
}
