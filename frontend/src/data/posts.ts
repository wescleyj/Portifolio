import type { Locale } from '../config/i18n';

export interface BlogSection {
  heading?: string;
  paragraphs: string[];
  code?: string;
  image?: {
    url: string;
    alt: string;
  };
}

export interface BlogPost {
  slug: string;
  lang?: Locale;
  translationKey?: string;
  alternateSlug?: string;
  title: string;
  seoTitle?: string;
  seo_title?: string;
  description: string;
  seoDescription?: string;
  seo_description?: string;
  datePublished: string;
  dateModified?: string;
  readTime: string;
  tags: string[];
  excerpt: string;
  sections: BlogSection[];
}

export interface TranslationBlockInput {
  id: string;
  type: 'heading' | 'paragraph' | 'code' | 'image';
  value: string;
  alt?: string;
}

export interface TranslationPostInput {
  title: string;
  seoTitle?: string;
  description: string;
  seoDescription?: string;
  tags: string[];
  blocks: TranslationBlockInput[];
}

export interface TranslatedPostOutput {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  seoDescription?: string;
  tags: string[];
  blocks: TranslationBlockInput[];
}

export const POSTS: BlogPost[] = [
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

export function estimateReadTime(
  title: string,
  description: string,
  sections: BlogSection[],
  lang: Locale = 'pt-BR',
): string {
  const textParts = [title, description];
  for (const s of sections) {
    if (s.heading) textParts.push(s.heading);
    textParts.push(...s.paragraphs);
    if (s.code) textParts.push(s.code);
  }
  const words = textParts
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return lang === 'en' ? `${minutes} min read` : `${minutes} min de leitura`;
}

export async function fetchPosts(lang?: Locale, all?: boolean): Promise<BlogPost[]> {
  try {
    const params = new URLSearchParams();
    if (all) {
      params.set('all', '1');
    } else if (lang) {
      params.set('lang', lang);
    }
    const qs = params.toString();
    const res = await fetch(`/api/posts${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch posts');
    const data = await res.json();
    return Array.isArray(data) ? data : POSTS;
  } catch {
    if (all) return POSTS;
    return POSTS.filter((p) => (p.lang ?? 'pt-BR') === (lang ?? 'pt-BR'));
  }
}

export async function fetchPostBySlug(
  slug: string,
  lang: Locale = 'pt-BR',
): Promise<BlogPost | undefined> {
  try {
    const params = new URLSearchParams({ lang });
    const res = await fetch(`/api/posts/${encodeURIComponent(slug)}?${params.toString()}`, {
      cache: 'no-store',
    });
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error('Failed to fetch post');
    return (await res.json()) as BlogPost;
  } catch {
    return POSTS.find((p) => p.slug === slug && (p.lang ?? 'pt-BR') === lang);
  }
}

export async function verifyStudioHash(hash: string): Promise<boolean> {
  const res = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'X-Studio-Hash': hash },
  });
  return res.ok;
}

export async function publishPost(post: BlogPost, hash: string): Promise<BlogPost> {
  const res = await fetch('/api/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Studio-Hash': hash,
    },
    body: JSON.stringify(post),
  });
  if (!res.ok) {
    throw new Error('Falha ao publicar artigo no servidor.');
  }
  return (await res.json()) as BlogPost;
}

export async function publishPostPair(
  pt: BlogPost,
  en: BlogPost,
  hash: string,
): Promise<{ pt: BlogPost; en: BlogPost }> {
  const res = await fetch('/api/posts/pair', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Studio-Hash': hash,
    },
    body: JSON.stringify({ pt, en }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Falha ao publicar artigos PT-BR e EN no servidor.');
  }
  return (await res.json()) as { pt: BlogPost; en: BlogPost };
}

export async function translatePostApi(
  payload: { apiKey?: string; model: string; post: TranslationPostInput },
  hash: string,
): Promise<TranslatedPostOutput> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Studio-Hash': hash,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Falha ao traduzir artigo com AI Studio.');
  }
  return (await res.json()) as TranslatedPostOutput;
}

export async function deletePostApi(slug: string, hash: string, lang?: Locale): Promise<void> {
  const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const res = await fetch(`/api/posts/${encodeURIComponent(slug)}${qs}`, {
    method: 'DELETE',
    headers: { 'X-Studio-Hash': hash },
  });
  if (!res.ok) {
    throw new Error('Falha ao apagar artigo no servidor.');
  }
}

export async function uploadImageApi(file: File, hash: string): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Studio-Hash': hash,
    },
    body: JSON.stringify({ dataUrl }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Falha ao subir imagem.');
  }

  const data = (await res.json()) as { url: string };
  return data.url;
}

export function getPostBySlug(slug: string, lang: Locale = 'pt-BR'): BlogPost | undefined {
  return POSTS.find((post) => post.slug === slug && (post.lang ?? 'pt-BR') === lang);
}
