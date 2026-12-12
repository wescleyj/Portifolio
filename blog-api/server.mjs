import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3001);
const DATA_FILE = process.env.DATA_FILE || '/data/posts.json';
const UPLOADS_DIR = path.join(path.dirname(DATA_FILE), 'uploads');
const STUDIO_HASH = (process.env.STUDIO_HASH || '').trim().toLowerCase();
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '82e67b1f7f804861a9f667f8afd6a583';
const SITE_URL = 'https://wescley.dev';
const FRONTEND_TEMPLATE_URL =
  process.env.FRONTEND_TEMPLATE_URL || 'http://portifolio/blog-template.html';
const TEMPLATE_FILE = process.env.TEMPLATE_FILE || '';
const TEMPLATE_CACHE_TTL_MS = 60_000;

let cachedTemplate = null;

function notifyIndexNow(urlList) {
  if (!INDEXNOW_KEY || !Array.isArray(urlList) || urlList.length === 0) return;
  fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'wescley.dev',
      key: INDEXNOW_KEY,
      keyLocation: `https://wescley.dev/${INDEXNOW_KEY}.txt`,
      urlList,
    }),
  })
    .then((res) => console.log(`[indexnow] status=${res.status}`))
    .catch((err) => console.error('[indexnow] error:', err));
}

const MIME_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

const SEED_POSTS = [
  {
    slug: 'arquitetura-seo-de-entidade-e-geo',
    title: 'Como estruturar um portfólio para SEO de Entidade e Motores de IA (GEO)',
    seoTitle: 'SEO de Entidade e GEO em Portfólios — Wescley Júnior',
    description:
      'Notas práticas sobre HTML estático pré-renderizado (SSG), JSON-LD Schema.org, robots.txt permissivo e llms.txt no domínio wescley.dev.',
    datePublished: '2026-12-10',
    readTime: '4 min de leitura',
    tags: ['SEO Técnico', 'GEO', 'Schema.org', 'React SSG'],
    excerpt:
      'Rastreadores de IA como OAI-SearchBot, PerplexityBot e ClaudeBot leem primariamente o HTML bruto entregue na primeira resposta HTTP. Veja como estruturar uma Entity Home sólida.',
    sections: [
      {
        heading: 'Por que SPAs puras falham em GEO e SEO de Entidade',
        paragraphs: [
          'Aplicações React tradicionais entregam um HTML quase vazio (<div id="root"></div>) e dependem da execução de JavaScript no navegador para montar o conteúdo. Embora o Googlebot execute JS em uma segunda onda de indexação, diversos rastreadores de IA e indexadores leves leem apenas o HTML bruto da primeira resposta HTTP.',
          'Ao adotar pré-renderização estática (SSG) com StaticRouter no build, cada rota (/ , /sobre, /projetos, /blog) já sai do servidor com o conteúdo semântico completo, metadados Open Graph, canonical e JSON-LD embutidos.',
        ],
      },
      {
        heading: 'Entity Home e Schema.org JSON-LD',
        paragraphs: [
          'O conceito de Entity Home consiste em definir um domínio principal como fonte canônica de verdade sobre uma pessoa ou organização. No wescley.dev, utilizamos ProfilePage + Person interligando formação acadêmica (alumniOf), atuação profissional (worksFor), liderança (memberOf) e perfis verificados (sameAs).',
        ],
        code: `{
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "mainEntity": {
    "@type": "Person",
    "@id": "https://wescley.dev/#person",
    "name": "Wescley Júnior Gonçalves Navarro"
  }
}`,
      },
      {
        heading: 'llms.txt e robots.txt permissivo',
        paragraphs: [
          'Além do sitemap.xml tradicional, manter um arquivo /llms.txt na raiz do domínio oferece um resumo estruturado em Markdown para modelos de linguagem, apontando diretamente para as páginas mais relevantes do portfólio.',
        ],
      },
    ],
  },
];

function ensureDataFile() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_POSTS, null, 2), 'utf-8');
  }
}

function readPosts() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.sort((a, b) =>
        String(b.datePublished || '').localeCompare(String(a.datePublished || '')),
      );
    }
  } catch {
    // fallback to seed
  }
  return [...SEED_POSTS];
}

function writePosts(posts) {
  ensureDataFile();
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(posts, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function isAuthorized(req) {
  if (!STUDIO_HASH) return false;
  const header = req.headers['x-studio-hash'];
  const provided = (Array.isArray(header) ? header[0] : header || '').trim().toLowerCase();
  if (!provided || provided.length !== STUDIO_HASH.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(STUDIO_HASH));
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function getHtmlTemplate() {
  if (TEMPLATE_FILE && fs.existsSync(TEMPLATE_FILE)) {
    return fs.readFileSync(TEMPLATE_FILE, 'utf-8');
  }

  const now = Date.now();
  if (cachedTemplate && now - cachedTemplate.fetchedAt < TEMPLATE_CACHE_TTL_MS) {
    return cachedTemplate.html;
  }

  try {
    const res = await fetch(FRONTEND_TEMPLATE_URL);
    if (!res.ok) {
      throw new Error(`Failed to fetch blog template: HTTP ${res.status}`);
    }
    const html = await res.text();
    cachedTemplate = { html, fetchedAt: now };
    return html;
  } catch (err) {
    if (cachedTemplate) {
      console.warn('[blog-api] reusing stale blog template after fetch error:', err);
      return cachedTemplate.html;
    }
    throw err;
  }
}

function resolveOgImage(post) {
  const sections = Array.isArray(post?.sections) ? post.sections : [];
  const firstImage = sections.find((s) => typeof s?.image?.url === 'string' && s.image.url.trim())?.image?.url?.trim();
  if (!firstImage) return `${SITE_URL}/og-image.png`;
  if (firstImage.startsWith('http://') || firstImage.startsWith('https://')) return firstImage;
  return `${SITE_URL}${firstImage.startsWith('/') ? '' : '/'}${firstImage}`;
}

function truncateSeoText(text, maxLength) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLength) return clean;
  const slice = clean.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLength * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${base.replace(/[.,;:!?-]+$/, '')}…`;
}

function buildBlogPostHeadTags(post) {
  const canonicalUrl = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`;
  const rawSeoTitle = String(post.seoTitle || post.seo_title || '').trim();
  const titleSuffix = ' — Wescley Júnior';
  const fullTitle = `${post.title}${titleSuffix}`;
  const title = rawSeoTitle
    ? rawSeoTitle
    : fullTitle.length <= 60
      ? fullTitle
      : `${truncateSeoText(post.title, 60 - titleSuffix.length)}${titleSuffix}`;
  const rawSeoDescription = String(post.seoDescription || post.seo_description || '').trim();
  const description =
    rawSeoDescription || truncateSeoText(post.description || post.excerpt || '', 155);
  const tags = Array.isArray(post.tags) ? post.tags.filter((t) => typeof t === 'string' && t.trim()) : [];
  const keywords = [...tags, 'Wescley Júnior', 'blog técnico', 'engenharia de software'].join(', ');
  const ogImage = resolveOgImage(post);
  const ogImageAlt = `${post.title} — Wescley Júnior`;
  const datePublished = String(post.datePublished || '');
  const dateModified = String(post.dateModified || post.datePublished || '');

  const headTags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="keywords" content="${escapeHtml(keywords)}" />`,
    `<meta name="author" content="Wescley Júnior Gonçalves Navarro" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />`,
    `<meta property="og:site_name" content="Wescley Júnior" />`,
    ...(datePublished
      ? [`<meta property="article:published_time" content="${escapeHtml(datePublished)}" />`]
      : []),
    ...(dateModified
      ? [`<meta property="article:modified_time" content="${escapeHtml(dateModified)}" />`]
      : []),
    `<meta property="article:author" content="Wescley Júnior Gonçalves Navarro" />`,
    ...tags.map((tag) => `<meta property="article:tag" content="${escapeHtml(tag)}" />`),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" />`,
  ];

  const jsonLdObj = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    url: canonicalUrl,
    datePublished,
    dateModified,
    author: {
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: 'Wescley Júnior Gonçalves Navarro',
      url: SITE_URL,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };

  const jsonLd = JSON.stringify(jsonLdObj).replace(/<\//g, '<\\/');
  headTags.push(`<script type="application/ld+json">${jsonLd}</script>`);

  return headTags.join('\n    ');
}

function buildBlogPostBodyHtml(post) {
  const tags = Array.isArray(post?.tags)
    ? post.tags.filter((t) => typeof t === 'string' && t.trim())
    : [];
  const sections = Array.isArray(post?.sections) ? post.sections : [];
  const datePublished = String(post?.datePublished || '');
  const readTime = String(post?.readTime || '');
  const lead = String(post?.description || post?.excerpt || '');

  const metaParts = [
    '<span>Por Wescley Júnior Gonçalves Navarro</span>',
    ...(datePublished
      ? [`<span>·</span><time datetime="${escapeHtml(datePublished)}">${escapeHtml(datePublished)}</time>`]
      : []),
    ...(readTime ? [`<span>·</span><span>${escapeHtml(readTime)}</span>`] : []),
  ].join('');

  const tagsHtml =
    tags.length > 0
      ? `<div class="tag-list">${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>`
      : '';

  const sectionsHtml = sections
    .map((section) => {
      const headingHtml = section?.heading ? `<h2>${escapeHtml(section.heading)}</h2>` : '';
      const imageHtml =
        typeof section?.image?.url === 'string' && section.image.url.trim()
          ? `<figure><img src="${escapeHtml(section.image.url.trim())}" alt="${escapeHtml(section.image.alt || '')}" loading="lazy" /></figure>`
          : '';
      const paragraphsHtml = Array.isArray(section?.paragraphs)
        ? section.paragraphs
            .filter((p) => typeof p === 'string' && p.trim())
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join('')
        : '';
      const codeHtml =
        typeof section?.code === 'string' && section.code.trim()
          ? `<pre><code>${escapeHtml(section.code)}</code></pre>`
          : '';
      return `<section>${headingHtml}${imageHtml}${paragraphsHtml}${codeHtml}</section>`;
    })
    .join('');

  return [
    `<article data-ssr-fallback="true" class="page-blog-post">`,
    `<nav class="back-nav" aria-label="Navegação do artigo"><a href="/blog">← Voltar para todos os artigos</a></nav>`,
    `<header class="page-header">`,
    `<div class="post-meta">${metaParts}</div>`,
    `<h1>${escapeHtml(post.title)}</h1>`,
    lead ? `<p class="lead">${escapeHtml(lead)}</p>` : '',
    tagsHtml,
    `</header>`,
    `<div class="article-content">${sectionsHtml}</div>`,
    `</article>`,
  ].join('');
}

function buildSitemapXml(posts) {
  const staticRoutes = [
    { loc: 'https://wescley.dev/', lastmod: '2026-12-10', changefreq: 'weekly', priority: '1.0' },
    { loc: 'https://wescley.dev/sobre', lastmod: '2026-12-10', changefreq: 'monthly', priority: '0.9' },
    { loc: 'https://wescley.dev/projetos', lastmod: '2026-12-10', changefreq: 'weekly', priority: '0.9' },
    { loc: 'https://wescley.dev/blog', lastmod: '2026-12-10', changefreq: 'weekly', priority: '0.8' },
    { loc: 'https://wescley.dev/contato', lastmod: '2026-12-10', changefreq: 'monthly', priority: '0.8' },
  ];

  const postRoutes = posts.map((post) => ({
    loc: `https://wescley.dev/blog/${encodeURIComponent(post.slug)}`,
    lastmod: String(post.dateModified || post.datePublished || '2026-12-10'),
    changefreq: 'monthly',
    priority: '0.7',
  }));

  const urls = [...staticRoutes, ...postRoutes]
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function buildRssXml(posts) {
  const items = posts
    .map((post) => {
      const link = `https://wescley.dev/blog/${encodeURIComponent(post.slug)}`;
      const pubDate = new Date(`${post.datePublished || '2026-12-10'}T12:00:00Z`).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(post.description || post.excerpt || '')}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Blog Técnico — Wescley Júnior</title>
    <link>https://wescley.dev/blog</link>
    <description>Artigos técnicos sobre Engenharia de Computação, Python, Java, C e arquitetura de software.</description>
    <language>pt-BR</language>
${items}
  </channel>
</rss>
`;
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  const pathname = reqUrl.pathname;

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/sitemap.xml') {
    const xml = buildSitemapXml(readPosts());
    res.writeHead(200, {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    });
    return res.end(req.method === 'HEAD' ? undefined : xml);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/rss.xml') {
    const rss = buildRssXml(readPosts());
    res.writeHead(200, {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    });
    return res.end(req.method === 'HEAD' ? undefined : rss);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname.startsWith('/blog/')) {
    let slug = '';
    try {
      slug = decodeURIComponent(pathname.slice('/blog/'.length).replace(/\/+$/, ''));
    } catch {
      slug = '';
    }
    if (!slug) {
      return sendJson(res, 404, { error: 'Not found' });
    }

    try {
      const template = await getHtmlTemplate();
      const post = readPosts().find((p) => p.slug === slug);

      if (post) {
        const html = template
          .replace('<!--app-head-->', buildBlogPostHeadTags(post))
          .replace('<!--app-html-->', buildBlogPostBodyHtml(post));
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        });
        return res.end(req.method === 'HEAD' ? undefined : html);
      }

      const notFoundHead = [
        '<title>Artigo não encontrado — Wescley Júnior</title>',
        '<meta name="robots" content="noindex, follow" />',
      ].join('\n    ');
      const notFoundBody =
        '<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">Erro 404 · Artigo não encontrado</p><h1>Artigo não encontrado</h1><p class="lead">O artigo solicitado não existe ou foi movido.</p><div class="hero-actions"><a href="/blog" class="btn btn-primary">Voltar para o blog</a><a href="/" class="btn btn-secondary">Página inicial</a></div></section></div></main>';
      const html = template
        .replace('<!--app-head-->', notFoundHead)
        .replace('<!--app-html-->', notFoundBody);
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      return res.end(req.method === 'HEAD' ? undefined : html);
    } catch (err) {
      console.error('[blog-api] error rendering blog post HTML:', err);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Internal Server Error');
    }
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname === '/api/auth/verify') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    }
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'GET' && pathname.startsWith('/api/uploads/')) {
    const filename = decodeURIComponent(pathname.slice('/api/uploads/'.length));
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return sendJson(res, 400, { error: 'Invalid filename' });
    }
    const filePath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(filePath)) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    const ext = path.extname(filename).slice(1).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    return fs.createReadStream(filePath).pipe(res);
  }

  if (req.method === 'POST' && pathname === '/api/uploads') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const body = await readJsonBody(req);
      const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return sendJson(res, 400, { error: 'Formato de imagem inválido (use PNG, JPG, WEBP ou GIF).' });
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return sendJson(res, 400, { error: 'Imagem excede 5 MB.' });
      }
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      return sendJson(res, 200, { url: `/api/uploads/${filename}` });
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
  }

  if (req.method === 'GET' && pathname === '/api/posts') {
    return sendJson(res, 200, readPosts());
  }

  if (req.method === 'GET' && pathname.startsWith('/api/posts/')) {
    const slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
    const post = readPosts().find((p) => p.slug === slug);
    if (!post) return sendJson(res, 404, { error: 'Not found' });
    return sendJson(res, 200, post);
  }

  if (req.method === 'POST' && pathname === '/api/posts') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const post = await readJsonBody(req);
      if (!post || typeof post.slug !== 'string' || !post.slug.trim() || typeof post.title !== 'string') {
        return sendJson(res, 400, { error: 'Invalid post payload' });
      }
      const posts = readPosts().filter((p) => p.slug !== post.slug);
      posts.unshift(post);
      writePosts(posts);
      notifyIndexNow([
        'https://wescley.dev/blog',
        `https://wescley.dev/blog/${encodeURIComponent(post.slug)}`,
      ]);
      return sendJson(res, 200, post);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/posts/')) {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
    const posts = readPosts();
    const next = posts.filter((p) => p.slug !== slug);
    writePosts(next);
    notifyIndexNow([
      'https://wescley.dev/blog',
      `https://wescley.dev/blog/${encodeURIComponent(slug)}`,
    ]);
    return sendJson(res, 200, { ok: true, removed: posts.length - next.length });
  }

  return sendJson(res, 404, { error: 'Not found' });
});

ensureDataFile();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[blog-api] listening on :${PORT}`);
});
