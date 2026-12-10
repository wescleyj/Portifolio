import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const { render } = await import('./dist-ssr/entry-server.js');

const routes = [
  '/',
  '/sobre',
  '/projetos',
  '/blog',
  '/contato',
  '/blog/arquitetura-seo-de-entidade-e-geo',
];

for (const route of routes) {
  const { html, head } = render(route);
  const finalHtml = template
    .replace('<!--app-head-->', head)
    .replace('<!--app-html-->', html);

  const outPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.slice(1), 'index.html');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, finalHtml, 'utf-8');
  console.log(`[prerender] generated ${outPath}`);
}
