import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const { render, renderFallbackHeadTags } = await import('./dist-ssr/entry-server.js');

const blogTemplatePath = path.join(distDir, 'blog-template.html');
fs.writeFileSync(blogTemplatePath, template, 'utf-8');
console.log(`[prerender] generated ${blogTemplatePath}`);

const spaFallbackPath = path.join(distDir, 'spa-fallback.html');
const spaFallbackHtml = template
  .replace('<!--app-head-->', renderFallbackHeadTags())
  .replace('<!--app-html-->', '');
fs.writeFileSync(spaFallbackPath, spaFallbackHtml, 'utf-8');
console.log(`[prerender] generated ${spaFallbackPath}`);

const notFoundPath = path.join(distDir, '404.html');
const notFoundHead = [
  '<title>Página não encontrada — Wescley Júnior</title>',
  '<meta name="robots" content="noindex, follow" />',
].join('\n    ');
const notFoundBody =
  '<main data-ssr-fallback="true" class="container" style="padding:4rem 1rem"><h1>404 — Página não encontrada</h1><p>A página solicitada não existe.</p><p><a href="/">Voltar para a página inicial</a></p></main>';
const notFoundHtml = template
  .replace('<!--app-head-->', notFoundHead)
  .replace('<!--app-html-->', notFoundBody);
fs.writeFileSync(notFoundPath, notFoundHtml, 'utf-8');
console.log(`[prerender] generated ${notFoundPath}`);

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
