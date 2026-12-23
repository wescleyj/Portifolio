import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedPages, parseSitemap, urlsToSend } from './indexnow-diff.mjs';

const map = (entries) =>
  parseSitemap(entries.map(([loc, date]) => `<url><loc>${loc}</loc><lastmod>${date}</lastmod></url>`).join(''));
const before = map([['a', '1'], ['b', '1'], ['c', '1']]);

test('envia só o novo, o alterado e o removido', () => {
  assert.deepEqual(urlsToSend(before, map([['a', '1'], ['b', '2'], ['d', '1']])), ['b', 'd', 'c']);
});
test('deploy sem mudança não envia nada', () => assert.deepEqual(urlsToSend(before, before), []));
test('sem foto anterior não reenvia tudo, salvo pedido', () => {
  assert.deepEqual(urlsToSend(new Map(), before), []);
  assert.deepEqual(urlsToSend(new Map(), before, true), ['a', 'b', 'c']);
});
test('sitemap novo vazio é erro', () => assert.throws(() => urlsToSend(before, new Map())));
test('página editada duas vezes no mesmo dia também é enviada', () => {
  const pages = changedPages({ '/x': { hash: '1' }, '/y': { hash: '1' } }, { '/x': { hash: '2' }, '/y': { hash: '1' } });
  assert.deepEqual(pages, ['https://wescley.dev/x']);
  const same = map([['https://wescley.dev/x', '1']]);
  assert.deepEqual(urlsToSend(same, same, false, pages), ['https://wescley.dev/x']);
});
