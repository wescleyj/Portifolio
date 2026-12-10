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
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  readTime: string;
  tags: string[];
  excerpt: string;
  sections: BlogSection[];
}

export const POSTS: BlogPost[] = [
  {
    slug: 'arquitetura-seo-de-entidade-e-geo',
    title: 'Como estruturar um portfólio para SEO de Entidade e Motores de IA (GEO)',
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

const STORAGE_KEY = 'wj_blog_posts_v1';
const DELETED_KEY = 'wj_blog_deleted_v1';

export function estimateReadTime(title: string, description: string, sections: BlogSection[]): string {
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
  return `${minutes} min de leitura`;
}

export function getAllPosts(): BlogPost[] {
  if (typeof window === 'undefined') {
    return POSTS;
  }

  let customPosts: BlogPost[] = [];
  let deletedSlugs: string[] = [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) customPosts = JSON.parse(raw);
  } catch {
    customPosts = [];
  }

  try {
    const rawDel = localStorage.getItem(DELETED_KEY);
    if (rawDel) deletedSlugs = JSON.parse(rawDel);
  } catch {
    deletedSlugs = [];
  }

  const deletedSet = new Set(deletedSlugs);
  const bySlug = new Map<string, BlogPost>();

  for (const post of POSTS) {
    if (!deletedSet.has(post.slug)) {
      bySlug.set(post.slug, post);
    }
  }

  for (const post of customPosts) {
    if (!deletedSet.has(post.slug)) {
      bySlug.set(post.slug, post);
    }
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    b.datePublished.localeCompare(a.datePublished),
  );
}

export function savePostToStore(post: BlogPost): void {
  if (typeof window === 'undefined') return;

  let customPosts: BlogPost[] = [];
  let deletedSlugs: string[] = [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) customPosts = JSON.parse(raw);
  } catch {
    customPosts = [];
  }

  try {
    const rawDel = localStorage.getItem(DELETED_KEY);
    if (rawDel) deletedSlugs = JSON.parse(rawDel);
  } catch {
    deletedSlugs = [];
  }

  const filtered = customPosts.filter((p) => p.slug !== post.slug);
  filtered.unshift(post);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

  const nextDeleted = deletedSlugs.filter((s) => s !== post.slug);
  localStorage.setItem(DELETED_KEY, JSON.stringify(nextDeleted));
}

export function deletePostFromStore(slug: string): void {
  if (typeof window === 'undefined') return;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const customPosts: BlogPost[] = JSON.parse(raw);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(customPosts.filter((p) => p.slug !== slug)),
      );
    }
  } catch {
    // ignore
  }

  try {
    const rawDel = localStorage.getItem(DELETED_KEY);
    const deletedSlugs: string[] = rawDel ? JSON.parse(rawDel) : [];
    if (!deletedSlugs.includes(slug)) {
      deletedSlugs.push(slug);
      localStorage.setItem(DELETED_KEY, JSON.stringify(deletedSlugs));
    }
  } catch {
    // ignore
  }
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return getAllPosts().find((post) => post.slug === slug);
}
