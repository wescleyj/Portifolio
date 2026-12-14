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
  '<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">Erro 404 · Página não encontrada</p><h1>Página não encontrada</h1><p class="lead">A rota solicitada não existe ou foi movida.</p><div class="hero-actions"><a href="/" class="btn btn-primary">Voltar para a página inicial</a><a href="/blog" class="btn btn-secondary">Explorar o blog</a></div></section></div></main>';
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
  '/en',
  '/en/about',
  '/en/projects',
  '/en/blog',
  '/en/contact',
];

for (const route of routes) {
  const { html, head } = render(route);
  const isEn = route === '/en' || route.startsWith('/en/');
  let finalHtml = template
    .replace('<!--app-head-->', head)
    .replace('<!--app-html-->', html);

  if (isEn) {
    finalHtml = finalHtml.replace('<html lang="pt-BR">', '<html lang="en">');
  }

  const outPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.slice(1), 'index.html');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, finalHtml, 'utf-8');
  console.log(`[prerender] generated ${outPath}`);
}
