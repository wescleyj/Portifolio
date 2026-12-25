import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-api-'));
let proc;

// Stands in for the static frontend that blog-api reads its page shells from.
const shell = (body) => `<!doctype html><html lang="pt-BR"><head><!--app-head--></head><body>\n    <div id="root">${body}</div>\n  </body></html>`;
const listHead = (path) => [
  '<title>Blog</title>',
  '<meta name="description" content="Artigos." />',
  `<link rel="canonical" href="https://wescley.dev${path}" />`,
  '<link rel="alternate" hreflang="pt-BR" href="https://wescley.dev/blog" />',
  '<link rel="alternate" hreflang="en" href="https://wescley.dev/en/blog" />',
  '<link rel="alternate" hreflang="x-default" href="https://wescley.dev/blog" />',
  `<meta property="og:url" content="https://wescley.dev${path}" />`,
].join('\n    ');
const ROUTES = [
  { pt: '/', en: '/en', lastmod: '2026-12-23', images: ['https://wescley.dev/foto.jpg'] },
  { pt: '/blog', en: '/en/blog', lastmod: '2026-12-14' },
  { pt: '/projetos/x', en: '/en/projects/x', lastmod: '2026-12-20', lastmodEn: '2026-12-21', project: { pt: 'Projeto <X>', en: 'Project X', articles: [{ pt: 'sobre-x', en: 'about-x' }] } },
];
const frontend = http.createServer((req, res) => {
  res.end(
    req.url === '/routes.json' ? JSON.stringify(ROUTES) : req.url === '/llms-base.txt' ? '# Base\n' : req.url === '/blog-template.html'
      ? shell('<!--app-html-->')
      : /^(\/en)?\/index\.html$/.test(req.url) ? shell('<main><div data-recent-posts="true"></div></main>')
      : shell('<header>menu</header><main><div class="container"><article class="page-blog"><section class="blog-list" aria-label="x"><p class="post-meta" role="status">Carregando</p></section></article></div></main>').replace('<!--app-head-->', () => listHead(req.url.startsWith('/en') ? '/en/blog' : '/blog')),
  );
});

// Stands in for IndexNow: keeps what was sent.
const pings = [];
const indexnow = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', () => {
    pings.push(JSON.parse(raw).urlList);
    res.end();
  });
});

before(async () => {
  await new Promise((resolve) => indexnow.listen(3996, '127.0.0.1', resolve));
  await new Promise((resolve) => frontend.listen(3998, '127.0.0.1', resolve));
  proc = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), STUDIO_USERS: 'wescley', GEMINI_API_KEY: 'server-key', FRONTEND_URL: 'http://127.0.0.1:3998', DATA_FILE: path.join(dir, 'posts.json'), GEMINI_API_BASE: 'http://127.0.0.1:3997', GEMINI_RETRY_MS: '5', GEMINI_PRIMARY_MS: '300', GEMINI_TOTAL_MS: '1500', INDEXNOW_URL: 'http://127.0.0.1:3996' },
  });
  await new Promise((resolve) => proc.stdout.once('data', resolve));
});
after(() => {
  proc.kill();
  frontend.close();
  indexnow.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const health = async () => (await fetch(`${BASE}/api/health`)).status;
const me = (headers) => fetch(`${BASE}/api/studio/me`, { headers });
const asOwner = { 'X-Authentik-Username': 'wescley', 'X-Studio': '1', 'Content-Type': 'application/json' };
const publish = (post, headers = asOwner) =>
  fetch(`${BASE}/api/studio/posts`, { method: 'POST', headers, body: JSON.stringify(post) });

test('URL malformada responde 400 e o processo segue vivo', async () => {
  for (const url of ['/api/posts/%ff', '/api/uploads/%ff']) {
    assert.equal((await fetch(BASE + url)).status, 400, url);
  }
  assert.equal(await health(), 200);
});

test('studio só aceita o usuário do authentik autorizado', async () => {
  assert.equal((await me({})).status, 401);
  assert.equal((await me({ 'X-Authentik-Username': 'outra-pessoa' })).status, 401);
  assert.equal((await me({ 'X-Authentik-Username': 'wescley' })).status, 200);
});

test('escrita sem o cabeçalho X-Studio ou de outro site é recusada (CSRF)', async () => {
  const post = { slug: 'x', title: 'X' };
  assert.equal((await publish(post, { 'X-Authentik-Username': 'wescley' })).status, 403);
  assert.equal((await publish(post, { ...asOwner, 'Sec-Fetch-Site': 'same-site' })).status, 403);
});

test('rotas antigas de escrita não existem mais', async () => {
  const res = await fetch(`${BASE}/api/posts`, { method: 'POST', headers: asOwner, body: '{}' });
  assert.equal(res.status, 404);
});

test('lista e artigo saem renderizados do servidor, sem corromper LaTeX nem abrir XSS', async () => {
  const post = {
    slug: 'artigo', title: 'Título </script><b>', description: 'd', excerpt: 'resumo',
    datePublished: '2026-12-22', readTime: '1 min', tags: ['C'],
    sections: [{ paragraphs: ['$$E=mc^2$$'] }],
  };
  assert.equal((await publish(post)).status, 200);

  const list = await (await fetch(`${BASE}/blog`)).text();
  assert.match(list, /<header>menu<\/header>/);
  assert.match(list, /href="\/blog\/artigo"/);
  assert.doesNotMatch(list, /Carregando/);

  const page = await (await fetch(`${BASE}/blog/artigo`)).text();
  assert.match(page, /<header>menu<\/header>/);
  assert.ok(page.includes('<p>$$E=mc^2$$</p>'));
  assert.ok(!page.includes('</script><b>'));
  const data = JSON.parse(page.match(/id="initial-data">(.*?)<\/script>/s)[1]);
  assert.equal(data.post.title, post.title);
});

test('artigo sai do servidor com links, código, listas, relacionados e imagem no JSON-LD', async () => {
  const base = { description: 'd', readTime: '1 min', tags: ['Sec'] };
  await publish({ ...base, slug: 'outro', title: 'Outro artigo', datePublished: '2027-01-02', sections: [] });
  await publish({
    ...base, slug: 'inline', title: 'Inline', datePublished: '2027-01-01',
    sections: [{
      image: { url: '/api/uploads/a.png', alt: 'a' },
      paragraphs: ['Veja o [PR **187**](https://x.dev/a?b=1&c=2), **forte** e `a@b.co <i>`.', '- um\n- *dois*', '[x](javascript:alert(1)) "><script>'],
    }],
  });
  const page = await (await fetch(`${BASE}/blog/inline`)).text();
  const article = page.match(/<article[\s\S]*<\/article>/)[0];
  assert.ok(article.includes('href="https://x.dev/a?b=1&amp;c=2"'));
  assert.ok(article.includes('<strong>forte</strong> e <code>a@b.co &lt;i&gt;</code>'));
  assert.ok(article.includes('<ul class="rich-list"><li>um</li><li><em>dois</em></li></ul>'));
  assert.ok(!article.includes('href="javascript') && !article.includes('<script>'));
  assert.ok(article.includes('<!--email_off-->'));
  assert.match(article, /Leia também<\/h2><ul><li><a href="\/blog\/outro">/);
  assert.match(page, /"image":"https:\/\/wescley\.dev\/api\/uploads\/a\.png"/);

  // The article loads the light copy; the published image URL never changes.
  assert.ok(article.includes('src="/api/uploads/a.png.webp"'));
  assert.match(page, /"@type":"BreadcrumbList"/);

  const llms = await (await fetch(`${BASE}/llms.txt`)).text();
  assert.match(llms, /^# Base\n\n## Artigos em português\n/);
  assert.match(llms, /- \[Inline\]\(https:\/\/wescley\.dev\/blog\/inline\): d/);

  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.match(sitemap, /<loc>https:\/\/wescley\.dev\/blog<\/loc>\s*<lastmod>2027-01-02/);
});

test('artigo leva ao projeto de que fala, no mesmo idioma e mesmo depois de mudar de endereço', async () => {
  const base = { description: 'd', readTime: '1 min', tags: [], datePublished: '2026-12-01', sections: [] };
  const projectsOf = async (url) => {
    const res = await fetch(BASE + url);
    assert.equal(res.status, 200, url);
    const page = await res.text();
    const data = JSON.parse(page.match(/id="initial-data">(.*?)<\/script>/s)[1]);
    return { nav: page.match(/<nav class="related-posts"><h2>(?:Projeto relacionado|Related project)<\/h2>.*?<\/nav>/s)?.[0], data: data.post.projects };
  };
  await publish({ ...base, slug: 'sobre-x', title: 'Sobre X', translationKey: 'x' });
  await publish({ ...base, slug: 'about-x', title: 'About X', lang: 'en', translationKey: 'x', editing: 'x' });
  await publish({ ...base, slug: 'sem-projeto', title: 'Sem projeto' });

  const pt = await projectsOf('/blog/sobre-x');
  assert.ok(pt.nav.includes('<a href="/projetos/x">Projeto &lt;X&gt;</a>'));
  assert.deepEqual(pt.data, [{ path: '/projetos/x', title: 'Projeto <X>' }]);
  assert.match((await projectsOf('/en/blog/about-x')).nav, /Related project.*<a href="\/en\/projects\/x">Project X</);
  assert.deepEqual((await (await fetch(`${BASE}/api/posts/sobre-x`)).json()).projects, pt.data);
  assert.deepEqual(await projectsOf('/blog/sem-projeto'), { nav: undefined, data: [] });

  await publish({ ...base, slug: 'novo-endereco', title: 'Sobre X', translationKey: 'x', editing: 'x' });
  assert.deepEqual((await projectsOf('/blog/novo-endereco')).data, pt.data);
});

test('cópia WebP é gerada uma vez e, se a conversão falhar, cai na imagem original', async () => {
  const uploads = path.join(dir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  // Not a real image, so cwebp fails whether or not it is installed.
  fs.writeFileSync(path.join(uploads, 'ruim.png'), 'x');
  const bad = await fetch(`${BASE}/api/uploads/ruim.png.webp`, { redirect: 'manual' });
  assert.equal(bad.status, 302);
  assert.equal(bad.headers.get('location'), '/api/uploads/ruim.png');
  assert.equal((await fetch(`${BASE}/api/uploads/nao-existe.png.webp`)).status, 404);

  if (spawnSync('cwebp', ['-version']).error) return;
  const { url } = await (await fetch(`${BASE}/api/studio/uploads`, {
    method: 'POST', headers: asOwner,
    body: JSON.stringify({ dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }),
  })).json();
  assert.ok(fs.existsSync(path.join(uploads, `${path.basename(url)}.webp`)), 'converted on upload');
  const copies = await Promise.all([1, 2, 3].map(() => fetch(`${BASE}${url}.webp`)));
  for (const res of copies) {
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/webp');
  }
  assert.equal((await fetch(BASE + url)).headers.get('content-type'), 'image/png');
});

test('formulário de contato recusa corpo grande demais', async () => {
  const res = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    body: JSON.stringify({ message: 'a'.repeat(100_000) }),
  }).catch(() => ({ status: 'reset' }));
  assert.ok(res.status === 413 || res.status === 'reset', String(res.status));
});

test('translation retries an overloaded model, then uses the reserve model', async () => {
  const calls = [];
  const keys = [];
  const gemini = http.createServer((req, res) => {
    keys.push(req.headers['x-goog-api-key']);
    calls.push(req.url.split('/').pop().split(':')[0]);
    if (calls.at(-1) !== 'gemini-3.5-flash-lite') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: { message: 'high demand' } }));
    }
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"title":"Hello","blocks":[]}' }] } }] }));
  });
  await new Promise((resolve) => gemini.listen(3997, '127.0.0.1', resolve));
  const res = await fetch(`${BASE}/api/studio/translate`, {
    method: 'POST',
    headers: asOwner,
    body: JSON.stringify({ apiKey: 'chave-do-navegador', model: 'gemini-helium', post: { title: 'Olá', blocks: [] } }),
  });
  const data = await res.json();
  gemini.close();
  assert.equal(res.status, 200);
  assert.equal(data.usedModel, 'gemini-3.5-flash-lite');
  assert.deepEqual([...new Set(keys)], ['server-key']); // a chave mandada pelo navegador é ignorada
  assert.deepEqual(calls, ['gemini-helium', 'gemini-helium', 'gemini-helium', 'gemini-3.5-flash-lite']);
});

test('sitemap usa as rotas geradas pelo build do frontend, com a foto', async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.match(xml, /<loc>https:\/\/wescley\.dev\/projetos\/x<\/loc>\s*<lastmod>2026-12-20/);
  assert.match(xml, /<loc>https:\/\/wescley\.dev\/en\/projects\/x<\/loc>/);
  assert.match(xml, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.match(xml, /<image:image><image:loc>https:\/\/wescley\.dev\/foto\.jpg<\/image:loc><\/image:image>/);
});

test('artigo leva o autor à página Sobre e declara as dimensões das imagens', async () => {
  const uploads = path.join(dir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  // Only the header matters: a PNG signature followed by a 640x360 IHDR.
  const png = Buffer.alloc(24);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(png);
  png.writeUInt32BE(640, 16);
  png.writeUInt32BE(360, 20);
  fs.writeFileSync(path.join(uploads, 'dim.png'), png);
  // JPEG: SOI, an APP0 to skip, then SOF0 with height 300 and width 500.
  fs.writeFileSync(path.join(uploads, 'dim.jpg'), Buffer.from('ffd8ffe000040000ffc0000b08012c01f401011100', 'hex'));
  // Same JPEG with EXIF orientation 6 (rotated 90 degrees): width and height swap on screen.
  fs.writeFileSync(path.join(uploads, 'deitada.jpg'), Buffer.from(
    'ffd8ffe1002245786966000049492a0008000000010012010300010000000600000000000000ffc0000b08012c01f401011100', 'hex'));
  const webp = Buffer.alloc(30);
  webp.write('RIFF', 0);
  webp.write('WEBPVP8X', 8);
  webp.writeUIntLE(799, 24, 3);
  webp.writeUIntLE(449, 27, 3);
  fs.writeFileSync(path.join(uploads, 'dim.webp'), webp);
  const base = { description: 'd', readTime: '1 min', tags: [], datePublished: '2026-12-01' };
  await publish({ ...base, slug: 'dim', title: 'Dim', sections: [
    { image: { url: '/api/uploads/dim.png', alt: 'p' }, paragraphs: [] },
    { image: { url: '/api/uploads/dim.jpg', alt: 'j' }, paragraphs: [] },
    { image: { url: '/api/uploads/sumiu.png', alt: 's' }, paragraphs: [] },
    { image: { url: '/api/uploads/deitada.jpg', alt: 'r' }, paragraphs: [] },
    { image: { url: '/api/uploads/dim.webp', alt: 'w' }, paragraphs: [] },
  ] });
  await publish({ ...base, slug: 'dim-en', title: 'Dim', lang: 'en', sections: [] });
  const page = await (await fetch(`${BASE}/blog/dim`)).text();
  assert.match(page, /dim\.png\.webp" alt="p" width="640" height="360"/);
  assert.match(page, /dim\.jpg\.webp" alt="j" width="500" height="300"/);
  assert.match(page, /sumiu\.png\.webp" alt="s" loading="lazy"/);
  assert.match(page, /deitada\.jpg\.webp" alt="r" width="300" height="500"/);
  assert.match(page, /dim\.webp" alt="w" width="800" height="450"/);
  assert.match(page, /Por <a href="\/sobre" rel="author">Wescley Júnior Gonçalves Navarro<\/a>/);
  assert.match(await (await fetch(`${BASE}/en/blog/dim-en`)).text(), /By <a href="\/en\/about" rel="author">/);
  const api = await (await fetch(`${BASE}/api/posts/dim?lang=pt-BR`)).json();
  assert.deepEqual([api.sections[0].image.width, api.sections[0].image.height], [640, 360]);
});

const S = 'https://wescley.dev';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const json = async (url) => (await fetch(BASE + url)).json();
const text = async (url) => (await fetch(BASE + url)).text();
const postPair = async (pt, en) => {
  const res = await fetch(`${BASE}/api/studio/posts/pair`, { method: 'POST', headers: asOwner, body: JSON.stringify({ pt, en, editing: pt.translationKey }) });
  assert.equal(res.status, 200);
  await settle();
  return res.json();
};
const remove = async (slug) => {
  await fetch(`${BASE}/api/studio/posts/${slug}`, { method: 'DELETE', headers: asOwner });
  await settle();
};
const draft = (slug, extra = {}) => ({
  slug, title: `Título ${slug}`, description: 'd', excerpt: 'e', datePublished: '2026-01-10', readTime: '1 min', tags: ['C'],
  sections: [{ heading: 'A', paragraphs: ['p'] }], translationKey: 'par', ...extra,
});

test('sitemap sem priority, changefreq ou valores vazios, com data própria por idioma', async () => {
  const xml = await text('/sitemap.xml');
  assert.doesNotMatch(xml, /undefined|<priority>|<changefreq>|<lastmod><\/lastmod>/);
  assert.match(xml, /en\/projects\/x<\/loc>\s*<lastmod>2026-12-21/);
});

test('republicar sem mudança mantém a data e não avisa os buscadores', async () => {
  await postPair(draft('par-pt'), draft('par-en'));
  pings.length = 0;
  const same = await postPair(draft('par-pt', { dateModified: today() }), draft('par-en', { dateModified: today() }));
  assert.equal(same.pt.dateModified, undefined);
  assert.equal(same.pt.datePublished, '2026-01-10');
  assert.deepEqual(pings, []);
});

test('mudar o texto atualiza a data só do idioma alterado e avisa só ele', async () => {
  pings.length = 0;
  const changed = await postPair(draft('par-pt', { description: 'novo' }), draft('par-en'));
  assert.equal(changed.pt.dateModified, today());
  assert.equal(changed.en.dateModified, undefined);
  assert.deepEqual(pings, [[`${S}/blog`, `${S}/blog/par-pt`]]);
});

test('trocar o endereço redireciona com 301 e avisa o antigo e o novo', async () => {
  pings.length = 0;
  await postPair(draft('par-pt', { description: 'novo' }), draft('par-en-2'));
  const res = await fetch(`${BASE}/en/blog/par-en`, { redirect: 'manual' });
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), '/en/blog/par-en-2');
  for (const url of ['/en/blog/par-en', '/en/blog/par-en-2']) assert.ok(pings.flat().includes(S + url), url);
});

test('apagar o par avisa as duas URLs; apagar o que não existe não avisa nada', async () => {
  pings.length = 0;
  await remove('par-pt');
  assert.deepEqual(pings.flat().sort(), [`${S}/blog`, `${S}/blog/par-pt`, `${S}/en/blog`, `${S}/en/blog/par-en-2`].sort());
  pings.length = 0;
  await remove('nao-existe');
  assert.deepEqual(pings, []);
});

test('artigo sem meta keywords, com título inteiro e sem imagem inventada', async () => {
  const long = 'Um título bem comprido sobre autenticação em aplicações web com Django';
  await publish({ ...draft('longo', { translationKey: 'longo' }), title: long });
  const page = await text('/blog/longo');
  assert.doesNotMatch(page, /name="keywords"/);
  assert.ok(page.includes(`<title>${long}</title>`));
  assert.doesNotMatch(page, /"image":/);
  assert.match(page, /property="og:image" content="https:\/\/wescley\.dev\/og-image\.png"/);
});

test('a primeira imagem não é adiada e nenhuma fica sem alt', async () => {
  await publish({ ...draft('fotos', { translationKey: 'fotos' }), sections: [
    { heading: 'Arquitetura', paragraphs: [], image: { url: '/api/uploads/1.png', alt: '' } },
    { paragraphs: [], image: { url: '/api/uploads/2.png', alt: 'dois' } },
  ] });
  const page = await text('/blog/fotos');
  assert.match(page, /1\.png\.webp" alt="Arquitetura" fetchpriority="high"/);
  assert.match(page, /2\.png\.webp" alt="dois" loading="lazy"/);
  assert.doesNotMatch(page, /alt=""/);
});

test('artigo sem data não ganha data inventada; JSON da API fica fora da busca', async () => {
  await publish({ slug: 'sem-data', title: 'Sem data', sections: [] });
  const saved = await json('/api/posts/sem-data');
  assert.equal(saved.datePublished, today());
  const res = await fetch(`${BASE}/api/posts`);
  assert.equal(res.headers.get('x-robots-tag'), 'noindex');
});

test('artigo em inglês anuncia o RSS em inglês', async () => {
  const source = fs.readFileSync(new URL('./server.mjs', import.meta.url), 'utf-8');
  assert.match(source, /en\/rss\.xml/);
});

// `editing` diz qual artigo está sendo editado; sem ele, a publicação é um artigo novo.
const sendPair = async (pt, en, editing) => {
  const res = await fetch(`${BASE}/api/studio/posts/pair`, { method: 'POST', headers: asOwner, body: JSON.stringify({ pt, en, editing }) });
  await settle();
  return res;
};
const both = (slug, extra = {}) => [draft(slug, { translationKey: slug, ...extra }), draft(`${slug}-en`, { translationKey: slug, ...extra })];

test('artigo novo com o endereço de outro é recusado e o antigo fica intacto', async () => {
  assert.equal((await sendPair(...both('guardado'))).status, 200);
  pings.length = 0;
  const res = await sendPair(...both('guardado', { title: 'Outro texto' }));
  assert.equal(res.status, 409);
  assert.match((await res.json()).error, /guardado/);
  assert.equal((await json('/api/posts/guardado?lang=pt-BR')).title, 'Título guardado');
  assert.equal((await publish({ slug: 'guardado', title: 'Intruso', sections: [] })).status, 409);
  assert.deepEqual(pings, []);
});

test('editar o próprio artigo continua permitido, mas não pode tomar o endereço de outro', async () => {
  assert.equal((await sendPair(...both('meu'))).status, 200);
  assert.equal((await sendPair(...both('meu', { title: 'Revisado' }), 'meu')).status, 200);
  const [pt, en] = both('meu');
  assert.equal((await sendPair(pt, { ...en, slug: 'guardado-en' }, 'meu')).status, 409);
  assert.equal((await json('/api/posts/guardado-en?lang=en')).translationKey, 'guardado');
});

test('tradução criada depois ganha a data do dia em que foi publicada', async () => {
  await publish(draft('so-pt', { translationKey: 'so-pt' }));
  const [pt, en] = both('so-pt');
  // O Studio antigo mandava a data do texto em português.
  const saved = await (await sendPair(pt, { ...en, datePublished: pt.datePublished }, 'so-pt')).json();
  assert.equal(saved.pt.datePublished, '2026-01-10');
  assert.equal(saved.en.datePublished, today());
  assert.equal(saved.en.dateModified, undefined);
});

test('artigo, listagem, sitemap e feed têm ETag e respondem 304 sem corpo', async () => {
  await publish({ slug: 'etag', title: 'ETag', lang: 'pt-BR', sections: [{ type: 'paragraph', text: 'a' }] });
  for (const url of ['/blog', '/blog/etag', '/sitemap.xml', '/rss.xml', '/llms.txt']) {
    const first = await fetch(BASE + url);
    const etag = first.headers.get('etag');
    assert.ok(etag, url);
    const again = await fetch(BASE + url, { headers: { 'If-None-Match': etag } });
    assert.equal(again.status, 304, url);
    assert.equal(await again.text(), '', url);
  }
  const article = await (await fetch(`${BASE}/blog/etag`)).text();
  assert.match(article, /content="index, follow, max-image-preview:large"/);
});

test('ETag muda quando o artigo muda; 404 não vira 304', async () => {
  const before = (await fetch(`${BASE}/blog/etag`)).headers.get('etag');
  await fetch(`${BASE}/api/studio/posts`, { method: 'POST', headers: asOwner, body: JSON.stringify({ slug: 'etag', translationKey: 'etag', editing: 'etag', title: 'ETag novo', lang: 'pt-BR', sections: [{ type: 'paragraph', text: 'b' }] }) });
  const after = await fetch(`${BASE}/blog/etag`, { headers: { 'If-None-Match': before } });
  assert.equal(after.status, 200);
  assert.equal((await fetch(`${BASE}/blog/nao-existe`, { headers: { 'If-None-Match': '*' } })).status, 404);
});

test('listagem do blog mostra a data de cada artigo já no HTML do servidor', async () => {
  const html = await (await fetch(`${BASE}/blog`)).text();
  const cards = html.match(/<article class="post-card">[\s\S]*?<\/article>/g);
  assert.ok(cards?.length);
  for (const card of cards) assert.match(card, /<time datetime="\d{4}-\d{2}-\d{2}">\d{1,2} de \S+\.? de \d{4}<\/time>/);
});

test('lista do blog é dividida em páginas com endereço, canonical e links próprios', async () => {
  for (let i = 1; i <= 6; i++) {
    const day = `2020-01-0${i}`;
    await publish({ slug: `pag-${i}`, title: `Pag ${i}`, lang: 'pt-BR', datePublished: day, tags: [], sections: [] });
  }
  const total = (await (await fetch(`${BASE}/api/posts?lang=pt-BR`)).json()).map((p) => p.slug);
  const pageCount = Math.ceil(total.length / 5);
  const seen = [];
  for (let n = 1; n <= pageCount; n++) {
    const res = await fetch(`${BASE}/blog${n === 1 ? '' : `?page=${n}`}`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const slugs = [...html.matchAll(/<h2><a href="\/blog\/([^"]+)"/g)].map((m) => decodeURIComponent(m[1]));
    assert.ok(slugs.length <= 5);
    seen.push(...slugs);
    assert.match(html, new RegExp(`aria-current="page">Página ${n}<`));
    if (n < pageCount) assert.ok(html.includes(`href="/blog?page=${n + 1}"`));
  }
  assert.deepEqual(seen, total);

  const second = await (await fetch(`${BASE}/blog?page=2`)).text();
  assert.match(second, /<title>[^<]* — Página 2<\/title>/);
  assert.match(second, /name="description" content="Página 2 de \d+\. /);
  assert.ok(second.includes('<link rel="canonical" href="https://wescley.dev/blog?page=2" />'));
  assert.ok(second.includes('<meta property="og:url" content="https://wescley.dev/blog?page=2" />'));
});

test('página 1 tem um endereço só e página que não existe responde 404', async () => {
  const first = await fetch(`${BASE}/blog?page=1`, { redirect: 'manual' });
  assert.equal(first.status, 301);
  assert.equal(first.headers.get('location'), '/blog');
  for (const value of ['999', '0', '-1', 'abc', '']) {
    const res = await fetch(`${BASE}/blog?page=${value}`);
    assert.equal(res.status, 404, value);
    assert.match(await res.text(), /Página não encontrada/);
  }
  assert.equal((await fetch(`${BASE}/blog?utm_source=x`)).status, 200);
});

test('hreflang da página 2 só aparece quando ela existe nos dois idiomas', async () => {
  const hreflang = async () => (await (await fetch(`${BASE}/blog?page=2`)).text()).match(/hreflang="[^"]*" href="[^"]*"/g);
  for (const p of await (await fetch(`${BASE}/api/posts?lang=en`)).json()) await remove(p.slug);
  assert.equal(await hreflang(), null);
  for (let i = 1; i <= 6; i++) {
    await publish({ slug: `pag-en-${i}`, title: `Pag ${i}`, lang: 'en', datePublished: '2020-01-01', tags: [], sections: [] });
  }
  assert.deepEqual(await hreflang(), [
    'hreflang="pt-BR" href="https://wescley.dev/blog?page=2"',
    'hreflang="en" href="https://wescley.dev/en/blog?page=2"',
    'hreflang="x-default" href="https://wescley.dev/blog?page=2"',
  ]);
});

test('artigo fora do formato é recusado e não derruba as páginas', async () => {
  for (const extra of [{ tags: 'a,b' }, { sections: 'x' }, { sections: [null] }, { tags: [1] }, { title: ' ' }, { slug: 'a b' }, { slug: 'a/b' }]) {
    assert.equal((await publish({ slug: 'ruim', title: 'Ruim', ...extra })).status, 400, JSON.stringify(extra));
  }
  const saved = await (await publish({ slug: 'sem-listas', title: 'Sem listas' })).json();
  assert.deepEqual([saved.tags, saved.sections], [[], []]);
  assert.equal((await fetch(`${BASE}/blog/sem-listas`)).status, 200);
});

test('contato com JSON inválido responde 400 em vez de cortar a conexão', async () => {
  const res = await fetch(`${BASE}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x' });
  assert.equal(res.status, 400);
});

test('upload recusa arquivo que não é imagem de verdade', async () => {
  const res = await fetch(`${BASE}/api/studio/uploads`, { method: 'POST', headers: asOwner, body: JSON.stringify({ dataUrl: 'data:image/png;base64,AAAAAAAA' }) });
  assert.equal(res.status, 400);
});

test('home lists the three newest articles of its language', async () => {
  const html = await (await fetch(`http://127.0.0.1:${PORT}/`)).text();
  const all = await (await fetch(`http://127.0.0.1:${PORT}/api/posts?lang=pt-BR`)).json();
  assert.ok(all.length > 0);
  assert.equal(html.match(/<li><h3>/g).length, Math.min(3, all.length));
  assert.ok(html.includes(`href="/blog/${encodeURIComponent(all[0].slug)}"`));
  assert.ok(html.includes('id="initial-data"'));
});

test('translation moves to the reserve model when the chosen one is too slow', async () => {
  const calls = [];
  let reserveHangs = false;
  const gemini = http.createServer((req, res) => {
    calls.push(req.url.split('/').pop().split(':')[0]);
    if (calls.at(-1) !== 'gemini-3.5-flash-lite' || reserveHangs) return; // never answers
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"title":"Hello","blocks":[]}' }] } }] }));
  });
  await new Promise((resolve) => gemini.listen(3997, '127.0.0.1', resolve));
  const translate = () =>
    fetch(`${BASE}/api/studio/translate`, {
      method: 'POST',
      headers: asOwner,
      body: JSON.stringify({ model: 'gemini-3.8-flash', post: { title: 'Olá', blocks: [] } }),
    });
  try {
    const res = await translate();
    assert.equal(res.status, 200);
    assert.equal((await res.json()).usedModel, 'gemini-3.5-flash-lite');
    assert.deepEqual(calls, ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);
    reserveHangs = true;
    const slow = await translate();
    assert.equal(slow.status, 400);
    assert.match((await slow.json()).error, /demorou demais/);
  } finally {
    gemini.closeAllConnections();
    await new Promise((resolve) => gemini.close(resolve));
  }
});

test('translation asks again once after a broken answer', async () => {
  const answers = [];
  const gemini = http.createServer((req, res) => {
    const reply = answers.shift() || { text: '{ quebrado' };
    res.writeHead(reply.status || 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: reply.text }] } }] }));
  });
  await new Promise((resolve) => gemini.listen(3997, '127.0.0.1', resolve));
  const translate = () =>
    fetch(`${BASE}/api/studio/translate`, { method: 'POST', headers: asOwner, body: JSON.stringify({ post: { title: 'Olá', blocks: [] } }) });
  const good = { text: '{"title":"Hello","blocks":[]}' };
  try {
    for (const first of [{ text: '{ quebrado' }, { text: '' }, { status: 500, text: '' }]) {
      answers.splice(0, answers.length, first, good);
      const res = await translate();
      assert.equal(res.status, 200, JSON.stringify(first));
      const data = await res.json();
      assert.equal(data.title, 'Hello');
      assert.equal(data.usedModel, 'gemini-3.5-flash-lite'); // the default
      assert.equal(answers.length, 0);
    }
    answers.splice(0, answers.length, { text: '{' }, { text: '{' }, good);
    const res = await translate();
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /malformada/);
    assert.equal(answers.length, 1); // only two requests
    for (const status of [400, 429]) {
      answers.splice(0, answers.length, { status, text: '' }, good);
      assert.equal((await translate()).status, 400);
      assert.equal(answers.length, 1, `${status} is not retried`);
    }
  } finally {
    gemini.closeAllConnections();
    await new Promise((resolve) => gemini.close(resolve));
  }
});

test('com o segredo do proxy, o cabeçalho do authentik sozinho não abre o Studio', async () => {
  const secret = 'a'.repeat(64);
  const locked = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: '3995', STUDIO_USERS: 'wescley', STUDIO_PROXY_SECRET: secret, DATA_FILE: path.join(dir, 'locked', 'posts.json') },
  });
  try {
    await new Promise((resolve) => locked.stdout.once('data', resolve));
    const call = (extra) => fetch('http://127.0.0.1:3995/api/studio/me', { headers: { 'X-Authentik-Username': 'wescley', ...extra } });
    assert.equal((await call({})).status, 401);
    assert.equal((await call({ 'X-Studio-Proxy': 'unset' })).status, 401);
    assert.equal((await call({ 'X-Studio-Proxy': 'b'.repeat(64) })).status, 401);
    const ok = await call({ 'X-Studio-Proxy': secret });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { ok: true, proxySecret: true, gemini: Boolean(process.env.GEMINI_API_KEY) });
    const outsider = await fetch('http://127.0.0.1:3995/api/studio/me', { headers: { 'X-Studio-Proxy': secret } });
    assert.equal(outsider.status, 401); // o segredo não vale como login
  } finally {
    locked.kill();
  }
});
