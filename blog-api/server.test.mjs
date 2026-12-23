import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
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
const frontend = http.createServer((req, res) => {
  res.end(
    req.url === '/blog-template.html'
      ? shell('<!--app-html-->')
      : shell('<header>menu</header><main><div class="container"><article class="page-blog"><section class="blog-list" aria-label="x"><p class="post-meta" role="status">Carregando</p></section></article></div></main>'),
  );
});

before(async () => {
  await new Promise((resolve) => frontend.listen(3998, '127.0.0.1', resolve));
  proc = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), STUDIO_USERS: 'wescley', FRONTEND_URL: 'http://127.0.0.1:3998', DATA_FILE: path.join(dir, 'posts.json'), GEMINI_API_BASE: 'http://127.0.0.1:3997', GEMINI_RETRY_MS: '5' },
  });
  await new Promise((resolve) => proc.stdout.once('data', resolve));
});
after(() => {
  proc.kill();
  frontend.close();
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

test('formulário de contato recusa corpo grande demais', async () => {
  const res = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    body: JSON.stringify({ message: 'a'.repeat(100_000) }),
  }).catch(() => ({ status: 'reset' }));
  assert.ok(res.status === 413 || res.status === 'reset', String(res.status));
});

test('translation retries an overloaded model, then uses the reserve model', async () => {
  const calls = [];
  const gemini = http.createServer((req, res) => {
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
    body: JSON.stringify({ apiKey: 'test-key', model: 'gemini-helium', post: { title: 'Olá', blocks: [] } }),
  });
  const data = await res.json();
  gemini.close();
  assert.equal(res.status, 200);
  assert.equal(data.usedModel, 'gemini-3.5-flash-lite');
  assert.deepEqual(calls, ['gemini-helium', 'gemini-helium', 'gemini-helium', 'gemini-3.5-flash-lite']);
});
