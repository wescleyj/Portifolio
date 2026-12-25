import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { markdownToSections, readTime, sectionsToMarkdown, slugify } from './articles.mjs';

const PORT = 3989;
const BASE = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-articles-'));
const DATA_FILE = path.join(dir, 'posts.json');
const pings = [];
const indexnow = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', () => {
    pings.push(...JSON.parse(raw).urlList);
    res.end();
  });
});
let proc;

before(async () => {
  await new Promise((resolve) => indexnow.listen(3988, '127.0.0.1', resolve));
  proc = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), STUDIO_USERS: 'wescley', DATA_FILE, INDEXNOW_URL: 'http://127.0.0.1:3988' },
  });
  await new Promise((resolve) => proc.stdout.once('data', resolve));
});
after(() => {
  proc.kill();
  indexnow.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
beforeEach(() => {
  fs.writeFileSync(DATA_FILE, '[]');
  pings.length = 0;
});

const login = { 'X-Authentik-Username': 'wescley', 'X-Studio': '1' };
const send = async (url, body) => {
  const res = await fetch(`${BASE}/api/studio/articles${url}`, { method: 'POST', headers: login, body: JSON.stringify(body) });
  await new Promise((resolve) => setTimeout(resolve, 100));
  return { status: res.status, body: await res.json() };
};
const source = async (slug) => (await fetch(`${BASE}/api/studio/articles/${slug}`, { headers: login })).json();
const saved = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));

const MARKDOWN = `Abertura com **negrito**.

## Por que isso acontece

Um parágrafo.

- um
- dois

\`\`\`js
const a = 1;

const b = 2;
\`\`\`

\`\`\`
outro
\`\`\`

![Diagrama](https://exemplo.com/a.png)

$$E=mc^2$$

Linha curta sem ponto

Fim.`;
const article = (extra = {}) => ({
  pt: { title: 'Olá, Mundo', description: 'Resumo', tags: ['C', 'Linux'], markdown: MARKDOWN },
  en: { title: 'Hello World', description: 'Summary', tags: 'C, Linux', markdown: 'Opening.\n\n## Why\n\nBecause.' },
  ...extra,
});

test('converte Markdown exatamente como o Studio', () => {
  const page = fs.readFileSync(new URL('../frontend/src/pages/BlogStudioPage.tsx', import.meta.url), 'utf-8');
  const data = fs.readFileSync(new URL('../frontend/src/data/posts.ts', import.meta.url), 'utf-8');
  const pick = (code, name) => code.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}\\n`))[0];
  const code = [pick(page, 'slugify'), pick(page, 'buildSections'), pick(page, 'parseRawTextToBlocks'), pick(data, 'estimateReadTime')].join('\n');
  const studio = new Function(`${stripTypeScriptTypes(code)}; return { slugify, buildSections, parseRawTextToBlocks, estimateReadTime };`)();

  const samples = [
    MARKDOWN,
    'Só texto.',
    '### Título\ncolado no texto\n\nhttps://exemplo.com/foto.jpg\n\n![](/api/uploads/x.png)',
    '![a](https://a.co/1.png)\n\n![b](https://a.co/2.png)\n\nTexto.\n\n```\na\n```\n\n![c](https://a.co/3.png)',
    '```\n\n```\n\nTexto com $x$ e pergunta?\n\n\n\nDois pontos:',
  ];
  for (const sample of samples) {
    const expected = studio.buildSections(studio.parseRawTextToBlocks(sample));
    assert.deepEqual(markdownToSections(sample), expected, sample);
    for (const lang of ['pt-BR', 'en']) {
      assert.equal(readTime({ title: 'T', description: 'd', sections: expected, lang }), studio.estimateReadTime('T', 'd', expected, lang));
    }
  }
  assert.equal(slugify('Ação & Reação: C++!'), studio.slugify('Ação & Reação: C++!'));
  assert.deepEqual(markdownToSections(sectionsToMarkdown(markdownToSections(MARKDOWN))), markdownToSections(MARKDOWN));
});

test('exige login e o cabeçalho X-Studio', async () => {
  for (const url of ['', '/preview']) {
    const post = (headers) => fetch(`${BASE}/api/studio/articles${url}`, { method: 'POST', headers, body: JSON.stringify(article()) });
    assert.equal((await post({})).status, 401);
    assert.equal((await post({ 'X-Authentik-Username': 'wescley' })).status, 403);
  }
  assert.equal((await fetch(`${BASE}/api/studio/articles/ola-mundo`)).status, 401);
  assert.deepEqual(saved(), []);
});

test('preview mostra o resultado sem salvar nem avisar; publicar salva o mesmo', async () => {
  const preview = await send('/preview', article());
  assert.equal(preview.status, 200);
  assert.equal(preview.body.saved, false);
  assert.deepEqual(saved(), []);
  assert.deepEqual(pings, []);

  const done = await send('', article());
  assert.deepEqual({ ...done.body, saved: false }, preview.body);
  assert.equal(done.body.saved, true);
  assert.equal(done.body.pt.url, 'https://wescley.dev/blog/ola-mundo');
  assert.equal(done.body.en.url, 'https://wescley.dev/en/blog/hello-world');
  assert.ok(pings.includes(done.body.en.url));
  const [pt, en] = saved();
  assert.deepEqual([pt.translationKey, en.translationKey], ['ola-mundo', 'ola-mundo']);
  assert.deepEqual(en.tags, ['C', 'Linux']);
  assert.equal(pt.excerpt, 'Resumo');
  assert.equal(pt.readTime, '1 min de leitura');
});

test('lista todos os erros de uma vez e não salva nada', async () => {
  const { status, body } = await send('', {
    pt: { title: 'T', tags: [], markdown: '```\naberto\n\n![](/api/uploads/x.png)', body: 'x' },
    en: { title: 'T' },
  });
  assert.equal(status, 400);
  for (const part of ['pt.body', 'pt.description', 'pt.tags', 'sem fechamento', 'texto alternativo', 'en.description', 'en.markdown']) {
    assert.ok(body.errors.some((e) => e.includes(part)), part);
  }
  assert.equal((await send('', { ...article(), dryRun: true })).status, 400);
  assert.deepEqual(saved(), []);
});

test('avisa sobre link quebrado, link do outro idioma e imagem ausente', async () => {
  await send('', article());
  const { body } = await send('/preview', {
    pt: { ...article().pt, title: 'Novo', markdown: 'Veja [a](https://wescley.dev/blog/nao-existe).\n\n![x](/api/uploads/sumiu.png)' },
    en: { ...article().en, title: 'New', markdown: 'See [b](https://wescley.dev/blog/ola-mundo) and [c](https://wescley.dev/en/blog/hello-world).' },
  });
  assert.equal(body.warnings.length, 3);
  assert.match(body.warnings[0], /sumiu\.png/);
  assert.match(body.warnings[1], /nao-existe/);
  assert.match(body.warnings[2], /use https:\/\/wescley\.dev\/en\/blog\/hello-world/);
});

test('artigo novo não substitui outro; editar muda só o que foi enviado', async () => {
  await send('', article());
  assert.equal((await send('', article())).status, 409);
  assert.equal((await send('', { editing: 'nao-existe', pt: {} })).status, 404);

  const [ptBefore, enBefore] = saved();
  pings.length = 0;
  const { status, body } = await send('', { editing: 'hello-world', pt: { title: 'Outro título' } });
  assert.equal(status, 200);
  assert.deepEqual([body.pt.changed, body.en.changed], [true, false]);
  const [pt, en] = saved();
  assert.equal(pt.title, 'Outro título');
  assert.equal(pt.slug, 'ola-mundo');
  assert.deepEqual(pt.sections, ptBefore.sections);
  assert.deepEqual(en, enBefore);
  assert.deepEqual(pings, ['https://wescley.dev/blog', 'https://wescley.dev/blog/ola-mundo']);

  await send('', { editing: 'ola-mundo', pt: { slug: 'novo-endereco' } });
  assert.deepEqual(saved()[0].previousSlugs, ['ola-mundo']);
});

test('ler e reenviar um artigo não muda nada', async () => {
  await send('', article());
  const before = saved();
  const { editing, pt, en } = await source('hello-world');
  assert.equal(pt.lossless, true);
  for (const version of [pt, en]) delete version.lossless;
  const { body } = await send('', { editing, pt, en });
  assert.deepEqual([body.pt?.changed, body.en?.changed], [false, false]);
  assert.deepEqual(saved(), before);
  assert.equal((await fetch(`${BASE}/api/studio/articles/nada`, { headers: login })).status, 404);
});

test('texto longo chega com todos os acentos', async () => {
  const markdown = `a${'ção é '.repeat(60_000)}fim.`;
  await send('', article({ pt: { ...article().pt, markdown } }));
  assert.equal(saved()[0].sections[0].paragraphs[0], markdown);
});

test('imagem pode ser enviada como arquivo, sem base64', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const upload = (body, headers = login) => fetch(`${BASE}/api/studio/uploads`, { method: 'POST', headers: { ...headers, 'Content-Type': 'image/png' }, body });
  const { url } = await (await upload(png)).json();
  assert.deepEqual(Buffer.from(await (await fetch(BASE + url)).arrayBuffer()), png);
  assert.equal((await upload('<html>erro</html>')).status, 400);
  assert.equal((await upload(png, {})).status, 401);
});
