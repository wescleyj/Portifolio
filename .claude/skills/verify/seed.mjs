// Publica artigos de teste (PT e EN) no site local. Nunca aponte para produção.
const BASE = process.env.BASE || 'http://127.0.0.1:8080';
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE)) throw new Error('Só roda contra o site local.');
const headers = { 'Content-Type': 'application/json', 'X-Authentik-Username': 'qa', 'X-Studio': '1' };
for (let i = 1; i <= 12; i++) {
  const common = { datePublished: `2026-01-${String(i).padStart(2, '0')}`, readTime: '2 min', tags: ['Teste', i % 2 ? 'Ímpar' : 'Par'] };
  const post = (lang, slug, title) => ({ ...common, lang, slug, title, description: `${title}: descrição.`, excerpt: `${title}: resumo.`,
    sections: [{ heading: 'Seção', paragraphs: ['Parágrafo com **negrito** e [link](https://example.com).'] }, { paragraphs: [], code: 'const x = 1;' }] });
  const res = await fetch(`${BASE}/api/studio/posts/pair`, { method: 'POST', headers,
    body: JSON.stringify({ pt: post('pt-BR', `artigo-${i}`, `Artigo de teste ${i}`), en: post('en', `article-${i}`, `Test article ${i}`) }) });
  if (!res.ok) throw new Error(`artigo ${i}: HTTP ${res.status} ${await res.text()}`);
}
console.log('12 artigos (PT e EN) publicados em', BASE);
