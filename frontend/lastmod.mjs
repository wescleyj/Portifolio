// Atualiza a data (lastmod) das páginas cujo conteúdo mudou. Uso: npm run lastmod
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/**
 * Só mudança significativa altera a data: título, descrição, texto, links, imagens e dado estruturado.
 * Atributo técnico (classe, loading, fetchpriority) e nome de bundle não contam.
 */
export function contentHash(html) {
    // O React separa textos vizinhos com "<!-- -->"; é o único comentário que ele gera aqui.
  const main = (html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '').replaceAll('<!-- -->', '');
  const parts = [
      html.match(/<title>.*?<\/title>/s)?.[0],
      html.match(/<meta name="description"[^>]*>/)?.[0],
      ...[...html.matchAll(/<script type="application\/ld\+json">.*?<\/script>/gs)].map((m) => m[0]),
      ...[...main.matchAll(/ (?:href|src|alt)="[^"]*"/g)].map((m) => m[0]),
      main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  ];
  return crypto.createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 16);
}

function write() {
  const dist = path.join(root, 'dist');
  const routesFile = path.join(dist, 'routes.json');
  const manifestFile = path.join(root, 'content-dates.json');
  const routes = JSON.parse(fs.readFileSync(routesFile, 'utf-8'));
  const previous = JSON.parse(fs.readFileSync(manifestFile, 'utf-8'));
  const read = (route) => fs.readFileSync(path.join(dist, route.slice(1), 'index.html'), 'utf-8');
  const today = new Date().toISOString().slice(0, 10);
  const next = {};
  const dateOf = (route) => {
    const hash = contentHash(read(route));
    const lastmod = previous[route]?.hash === hash ? previous[route].lastmod : today;
    next[route] = { hash, lastmod };
    return lastmod;
  };
  for (const pair of routes) {
    pair.lastmod = dateOf(pair.pt);
    pair.lastmodEn = dateOf(pair.en);
  }
  fs.writeFileSync(manifestFile, `${JSON.stringify(next, null, 2)}\n`);
  fs.writeFileSync(routesFile, JSON.stringify(routes, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) write();
