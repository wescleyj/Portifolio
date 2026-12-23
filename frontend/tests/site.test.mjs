// Regression tests over the built site. Run after `npm run build`: node --test tests/site.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE = 'https://wescley.dev';
const read = (p) => fs.readFileSync(path.join(dist, p), 'utf-8');
const pageFile = (route) => (route === '/' ? 'index.html' : `${route.slice(1)}/index.html`);
const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
const meta = (html, re) => html.match(re)?.[1];

const pairs = JSON.parse(read('routes.json'));
const routes = pairs.flatMap((p) => [p.pt, p.en]);
const pages = new Map(routes.map((r) => [r, read(pageFile(r))]));

test('as dez rotas originais continuam existindo', () => {
  for (const r of ['/', '/sobre', '/projetos', '/blog', '/contato', '/en', '/en/about', '/en/projects', '/en/blog', '/en/contact']) {
    assert.ok(pages.has(r), r);
  }
});

test('cada página tem um h1, título e descrição únicos e de tamanho razoável', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [route, html] of pages) {
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `h1 ${route}`);
    const title = meta(html, /<title>(.*?)<\/title>/);
    const description = meta(html, /<meta name="description" content="([^"]*)"/);
    assert.ok(title && title.replaceAll('&amp;', '&').length <= 65, `title ${route}: ${title}`);
    assert.ok(description && description.length >= 70 && description.length <= 170, `description ${route}`);
    titles.add(title);
    descriptions.add(description);
  }
  assert.equal(titles.size, pages.size);
  assert.equal(descriptions.size, pages.size);
});

test('canonical aponta para a própria página e o hreflang é recíproco', () => {
  for (const { pt, en } of pairs) {
    for (const route of [pt, en]) {
      const html = pages.get(route);
      assert.equal(meta(html, /<link rel="canonical" href="([^"]*)"/), `${SITE}${route}`);
      assert.equal(meta(html, /hreflang="pt-BR" href="([^"]*)"/), `${SITE}${pt}`);
      assert.equal(meta(html, /hreflang="en" href="([^"]*)"/), `${SITE}${en}`);
      assert.ok(html.includes(`<html lang="${route === en ? 'en' : 'pt-BR'}">`), `lang ${route}`);
    }
  }
});

test('links internos apontam para páginas que existem', () => {
  const known = new Set([...routes, '/rss.xml', '/en/rss.xml', '/llms.txt', '/lattes']);
  for (const [route, html] of pages) {
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      assert.ok(known.has(href), `${route} -> ${href}`);
    }
  }
});

test('só a home declara o schema WebSite, com o nome do site', () => {
  for (const [route, html] of pages) {
    const sites = jsonLd(html).filter((s) => s['@type'] === 'WebSite');
    assert.equal(sites.length, route === '/' ? 1 : 0, route);
  }
  const site = jsonLd(pages.get('/')).find((s) => s['@type'] === 'WebSite');
  assert.equal(site.name, 'Wescley Júnior');
  assert.equal(site.url, `${SITE}/`);
});

test('a lista de projetos do schema tem itens', () => {
  for (const route of ['/projetos', '/en/projects']) {
    const list = jsonLd(pages.get(route)).find((s) => s['@type'] === 'CollectionPage').mainEntity;
    assert.ok(list.itemListElement?.length >= 6, route);
    list.itemListElement.forEach((item, i) => {
      assert.equal(item.position, i + 1);
      assert.ok(item.url.startsWith('https://') && item.name, route);
    });
  }
});

test('a foto do perfil está no sitemap das páginas em que aparece', () => {
  const photo = `${SITE}/wescley-junior-goncalves-navarro.jpg`;
  for (const pair of pairs.filter((p) => ['/', '/sobre'].includes(p.pt))) {
    assert.deepEqual(pair.images, [photo]);
    for (const route of [pair.pt, pair.en]) assert.match(pages.get(route), /<img[^>]+wescley-junior-goncalves-navarro\.jpg/);
  }
});

test('o lastmod acompanha o conteúdo (se falhar, rode: npm run lastmod)', async () => {
  const { contentHash } = await import('../lastmod.mjs');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content-dates.json'), 'utf-8'));
  for (const pair of pairs) {
    assert.equal(manifest[pair.pt]?.hash, contentHash(pages.get(pair.pt), pages.get(pair.en)), pair.pt);
    assert.equal(pair.lastmod, manifest[pair.pt].lastmod, pair.pt);
    assert.match(pair.lastmod, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.deepEqual(Object.keys(manifest).sort(), pairs.map((p) => p.pt).sort());
});

test('llms.txt lista as páginas de cada projeto', () => {
  const llms = read('llms-base.txt');
  for (const route of routes.filter((r) => /projetos\/|projects\//.test(r))) assert.ok(llms.includes(`${SITE}${route})`), route);
});

test('o artigo tem um só BlogPosting: o JSON-LD vem do servidor, não do componente', () => {
  const source = fs.readFileSync(path.join(root, 'src/pages/BlogPostPage.tsx'), 'utf-8');
  assert.doesNotMatch(source, /application\/ld\+json/);
});

test('cada estudo de caso tem páginas completas nos dois idiomas', () => {
  const dir = path.join(root, 'src/data/case-studies');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.ts')) : [];
  for (const file of files) {
    const slug = file.slice(0, -3);
    for (const route of [`/projetos/${slug}`, `/en/projects/${slug}`]) {
      const html = pages.get(route);
      assert.ok(html, `${file}: o slug precisa ser igual ao nome do arquivo`);
      const code = jsonLd(html).find((s) => s['@type'] === 'SoftwareSourceCode');
      assert.equal(code.url, `${SITE}${route}`);
      assert.match(code.codeRepository, /^https:\/\/github\.com\/wescleyj\//);
      const trail = jsonLd(html).find((s) => s['@type'] === 'BreadcrumbList').itemListElement;
      assert.equal(trail.length, 3);
      assert.ok(html.match(/<h2[\s>]/g).length >= 3, `seções ${route}`);
      const list = pages.get(route.startsWith('/en') ? '/en/projects' : '/projetos');
      assert.ok(list.includes(`href="${route}"`), `sem link na lista: ${route}`);
    }
  }
});

test('"Outros projetos" segue a mesma ordem da lista de projetos', () => {
  const order = [...pages.get('/projetos').matchAll(/href="(\/projetos\/[^"]+)"/g)].map((m) => m[1]);
  const current = '/projetos/lumiere';
  const nav = pages.get(current).split('id="other-projects"')[1].split('</nav>')[0];
  const others = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(others, [...new Set(order)].filter((route) => route !== current));
});
