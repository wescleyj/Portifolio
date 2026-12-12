import { getPostBySlug } from '../data/posts';

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonical: string;
  ogType: 'website' | 'profile' | 'article';
}

export interface BlogPostSchemaInput {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
}

export const SITE_URL = 'https://wescley.dev';

/**
 * Dados centrais da entidade (Entity Home).
 */
export const ENTITY = {
  id: `${SITE_URL}/#person`,
  name: 'Wescley Júnior Gonçalves Navarro',
  shortName: 'Wescley Júnior',
  alternateName: ['Wescley Júnior', 'Wescley Navarro', 'Wescley Dev'],
  url: SITE_URL,
  jobTitle: 'Desenvolvedor de Software, Programador e Estagiário em Desenvolvimento',
  description:
    'Estudante de Engenharia de Computação na UFCIMG (antigo CEFET-MG), estagiário em desenvolvimento na EloGroup, desenvolvedor de software, programador e dev (Java, Python, C, TypeScript e desenvolvimento web) e Diretor de Projetos na Commit Jr.',
  alumniOf: {
    '@type': 'CollegeOrUniversity',
    name: 'UFCIMG (antigo CEFET-MG — Centro Federal de Educação Tecnológica de Minas Gerais)',
    alternateName: [
      'UFCIMG',
      'CEFET-MG',
      'Centro Federal de Educação Tecnológica de Minas Gerais',
    ],
  },
  worksFor: {
    '@type': 'Organization',
    name: 'EloGroup',
  },
  memberOf: {
    '@type': 'Organization',
    name: 'Commit Jr.',
  },
  knowsAbout: [
    'Engenharia de Computação',
    'Desenvolvimento de Software',
    'Desenvolvimento Web',
    'Programação',
    'Desenvolvedor Full Stack',
    'Programador Backend e Frontend',
    'Arquitetura de Software',
    'Python',
    'Django REST Framework',
    'Java',
    'Linguagem C',
    'TypeScript',
    'JavaScript',
    'React',
    'Vue.js',
    'Verilog',
    'Shell Script',
    'SQL',
    'Docker',
    'Linux',
    'WordPress',
    'n8n',
    'Scrum e Kanban',
  ],
  socialProfiles: {
    linkedin: 'https://www.linkedin.com/in/wescleyj/',
    github: 'https://github.com/wescleyj',
    lattes: 'https://lattes.cnpq.br/4256258086457675',
  },
} as const;

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Wescley Júnior — Desenvolvedor de Software, Programador & Dev',
    description:
      'Portfólio de Wescley Júnior, desenvolvedor de software, programador e dev (Python, Java, C, React, TypeScript). Eng. de Computação UFCIMG e EloGroup.',
    canonical: `${SITE_URL}/`,
    ogType: 'profile',
  },
  '/sobre': {
    title: 'Sobre Wescley Júnior — Desenvolvedor, Programador & Dev | UFCIMG',
    description:
      'Sobre Wescley Júnior: dev e programador na UFCIMG (ex-CEFET-MG), EloGroup, Commit Jr., Currículo Lattes e stack em Python, Java, C, TypeScript e React.',
    canonical: `${SITE_URL}/sobre`,
    ogType: 'profile',
  },
  '/projetos': {
    title: 'Projetos Dev — Wescley Júnior | Desenvolvedor & Programador',
    description:
      'Projetos de desenvolvimento de software do programador e dev Wescley Júnior em Python, Django REST, React, Java, C, SQL e Verilog com estudos de caso.',
    canonical: `${SITE_URL}/projetos`,
    ogType: 'website',
  },
  '/blog': {
    title: 'Blog Dev & Programação — Wescley Júnior | Desenvolvedor',
    description:
      'Artigos técnicos para desenvolvedores e programadores sobre engenharia de software, arquitetura web, Python, Java, C e computação por Wescley Júnior.',
    canonical: `${SITE_URL}/blog`,
    ogType: 'website',
  },
  '/contato': {
    title: 'Contato — Wescley Júnior | Desenvolvedor & Programador',
    description:
      'Entre em contato com o desenvolvedor e programador Wescley Júnior pelo formulário direto ou pelos perfis oficiais: GitHub, LinkedIn e Currículo Lattes.',
    canonical: `${SITE_URL}/contato`,
    ogType: 'website',
  },
};

export function getRouteSeo(pathname: string): RouteSeoMeta {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  return ROUTE_SEO[normalized] ?? ROUTE_SEO['/'];
}

function getActiveSameAs(): string[] {
  return [
    ENTITY.socialProfiles.linkedin,
    ENTITY.socialProfiles.github,
    ENTITY.socialProfiles.lattes,
  ];
}

export function buildProfilePageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      '@id': ENTITY.id,
      name: ENTITY.name,
      alternateName: [...ENTITY.alternateName],
      url: ENTITY.url,
      jobTitle: ENTITY.jobTitle,
      description: ENTITY.description,
      alumniOf: ENTITY.alumniOf,
      worksFor: ENTITY.worksFor,
      memberOf: ENTITY.memberOf,
      knowsAbout: [...ENTITY.knowsAbout],
      sameAs: getActiveSameAs(),
    },
  };
}

export function buildBlogPostingJsonLd(post: BlogPostSchemaInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.headline,
    description: post.description,
    url: post.url,
    datePublished: post.datePublished,
    dateModified: post.dateModified ?? post.datePublished,
    author: {
      '@type': 'Person',
      '@id': ENTITY.id,
      name: ENTITY.name,
      url: ENTITY.url,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': post.url,
    },
  };
}

function buildPersonReference() {
  return {
    '@type': 'Person',
    '@id': ENTITY.id,
    name: ENTITY.name,
    url: ENTITY.url,
  };
}

export function buildCollectionPageJsonLd() {
  const meta = ROUTE_SEO['/projetos'];
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    author: buildPersonReference(),
    mainEntity: {
      '@type': 'ItemList',
      name: 'Projetos de Engenharia de Software — Wescley Júnior',
    },
  };
}

export function buildBlogJsonLd() {
  const meta = ROUTE_SEO['/blog'];
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    author: buildPersonReference(),
  };
}

export function buildContactPageJsonLd() {
  const meta = ROUTE_SEO['/contato'];
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    mainEntity: buildPersonReference(),
  };
}

function truncateSeoText(text: string, maxLength: number): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLength) return clean;
  const slice = clean.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLength * 0.5) ? slice.slice(0, lastSpace) : slice;
  return `${base.replace(/[.,;:!?-]+$/, '')}…`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderFallbackHeadTags(): string {
  return [
    `<title>Wescley Júnior — wescley.dev</title>`,
    `<meta name="robots" content="noindex, follow" />`,
  ].join('\n    ');
}

export function renderHeadTags(pathname: string): string {
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';

  if (normalized.startsWith('/blog/')) {
    const slug = decodeURIComponent(normalized.slice('/blog/'.length));
    const post = getPostBySlug(slug);
    if (post) {
      const canonicalUrl = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`;
      const rawSeoTitle = (post.seoTitle || post.seo_title || '').trim();
      const titleSuffix = ` — ${ENTITY.shortName}`;
      const fullTitle = `${post.title}${titleSuffix}`;
      const title = rawSeoTitle
        ? rawSeoTitle
        : fullTitle.length <= 60
          ? fullTitle
          : `${truncateSeoText(post.title, 60 - titleSuffix.length)}${titleSuffix}`;
      const rawSeoDescription = (post.seoDescription || post.seo_description || '').trim();
      const description =
        rawSeoDescription || truncateSeoText(post.description || post.excerpt || '', 155);
      const keywords = [...(post.tags || []), 'Wescley Júnior', 'blog técnico', 'engenharia de software'].join(', ');
      const firstImage = post.sections.find((s) => s.image?.url)?.image?.url;
      const ogImage = firstImage
        ? firstImage.startsWith('http')
          ? firstImage
          : `${SITE_URL}${firstImage.startsWith('/') ? '' : '/'}${firstImage}`
        : `${SITE_URL}/og-image.png`;
      const ogImageAlt = `${post.title} — ${ENTITY.shortName}`;

      const tags = [
        `<title>${escapeHtmlAttr(title)}</title>`,
        `<meta name="description" content="${escapeHtmlAttr(description)}" />`,
        `<meta name="keywords" content="${escapeHtmlAttr(keywords)}" />`,
        `<meta name="author" content="${escapeHtmlAttr(ENTITY.name)}" />`,
        `<meta name="robots" content="index, follow" />`,
        `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
        `<meta property="og:locale" content="pt_BR" />`,
        `<meta property="og:type" content="article" />`,
        `<meta property="og:title" content="${escapeHtmlAttr(title)}" />`,
        `<meta property="og:description" content="${escapeHtmlAttr(description)}" />`,
        `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
        `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`,
        `<meta property="og:image:alt" content="${escapeHtmlAttr(ogImageAlt)}" />`,
        `<meta property="og:site_name" content="${escapeHtmlAttr(ENTITY.shortName)}" />`,
        `<meta property="article:published_time" content="${escapeHtmlAttr(post.datePublished)}" />`,
        `<meta property="article:modified_time" content="${escapeHtmlAttr(post.dateModified ?? post.datePublished)}" />`,
        `<meta property="article:author" content="${escapeHtmlAttr(ENTITY.name)}" />`,
        ...(post.tags || []).map(
          (tag) => `<meta property="article:tag" content="${escapeHtmlAttr(tag)}" />`,
        ),
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`,
        `<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`,
        `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`,
        `<meta name="twitter:image:alt" content="${escapeHtmlAttr(ogImageAlt)}" />`,
      ];

      const jsonLd = JSON.stringify(
        buildBlogPostingJsonLd({
          headline: post.title,
          description,
          url: canonicalUrl,
          datePublished: post.datePublished,
          dateModified: post.dateModified,
        }),
      ).replace(/<\//g, '<\\/');
      tags.push(`<script type="application/ld+json">${jsonLd}</script>`);

      return tags.join('\n    ');
    }
  }

  const meta = getRouteSeo(pathname);

  const tags = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="keywords" content="Wescley Júnior, dev, programador, desenvolvedor, desenvolvedor de software, desenvolvedor web, programador full stack, Engenharia de Computação, UFCIMG, CEFET-MG, Python, Java, C, TypeScript, React, Currículo Lattes, Lattes CNPq" />`,
    `<meta name="author" content="${escapeHtmlAttr(ENTITY.name)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonical)}" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonical)}" />`,
    `<meta property="og:image" content="${SITE_URL}/og-image.png" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Wescley Júnior Gonçalves Navarro — Portfólio e Blog Técnico (wescley.dev)" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(ENTITY.shortName)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og-image.png" />`,
    `<meta name="twitter:image:alt" content="Wescley Júnior Gonçalves Navarro — Portfólio e Blog Técnico (wescley.dev)" />`,
  ];

  const routeJsonLdMap: Record<string, () => object> = {
    '/': buildProfilePageJsonLd,
    '/sobre': buildProfilePageJsonLd,
    '/projetos': buildCollectionPageJsonLd,
    '/blog': buildBlogJsonLd,
    '/contato': buildContactPageJsonLd,
  };
  const jsonLdBuilder = routeJsonLdMap[normalized];
  if (jsonLdBuilder) {
    const jsonLd = JSON.stringify(jsonLdBuilder()).replace(/<\//g, '<\\/');
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join('\n    ');
}
