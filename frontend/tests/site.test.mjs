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
const decode = (text) =>
  text.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
/** O texto que o visitante lê no <body>. */
const visibleText = (html) =>
  decode(
    html
      .match(/<body[\s\S]*<\/body>/)[0]
      .split(/<\/script>/i)
      .map((part) => part.split(/<script/i)[0])
      .join(' ')
      .replaceAll('<!-- -->', '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .toLowerCase();

const pairs = JSON.parse(read('routes.json'));
const routes = pairs.flatMap((p) => [p.pt, p.en]);
const pages = new Map(routes.map((r) => [r, read(pageFile(r))]));

test('as dez rotas originais continuam existindo', () => {
  for (const r of ['/', '/sobre', '/projetos', '/blog', '/contato', '/en', '/en/about', '/en/projects', '/en/blog', '/en/contact']) {
    assert.ok(pages.has(r), r);
  }
});

// REGRA = exigência com fonte oficial (o teste falha). SUGESTÃO = só avisa.
test('regra: título e descrição existem e não se repetem', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [route, html] of pages) {
    const title = meta(html, /<title>(.*?)<\/title>/);
    const description = meta(html, /<meta name="description" content="([^"]*)"/);
    assert.ok(title?.trim(), `title ${route}`);
    assert.ok(description?.trim(), `description ${route}`);
    titles.add(title);
    descriptions.add(description);
  }
  assert.equal(titles.size, pages.size);
  assert.equal(descriptions.size, pages.size);
});

test('sugestão: um h1 por página, título até 60 e descrição até 160 caracteres', (t) => {
  for (const [route, html] of pages) {
    const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
    const title = decode(meta(html, /<title>(.*?)<\/title>/));
    const description = decode(meta(html, /<meta name="description" content="([^"]*)"/));
    if (h1 !== 1) t.diagnostic(`aviso: ${route} tem ${h1} h1`);
    if (title.length > 60) t.diagnostic(`aviso: título de ${route} tem ${title.length} caracteres`);
    if (description.length > 160) t.diagnostic(`aviso: descrição de ${route} tem ${description.length} caracteres`);
  }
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
  // Os artigos ficam na blog-api: aqui só valem os declarados nos estudos de caso.
  const articles = pairs.flatMap((p) => p.project?.articles ?? []).flatMap((a) => [`/blog/${a.pt}`, `/en/blog/${a.en}`]);
  const known = new Set([...routes, ...articles, '/rss.xml', '/en/rss.xml', '/llms.txt', '/lattes']);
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
    for (const [route, lastmod] of [[pair.pt, pair.lastmod], [pair.en, pair.lastmodEn]]) {
      assert.equal(manifest[route]?.hash, contentHash(pages.get(route)), route);
      assert.equal(lastmod, manifest[route].lastmod, route);
      assert.match(lastmod, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
  assert.deepEqual(Object.keys(manifest).sort(), [...routes].sort());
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

test('projeto com artigo mostra o link no próprio idioma', () => {
  const linked = pairs.filter((p) => p.project);
  assert.ok(linked.length > 0);
  for (const { pt, en, project } of linked) {
    for (const article of project.articles) {
      assert.match(pages.get(pt), new RegExp(`<a href="/blog/${article.pt}"[^>]*>[^<]{10,}</a>`), pt);
      assert.match(pages.get(en), new RegExp(`<a href="/en/blog/${article.en}"[^>]*>[^<]{10,}</a>`), en);
    }
  }
});

test('coautor tem o mesmo nome em todos os projetos', () => {
  const names = new Set();
  for (const route of routes.filter((r) => /^\/(projetos|en\/projects)\//.test(r))) {
    const code = jsonLd(pages.get(route)).find((s) => s['@type'] === 'SoftwareSourceCode');
    for (const { name } of code.author) names.add(name);
  }
  for (const name of names) {
    for (const other of names) assert.ok(name === other || !other.startsWith(`${name} `), `"${name}" e "${other}"`);
  }
});

test('"Outros projetos" segue a mesma ordem da lista de projetos', () => {
  const order = [...pages.get('/projetos').matchAll(/href="(\/projetos\/[^"]+)"/g)].map((m) => m[1]);
  const current = '/projetos/lumiere';
  const nav = pages.get(current).split('id="other-projects"')[1].split('</nav>')[0];
  const others = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(others, [...new Set(order)].filter((route) => route !== current));
});

test('regra: dado estruturado só cita o que está visível na página', () => {
  for (const [route, html] of pages) {
    const text = visibleText(html);
    for (const schema of jsonLd(html)) {
      const school = schema.mainEntity?.alumniOf;
      if (school) assert.ok(school.name, `${route}: alumniOf sem nome`);
      const terms = [...(school ? [school.name, ...school.alternateName] : []), ...(schema.mainEntity?.knowsAbout ?? []), ...(schema.programmingLanguage ?? [])];
      for (const term of terms) assert.ok(text.includes(term.toLowerCase()), `${route}: "${term}" não aparece na página`);
    }
  }
});

test('proibido: meta keywords, FAQPage, SearchAction, priority e changefreq', () => {
  for (const [route, html] of pages) {
    assert.doesNotMatch(html, /<meta name="keywords"/, route);
    assert.doesNotMatch(html, /"(FAQPage|SearchAction)"/, route);
  }
  for (const pair of pairs) {
    assert.ok(!('priority' in pair) && !('changefreq' in pair), pair.pt);
  }
});

test('regra: imagens são <img> com alt e dimensões, e a foto principal não é lazy', () => {
  for (const [route, html] of pages) {
    for (const [img] of html.matchAll(/<img [^>]*>/g)) {
      assert.match(img, / alt="[^"]+"/, `${route}: ${img}`);
      assert.match(img, / width="\d+"[^>]* height="\d+"/, `${route}: ${img}`);
    }
    const hero = html.match(/<img [^>]*wescley-junior[^>]*>/)?.[0];
    if (hero) {
      assert.doesNotMatch(hero, /loading="lazy"/, route);
      assert.match(hero, /fetchpriority="high"/i, route);
    }
  }
});

test('regra: toda página recebe link interno e está a até 3 cliques da inicial', () => {
  for (const home of ['/', '/en']) {
    const depth = new Map([[home, 0]]);
    for (const [route, level] of depth) {
      for (const [, href] of pages.get(route)?.matchAll(/<a [^>]*href="(\/[^"#?]*)"/g) ?? []) {
        if (!depth.has(href)) depth.set(href, level + 1);
      }
    }
    for (const pair of pairs) {
      const route = home === '/' ? pair.pt : pair.en;
      assert.ok(depth.get(route) <= 3, `${route}: ${depth.get(route)}`);
    }
  }
});

test('regra: endereço inexistente tem noindex e título próprio', async () => {
  for (const file of ['404.html', 'spa-fallback.html']) assert.match(read(file), /content="noindex/, file);
  const { documentTitle } = await import('../dist-ssr/entry-server.js');
  assert.equal(documentTitle('/nao-existe'), 'Página não encontrada — Wescley Júnior');
  assert.equal(documentTitle('/en/projects/nao-existe'), 'Page not found — Wescley Júnior');
  assert.equal(documentTitle('/sobre'), meta(pages.get('/sobre'), /<title>(.*?)<\/title>/));
});

test('cada página anuncia o RSS do seu idioma', () => {
  for (const { pt, en } of pairs) {
    assert.match(pages.get(pt), /application\/rss\+xml"[^>]*href="https:\/\/wescley\.dev\/rss\.xml"/, pt);
    assert.match(pages.get(en), /application\/rss\+xml"[^>]*href="https:\/\/wescley\.dev\/en\/rss\.xml"/, en);
  }
});

test('regra: robots.txt libera a busca do ChatGPT e não tem grupo que solte as áreas privadas', () => {
  const groups = [];
  let open = false;
  for (const line of read('robots.txt').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean)) {
    const [, key, value] = line.match(/^([\w-]+):\s*(.*)$/) ?? [];
    if (key.toLowerCase() === 'user-agent') {
      if (!open) groups.push({ agents: [], disallow: [] });
      groups.at(-1).agents.push(value);
      open = true;
    } else if (key.toLowerCase() !== 'sitemap') {
      open = false;
      if (key.toLowerCase() === 'disallow' && value) groups.at(-1).disallow.push(value);
    }
  }
  const general = groups.find((g) => g.agents.includes('*')).disallow;
  for (const group of groups) {
    assert.ok(!group.agents.includes('GoogleExtended'), 'token correto: Google-Extended');
    if (group.disallow.includes('/')) {
      assert.ok(!group.agents.includes('OAI-SearchBot') && !group.agents.includes('*'));
      continue;
    }
    for (const rule of general) assert.ok(group.disallow.includes(rule), `${group.agents}: falta ${rule}`);
  }
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/wescley\.dev\/sitemap\.xml$/m);
});

// A JetBrains Mono junta "</>" num glifo só (ligadura), e o logo fica torto.
test('o logo não usa ligaduras', () => {
  const css = fs.readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf-8');
  assert.match(css.match(/^\.brand-mark \{[^}]*\}/m)[0], /font-variant-ligatures:\s*none/);
});

const source = (file) => fs.readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf-8');

// Comando de voz: quem diz o que vê ("A+") precisa acionar o botão.
test('o nome acessível dos botões começa pelo texto visível', () => {
  for (const [route, html] of pages) {
    for (const [, attrs, text] of html.matchAll(/<button([^>]*class="a11y-btn[^"]*"[^>]*)>([\s\S]*?)<\/button>/g)) {
      const label = attrs.match(/aria-label="([^"]*)"/)?.[1];
      const shown = text.replaceAll('<!-- -->', '');
      if (label) assert.ok(label.startsWith(shown), `${route}: "${label}" não começa por "${shown}"`);
    }
  }
});

test('o Studio confirma antes de apagar e guarda o rascunho', () => {
  const studio = source('pages/BlogStudioPage.tsx');
  assert.match(studio.match(/function handleDeletePost[\s\S]*?deletePostApi/)[0], /window\.confirm/);
  assert.match(studio, /localStorage\.setItem\(DRAFT_KEY/);
});

test('botões e idiomas têm alvo de toque de 24px', () => {
  assert.match(source('styles/global.css'), /\.a11y-btn,\s*\.lang-switcher a,[^{]*\{[^}]*min-height: 24px/);
});

// S4: deixa o Google mostrar a imagem grande (Discover e resultados).
test('páginas indexáveis permitem prévia grande de imagem', () => {
  for (const { pt, en } of pairs) {
    for (const route of [pt, en]) {
      assert.match(pages.get(route), /<meta name="robots" content="index, follow, max-image-preview:large"/, route);
    }
  }
});

test('página 404 leva para a home, os projetos e o blog', () => {
  for (const href of ['/', '/projetos', '/blog']) assert.ok(read('404.html').includes(`<a href="${href}" class="btn`), href);
});

test('servidor e navegador dividem a lista do blog no mesmo tamanho de página', () => {
  const size = (file) => fs.readFileSync(path.join(root, file), 'utf-8').match(/POSTS_PER_PAGE = (\d+)/)[1];
  assert.equal(size('src/data/posts.ts'), size('../blog-api/server.mjs'));
});
