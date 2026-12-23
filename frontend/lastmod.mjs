// Atualiza a data (lastmod) das páginas cujo conteúdo mudou. Uso: npm run lastmod
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** Só o que o visitante lê conta: mudança de CSS ou de nome de bundle não altera a data. */
export function contentHash(...pages) {
  const parts = pages.map((html) =>
    [/<title>.*?<\/title>/s, /<meta name="description"[^>]*>/, /<main[\s\S]*<\/main>/]
      .map((re) => html.match(re)?.[0] ?? '')
      .join('\n'),
  );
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
  for (const pair of routes) {
    const hash = contentHash(read(pair.pt), read(pair.en));
    const lastmod = previous[pair.pt]?.hash === hash ? previous[pair.pt].lastmod : today;
    next[pair.pt] = { hash, lastmod };
    pair.lastmod = lastmod;
  }
  fs.writeFileSync(manifestFile, `${JSON.stringify(next, null, 2)}\n`);
  fs.writeFileSync(routesFile, JSON.stringify(routes, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) write();
