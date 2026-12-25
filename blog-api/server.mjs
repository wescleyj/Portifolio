import { execFile } from 'node:child_process';
import crypto, { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { promisify } from 'node:util';
import { blogLinks, buildPost, markdownToSections, sectionsToMarkdown, slugify } from './articles.mjs';

const PORT = Number(process.env.PORT || 3001);
const DATA_FILE = process.env.DATA_FILE || '/data/posts.json';
const CONTACTS_FILE = path.join(path.dirname(DATA_FILE), 'contacts.json');
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'wescleyjnavarro@gmail.com';
const FORMSUBMIT_ID = process.env.FORMSUBMIT_ID || '9a2a87ce4897424a2354206eb1eca498';
const UPLOADS_DIR = path.join(path.dirname(DATA_FILE), 'uploads');
const BACKUPS_DIR = path.join(path.dirname(DATA_FILE), 'backups');
const BACKUPS_KEPT = 100;
// authentik usernames allowed to publish. Caddy sets the header after forward auth
// and strips whatever the visitor sends.
const STUDIO_USERS = (process.env.STUDIO_USERS || '')
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);
// Shared with Caddy: proves a studio request came through the forward auth, not just from inside
// the Docker networks. Empty turns the check off, so the deploy never locks the studio by itself.
const STUDIO_PROXY_SECRET = (process.env.STUDIO_PROXY_SECRET || '').trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '82e67b1f7f804861a9f667f8afd6a583';
const SITE_URL = 'https://wescley.dev';
const INDEXNOW_URL = process.env.INDEXNOW_URL || 'https://api.indexnow.org/indexnow';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://portfolio';
const TEMPLATE_CACHE_TTL_MS = 60_000;
const pageCache = new Map();

// Reserva para quando o frontend não responde; a lista completa vem do routes.json do build.
const FALLBACK_ROUTES = [
  { pt: '/', en: '/en' },
  { pt: '/sobre', en: '/en/about' },
  { pt: '/projetos', en: '/en/projects' },
  { pt: '/blog', en: '/en/blog' },
  { pt: '/contato', en: '/en/contact' },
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
function notifyIndexNow(urlList) {
  if (!INDEXNOW_KEY || !Array.isArray(urlList) || urlList.length === 0) return;
  fetch(INDEXNOW_URL, {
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

function ensureDataFile() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  try {
    // "wx" only creates: it can never overwrite articles, even when checking the file fails.
    fs.writeFileSync(DATA_FILE, '[]', { encoding: 'utf-8', flag: 'wx' });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

/** A damaged file must never look like an empty blog: the next save would erase every article. */
class PostsUnreadableError extends Error {
  status = 503;

  constructor(cause) {
    super('O posts.json existe, mas não pôde ser lido. Nada foi salvo; restaure um backup antes de continuar.', { cause });
  }
}

function readPosts() {
  ensureDataFile();
  let posts;
  try {
    posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  } catch (err) {
    throw new PostsUnreadableError(err);
  }
  if (!Array.isArray(posts)) throw new PostsUnreadableError(new Error('not a list'));
  return posts.sort((a, b) => String(b.datePublished || '').localeCompare(String(a.datePublished || '')));
}

function writeFileAtomic(file, content) {
  const tmpFile = `${file}.tmp`;
  // flush: without it, a power cut right after the rename can leave an empty file.
  fs.writeFileSync(tmpFile, content, { encoding: 'utf-8', flush: true });
  fs.renameSync(tmpFile, file);
}

function writePosts(posts) {
  readPosts(); // stops here when the current file is unreadable
  backupPosts();
  writeFileAtomic(DATA_FILE, JSON.stringify(posts, null, 2));
  backupPosts();
}

/** Keeps a dated copy of posts.json. A failed backup is logged and never blocks publishing. */
function backupPosts() {
  try {
    readPosts(); // an unreadable file is not worth keeping
    const content = fs.readFileSync(DATA_FILE, 'utf-8');
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    const names = fs.readdirSync(BACKUPS_DIR).filter((name) => /^posts-.+\.json$/.test(name)).sort();
    if (names.length && fs.readFileSync(path.join(BACKUPS_DIR, names.at(-1)), 'utf-8') === content) return;
    const nameAt = (ms) => `posts-${new Date(ms).toISOString().replace(/[:.]/g, '-')}.json`;
    let ms = Date.now();
    while (names.includes(nameAt(ms))) ms += 1;
    writeFileAtomic(path.join(BACKUPS_DIR, nameAt(ms)), content);
    names.push(nameAt(ms));
    for (const name of names.slice(0, -BACKUPS_KEPT)) fs.unlinkSync(path.join(BACKUPS_DIR, name));
  } catch (err) {
    console.error('[blog-api] backup failed:', err);
  }
}

const RATE_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_RATE_MAX = 5;
const contactHits = new Map();

/** nginx resolves the real visitor address (CF-Connecting-IP) into X-Real-IP. */
function getClientIp(req) {
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || 'unknown';
}

function recentHits(map, ip) {
  const now = Date.now();
  const recent = (map.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length) map.set(ip, recent);
  else map.delete(ip);
  return recent;
}

function addHit(map, ip) {
  // Bounded memory: drop everything if someone rotates through huge numbers of addresses.
  if (map.size > 10_000) map.clear();
  map.set(ip, [...recentHits(map, ip), Date.now()]);
}

function isContactRateLimited(ip) {
  if (recentHits(contactHits, ip).length >= CONTACT_RATE_MAX) return true;
  addHit(contactHits, ip);
  return false;
}

/** Read persisted contact submissions from disk. */
function readContacts() {
  let raw;
  try {
    raw = fs.readFileSync(CONTACTS_FILE, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // damaged: set aside below
  }
  // Keep the damaged file for recovery, so the next save cannot erase it and the form keeps working.
  const aside = `${CONTACTS_FILE}.damaged-${Date.now()}`;
  fs.renameSync(CONTACTS_FILE, aside);
  console.error(`[contact] unreadable contacts file, kept at ${aside}`);
  return [];
}

/** Atomically persist contact submissions to disk. */
function writeContacts(list) {
  fs.mkdirSync(path.dirname(CONTACTS_FILE), { recursive: true });
  writeFileAtomic(CONTACTS_FILE, JSON.stringify(list, null, 2));
}

function updateContactStatus(id, status, error, countAttempt = false) {
  // Runs after the answer was sent: a disk error here must not take the process down.
  try {
    const list = readContacts();
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const attempts = (list[idx].attempts || 0) + (countAttempt ? 1 : 0);
    list[idx] = error ? { ...list[idx], status, error, attempts } : { ...list[idx], status, attempts };
    writeContacts(list);
  } catch (err) {
    console.error(`[contact] id=${id} could not save status:`, err);
  }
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
async function deliverContact(entry) {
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
  let contacts;
  try {
    contacts = readContacts();
  } catch (err) {
    console.error('[contact] could not read pending messages:', err);
    return;
  }
  const pending = contacts.filter(
    (c) =>
      c.status !== 'sent' &&
      (c.attempts || 0) < CONTACT_MAX_ATTEMPTS &&
      now - Date.parse(c.createdAt) < CONTACT_MAX_AGE_MS,
  );
  (async () => {
    for (const entry of pending) await deliverContact(entry);
  })();
}

/** Hashing first gives timingSafeEqual two buffers of the same size. */
function fromStudioProxy(req) {
  if (!STUDIO_PROXY_SECRET) return true;
  const digest = (v) => createHash('sha256').update(String(v ?? '')).digest();
  return crypto.timingSafeEqual(digest(req.headers['x-studio-proxy']), digest(STUDIO_PROXY_SECRET));
}

/** Answers 401/403 itself and returns false when the request may not use the studio. */
function requireStudio(req, res) {
  const user = req.headers['x-authentik-username'];
  if (!fromStudioProxy(req) || typeof user !== 'string' || !STUDIO_USERS.includes(user)) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return false;
  }
  // The session is a cookie, so writes need proof they came from the studio itself:
  // another origin cannot add this header without a CORS preflight, which we never allow.
  const site = req.headers['sec-fetch-site'];
  if (req.method !== 'GET' && (req.headers['x-studio'] !== '1' || (site && site !== 'same-origin'))) {
    sendJson(res, 403, { error: 'Forbidden' });
    return false;
  }
  return true;
}

/** O que a leitura das páginas espera. Um artigo fora disto responderia 503, até em artigos vizinhos. */
function checkPost(post) {
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const optionalText = (v) => v === undefined || v === null || typeof v === 'string';
  const texts = (v) => Array.isArray(v) && v.every((item) => typeof item === 'string');
  if (typeof post.title !== 'string' || !post.title.trim()) return 'title é obrigatório';
  if (typeof post.slug !== 'string' || !post.slug.trim() || /[\s/?#%]/.test(post.slug)) {
    return 'slug não pode ter espaço, /, ?, # ou %';
  }
  for (const field of ['seoTitle', 'description', 'seoDescription', 'excerpt', 'readTime', 'datePublished']) {
    if (!optionalText(post[field])) return `${field} deve ser texto`;
  }
  if (post.tags !== undefined && !texts(post.tags)) return 'tags deve ser uma lista de textos';
  if (post.sections === undefined) return null;
  if (!Array.isArray(post.sections)) return 'sections deve ser uma lista';
  const valid = post.sections.every(
    (s) =>
      isObject(s) &&
      optionalText(s.heading) &&
      optionalText(s.code) &&
      (s.paragraphs === undefined || texts(s.paragraphs)) &&
      (s.image === undefined || s.image === null || (isObject(s.image) && typeof s.image.url === 'string' && optionalText(s.image.alt))),
  );
  return valid ? null : 'sections tem um item fora do formato';
}

/** Listas ausentes viram listas vazias: o site percorre as três sem perguntar. */
const withLists = (post) => ({
  ...post,
  tags: post.tags ?? [],
  sections: (post.sections ?? []).map((s) => ({ ...s, paragraphs: s.paragraphs ?? [] })),
});

/** Os primeiros bytes de cada formato: o tipo declarado no envio não prova nada. */
const startsWith = (buffer, hex) => buffer.subarray(0, hex.length / 2).toString('hex') === hex;
const IMAGE_SIGNATURES = {
  png: (b) => startsWith(b, '89504e470d0a1a0a'),
  jpg: (b) => startsWith(b, 'ffd8ff'),
  gif: (b) => startsWith(b, '47494638'),
  webp: (b) => startsWith(b, '52494646') && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

const CONTENT_FIELDS = ['slug', 'title', 'seoTitle', 'description', 'seoDescription', 'excerpt', 'tags', 'sections'];
const contentOf = (post) => JSON.parse(JSON.stringify(CONTENT_FIELDS.map((field) => post[field] ?? null)));
const todayInBrazil = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const postPath = (post) => `${normalizeLang(post) === 'en' ? '/en/blog/' : '/blog/'}${encodeURIComponent(post.slug)}`;
const listUrl = (post) => `${SITE_URL}${normalizeLang(post) === 'en' ? '/en/blog' : '/blog'}`;

/** A versão já publicada: mesmo endereço ou mesmo par de tradução, no mesmo idioma. */
function findPrevious(posts, post) {
  const lang = normalizeLang(post);
  const same = posts.filter((p) => normalizeLang(p) === lang);
  return (
    same.find((p) => p.slug === post.slug) ||
    same.find((p) => p.translationKey && p.translationKey === post.translationKey)
  );
}

const keyOf = (post) => post.translationKey || post.slug;

/**
 * Outro artigo que já usa este endereço (ou este par) e seria substituído.
 * `editing` é o par que o Studio está editando; em artigo novo ele não vem.
 */
function findConflict(posts, post, editing) {
  return posts.find(
    (p) =>
      keyOf(p) !== editing &&
      ((p.slug === post.slug && normalizeLang(p) === post.lang) || keyOf(p) === keyOf(post)),
  );
}

const conflictError = (post) => ({
  error: `Já existe outro artigo em ${postPath(post)} ("${post.title}"). Nada foi salvo: mude o título ou o endereço, ou abra esse artigo na lista para editá-lo.`,
});

/**
 * As datas e os endereços antigos são decididos aqui, não no navegador:
 * a data de atualização só muda quando o conteúdo muda.
 */
function applyHistory(post, previous, lateTranslation = false) {
  const today = todayInBrazil();
  const next = { ...post };
  delete next.dateModified;
  delete next.previousSlugs;
  // O navegador calcula "hoje" em UTC, que à noite no Brasil já é amanhã.
  const utcToday = new Date().toISOString().slice(0, 10);
  // Tradução feita depois: a data é a dela, não a do texto original.
  const fallback = lateTranslation || !post.datePublished || post.datePublished === utcToday ? today : post.datePublished;
  next.datePublished = previous?.datePublished || fallback;
  const changed = !previous || !isDeepStrictEqual(contentOf(post), contentOf(previous));
  const dateModified = previous && changed ? today : previous?.dateModified;
  if (dateModified && dateModified > next.datePublished) next.dateModified = dateModified;
  const slugs = [...(previous?.previousSlugs || []), ...(previous ? [previous.slug] : [])];
  const old = [...new Set(slugs)].filter((slug) => slug !== post.slug);
  if (old.length) next.previousSlugs = old;
  return { post: next, changed };
}

/** O que mudou para os buscadores: o artigo, a lista do idioma e o endereço antigo. */
function changedUrls({ post, changed }, previous) {
  if (!changed) return [];
  const urls = [listUrl(post), `${SITE_URL}${postPath(post)}`];
  if (previous && previous.slug !== post.slug) urls.push(`${SITE_URL}${postPath(previous)}`);
  return urls;
}

/** Salva o par de idiomas. Com `dryRun`, só diz o que aconteceria. */
function savePair(pt, en, editing, dryRun = false) {
  const translationKey = String(pt.translationKey || en.translationKey || pt.slug).trim();
  const existing = readPosts();
  const drafts = [
    { ...pt, lang: 'pt-BR', translationKey },
    { ...en, lang: 'en', translationKey },
  ];
  for (const draft of drafts) {
    const taken = findConflict(existing, draft, editing);
    if (taken) return { conflict: taken };
  }
  const previous = drafts.map((draft) => findPrevious(existing, draft));
  const results = drafts.map((draft, i) => {
    const hasSibling = existing.some((p) => keyOf(p) === translationKey && normalizeLang(p) !== draft.lang);
    return applyHistory(draft, previous[i], !previous[i] && hasSibling);
  });
  const [ptPost, enPost] = results.map((result) => result.post);

  const filtered = existing.filter((p) => {
    const pLang = normalizeLang(p);
    if (p.slug === ptPost.slug && pLang === 'pt-BR') return false;
    if (p.slug === enPost.slug && pLang === 'en') return false;
    if (p.translationKey && p.translationKey === translationKey) return false;
    return true;
  });
  filtered.unshift(enPost);
  filtered.unshift(ptPost);
  if (!dryRun) writePosts(filtered);

  const changed = results.flatMap((result, i) => changedUrls(result, previous[i]));
  if (!dryRun) notifyIndexNow(changed);
  return { pt: ptPost, en: enPost, changed };
}

const publicUrl = (post) => `${SITE_URL}${postPath(post)}`;

/** O que a conversão não resolve sozinha e só o servidor sabe: imagens e links que não existem. */
function articleWarnings(post, posts) {
  const name = post.lang === 'en' ? 'en' : 'pt';
  const warnings = [];
  for (const { image } of post.sections || []) {
    const file = image?.url.match(/^(?:https:\/\/wescley\.dev)?\/api\/uploads\/([a-zA-Z0-9._-]+)$/)?.[1];
    if (file && !fs.existsSync(path.join(UPLOADS_DIR, file))) warnings.push(`${name}: imagem não encontrada (${image.url})`);
  }
  for (const link of blogLinks(post)) {
    const target = posts.find((p) => p.slug === link.slug && normalizeLang(p) === link.lang);
    if (!target) warnings.push(`${name}: link para artigo que não existe (${link.url})`);
    else if (link.lang !== post.lang) {
      const sibling = findSiblingPost(posts, target);
      warnings.push(`${name}: link para o outro idioma (${link.url})${sibling ? `; use ${publicUrl(sibling)}` : ''}`);
    }
  }
  return warnings;
}

/** Publica ou edita um artigo escrito em Markdown. Devolve [status, resposta]. */
function publishArticle(body, dryRun) {
  const posts = readPosts();
  const unknown = Object.keys(body || {}).filter((key) => !['pt', 'en', 'editing'].includes(key));
  if (unknown.length) return [400, { error: `Campo desconhecido: ${unknown.join(', ')}. Use pt, en e editing.` }];

  const { editing } = body || {};
  const current = editing && posts.find((p) => p.slug === editing || keyOf(p) === editing);
  if (editing && !current) return [404, { error: `Nenhum artigo com o endereço "${editing}" para editar.` }];
  const published = (lang) => current && posts.find((p) => keyOf(p) === keyOf(current) && normalizeLang(p) === lang);

  const pt = buildPost(body?.pt, 'pt-BR', published('pt-BR'));
  const en = buildPost(body?.en, 'en', published('en'));
  const errors = [...pt.errors, ...en.errors];
  if (errors.length) return [400, { error: `Nada foi salvo. ${errors.join('; ')}`, errors }];

  const translationKey = current ? keyOf(current) : pt.post.slug;
  const saved = savePair({ ...pt.post, translationKey }, { ...en.post, translationKey }, current && translationKey, dryRun);
  if (saved.conflict) return [409, conflictError(saved.conflict)];
  const summary = (post) => ({
    url: publicUrl(post),
    slug: post.slug,
    title: post.title,
    datePublished: post.datePublished,
    dateModified: post.dateModified,
    readTime: post.readTime,
    sections: (post.sections || []).map((s) => s.heading || '(sem subtítulo)'),
    images: (post.sections || []).filter((s) => s.image).length,
    changed: saved.changed.includes(publicUrl(post)),
  });
  const all = [saved.pt, saved.en, ...posts];
  return [
    200,
    {
      saved: !dryRun,
      pt: summary(saved.pt),
      en: summary(saved.en),
      warnings: [saved.pt, saved.en].flatMap((post) => articleWarnings(post, all)),
    },
  ];
}

/** Artigo no formato que `publishArticle` recebe, para ler, alterar e devolver. */
function articleSource(post) {
  const markdown = sectionsToMarkdown(post.sections);
  const plain = (post.sections || []).map((s) => ({ ...s, paragraphs: s.paragraphs || [] }));
  return {
    title: post.title,
    description: post.description,
    tags: post.tags,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    slug: post.slug,
    markdown,
    // false: feito no editor visual com algo que o Markdown não representa. Reenviar muda o artigo.
    lossless: isDeepStrictEqual(markdownToSections(markdown), JSON.parse(JSON.stringify(plain))),
  };
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
  });
  res.end(body);
}

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      chunks.push(chunk);
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req, limit) {
  // Decodifica só no fim: um acento pode chegar dividido entre dois pedaços do corpo.
  const raw = (await readBody(req, limit)).toString('utf-8');
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error('Invalid JSON');
  }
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

/** Same inline syntax as the site's RichText component; math stays as text until KaTeX loads. */
function renderInlineHtml(text) {
  const tokens =
    /(\$\$[\s\S]+?\$\$|\$[^\n$]+?\$|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  // split() with a capture group puts the tokens at the odd positions.
  return text
    .split(tokens)
    .map((part, i) => {
      if (i % 2 === 0 || part.startsWith('$')) return escapeHtml(part);
      if (part.startsWith('`')) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      if (part.startsWith('**')) return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
      if (part.startsWith('*')) return `<em>${escapeHtml(part.slice(1, -1))}</em>`;
      const [, label, url] = part.match(/^\[([^\]]+)\]\((.+)\)$/);
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
    })
    .join('');
}

function renderParagraphHtml(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.every((l) => /^[-*]\s+/.test(l))) {
    const items = lines.map((l) => `<li>${renderInlineHtml(l.replace(/^[-*]\s+/, ''))}</li>`);
    return `<ul class="rich-list">${items.join('')}</ul>`;
  }
  return `<p>${renderInlineHtml(text)}</p>`;
}

/** Up to four posts in the same language, the ones sharing most tags first. */
function findRelatedPosts(posts, post) {
  const tags = new Set(post.tags || []);
  const shared = (p) => (p.tags || []).filter((t) => tags.has(t)).length;
  return posts
    .filter((p) => p.slug !== post.slug && normalizeLang(p) === normalizeLang(post))
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 4)
    .map(({ slug, title }) => ({ slug, title }));
}

/** Páginas de projeto que citam este artigo; a ligação é declarada no estudo de caso, no frontend. */
function findPostProjects(routes, post) {
  const lang = normalizeLang(post) === 'en' ? 'en' : 'pt';
  // Um artigo que mudou de endereço continua ligado ao projeto.
  const slugs = [post.slug, ...(post.previousSlugs || [])];
  return routes
    .filter((pair) => pair.project?.articles?.some((article) => slugs.includes(article[lang])))
    .map((pair) => ({ path: pair[lang], title: pair.project[lang] }));
}

/** Static pages built by the frontend, used as shells for server rendering. */
async function getFrontendPage(pagePath, ttl = TEMPLATE_CACHE_TTL_MS) {
  const now = Date.now();
  const cached = pageCache.get(pagePath);
  if (cached && now - cached.fetchedAt < ttl) return cached.html;
  try {
    const res = await fetch(`${FRONTEND_URL}${pagePath}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Failed to fetch ${pagePath}: HTTP ${res.status}`);
    const html = await res.text();
    pageCache.set(pagePath, { html, fetchedAt: now });
    return html;
  } catch (err) {
    if (cached) {
      console.warn(`[blog-api] reusing stale ${pagePath} after fetch error:`, err);
      return cached.html;
    }
    throw err;
  }
}

/** Troca para inglês o idioma e os links de RSS do molde em português. */
function englishShell(html) {
  return html
    .replace('<html lang="pt-BR">', '<html lang="en">')
    .replace('title="Blog Técnico — Wescley Júnior"', 'title="Tech Blog — Wescley Júnior"')
    .replace('href="https://wescley.dev/rss.xml"', 'href="https://wescley.dev/en/rss.xml"');
}

/** The inside of #root: site header, page and footer. */
function rootContent(html) {
  const start = html.indexOf('<div id="root">') + '<div id="root">'.length;
  const end = html.lastIndexOf('</div>', html.lastIndexOf('</body>'));
  return html.slice(start, end);
}

/** JSON the browser app reads before rendering, so nothing flashes "loading". */
function initialDataScript(data) {
  return `<script type="application/json" id="initial-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

/** Mesmo formato que o navegador usa (formatDate). */
function longDate(isoDate, isEn) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(isEn ? 'en-US' : 'pt-BR', { dateStyle: 'medium', timeZone: 'UTC' });
}

function buildPostListHtml(posts, isEn) {
  if (posts.length === 0) {
    return `<div class="post-card"><p>${isEn ? 'No articles published in English yet.' : 'Nenhum artigo publicado ainda.'}</p></div>`;
  }
  const base = isEn ? '/en/blog' : '/blog';
  return posts
    .map((post) => {
      const href = `${base}/${encodeURIComponent(post.slug)}`;
      const date = String(post.datePublished || '').slice(0, 10);
      const meta = date
        ? `<div class="post-meta"><time datetime="${escapeHtml(date)}">${escapeHtml(longDate(date, isEn))}</time></div>`
        : '';
      return `<article class="post-card">${meta}<h2><a href="${escapeHtml(href)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt || post.description || '')}</p></article>`;
    })
    .join('');
}

/** Mesmo valor de RECENT_POSTS em frontend/src/data/posts.ts. */
const RECENT_POSTS = 3;

// O mesmo HTML é montado no navegador (RecentArticles em HomePage.tsx): mude os dois juntos.
function buildRecentPostsHtml(posts, isEn) {
  const base = isEn ? '/en/blog' : '/blog';
  const items = posts
    .map((post) => `<li><h3><a href="${escapeHtml(`${base}/${encodeURIComponent(post.slug)}`)}">${escapeHtml(post.title)}</a></h3><p>${escapeHtml(post.excerpt || post.description || '')}</p></li>`)
    .join('');
  return `<section class="featured recent" aria-labelledby="recent-heading"><h2 id="recent-heading">${isEn ? 'Recent articles' : 'Artigos recentes'}</h2><ul class="featured-list">${items}</ul><p><a href="${base}">${isEn ? 'See all articles' : 'Ver todos os artigos'}</a></p></section>`;
}

/** Página inicial pronta do build, com os artigos mais recentes no lugar do marcador. */
async function renderHome(lang) {
  // Sem cache: logo após um deploy, um molde antigo apontaria para arquivos que já não existem.
  const shell = await getFrontendPage(lang === 'en' ? '/en/index.html' : '/index.html', 0);
  const recent = readPosts()
    .filter((p) => normalizeLang(p) === lang)
    .slice(0, RECENT_POSTS)
    .map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt || p.description || '' }));
  if (!recent.length) return shell;
  return shell
    .replace('<div data-recent-posts="true"></div>', () => buildRecentPostsHtml(recent, lang === 'en'))
    .replace('</body>', () => `${initialDataScript({ lang, recent })}</body>`);
}

/** Mesmo valor de POSTS_PER_PAGE em frontend/src/data/posts.ts. */
const POSTS_PER_PAGE = 5;
const pageCountOf = (posts) => Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));

function buildPaginationHtml(page, pageCount, isEn) {
  if (pageCount < 2) return '';
  const base = isEn ? '/en/blog' : '/blog';
  const link = (n, label, attrs = '') =>
    `<a class="page-link" href="${n === 1 ? base : `${base}?page=${n}`}"${attrs}>${label}</a>`;
  const numbers = Array.from({ length: pageCount }, (_, i) => i + 1).map((n) =>
    link(n, `${isEn ? 'Page' : 'Página'} ${n}`, n === page ? ' aria-current="page"' : ''),
  );
  return `<nav class="pagination" aria-label="${isEn ? 'Article pages' : 'Páginas de artigos'}">${[
    page > 1 ? link(page - 1, isEn ? '← Previous page' : '← Página anterior') : '',
    ...numbers,
    page < pageCount ? link(page + 1, isEn ? 'Next page →' : 'Próxima página →') : '',
  ].join('')}</nav>`;
}

/** Cada página da lista tem título, descrição, canonical e hreflang próprios. */
function pagedHead(html, { page, pageCount, isEn, hasAlternate }) {
  const url = `${SITE_URL}${isEn ? '/en/blog' : '/blog'}`;
  const suffix = isEn ? ` — Page ${page}` : ` — Página ${page}`;
  const intro = isEn ? `Page ${page} of ${pageCount}. ` : `Página ${page} de ${pageCount}. `;
  return html
    .replace('</title>', () => `${suffix}</title>`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content="[^"]*)"/g, (_, head) => `${head}${suffix}"`)
    .replace(
      /(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")/g,
      (_, head) => `${head}${intro}`,
    )
    .replace(`<link rel="canonical" href="${url}"`, `<link rel="canonical" href="${url}?page=${page}"`)
    .replace(`<meta property="og:url" content="${url}"`, `<meta property="og:url" content="${url}?page=${page}"`)
    .replace(/\s*<link rel="alternate" hreflang="[^"]*" href="([^"]*)" \/>/g, (tag, href) =>
      hasAlternate ? tag.replace(href, `${href}?page=${page}`) : '',
    );
}

/** HTML da página pedida, ou null quando ela não existe. */
async function renderBlogList(lang, page = 1) {
  const isEn = lang === 'en';
  const allPosts = readPosts().map((p) => ({ ...p, lang: normalizeLang(p) }));
  const posts = allPosts.filter((p) => p.lang === lang);
  const pageCount = pageCountOf(posts);
  if (page > pageCount) return null;
  const shell = await getFrontendPage(isEn ? '/en/blog/index.html' : '/blog/index.html');
  const hasAlternate = page <= pageCountOf(allPosts.filter((p) => p.lang !== lang));
  const html = page === 1 ? shell : pagedHead(shell, { page, pageCount, isEn, hasAlternate });
  const shown = posts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  // Function replacers throughout: post text may contain "$$", which a string replacement eats.
  return html
    .replace(
      /<p class="post-meta" role="status">[^<]*<\/p>/,
      () => buildPostListHtml(shown, isEn) + buildPaginationHtml(page, pageCount, isEn),
    )
    .replace('</body>', () => `${initialDataScript({ lang, posts })}</body>`);
}

const execFileAsync = promisify(execFile);
const WEBP_WIDTH = '1400';
const webpJobs = new Map();

/** As páginas fixas do site, como o build do frontend as gravou. */
async function getSiteRoutes() {
  try {
    const routes = JSON.parse(await getFrontendPage('/routes.json'));
    if (Array.isArray(routes) && routes.length) return routes;
  } catch {
    // frontend fora do ar ou ainda sem routes.json
  }
  return FALLBACK_ROUTES;
}

const imageSizes = new Map();

/** Largura e altura lidas do cabeçalho de PNG, JPEG, GIF ou WebP. */
function readImageSize(buf) {
  if (buf.length >= 24 && buf.toString('latin1', 1, 4) === 'PNG') {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 10 && buf.toString('latin1', 0, 3) === 'GIF') {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  if (buf.length >= 30 && buf.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = buf.toString('latin1', 12, 16);
    if (chunk === 'VP8X') return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
    if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') {
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let rotated = false;
    for (let at = 2; at + 9 < buf.length && buf[at] === 0xff; at += 2 + buf.readUInt16BE(at + 2)) {
      const marker = buf[at + 1];
      // Fotos de celular podem estar deitadas no arquivo e em pé na tela (EXIF 5 a 8).
      if (marker === 0xe1 && buf.toString('latin1', at + 4, at + 8) === 'Exif') {
        rotated = exifOrientation(buf.subarray(at + 10, at + 2 + buf.readUInt16BE(at + 2))) >= 5;
      }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        const height = buf.readUInt16BE(at + 5);
        const width = buf.readUInt16BE(at + 7);
        return rotated ? { width: height, height: width } : { width, height };
      }
    }
  }
  return undefined;
}

function exifOrientation(tiff) {
  if (tiff.length < 8) return 1;
  const little = tiff.toString('latin1', 0, 2) === 'II';
  const u16 = (at) => (little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at));
  const start = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  if (start + 2 > tiff.length) return 1;
  for (let i = 0; i < u16(start); i++) {
    const entry = start + 2 + i * 12;
    if (entry + 10 > tiff.length) break;
    if (u16(entry) === 0x0112) return u16(entry + 8);
  }
  return 1;
}

function uploadImageSize(url) {
  const name = String(url || '').match(/^\/api\/uploads\/([a-zA-Z0-9._-]+)$/)?.[1];
  if (!name) return undefined;
  if (imageSizes.has(name)) return imageSizes.get(name);
  try {
    const size = readImageSize(fs.readFileSync(path.join(UPLOADS_DIR, name)));
    if (size) imageSizes.set(name, size);
    return size;
  } catch {
    return undefined;
  }
}

/** Cópia do artigo com as dimensões das imagens, para a página reservar o espaço. */
function withImageSizes(post) {
  return {
    ...post,
    sections: (post.sections || []).map((section) => {
      const size = section.image && uploadImageSize(section.image.url?.trim());
      return size ? { ...section, image: { ...section.image, ...size } } : section;
    }),
  };
}

/** Articles load this lighter copy. The original URL stays valid: other sites link to it. */
function webpUrl(url) {
  return /^\/api\/uploads\/[a-zA-Z0-9._-]+\.(png|jpe?g)$/i.test(url) ? `${url}.webp` : url;
}

/** Writes "<original>.webp" next to the original, once. Concurrent requests share the same job. */
function ensureWebp(source) {
  const target = `${source}.webp`;
  if (!webpJobs.has(target)) {
    const temp = `${target}.tmp`;
    const convert = (resize) =>
      execFileAsync('cwebp', ['-quiet', '-q', '80', ...resize, source, '-o', temp], { timeout: 20_000 });
    const job = convert(['-resize_mode', 'down_only', '-resize', WEBP_WIDTH, '0'])
      // Older cwebp has no -resize_mode: keep the size rather than enlarge small images.
      .catch(() => convert([]))
      .then(() => fs.promises.rename(temp, target))
      .finally(() => webpJobs.delete(target));
    webpJobs.set(target, job);
  }
  return webpJobs.get(target);
}

function buildLlmsTxt(base, posts) {
  const list = (lang, prefix) =>
    posts
      .filter((p) => normalizeLang(p) === lang)
      .map((p) => {
        const summary = String(p.description || p.excerpt || '').replace(/\s+/g, ' ').trim();
        const title = String(p.title || '').replace(/[[\]\r\n]/g, ' ').trim();
        return `- [${title}](${SITE_URL}${prefix}${encodeURIComponent(p.slug)})${summary ? `: ${summary}` : ''}`;
      })
      .join('\n');
  const pt = list('pt-BR', '/blog/');
  const en = list('en', '/en/blog/');
  return [
    base.trimEnd(),
    ...(pt ? [`## Artigos em português\n${pt}`] : []),
    ...(en ? [`## Articles in English\n${en}`] : []),
  ].join('\n\n') + '\n';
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

  const rawSeoTitle = String(post.seoTitle || '').trim();
  const titleSuffix = ' — Wescley Júnior';
  const fullTitle = `${post.title}${titleSuffix}`;
  // Sem limite oficial de tamanho: o nome do autor sai quando não cabe, o assunto nunca é cortado.
  const title = rawSeoTitle || (fullTitle.length <= 60 ? fullTitle : post.title);
  const rawSeoDescription = String(post.seoDescription || '').trim();
  const description =
    rawSeoDescription || truncateSeoText(post.description || post.excerpt || '', 155);
  const tags = Array.isArray(post.tags) ? post.tags.filter((t) => typeof t === 'string' && t.trim()) : [];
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
    `<meta name="author" content="Wescley Júnior Gonçalves Navarro" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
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
    description: description || undefined,
    // Só imagem que aparece no artigo entra no dado estruturado.
    image: ogImage === `${SITE_URL}/og-image.png` ? undefined : ogImage,
    url: canonicalUrl,
    datePublished: datePublished || undefined,
    dateModified: dateModified || undefined,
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

  const crumbs = [
    { name: isEn ? 'Home' : 'Início', item: isEn ? `${SITE_URL}/en` : `${SITE_URL}/` },
    { name: 'Blog', item: isEn ? `${SITE_URL}/en/blog` : `${SITE_URL}/blog` },
    { name: post.title, item: canonicalUrl },
  ];
  const breadcrumbLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, ...crumb })),
  }).replace(/<\//g, '<\\/');
  headTags.push(`<script type="application/ld+json">${breadcrumbLd}</script>`);

  return headTags.join('\n    ');
}

function buildBlogPostBodyHtml(post, related, projects) {
  const isEn = normalizeLang(post) === 'en';
  const tags = Array.isArray(post?.tags)
    ? post.tags.filter((t) => typeof t === 'string' && t.trim())
    : [];
  const sections = Array.isArray(post?.sections) ? post.sections : [];
  const datePublished = String(post?.datePublished || '');
  const dateModified = String(post?.dateModified || '');
  const readTime = String(post?.readTime || '');
  const lead = String(post?.description || post?.excerpt || '');

  const metaParts = [
    `<span>${isEn ? 'By' : 'Por'} <a href="${isEn ? '/en/about' : '/sobre'}" rel="author">Wescley Júnior Gonçalves Navarro</a></span>`,
    ...(datePublished
      ? [`<span>·</span><time datetime="${escapeHtml(datePublished)}">${escapeHtml(datePublished)}</time>`]
      : []),
    ...(dateModified > datePublished
      ? [`<span>·</span><span>${isEn ? 'Updated' : 'Atualizado em'} <time datetime="${escapeHtml(dateModified)}">${escapeHtml(dateModified)}</time></span>`]
      : []),
    ...(readTime ? [`<span>·</span><span>${escapeHtml(readTime)}</span>`] : []),
  ].join('');

  const tagsHtml =
    tags.length > 0
      ? `<div class="tag-list">${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>`
      : '';

  const firstImage = sections.findIndex((s) => typeof s?.image?.url === 'string' && s.image.url.trim());
  const sectionsHtml = sections
    .map((section, index) => {
      const headingHtml = section?.heading ? `<h2>${escapeHtml(section.heading)}</h2>` : '';
      const imageHtml =
        typeof section?.image?.url === 'string' && section.image.url.trim()
          ? `<figure><img src="${escapeHtml(webpUrl(section.image.url.trim()))}" alt="${escapeHtml(section.image.alt || section.heading || post.title)}"${section.image.width ? ` width="${section.image.width}" height="${section.image.height}"` : ''} ${index === firstImage ? 'fetchpriority="high"' : 'loading="lazy"'} />${section.image.alt ? `<figcaption>${escapeHtml(section.image.alt)}</figcaption>` : ''}</figure>`
          : '';
      const paragraphsHtml = Array.isArray(section?.paragraphs)
        ? section.paragraphs
            .filter((p) => typeof p === 'string' && p.trim())
            .map(renderParagraphHtml)
            .join('')
        : '';
      const codeHtml =
        typeof section?.code === 'string' && section.code.trim()
          ? `<pre><code>${escapeHtml(section.code)}</code></pre>`
          : '';
      return `<section>${headingHtml}${paragraphsHtml}${codeHtml}${imageHtml}</section>`;
    })
    .join('');

  const relatedHtml =
    related.length > 0
      ? `<nav class="related-posts"><h2>${isEn ? 'Read next' : 'Leia também'}</h2><ul>${related
          .map((p) => `<li><a href="${isEn ? '/en/blog' : '/blog'}/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></li>`)
          .join('')}</ul></nav>`
      : '';

  const projectsHtml =
    projects.length > 0
      ? `<nav class="related-posts"><h2>${isEn ? 'Related project' : 'Projeto relacionado'}</h2><ul>${projects
          .map((p) => `<li><a href="${escapeHtml(p.path)}">${escapeHtml(p.title)}</a></li>`)
          .join('')}</ul></nav>`
      : '';

  return [
    `<article data-ssr-fallback="true" class="page-blog-post">`,
    `<nav class="back-nav" aria-label="${isEn ? 'Article navigation' : 'Navegação do artigo'}"><a href="${isEn ? '/en/blog' : '/blog'}">${isEn ? '← Back to all articles' : '← Voltar para todos os artigos'}</a></nav>`,
    `<header class="page-header">`,
    `<div class="post-meta">${metaParts}</div>`,
    `<h1>${escapeHtml(post.title)}</h1>`,
    lead ? `<p class="lead">${escapeHtml(lead)}</p>` : '',
    tagsHtml,
    `</header>`,
    // Stops Cloudflare from replacing e-mails in code samples with "[email protected]".
    `<!--email_off--><div class="article-content">${sectionsHtml}</div><!--/email_off-->`,
    projectsHtml,
    relatedHtml,
    `</article>`,
  ].join('');
}

function buildSitemapXml(posts, routes) {
  const renderXhtmlLinks = (ptUrl, enUrl) => [
    `    <xhtml:link rel="alternate" hreflang="pt-BR" href="${escapeXml(ptUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(ptUrl)}" />`,
  ];

  const staticBlocks = routes.flatMap((pair) => {
    const ptLoc = `${SITE_URL}${pair.pt}`;
    const enLoc = `${SITE_URL}${pair.en}`;
    const links = renderXhtmlLinks(ptLoc, enLoc);
    const images = (pair.images || []).map(
      (url) => `    <image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`,
    );
    return [ptLoc, enLoc].map((loc) => {
      // The blog index changes whenever an article does, and the home page whenever one is published.
      const pageDate = loc === enLoc ? pair.lastmodEn || pair.lastmod : pair.lastmod;
      const lastmod =
        pair.pt === '/blog' || pair.pt === '/'
          ? posts
              .filter((p) => normalizeLang(p) === (loc === enLoc ? 'en' : 'pt-BR'))
              .map((p) => String((pair.pt === '/blog' && p.dateModified) || p.datePublished || ''))
              .reduce((a, b) => (b > a ? b : a), pageDate || '')
          : pageDate;
      return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''}
${[...links, ...images].join('\n')}
  </url>`;
    });
  });

  const postBlocks = posts.map((post) => {
    const lang = normalizeLang(post);
    const isEn = lang === 'en';
    const loc = `${SITE_URL}${isEn ? '/en/blog/' : '/blog/'}${encodeURIComponent(post.slug)}`;
    const lastmod = String(post.dateModified || post.datePublished || '');
    const sibling = findSiblingPost(posts, post);
    const links = sibling
      ? renderXhtmlLinks(
          isEn ? `${SITE_URL}/blog/${encodeURIComponent(sibling.slug)}` : loc,
          isEn ? loc : `${SITE_URL}/en/blog/${encodeURIComponent(sibling.slug)}`,
        )
      : [];

    return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''}${links.length > 0 ? `\n${links.join('\n')}` : ''}
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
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
      const pubDate = post.datePublished ? new Date(`${post.datePublished}T12:00:00Z`).toUTCString() : '';
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
${pubDate ? `      <pubDate>${escapeXml(pubDate)}</pubDate>\n` : ''}      <description>${escapeXml(post.description || post.excerpt || '')}</description>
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

// Overridable so tests can point at a fake API without waiting between attempts.
const GEMINI_API_BASE = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com';
const GEMINI_RETRY_MS = Number(process.env.GEMINI_RETRY_MS || 2000);
// Time the chosen model has before the reserve takes over, and the limit for the whole translation.
// The total stays below nginx's timeout for this route (95 s) and Cloudflare's (100 s).
const GEMINI_PRIMARY_MS = Number(process.env.GEMINI_PRIMARY_MS || 45_000);
const GEMINI_TOTAL_MS = Number(process.env.GEMINI_TOTAL_MS || 90_000);
const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';

// An overloaded model (503) gets three attempts, then the reserve model one.
// Any other answer, including the quota error 429, is returned at once.
/** A failure that a second request usually solves. */
class GeminiRetryable extends Error {}

async function callGemini(model, apiKey, body, start, lastTry) {
  const attempts = [model, model, model];
  if (model !== GEMINI_FALLBACK_MODEL) attempts.push(GEMINI_FALLBACK_MODEL);
  let apiRes;
  for (let i = 0; i < attempts.length; i++) {
    const current = attempts[i];
    const isReserve = current === GEMINI_FALLBACK_MODEL;
    // Chosen as the main model, the reserve keeps time back for a second try.
    const fullTime = isReserve && (model !== GEMINI_FALLBACK_MODEL || lastTry);
    const timeLeft = (fullTime ? GEMINI_TOTAL_MS : GEMINI_PRIMARY_MS) - (Date.now() - start);
    try {
      apiRes = await fetch(`${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(current)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal: AbortSignal.timeout(Math.max(timeLeft, 1)),
      });
    } catch (err) {
      if (err.name !== 'TimeoutError') throw err;
      if (isReserve) throw new GeminiRetryable('O Gemini demorou demais para responder. Tente de novo em instantes.');
      i = attempts.length - 2; // a slow model is not retried: go straight to the reserve
      continue;
    }
    if (apiRes.status !== 503 || i === attempts.length - 1) return { apiRes, usedModel: current };
    await new Promise((resolve) => setTimeout(resolve, GEMINI_RETRY_MS * (i + 1)));
  }
}

/** One request to Gemini, answered with the parsed translation. */
async function askGemini(model, requestBody, start, lastTry) {
  const { apiRes, usedModel } = await callGemini(model, GEMINI_API_KEY, requestBody, start, lastTry);

  const apiData = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    if (apiRes.status === 429) {
      throw new Error(
        'Limite de requisições/tokens do Gemini atingido (HTTP 429). Aguarde cerca de 1 minuto ou troque de modelo/chave. Nenhuma nova tentativa automática foi feita para não gastar mais cota.',
      );
    }
    const msg = apiData?.error?.message || `Gemini API error HTTP ${apiRes.status}`;
    // 503 was already retried by callGemini.
    throw apiRes.status >= 500 && apiRes.status !== 503 ? new GeminiRetryable(msg) : new Error(msg);
  }

  const rawText = apiData?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new GeminiRetryable('Resposta vazia da API do Google AI Studio.');
  }
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return { parsed: JSON.parse(cleaned), usedModel };
  } catch {
    throw new GeminiRetryable('O Gemini devolveu uma resposta malformada. Tente de novo.');
  }
}

async function translatePostWithGemini({ model, post }) {
  if (!GEMINI_API_KEY) {
    throw new Error(
      'Chave API do Google AI Studio não configurada. Defina GEMINI_API_KEY no .env do servidor.',
    );
  }
  const effectiveModel = String(model || GEMINI_DEFAULT_MODEL).trim();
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

  const requestBody = JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(inputPayload) }] }],
    generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
  });
  // One new try for a broken answer or a passing server error, inside the same total time.
  const start = Date.now();
  let answer;
  try {
    answer = await askGemini(effectiveModel, requestBody, start, false);
  } catch (err) {
    if (!(err instanceof GeminiRetryable) || Date.now() - start >= GEMINI_TOTAL_MS) throw err;
    console.warn(`[translate] trying again: ${err.message}`);
    answer = await askGemini(effectiveModel, requestBody, start, true);
  }
  const { parsed, usedModel } = answer;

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
    usedModel,
    slug: slugify(parsed?.slug || translatedTitle) || 'english-article',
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

/** Resposta pública com ETag: robô ou navegador que já tem a mesma versão recebe 304, sem corpo. */
function sendCacheable(req, res, type, cache, body) {
  // Fraco (W/): o nginx e a CDN comprimem o corpo e descartariam um ETag forte.
  const etag = `W/"${createHash('sha1').update(body).digest('base64url')}"`;
  const headers = { 'Content-Type': type, 'Cache-Control': cache, ETag: etag };
  if (String(req.headers['if-none-match'] || '').split(',').some((tag) => tag.trim() === etag)) {
    res.writeHead(304, headers);
    return res.end();
  }
  res.writeHead(200, headers);
  return res.end(req.method === 'HEAD' ? undefined : body);
}

function sendNotFoundPage(req, res, template, isEn, { name, lead }) {
  const head = [
    `<title>${name} — Wescley Júnior</title>`,
    '<meta name="robots" content="noindex, follow" />',
  ].join('\n    ');
  const actions = isEn
    ? '<a href="/en/blog" class="btn btn-primary">Back to blog</a><a href="/en" class="btn btn-secondary">Home page</a>'
    : '<a href="/blog" class="btn btn-primary">Voltar para o blog</a><a href="/" class="btn btn-secondary">Página inicial</a>';
  const body = `<main data-ssr-fallback="true" class="page-not-found"><div class="container"><section class="not-found-card page-header"><p class="eyebrow">${isEn ? '404 Error' : 'Erro 404'} · ${name}</p><h1>${name}</h1><p class="lead">${lead}</p><div class="hero-actions">${actions}</div></section></div></main>`;
  let html = template.replace('<!--app-head-->', head).replace('<!--app-html-->', body);
  if (isEn) html = html.replace('<html lang="pt-BR">', '<html lang="en">');
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(req.method === 'HEAD' ? undefined : html);
}

async function handleRequest(req, res) {
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  const pathname = reqUrl.pathname;

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/sitemap.xml') {
    const xml = buildSitemapXml(readPosts(), await getSiteRoutes());
    return sendCacheable(req, res, 'application/xml; charset=utf-8', 'public, max-age=300', xml);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/llms.txt') {
    const text = buildLlmsTxt(await getFrontendPage('/llms-base.txt'), readPosts());
    return sendCacheable(req, res, 'text/plain; charset=utf-8', 'public, max-age=300', text);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/rss.xml') {
    const rss = buildRssXml(readPosts(), 'pt-BR');
    return sendCacheable(req, res, 'application/rss+xml; charset=utf-8', 'public, max-age=300', rss);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/en/rss.xml') {
    const rss = buildRssXml(readPosts(), 'en');
    return sendCacheable(req, res, 'application/rss+xml; charset=utf-8', 'public, max-age=300', rss);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && (pathname === '/' || pathname === '/en')) {
    try {
      const html = await renderHome(pathname === '/en' ? 'en' : 'pt-BR');
      return sendCacheable(req, res, 'text/html; charset=utf-8', 'no-cache', html);
    } catch (err) {
      // O nginx serve a página estática no 503.
      console.error('[blog-api] error rendering home:', err);
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '120' });
      return res.end('Service Unavailable');
    }
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && (pathname === '/blog' || pathname === '/en/blog')) {
    const isEn = pathname === '/en/blog';
    const pageParam = reqUrl.searchParams.get('page');
    if (pageParam === '1') {
      // A primeira página tem um endereço só.
      reqUrl.searchParams.delete('page');
      res.writeHead(301, { Location: `${pathname}${reqUrl.search}` });
      return res.end();
    }
    const page = pageParam === null ? 1 : /^[1-9]\d{0,5}$/.test(pageParam) ? Number(pageParam) : Infinity;
    const html = await renderBlogList(isEn ? 'en' : 'pt-BR', page);
    if (html === null) {
      return sendNotFoundPage(req, res, await getFrontendPage('/blog-template.html'), isEn, isEn
        ? { name: 'Page not found', lead: 'This page of the article list does not exist.' }
        : { name: 'Página não encontrada', lead: 'Esta página da lista de artigos não existe.' });
    }
    return sendCacheable(req, res, 'text/html; charset=utf-8', 'no-cache', html);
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
      const template = await getFrontendPage('/blog-template.html');
      // Same header and footer as the rest of the site around the article.
      const shell = rootContent(await getFrontendPage(isEnRoute ? '/en/blog/index.html' : '/blog/index.html'));
      const inShell = (content) =>
        shell.replace(/<article class="page-blog">[\s\S]*<\/article>/, () => content);
      const posts = readPosts();
      const found = posts.find((p) => p.slug === slug && normalizeLang(p) === targetLang);

      if (found) {
        const post = withImageSizes(found);
        const related = findRelatedPosts(posts, post);
        const projects = findPostProjects(await getSiteRoutes(), post);
        const data = {
          lang: targetLang,
          post: { ...post, lang: targetLang, alternateSlug: findSiblingPost(posts, post)?.slug, related, projects },
        };
        let html = template
          .replace('<!--app-head-->', () => buildBlogPostHeadTags(post, posts))
          .replace('<!--app-html-->', () => inShell(buildBlogPostBodyHtml(post, related, projects)))
          .replace('</body>', () => `${initialDataScript(data)}</body>`);
        if (isEnRoute) {
          html = englishShell(html);
        }
        return sendCacheable(req, res, 'text/html; charset=utf-8', 'public, max-age=300', html);
      }

      const moved = posts.find((p) => normalizeLang(p) === targetLang && p.previousSlugs?.includes(slug));
      if (moved) {
        res.writeHead(301, { Location: postPath(moved) });
        return res.end();
      }

      return sendNotFoundPage(req, res, template, isEnRoute, isEnRoute
        ? { name: 'Article not found', lead: 'The requested article does not exist or has been moved.' }
        : { name: 'Artigo não encontrado', lead: 'O artigo solicitado não existe ou foi movido.' });
    } catch (err) {
      console.error('[blog-api] error rendering blog post HTML:', err);
      // Falha passageira: 503 pede ao rastreador para voltar depois.
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '120' });
      return res.end('Service Unavailable');
    }
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname === '/api/contact') {
    let body;
    try {
      body = await readJsonBody(req, 32 * 1024);
    } catch (err) {
      // req.destroyed também é verdadeiro depois de um corpo lido até o fim.
      if (req.socket.destroyed) return res.destroy();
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

    deliverContact(entry).catch((err) => {
      console.error(`[contact] id=${entry.id} unexpected error:`, err);
    });

    return sendJson(res, 202, { ok: true, id: entry.id });
  }

  if (req.method === 'GET' && pathname === '/api/studio/me') {
    if (!requireStudio(req, res)) return;
    // Says which protections are configured, never the values.
    return sendJson(res, 200, { ok: true, proxySecret: Boolean(STUDIO_PROXY_SECRET), gemini: Boolean(GEMINI_API_KEY) });
  }

  if (req.method === 'GET' && pathname.startsWith('/api/uploads/')) {
    const filename = decodeURIComponent(pathname.slice('/api/uploads/'.length));
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      return sendJson(res, 400, { error: 'Invalid filename' });
    }
    const filePath = path.join(UPLOADS_DIR, filename);
    const original = filename.match(/^(.+\.(?:png|jpe?g))\.webp$/i)?.[1];
    if (original && !fs.existsSync(filePath) && fs.existsSync(path.join(UPLOADS_DIR, original))) {
      try {
        await ensureWebp(path.join(UPLOADS_DIR, original));
      } catch (err) {
        console.error('[blog-api] webp conversion failed:', err);
        res.writeHead(302, { Location: `/api/uploads/${original}`, 'Cache-Control': 'no-store' });
        return res.end();
      }
    }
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

  if (req.method === 'POST' && pathname === '/api/studio/uploads') {
    if (!requireStudio(req, res)) return;
    try {
      // O Studio manda JSON com a imagem em base64; por requisição dá para mandar o próprio arquivo.
      const direct = String(req.headers['content-type'] || '').match(/^image\/(png|jpeg|jpg|webp|gif)$/);
      let match = direct;
      let buffer;
      if (direct) {
        buffer = await readBody(req);
        if (!readImageSize(buffer)) return sendJson(res, 400, { error: 'O arquivo enviado não é uma imagem válida.' });
      } else {
        const body = await readJsonBody(req);
        const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
        match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          return sendJson(res, 400, { error: 'Formato de imagem inválido (use PNG, JPG, WEBP ou GIF).' });
        }
        buffer = Buffer.from(match[2], 'base64');
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      if (buffer.length > 5 * 1024 * 1024) {
        return sendJson(res, 400, { error: 'Imagem excede 5 MB.' });
      }
      if (!IMAGE_SIGNATURES[ext](buffer)) {
        return sendJson(res, 400, { error: 'O arquivo não é uma imagem válida.' });
      }
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
      if (ext === 'png' || ext === 'jpg') {
        // A failed conversion must not lose the upload: the article falls back to the original.
        await ensureWebp(path.join(UPLOADS_DIR, filename)).catch((err) =>
          console.error('[blog-api] webp conversion failed:', err),
        );
      }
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
      ...withImageSizes(post),
      lang: normalizeLang(post),
      alternateSlug: sibling?.slug,
      related: findRelatedPosts(posts, post),
      projects: findPostProjects(await getSiteRoutes(), post),
    });
  }

  if (req.method === 'POST' && pathname === '/api/studio/translate') {
    if (!requireStudio(req, res)) return;
    try {
      const body = await readJsonBody(req);
      const translated = await translatePostWithGemini({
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

  if (req.method === 'POST' && (pathname === '/api/studio/articles' || pathname === '/api/studio/articles/preview')) {
    if (!requireStudio(req, res)) return;
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
    return sendJson(res, ...publishArticle(body, pathname.endsWith('/preview')));
  }

  if (req.method === 'GET' && pathname.startsWith('/api/studio/articles/')) {
    if (!requireStudio(req, res)) return;
    const slug = decodeURIComponent(pathname.slice('/api/studio/articles/'.length));
    const posts = readPosts();
    const found = posts.find((p) => p.slug === slug || keyOf(p) === slug);
    if (!found) return sendJson(res, 404, { error: `Nenhum artigo com o endereço "${slug}".` });
    const version = (lang) => posts.find((p) => keyOf(p) === keyOf(found) && normalizeLang(p) === lang);
    const [pt, en] = [version('pt-BR'), version('en')];
    return sendJson(res, 200, { editing: keyOf(found), pt: pt && articleSource(pt), en: en && articleSource(en) });
  }

  if (req.method === 'POST' && pathname === '/api/studio/posts/pair') {
    if (!requireStudio(req, res)) return;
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
      const invalid = checkPost(pt) || checkPost(en);
      if (invalid) return sendJson(res, 400, { error: invalid });
      const saved = savePair(withLists(pt), withLists(en), body.editing);
      if (saved.conflict) return sendJson(res, 409, conflictError(saved.conflict));
      return sendJson(res, 200, { pt: saved.pt, en: saved.en });
    } catch (err) {
      return sendJson(res, err?.status || 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
  }

  if (req.method === 'POST' && pathname === '/api/studio/posts') {
    if (!requireStudio(req, res)) return;
    try {
      const post = await readJsonBody(req);
      if (!post || typeof post.slug !== 'string' || !post.slug.trim() || typeof post.title !== 'string') {
        return sendJson(res, 400, { error: 'Invalid post payload' });
      }
      const invalid = checkPost(post);
      if (invalid) return sendJson(res, 400, { error: invalid });
      const lang = normalizeLang(post);
      const { editing, ...fields } = withLists(post);
      const draft = { ...fields, lang, translationKey: post.translationKey || post.slug };
      const existing = readPosts();
      const taken = findConflict(existing, draft, editing);
      if (taken) return sendJson(res, 409, conflictError(taken));
      const previous = findPrevious(existing, draft);
      const hasSibling = existing.some((p) => keyOf(p) === draft.translationKey && normalizeLang(p) !== lang);
      const result = applyHistory(draft, previous, !previous && hasSibling);
      const normalizedPost = result.post;
      const posts = existing.filter(
        (p) => p !== previous && !(p.slug === normalizedPost.slug && normalizeLang(p) === lang),
      );
      posts.unshift(normalizedPost);
      writePosts(posts);
      notifyIndexNow(changedUrls(result, previous));
      return sendJson(res, 200, normalizedPost);
    } catch (err) {
      return sendJson(res, err?.status || 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/studio/posts/')) {
    if (!requireStudio(req, res)) return;
    const slug = decodeURIComponent(pathname.slice('/api/studio/posts/'.length));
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
    const removed = posts.filter((p) => !next.includes(p));
    if (removed.length) {
      // Também a tradução que ficou: ela perdeu o hreflang.
      const siblings = next.filter((p) => removed.some((r) => r.translationKey && r.translationKey === p.translationKey));
      notifyIndexNow([
        ...new Set([...removed, ...siblings].flatMap((p) => [listUrl(p), `${SITE_URL}${postPath(p)}`])),
      ]);
    }
    return sendJson(res, 200, { ok: true, removed: posts.length - next.length });
  }

  return sendJson(res, 404, { error: 'Not found' });
}

// Nothing a visitor sends may take the process down.
const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    const badRequest = err instanceof URIError || err?.code === 'ERR_INVALID_URL';
    if (!badRequest) console.error('[blog-api] unhandled request error:', err);
    if (res.headersSent) return res.destroy();
    if (err instanceof PostsUnreadableError) {
      res.setHeader('Retry-After', '120');
      return sendJson(res, err.status, { error: err.message });
    }
    sendJson(res, badRequest ? 400 : 500, { error: badRequest ? 'Bad request' : 'Internal Server Error' });
  });
});

ensureDataFile();
backupPosts();
setTimeout(retryPendingContacts, 15_000);
setInterval(retryPendingContacts, 5 * 60 * 1000);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[blog-api] listening on :${PORT}`);
  if (!STUDIO_PROXY_SECRET) console.warn('[blog-api] STUDIO_PROXY_SECRET vazio: o Studio confia só no cabeçalho do authentik');
});
