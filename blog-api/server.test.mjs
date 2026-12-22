import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
const HASH = crypto.createHash('sha256').update('senha-de-teste').digest('hex');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-api-'));
let proc;

before(async () => {
  proc = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: String(PORT), STUDIO_HASH: HASH, DATA_FILE: path.join(dir, 'posts.json') },
  });
  await new Promise((resolve) => proc.stdout.once('data', resolve));
});
after(() => {
  proc.kill();
  fs.rmSync(dir, { recursive: true, force: true });
});

const health = async () => (await fetch(`${BASE}/api/health`)).status;
const verify = (hash, ip) =>
  fetch(`${BASE}/api/auth/verify`, { method: 'POST', headers: { 'X-Studio-Hash': hash, 'X-Real-IP': ip } });

test('URL malformada responde 400 e o processo segue vivo', async () => {
  for (const url of ['/api/posts/%ff', '/api/uploads/%ff']) {
    assert.equal((await fetch(BASE + url)).status, 400, url);
  }
  assert.equal(await health(), 200);
});

test('cabeçalho de autenticação não-ASCII responde 401 sem derrubar', async () => {
  assert.equal((await verify('é'.repeat(64), '10.0.0.1')).status, 401);
  assert.equal(await health(), 200);
});

test('tentativas erradas de login são limitadas por IP', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await verify('0'.repeat(64), '10.0.0.2')).status, 401);
  assert.equal((await verify(HASH, '10.0.0.2')).status, 429);
  assert.equal((await verify(HASH, '10.0.0.3')).status, 200);
});

test('formulário de contato recusa corpo grande demais', async () => {
  const res = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    body: JSON.stringify({ message: 'a'.repeat(100_000) }),
  }).catch(() => ({ status: 'reset' }));
  assert.ok(res.status === 413 || res.status === 'reset', String(res.status));
});
