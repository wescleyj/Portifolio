import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

// Cada teste sobe a API com a própria pasta de dados, preparada antes de ela iniciar.
const PORT = 3995;
const BASE = `http://127.0.0.1:${PORT}`;
const headers = { 'X-Authentik-Username': 'wescley', 'X-Studio': '1', 'Content-Type': 'application/json' };
const article = (slug, title = slug) => ({ slug, title, translationKey: slug, datePublished: '2026-12-22', sections: [] });

async function withApi(t, prepare) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-storage-'));
  const file = path.join(dir, 'posts.json');
  const backups = path.join(dir, 'backups');
  prepare?.({ file, backups });
  // Nenhum teste pode mandar mensagem de verdade: o fetch da API falha sempre.
  const offline = 'data:text/javascript,globalThis.fetch=async()=>{throw new Error("sem rede")}';
  const proc = spawn(process.execPath, ['--import', offline, new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), STUDIO_USERS: 'wescley', DATA_FILE: file, FRONTEND_URL: 'http://127.0.0.1:9', INDEXNOW_URL: 'http://127.0.0.1:9' },
  });
  t.after(async () => {
    if (proc.exitCode === null) {
      proc.kill();
      await new Promise((resolve) => proc.once('exit', resolve));
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => {
    proc.stdout.once('data', resolve);
    proc.once('exit', (code) => reject(new Error(`a API saiu com código ${code}`)));
  });
  const listBackups = () => (fs.existsSync(backups) ? fs.readdirSync(backups).sort() : []);
  return {
    file,
    listBackups,
    slugsIn: (target) => JSON.parse(fs.readFileSync(target, 'utf-8')).map((p) => p.slug).sort(),
    backup: (name) => path.join(backups, name),
  };
}

const save = (post) => fetch(`${BASE}/api/studio/posts`, { method: 'POST', headers, body: JSON.stringify(post) });
const savePair = (pt, en) => fetch(`${BASE}/api/studio/posts/pair`, { method: 'POST', headers, body: JSON.stringify({ pt, en }) });
const remove = (slug) => fetch(`${BASE}/api/studio/posts/${slug}`, { method: 'DELETE', headers });

for (const [name, content] of [
  ['cortado no meio', '[{"slug":"antigo","title":"Anti'],
  ['vazio', ''],
  ['que não é uma lista', '{"slug":"antigo"}'],
]) {
  test(`posts.json ${name}: salvar e apagar são recusados e o arquivo fica intacto`, async (t) => {
    const { file } = await withApi(t, ({ file }) => fs.writeFileSync(file, content));
    const attempts = [await save(article('novo')), await savePair(article('novo'), article('new')), await remove('antigo')];
    for (const res of attempts) {
      assert.equal(res.status, 503);
      assert.match((await res.json()).error, /posts\.json/);
    }
    assert.equal(fs.readFileSync(file, 'utf-8'), content);
  });
}

test('posts.json ilegível: páginas públicas respondem 503, não um blog vazio', async (t) => {
  await withApi(t, ({ file }) => fs.writeFileSync(file, '[{'));
  for (const url of ['/sitemap.xml', '/rss.xml', '/en/rss.xml', '/api/posts', '/api/posts/antigo']) {
    const res = await fetch(BASE + url);
    assert.equal(res.status, 503, url);
    assert.ok(res.headers.get('retry-after'), url);
  }
});

test('posts.json ausente: o blog começa vazio e aceita o primeiro artigo', async (t) => {
  const { file, slugsIn } = await withApi(t);
  assert.deepEqual(await (await fetch(`${BASE}/api/posts`)).json(), []);
  assert.equal((await save(article('primeiro'))).status, 200);
  assert.deepEqual(slugsIn(file), ['primeiro']);
});

test('salvamento normal guarda o artigo novo sem perder os antigos', async (t) => {
  const { file, slugsIn } = await withApi(t, ({ file }) => fs.writeFileSync(file, JSON.stringify([article('antigo')])));
  assert.equal((await save(article('novo'))).status, 200);
  assert.deepEqual(slugsIn(file), ['antigo', 'novo']);
});

test('backup guarda os artigos que já existiam quando a API inicia', async (t) => {
  const { listBackups, slugsIn, backup } = await withApi(t, ({ file }) => fs.writeFileSync(file, JSON.stringify([article('antigo')])));
  assert.equal(listBackups().length, 1);
  assert.deepEqual(slugsIn(backup(listBackups()[0])), ['antigo']);
});

test('cada salvamento gera um backup, e o artigo apagado continua no anterior', async (t) => {
  const { listBackups, slugsIn, backup } = await withApi(t, ({ file }) => fs.writeFileSync(file, JSON.stringify([article('antigo')])));
  await save(article('novo'));
  await remove('antigo');
  assert.deepEqual(listBackups().map((name) => slugsIn(backup(name))), [['antigo'], ['antigo', 'novo'], ['novo']]);
});

test('salvar sem mudança não gera backup repetido', async (t) => {
  const { listBackups } = await withApi(t, ({ file }) => fs.writeFileSync(file, JSON.stringify([article('antigo')])));
  await remove('nao-existe');
  await remove('nao-existe');
  // O primeiro pode diferir do original só na formatação do JSON.
  assert.ok(listBackups().length <= 2, String(listBackups().length));
});

test('arquivo ilegível não vira backup nem remove os que existem', async (t) => {
  const { listBackups } = await withApi(t, ({ file, backups }) => {
    fs.mkdirSync(backups);
    fs.writeFileSync(path.join(backups, 'posts-2026-01-01T00-00-00-000Z.json'), '[]');
    fs.writeFileSync(file, '[{');
  });
  await save(article('novo'));
  assert.deepEqual(listBackups(), ['posts-2026-01-01T00-00-00-000Z.json']);
});

test('ficam só os 100 backups mais recentes', async (t) => {
  const { listBackups } = await withApi(t, ({ file, backups }) => {
    fs.mkdirSync(backups);
    for (let i = 0; i < 100; i++) {
      fs.writeFileSync(path.join(backups, `posts-2026-01-01T00-00-00-${String(i).padStart(3, '0')}Z.json`), '[]');
    }
    fs.writeFileSync(file, JSON.stringify([article('antigo')]));
  });
  const names = listBackups();
  assert.equal(names.length, 100);
  assert.equal(names[0], 'posts-2026-01-01T00-00-00-001Z.json');
});

test('falha no backup não impede a publicação', async (t) => {
  const { file, slugsIn } = await withApi(t, ({ file, backups }) => {
    fs.writeFileSync(backups, 'um arquivo no lugar da pasta');
    fs.writeFileSync(file, JSON.stringify([article('antigo')]));
  });
  assert.equal((await save(article('novo'))).status, 200);
  assert.deepEqual(slugsIn(file), ['antigo', 'novo']);
});

const contact = () =>
  fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ana', email: 'ana@example.com', message: 'oi' }),
  });
const contactsIn = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'contacts.json'), 'utf-8')).map((c) => c.name);

test('mensagem nova se junta às que já existiam', async (t) => {
  const { file } = await withApi(t, ({ file }) => fs.writeFileSync(path.join(path.dirname(file), 'contacts.json'), '[{"id":"1","name":"Bia","status":"sent"}]'));
  assert.equal((await contact()).status, 202);
  assert.deepEqual(contactsIn(path.dirname(file)), ['Bia', 'Ana']);
});

for (const [name, content] of [['cortado no meio', '[{"name":"Bia","mess'], ['que não é uma lista', '{"name":"Bia"}']]) {
  test(`contacts.json ${name}: o conteúdo é guardado à parte e a mensagem nova é aceita`, async (t) => {
    const { file } = await withApi(t, ({ file }) => fs.writeFileSync(path.join(path.dirname(file), 'contacts.json'), content));
    const dir = path.dirname(file);
    assert.equal((await contact()).status, 202);
    assert.deepEqual(contactsIn(dir), ['Ana']);
    const aside = fs.readdirSync(dir).filter((n) => n.startsWith('contacts.json.damaged-'));
    assert.equal(aside.length, 1);
    assert.equal(fs.readFileSync(path.join(dir, aside[0]), 'utf-8'), content);
  });
}

test('contacts.json que não dá para ler: o envio falha e a API segue de pé', async (t) => {
  await withApi(t, ({ file }) => fs.mkdirSync(path.join(path.dirname(file), 'contacts.json')));
  assert.equal((await contact()).status, 500);
  assert.equal((await fetch(`${BASE}/api/health`)).status, 200);
});
