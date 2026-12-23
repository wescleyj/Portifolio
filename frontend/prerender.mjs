import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const { render, renderFallbackHeadTags, renderProjectsLlms, SITE_ROUTES } = await import('./dist-ssr/entry-server.js');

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
  '<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">Erro 404 · Página não encontrada</p><h1>Página não encontrada</h1><p class="lead">A rota solicitada não existe ou foi movida.</p><div class="hero-actions"><a href="/" class="btn btn-primary">Voltar para a página inicial</a><a href="/projetos" class="btn btn-secondary">Ver projetos</a><a href="/blog" class="btn btn-secondary">Explorar o blog</a></div></section></div></main>';
const notFoundHtml = template
  .replace('<!--app-head-->', notFoundHead)
  .replace('<!--app-html-->', notFoundBody);
fs.writeFileSync(notFoundPath, notFoundHtml, 'utf-8');
console.log(`[prerender] generated ${notFoundPath}`);

const routes = SITE_ROUTES.flatMap((pair) => [pair.pt, pair.en]);

for (const route of routes) {
  const { html, head } = render(route);
  const isEn = route === '/en' || route.startsWith('/en/');
  // Stops Cloudflare from turning the contact e-mail into a link that answers 404.
  const hasEmail = route === '/contato' || route === '/en/contact';
  const body = hasEmail ? `<!--email_off-->${html}<!--/email_off-->` : html;
  let finalHtml = template
    .replace('<!--app-head-->', head)
    .replace('<!--app-html-->', () => body);

  if (isEn) {
    finalHtml = finalHtml
      .replace('<html lang="pt-BR">', '<html lang="en">')
      .replace('title="Blog Técnico — Wescley Júnior"', 'title="Tech Blog — Wescley Júnior"')
      .replace('href="https://wescley.dev/rss.xml"', 'href="https://wescley.dev/en/rss.xml"');
  }

  const outPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.slice(1), 'index.html');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, finalHtml, 'utf-8');
  console.log(`[prerender] generated ${outPath}`);
}

// A blog-api monta o sitemap.xml a partir deste arquivo.
const dates = JSON.parse(fs.readFileSync(path.join(__dirname, 'content-dates.json'), 'utf-8'));
const siteRoutes = SITE_ROUTES.map((pair) => ({ ...pair, lastmod: dates[pair.pt]?.lastmod, lastmodEn: dates[pair.en]?.lastmod }));
fs.writeFileSync(path.join(distDir, 'routes.json'), JSON.stringify(siteRoutes, null, 2), 'utf-8');

fs.appendFileSync(path.join(distDir, 'llms-base.txt'), renderProjectsLlms(), 'utf-8');
console.log(`[prerender] generated routes.json (${siteRoutes.length} pairs)`);
