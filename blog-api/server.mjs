import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3001);
const DATA_FILE = process.env.DATA_FILE || '/data/posts.json';
const UPLOADS_DIR = path.join(path.dirname(DATA_FILE), 'uploads');
const STUDIO_HASH = (process.env.STUDIO_HASH || '').trim().toLowerCase();
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'e7b4c9a2f1d8406e9b3a7c5d2e8f1a4b';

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
