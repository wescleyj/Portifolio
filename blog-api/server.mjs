import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3001);
const DATA_FILE = process.env.DATA_FILE || '/data/posts.json';
const CONTACTS_FILE = path.join(path.dirname(DATA_FILE), 'contacts.json');
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'wescleyjnavarro@gmail.com';
const FORMSUBMIT_ID = process.env.FORMSUBMIT_ID || '9a2a87ce4897424a2354206eb1eca498';
const UPLOADS_DIR = path.join(path.dirname(DATA_FILE), 'uploads');
const STUDIO_HASH = (process.env.STUDIO_HASH || '').trim().toLowerCase();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '82e67b1f7f804861a9f667f8afd6a583';
const SITE_URL = 'https://wescley.dev';

const STATIC_ROUTE_PAIRS = [
  { pt: '/', en: '/en', lastmod: '2026-12-14', changefreq: 'weekly', priority: '1.0' },
  { pt: '/sobre', en: '/en/about', lastmod: '2026-12-14', changefreq: 'monthly', priority: '0.9' },
  { pt: '/projetos', en: '/en/projects', lastmod: '2026-12-14', changefreq: 'weekly', priority: '0.9' },
  { pt: '/blog', en: '/en/blog', lastmod: '2026-12-14', changefreq: 'weekly', priority: '0.8' },
  { pt: '/contato', en: '/en/contact', lastmod: '2026-12-14', changefreq: 'monthly', priority: '0.8' },
];

function normalizeLang(post) {
  return post?.lang === 'en' ? 'en' : 'pt-BR';
}

function findSiblingPost(posts, post) {
  if (!post?.translationKey) return undefined;
  const lang = normalizeLang(post);
  return posts.find(
    (p) => p.translationKey === post.translationKey && normalizeLang(p) !== lang,
  );
}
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
    lang: 'pt-BR',
    translationKey: 'arquitetura-seo-de-entidade-e-geo',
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

const CONTACT_RATE_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_RATE_MAX = 5;
const contactRateLimit = new Map();

function getClientIp(req) {
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function isContactRateLimited(ip) {
  const now = Date.now();
  const recent = (contactRateLimit.get(ip) || []).filter((ts) => now - ts < CONTACT_RATE_WINDOW_MS);
  if (recent.length >= CONTACT_RATE_MAX) {
    contactRateLimit.set(ip, recent);
    return true;
  }
  recent.push(now);
  contactRateLimit.set(ip, recent);
  return false;
}

/** Read persisted contact submissions from disk. */
function readContacts() {
  try {
    if (!fs.existsSync(CONTACTS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Atomically persist contact submissions to disk. */
function writeContacts(list) {
  fs.mkdirSync(path.dirname(CONTACTS_FILE), { recursive: true });
  const tmpFile = `${CONTACTS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(list, null, 2), 'utf-8');
  fs.renameSync(tmpFile, CONTACTS_FILE);
}

function updateContactStatus(id, status, error, countAttempt = false) {
  const list = readContacts();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return;
  const attempts = (list[idx].attempts || 0) + (countAttempt ? 1 : 0);
  list[idx] = error ? { ...list[idx], status, error, attempts } : { ...list[idx], status, attempts };
  writeContacts(list);
}

const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const CONTACT_FROM = process.env.CONTACT_FROM || 'Contato wescley.dev <onboarding@resend.dev>';
const CONTACT_MAX_ATTEMPTS = 20;
const CONTACT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const contactInFlight = new Set();

async function sendViaResend(entry) {
  const esc = (v) => escapeXml(v).replace(/\n/g, '<br>');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: CONTACT_FROM,
      to: [CONTACT_EMAIL],
      reply_to: entry.email,
      subject: entry.subject,
      text: `Nome: ${entry.name}\nE-mail: ${entry.email}\n\n${entry.message}`,
      html: `<p><b>Nome:</b> ${esc(entry.name)}<br><b>E-mail:</b> ${esc(entry.email)}</p><p>${esc(entry.message)}</p>`,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Resend HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`);
  }
}

async function sendViaFormSubmit(entry) {
  const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(FORMSUBMIT_ID || CONTACT_EMAIL)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: SITE_URL,
      Referer: `${SITE_URL}/contato`,
    },
    body: JSON.stringify({
      name: entry.name,
      email: entry.email,
      _subject: entry.subject,
      message: entry.message,
      _captcha: 'false',
      _template: 'table',
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`FormSubmit HTTP ${res.status}`);
}

/** Deliver one contact entry (Resend if configured, FormSubmit as fallback). Never throws. */
async function forwardContactToFormSubmit(entry) {
  if (contactInFlight.has(entry.id)) return;
  contactInFlight.add(entry.id);
  try {
    if (RESEND_API_KEY) await sendViaResend(entry);
    else await sendViaFormSubmit(entry);
    updateContactStatus(entry.id, 'sent');
    console.log(`[contact] id=${entry.id} status=sent`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    updateContactStatus(entry.id, 'failed', msg, true);
    console.error(`[contact] id=${entry.id} status=failed error=${msg}`);
  } finally {
    contactInFlight.delete(entry.id);
  }
}

/** Retry anything not delivered yet; survives restarts because state lives in the data volume. */
function retryPendingContacts() {
  const now = Date.now();
  const pending = readContacts().filter(
    (c) =>
      c.status !== 'sent' &&
      (c.attempts || 0) < CONTACT_MAX_ATTEMPTS &&
      now - Date.parse(c.createdAt) < CONTACT_MAX_AGE_MS,
  );
  (async () => {
    for (const entry of pending) await forwardContactToFormSubmit(entry);
  })();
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

function buildBlogPostHeadTags(post, posts) {
  const lang = normalizeLang(post);
  const isEn = lang === 'en';
  const blogPrefix = isEn ? '/en/blog/' : '/blog/';
  const canonicalUrl = `${SITE_URL}${blogPrefix}${encodeURIComponent(post.slug)}`;
  const sibling = findSiblingPost(posts, post);
  const ptUrl =
    lang === 'pt-BR'
      ? canonicalUrl
      : sibling
        ? `${SITE_URL}/blog/${encodeURIComponent(sibling.slug)}`
        : null;
  const enUrl =
    lang === 'en'
      ? canonicalUrl
      : sibling
        ? `${SITE_URL}/en/blog/${encodeURIComponent(sibling.slug)}`
        : null;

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
  const keywords = [
    ...tags,
    'Wescley Júnior',
    isEn ? 'tech blog' : 'blog técnico',
    isEn ? 'software engineering' : 'engenharia de software',
  ].join(', ');
  const ogImage = resolveOgImage(post);
  const ogImageAlt = `${post.title} — Wescley Júnior`;
  const datePublished = String(post.datePublished || '');
  const dateModified = String(post.dateModified || post.datePublished || '');

  const hreflangTags =
    ptUrl && enUrl
      ? [
          `<link rel="alternate" hreflang="pt-BR" href="${escapeHtml(ptUrl)}" />`,
          `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${escapeHtml(ptUrl)}" />`,
        ]
      : [];

  const headTags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="keywords" content="${escapeHtml(keywords)}" />`,
    `<meta name="author" content="Wescley Júnior Gonçalves Navarro" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    ...hreflangTags,
    `<meta property="og:locale" content="${isEn ? 'en_US' : 'pt_BR'}" />`,
    ...(sibling
      ? [`<meta property="og:locale:alternate" content="${isEn ? 'pt_BR' : 'en_US'}" />`]
      : []),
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
    inLanguage: lang,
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
  const isEn = normalizeLang(post) === 'en';
  const tags = Array.isArray(post?.tags)
    ? post.tags.filter((t) => typeof t === 'string' && t.trim())
    : [];
  const sections = Array.isArray(post?.sections) ? post.sections : [];
  const datePublished = String(post?.datePublished || '');
  const readTime = String(post?.readTime || '');
  const lead = String(post?.description || post?.excerpt || '');

  const metaParts = [
    `<span>${isEn ? 'By Wescley Júnior Gonçalves Navarro' : 'Por Wescley Júnior Gonçalves Navarro'}</span>`,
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
    `<nav class="back-nav" aria-label="${isEn ? 'Article navigation' : 'Navegação do artigo'}"><a href="${isEn ? '/en/blog' : '/blog'}">${isEn ? '← Back to all articles' : '← Voltar para todos os artigos'}</a></nav>`,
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
  const renderXhtmlLinks = (ptUrl, enUrl) => [
    `    <xhtml:link rel="alternate" hreflang="pt-BR" href="${escapeXml(ptUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(ptUrl)}" />`,
  ];

  const staticBlocks = STATIC_ROUTE_PAIRS.flatMap((pair) => {
    const ptLoc = `${SITE_URL}${pair.pt}`;
    const enLoc = `${SITE_URL}${pair.en}`;
    const links = renderXhtmlLinks(ptLoc, enLoc);
    return [ptLoc, enLoc].map(
      (loc) => `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(pair.lastmod)}</lastmod>
    <changefreq>${pair.changefreq}</changefreq>
    <priority>${pair.priority}</priority>
${links.join('\n')}
  </url>`,
    );
  });

  const postBlocks = posts.map((post) => {
    const lang = normalizeLang(post);
    const isEn = lang === 'en';
    const loc = `${SITE_URL}${isEn ? '/en/blog/' : '/blog/'}${encodeURIComponent(post.slug)}`;
    const lastmod = String(post.dateModified || post.datePublished || '2026-12-14');
    const sibling = findSiblingPost(posts, post);
    const links = sibling
      ? renderXhtmlLinks(
          isEn ? `${SITE_URL}/blog/${encodeURIComponent(sibling.slug)}` : loc,
          isEn ? loc : `${SITE_URL}/en/blog/${encodeURIComponent(sibling.slug)}`,
        )
      : [];

    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>${links.length > 0 ? `\n${links.join('\n')}` : ''}
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...staticBlocks, ...postBlocks].join('\n')}
</urlset>
`;
}

function buildRssXml(posts, lang = 'pt-BR') {
  const isEn = lang === 'en';
  const items = posts
    .filter((post) => normalizeLang(post) === lang)
    .map((post) => {
      const link = `https://wescley.dev${isEn ? '/en/blog/' : '/blog/'}${encodeURIComponent(post.slug)}`;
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
    <title>${isEn ? 'Tech Blog — Wescley Júnior' : 'Blog Técnico — Wescley Júnior'}</title>
    <link>${isEn ? 'https://wescley.dev/en/blog' : 'https://wescley.dev/blog'}</link>
    <description>${isEn ? 'Technical articles on Computer Engineering, Python, Java, C, and software architecture.' : 'Artigos técnicos sobre Engenharia de Computação, Python, Java, C e arquitetura de software.'}</description>
    <language>${lang}</language>
${items}
  </channel>
</rss>
`;
}

function slugifyEn(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function translatePostWithGemini({ apiKey, model, post }) {
  const effectiveKey = String(apiKey || GEMINI_API_KEY || '').trim();
  if (!effectiveKey) {
    throw new Error(
      'Chave API do Google AI Studio não configurada. Informe a chave no Studio ou defina GEMINI_API_KEY no servidor.',
    );
  }
  const effectiveModel = String(model || 'gemini-2.5-flash').trim();
  const blocks = Array.isArray(post?.blocks) ? post.blocks : [];

  const systemInstruction = [
    'You are an expert technical translator translating a software engineering blog article from Brazilian Portuguese (pt-BR) to clear, natural English (en-US).',
    'Return ONLY valid JSON matching this schema:',
    '{',
    '  "slug": "url-safe-english-kebab-case-slug",',
    '  "title": "translated article title",',
    '  "seoTitle": "concise SEO title (max 60 chars, keep — Wescley Júnior if present)",',
    '  "description": "translated short description",',
    '  "seoDescription": "concise SEO description (max 155 chars)",',
    '  "tags": ["translated tag 1", "..."],',
    '  "blocks": [',
    '    { "id": "same id as input", "type": "same type as input", "value": "translated text or original", "alt": "translated alt text if image" }',
    '  ]',
    '}',
    'CRITICAL RULES:',
    '1. Keep the exact same number of blocks in the exact same order, with the exact same "id" and "type".',
    '2. For "heading" and "paragraph" blocks: translate "value" naturally, preserving Markdown links [text](url) and LaTeX math ($...$ or $$...$$) intact.',
    '3. For "code" blocks: DO NOT translate or modify "value" at all — copy it verbatim.',
    '4. For "image" blocks: DO NOT modify "value" (the image URL) at all — copy it verbatim. Translate ONLY "alt".',
  ].join('\n');

  const inputPayload = {
    title: String(post?.title || ''),
    seoTitle: String(post?.seoTitle || ''),
    description: String(post?.description || ''),
    seoDescription: String(post?.seoDescription || ''),
    tags: Array.isArray(post?.tags) ? post.tags : [],
    blocks: blocks.map((b) => ({
      id: String(b.id || ''),
      type: b.type,
      value: b.type === 'code' || b.type === 'image' ? (b.type === 'image' ? String(b.value || '') : '[CODE_BLOCK_OMITTED_PRESERVE]') : String(b.value || ''),
      alt: b.type === 'image' ? String(b.alt || '') : undefined,
    })),
  };

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(effectiveModel)}:generateContent?key=${encodeURIComponent(effectiveKey)}`;
  const apiRes = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: JSON.stringify(inputPayload) }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  const apiData = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    const msg = apiData?.error?.message || `Gemini API error HTTP ${apiRes.status}`;
    throw new Error(msg);
  }

  const rawText = apiData?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Resposta vazia da API do Google AI Studio.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    parsed = JSON.parse(cleaned);
  }

  const translatedBlocksById = new Map(
    (Array.isArray(parsed?.blocks) ? parsed.blocks : []).map((b, idx) => [String(b?.id || idx), b]),
  );

  const mergedBlocks = blocks.map((orig, idx) => {
    const candidate =
      translatedBlocksById.get(String(orig.id)) ||
      (Array.isArray(parsed?.blocks) ? parsed.blocks[idx] : undefined);

    if (orig.type === 'code') {
      return { id: orig.id, type: 'code', value: orig.value };
    }
    if (orig.type === 'image') {
      return {
        id: orig.id,
        type: 'image',
        value: orig.value,
        alt: typeof candidate?.alt === 'string' ? candidate.alt : orig.alt || '',
      };
    }
    return {
      id: orig.id,
      type: orig.type,
      value: typeof candidate?.value === 'string' && candidate.value.trim() ? candidate.value : orig.value,
    };
  });

  const translatedTitle =
    typeof parsed?.title === 'string' && parsed.title.trim() ? parsed.title.trim() : String(post?.title || '');

  return {
    slug: slugifyEn(parsed?.slug || translatedTitle) || 'english-article',
    title: translatedTitle,
    seoTitle: typeof parsed?.seoTitle === 'string' ? parsed.seoTitle.trim() : '',
    description:
      typeof parsed?.description === 'string' && parsed.description.trim()
        ? parsed.description.trim()
        : String(post?.description || ''),
    seoDescription: typeof parsed?.seoDescription === 'string' ? parsed.seoDescription.trim() : '',
    tags: Array.isArray(parsed?.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean)
      : Array.isArray(post?.tags)
        ? post.tags
        : [],
    blocks: mergedBlocks,
  };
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
    const rss = buildRssXml(readPosts(), 'pt-BR');
    res.writeHead(200, {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    });
    return res.end(req.method === 'HEAD' ? undefined : rss);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/en/rss.xml') {
    const rss = buildRssXml(readPosts(), 'en');
    res.writeHead(200, {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    });
    return res.end(req.method === 'HEAD' ? undefined : rss);
  }

  if (
    (req.method === 'GET' || req.method === 'HEAD') &&
    (pathname.startsWith('/blog/') || pathname.startsWith('/en/blog/'))
  ) {
    const isEnRoute = pathname.startsWith('/en/blog/');
    const prefix = isEnRoute ? '/en/blog/' : '/blog/';
    const targetLang = isEnRoute ? 'en' : 'pt-BR';
    let slug = '';
    try {
      slug = decodeURIComponent(pathname.slice(prefix.length).replace(/\/+$/, ''));
    } catch {
      slug = '';
    }
    if (!slug) {
      return sendJson(res, 404, { error: 'Not found' });
    }

    try {
      const template = await getHtmlTemplate();
      const posts = readPosts();
      const post = posts.find((p) => p.slug === slug && normalizeLang(p) === targetLang);

      if (post) {
        let html = template
          .replace('<!--app-head-->', buildBlogPostHeadTags(post, posts))
          .replace('<!--app-html-->', buildBlogPostBodyHtml(post));
        if (isEnRoute) {
          html = html.replace('<html lang="pt-BR">', '<html lang="en">');
        }
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        });
        return res.end(req.method === 'HEAD' ? undefined : html);
      }

      const notFoundHead = [
        `<title>${isEnRoute ? 'Article not found — Wescley Júnior' : 'Artigo não encontrado — Wescley Júnior'}</title>`,
        '<meta name="robots" content="noindex, follow" />',
      ].join('\n    ');
      const notFoundBody = isEnRoute
        ? '<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">404 Error · Article not found</p><h1>Article not found</h1><p class="lead">The requested article does not exist or has been moved.</p><div class="hero-actions"><a href="/en/blog" class="btn btn-primary">Back to blog</a><a href="/en" class="btn btn-secondary">Home page</a></div></section></div></main>'
        : '<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">Erro 404 · Artigo não encontrado</p><h1>Artigo não encontrado</h1><p class="lead">O artigo solicitado não existe ou foi movido.</p><div class="hero-actions"><a href="/blog" class="btn btn-primary">Voltar para o blog</a><a href="/" class="btn btn-secondary">Página inicial</a></div></section></div></main>';
      let html = template
        .replace('<!--app-head-->', notFoundHead)
        .replace('<!--app-html-->', notFoundBody);
      if (isEnRoute) {
        html = html.replace('<html lang="pt-BR">', '<html lang="en">');
      }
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

  if (req.method === 'POST' && pathname === '/api/contact') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON' });
    }

    if (typeof body?._honey === 'string' && body._honey.trim().length > 0) {
      return sendJson(res, 200, { ok: true });
    }

    if (isContactRateLimited(getClientIp(req))) {
      return sendJson(res, 429, { ok: false, error: 'Too many requests' });
    }

    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!name || name.length > 120) {
      return sendJson(res, 400, { ok: false, error: 'Invalid name' });
    }
    if (!email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid email' });
    }
    if (subject.length > 200) {
      return sendJson(res, 400, { ok: false, error: 'Subject too long' });
    }
    if (!message || message.length > 5000) {
      return sendJson(res, 400, { ok: false, error: 'Invalid message' });
    }

    const entry = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      name,
      email,
      subject: subject || `Contato via wescley.dev — ${name}`,
      message,
      status: 'queued',
    };

    const existing = readContacts();
    existing.push(entry);
    writeContacts(existing.slice(-500));

    forwardContactToFormSubmit(entry).catch((err) => {
      console.error(`[contact] id=${entry.id} unexpected error:`, err);
    });

    return sendJson(res, 202, { ok: true, id: entry.id });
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
    const posts = readPosts().map((p) => ({ ...p, lang: normalizeLang(p) }));
    const showAll = reqUrl.searchParams.get('all') === '1';
    if (showAll) {
      return sendJson(res, 200, posts);
    }
    const langParam = reqUrl.searchParams.get('lang') === 'en' ? 'en' : 'pt-BR';
    return sendJson(
      res,
      200,
      posts.filter((p) => normalizeLang(p) === langParam),
    );
  }

  if (req.method === 'GET' && pathname.startsWith('/api/posts/')) {
    const slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
    const langParam = reqUrl.searchParams.get('lang');
    const posts = readPosts();
    const post = langParam
      ? posts.find((p) => p.slug === slug && normalizeLang(p) === (langParam === 'en' ? 'en' : 'pt-BR'))
      : posts.find((p) => p.slug === slug);
    if (!post) return sendJson(res, 404, { error: 'Not found' });
    const sibling = findSiblingPost(posts, post);
    return sendJson(res, 200, {
      ...post,
      lang: normalizeLang(post),
      alternateSlug: sibling?.slug,
    });
  }

  if (req.method === 'POST' && pathname === '/api/translate') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const body = await readJsonBody(req);
      const translated = await translatePostWithGemini({
        apiKey: body?.apiKey,
        model: body?.model,
        post: body?.post,
      });
      return sendJson(res, 200, translated);
    } catch (err) {
      return sendJson(res, 400, {
        error: err instanceof Error ? err.message : 'Translation failed',
      });
    }
  }

  if (req.method === 'POST' && pathname === '/api/posts/pair') {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    try {
      const body = await readJsonBody(req);
      const pt = body?.pt;
      const en = body?.en;
      if (
        !pt ||
        !en ||
        typeof pt.slug !== 'string' ||
        !pt.slug.trim() ||
        typeof pt.title !== 'string' ||
        typeof en.slug !== 'string' ||
        !en.slug.trim() ||
        typeof en.title !== 'string'
      ) {
        return sendJson(res, 400, { error: 'Invalid PT/EN post pair payload' });
      }
      const translationKey = String(pt.translationKey || en.translationKey || pt.slug).trim();
      const ptPost = { ...pt, lang: 'pt-BR', translationKey };
      const enPost = { ...en, lang: 'en', translationKey };

      const existing = readPosts();
      const filtered = existing.filter((p) => {
        const pLang = normalizeLang(p);
        if (p.slug === ptPost.slug && pLang === 'pt-BR') return false;
        if (p.slug === enPost.slug && pLang === 'en') return false;
        if (p.translationKey && p.translationKey === translationKey) return false;
        return true;
      });
      filtered.unshift(enPost);
      filtered.unshift(ptPost);
      writePosts(filtered);

      notifyIndexNow([
        'https://wescley.dev/blog',
        'https://wescley.dev/en/blog',
        `https://wescley.dev/blog/${encodeURIComponent(ptPost.slug)}`,
        `https://wescley.dev/en/blog/${encodeURIComponent(enPost.slug)}`,
      ]);
      return sendJson(res, 200, { pt: ptPost, en: enPost });
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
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
      const lang = normalizeLang(post);
      const normalizedPost = {
        ...post,
        lang,
        translationKey: post.translationKey || post.slug,
      };
      const posts = readPosts().filter(
        (p) => !(p.slug === normalizedPost.slug && normalizeLang(p) === lang),
      );
      posts.unshift(normalizedPost);
      writePosts(posts);
      const isEn = lang === 'en';
      notifyIndexNow([
        `https://wescley.dev${isEn ? '/en/blog' : '/blog'}`,
        `https://wescley.dev${isEn ? '/en/blog/' : '/blog/'}${encodeURIComponent(normalizedPost.slug)}`,
      ]);
      return sendJson(res, 200, normalizedPost);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/posts/')) {
    if (!isAuthorized(req)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
    const langParam = reqUrl.searchParams.get('lang');
    const posts = readPosts();
    const target = posts.find((p) =>
      langParam
        ? p.slug === slug && normalizeLang(p) === (langParam === 'en' ? 'en' : 'pt-BR')
        : p.slug === slug,
    );
    const next = posts.filter((p) => {
      if (langParam) {
        return !(p.slug === slug && normalizeLang(p) === (langParam === 'en' ? 'en' : 'pt-BR'));
      }
      if (target?.translationKey && p.translationKey === target.translationKey) {
        return false;
      }
      return p.slug !== slug;
    });
    writePosts(next);
    notifyIndexNow([
      'https://wescley.dev/blog',
      'https://wescley.dev/en/blog',
      `https://wescley.dev/blog/${encodeURIComponent(slug)}`,
    ]);
    return sendJson(res, 200, { ok: true, removed: posts.length - next.length });
  }

  return sendJson(res, 404, { error: 'Not found' });
});

ensureDataFile();
setTimeout(retryPendingContacts, 15_000);
setInterval(retryPendingContacts, 5 * 60 * 1000);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[blog-api] listening on :${PORT}`);
});
