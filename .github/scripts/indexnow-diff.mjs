// Compara o sitemap de antes e depois do deploy e monta o envio só do que é novo, mudou ou saiu.
// Uso: node indexnow-diff.mjs antes.xml depois.xml datas-antes.json datas-depois.json  (FULL=true envia tudo)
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

/** Páginas cujo conteúdo mudou, mesmo que a data (com precisão de dia) seja a mesma. */
export function changedPages(before = {}, after = {}) {
  return Object.keys(before)
    .filter((route) => after[route] && after[route].hash !== before[route].hash)
    .map((route) => `${SITE}${route}`);
}

export function urlsToSend(before, after, full = false, pages = []) {
  if (!after.size) throw new Error('sitemap novo vazio');
  if (full) return [...after.keys()];
  // Sem a foto anterior não há como saber o que mudou: não envia nada.
  if (!before.size) return [];
  const changed = [...after].filter(([url, date]) => before.get(url) !== date).map(([url]) => url);
  const edited = pages.filter((url) => after.has(url) && !changed.includes(url));
  return [...changed, ...edited, ...[...before.keys()].filter((url) => !after.has(url))];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [beforeXml, afterXml, beforeDates, afterDates] = process.argv.slice(2).map((file) => fs.readFileSync(file, 'utf-8'));
  const before = parseSitemap(beforeXml);
  const pages = changedPages(JSON.parse(beforeDates || '{}'), JSON.parse(afterDates || '{}'));
  const urls = urlsToSend(before, parseSitemap(afterXml), process.env.FULL === 'true', pages);
  console.error(`IndexNow: ${urls.length} URL(s)\n${urls.join('\n')}`);
  if (!before.size) console.error('::warning::sem sitemap anterior; use a opção indexnow_full se precisar');
  if (urls.length) {
    console.log(JSON.stringify({ host: 'wescley.dev', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }));
  }
}
