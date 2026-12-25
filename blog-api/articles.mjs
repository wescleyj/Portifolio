/**
 * Artigos em Markdown, para quem publica por requisição e não pelo Studio.
 * A conversão segue a do Studio (BlogStudioPage.tsx); articles.test.mjs compara as duas.
 */

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function textToBlock(text) {
  const image = text.match(/^!\[(.*?)\]\(((?:https?:\/\/|\/)\S+)\)$/);
  if (image) return { type: 'image', value: image[2].trim(), alt: image[1].trim() };
  if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(text)) return { type: 'image', value: text, alt: '' };
  const heading = text.match(/^#{1,6}\s+(.+)$/);
  if (heading) return { type: 'heading', value: heading[1].trim() };
  if (text.startsWith('$$') && text.endsWith('$$')) return { type: 'paragraph', value: text };
  // Linha curta sem pontuação final também é subtítulo.
  const isHeading = !text.includes('\n') && text.length <= 90 && !/[.!?:]$/.test(text);
  return { type: isHeading ? 'heading' : 'paragraph', value: text };
}

function markdownToBlocks(markdown) {
  const blocks = [];
  const pushText = (chunk) => {
    for (const part of chunk.split(/\n\s*\n+/)) if (part.trim()) blocks.push(textToBlock(part.trim()));
  };
  let last = 0;
  for (const match of markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g)) {
    pushText(markdown.slice(last, match.index));
    const code = match[1].replace(/\n$/, '');
    if (code.trim()) blocks.push({ type: 'code', value: code });
    last = match.index + match[0].length;
  }
  pushText(markdown.slice(last));
  return blocks;
}

export function markdownToSections(markdown) {
  const sections = [];
  let current = { paragraphs: [] };
  const next = (section) => {
    if (current.heading || current.paragraphs.length || current.code || current.image) sections.push(current);
    current = section;
  };
  for (const { type, value, alt } of markdownToBlocks(String(markdown).replace(/\r\n/g, '\n'))) {
    if (type === 'heading') next({ heading: value, paragraphs: [] });
    else if (type === 'paragraph') {
      if (current.code || current.image) next({ paragraphs: [] });
      current.paragraphs.push(value);
    } else {
      if (current[type]) next({ paragraphs: [] });
      current[type] = type === 'image' ? { url: value, alt } : value;
    }
  }
  next(undefined);
  return sections;
}

export function sectionsToMarkdown(sections) {
  return (sections || [])
    .flatMap((s) => [
      ...(s.heading ? [`## ${s.heading}`] : []),
      ...(s.paragraphs || []),
      ...(s.code ? [`\`\`\`\n${s.code}\n\`\`\``] : []),
      ...(s.image ? [`![${s.image.alt || ''}](${s.image.url})`] : []),
    ])
    .join('\n\n');
}

export function readTime(post) {
  const parts = [post.title, post.description];
  for (const s of post.sections) parts.push(s.heading || '', ...(s.paragraphs || []), s.code || '');
  const minutes = Math.max(1, Math.ceil(parts.join(' ').trim().split(/\s+/).filter(Boolean).length / 200));
  return post.lang === 'en' ? `${minutes} min read` : `${minutes} min de leitura`;
}

const FIELDS = ['title', 'markdown', 'description', 'tags', 'seoTitle', 'seoDescription', 'slug'];

/**
 * Monta o artigo salvo a partir do que foi enviado. Na edição, `previous` é a versão no ar:
 * campo não enviado continua como está, e o endereço só muda quando `slug` vem.
 * Devolve todos os erros de uma vez.
 */
export function buildPost(input, lang, previous) {
  const name = lang === 'en' ? 'en' : 'pt';
  if (input === undefined && previous) return { post: previous, errors: [] };
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: [`${name}: envie um objeto com ${FIELDS.join(', ')}`] };
  }
  const errors = Object.keys(input)
    .filter((key) => !FIELDS.includes(key))
    .map((key) => `${name}.${key}: campo desconhecido (use ${FIELDS.join(', ')})`);

  const text = (key) => {
    if (input[key] === undefined) return previous?.[key] || '';
    if (typeof input[key] !== 'string') errors.push(`${name}.${key}: precisa ser texto`);
    return String(input[key] ?? '').trim();
  };
  const post = { ...previous, lang };
  for (const key of ['title', 'description', 'seoTitle', 'seoDescription']) post[key] = text(key);
  for (const key of ['title', 'description']) if (!post[key]) errors.push(`${name}.${key}: obrigatório`);
  for (const key of ['seoTitle', 'seoDescription']) if (!post[key]) delete post[key];

  const tags = input.tags ?? previous?.tags ?? [];
  const tagList = typeof tags === 'string' ? tags.split(',') : tags;
  if (Array.isArray(tagList) && tagList.every((tag) => typeof tag === 'string')) {
    post.tags = tagList.map((tag) => tag.trim()).filter(Boolean);
    if (!post.tags.length) errors.push(`${name}.tags: envie pelo menos uma`);
  } else errors.push(`${name}.tags: precisa ser lista de textos`);

  post.slug = input.slug === undefined && previous ? previous.slug : slugify(text('slug') || post.title);
  if (post.title && !post.slug) errors.push(`${name}.slug: não foi possível gerar o endereço`);

  if (input.markdown === undefined && previous) post.sections = previous.sections || [];
  else if (typeof input.markdown !== 'string' || !input.markdown.trim()) {
    errors.push(`${name}.markdown: obrigatório`);
    post.sections = [];
  } else {
    post.sections = markdownToSections(input.markdown);
    if ((input.markdown.match(/```/g) || []).length % 2) errors.push(`${name}.markdown: bloco de código sem fechamento`);
    for (const { image } of post.sections) {
      if (image && !image.alt) errors.push(`${name}.markdown: imagem sem texto alternativo (${image.url})`);
      if (image?.url.includes('SUBSTITUIR')) errors.push(`${name}.markdown: imagem com endereço provisório`);
    }
  }
  if (errors.length) return { errors };
  if (input.description !== undefined || !post.excerpt) post.excerpt = post.description;
  post.readTime = readTime(post);
  return { post, errors };
}

/** Links para outros artigos do blog que estão no texto: [{ lang, slug, url }]. */
export function blogLinks(post) {
  const source = (post.sections || []).flatMap((s) => s.paragraphs || []).join('\n');
  return [...source.matchAll(/\]\((https?:\/\/(?:www\.)?wescley\.dev(\/en)?\/blog\/([^)\s/?#]+)[^)\s]*)\)/g)].map(
    ([, url, en, slug]) => ({ url, slug, lang: en ? 'en' : 'pt-BR' }),
  );
}
