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
