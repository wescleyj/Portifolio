import type { Locale } from '../config/i18n';

export interface BlogSection {
  heading?: string;
  paragraphs: string[];
  code?: string;
  image?: {
    url: string;
    alt: string;
    /** Preenchidos pela blog-api a partir do arquivo enviado. */
    width?: number;
    height?: number;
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
  related?: { slug: string; title: string }[];
  /** Projetos de que o artigo fala, preenchidos pela blog-api. */
  projects?: { path: string; title: string }[];
}

/** Mesmo valor de POSTS_PER_PAGE em blog-api/server.mjs. */
export const POSTS_PER_PAGE = 5;

export const pageCountOf = (total: number) => Math.max(1, Math.ceil(total / POSTS_PER_PAGE));

/** Minúsculas e sem acento: "seguranca" encontra "Segurança". */
function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Todas as palavras da busca aparecem em algum dos textos. */
export function matchesSearch(query: string, texts: (string | undefined)[]): boolean {
  const haystack = normalizeText(texts.filter(Boolean).join(' '));
  return normalizeText(query).split(/\s+/).every((word) => haystack.includes(word));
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
  usedModel?: string;
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  seoDescription?: string;
  tags: string[];
  blocks: TranslationBlockInput[];
}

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
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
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
    return undefined;
  }
}

/**
 * Studio calls rely on the authentik session cookie. When it expires, the proxy answers
 * with a redirect to the login page: reload so the browser can follow it.
 */
async function studioFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: { ...init.headers, 'X-Studio': '1' },
    redirect: 'manual',
  });
  if (res.type === 'opaqueredirect') {
    window.location.reload();
    throw new Error('Sessão expirada. Entrando novamente...');
  }
  return res;
}

export async function checkStudioAccess(): Promise<boolean> {
  try {
    return (await studioFetch('/api/studio/me')).ok;
  } catch {
    return false;
  }
}

/** Posts the server embedded in the page it rendered (absent on client-side navigation). */
export function readInitialData(): { lang: Locale; posts?: BlogPost[]; post?: BlogPost } | null {
  if (typeof document === 'undefined') return null;
  try {
    return JSON.parse(document.getElementById('initial-data')?.textContent || 'null');
  } catch {
    return null;
  }
}

export async function publishPost(post: BlogPost): Promise<BlogPost> {
  const res = await studioFetch('/api/studio/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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
  /** Par que está sendo editado; sem ele o servidor trata como artigo novo. */
  editing?: string,
): Promise<{ pt: BlogPost; en: BlogPost }> {
  const res = await studioFetch('/api/studio/posts/pair', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pt, en, editing }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Falha ao publicar artigos PT-BR e EN no servidor.');
  }
  return (await res.json()) as { pt: BlogPost; en: BlogPost };
}

export async function translatePostApi(
  payload: { apiKey?: string; model: string; post: TranslationPostInput },
): Promise<TranslatedPostOutput> {
  const res = await studioFetch('/api/studio/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Falha ao traduzir artigo com AI Studio.');
  }
  return (await res.json()) as TranslatedPostOutput;
}

export async function deletePostApi(slug: string, lang?: Locale): Promise<void> {
  const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
  const res = await studioFetch(`/api/studio/posts/${encodeURIComponent(slug)}${qs}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error('Falha ao apagar artigo no servidor.');
  }
}

export async function uploadImageApi(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });

  const res = await studioFetch('/api/studio/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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

/** blog-api serves a lighter WebP copy of each uploaded PNG or JPEG at "<url>.webp". */
export function webpUrl(url: string): string {
  return /^\/api\/uploads\/[a-zA-Z0-9._-]+\.(png|jpe?g)$/i.test(url) ? `${url}.webp` : url;
}
