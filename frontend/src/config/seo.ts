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
  alternateName: ['Wescley Júnior', 'Wescley Navarro'],
  url: SITE_URL,
  jobTitle: 'Estagiário em Desenvolvimento de Software e Diretor de Projetos',
  description:
    'Estudante de Engenharia de Computação na UFCIMG (antigo CEFET-MG), estagiário em desenvolvimento na EloGroup, desenvolvedor de software (Java, Python, C e desenvolvimento web) e Diretor de Projetos na Commit Jr.',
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
  },
} as const;

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Wescley Júnior — Desenvolvedor de Software & Engenharia de Computação',
    description:
      'Portfólio oficial de Wescley Júnior Gonçalves Navarro, estudante de Engenharia de Computação na UFCIMG (antigo CEFET-MG), estagiário em desenvolvimento na EloGroup, Diretor de Projetos na Commit Jr. e desenvolvedor (Java, Python, C, Web).',
    canonical: `${SITE_URL}/`,
    ogType: 'profile',
  },
  '/sobre': {
    title: 'Sobre Wescley Júnior Gonçalves Navarro — UFCIMG (antigo CEFET-MG), EloGroup & Commit Jr.',
    description:
      'Biografia técnica de Wescley Júnior Gonçalves Navarro: formação em Engenharia de Computação na UFCIMG (antigo CEFET-MG), estágio em desenvolvimento na EloGroup, diretoria de projetos na Commit Jr. e stack em Java, Python, C e web.',
    canonical: `${SITE_URL}/sobre`,
    ogType: 'profile',
  },
  '/projetos': {
    title: 'Projetos — Wescley Júnior | Engenharia de Software & Sistemas',
    description:
      'Estudos de caso, arquitetura de sistemas e repositórios desenvolvidos por Wescley Júnior Gonçalves Navarro em Python, Django REST, React, Java e C.',
    canonical: `${SITE_URL}/projetos`,
    ogType: 'website',
  },
  '/blog': {
    title: 'Artigos Técnicos — Wescley Júnior | Engenharia de Computação',
    description:
      'Artigos técnicos e estudos de caso sobre desenvolvimento de software, arquitetura web, Python, Java, C e Engenharia de Computação por Wescley Júnior Gonçalves Navarro.',
    canonical: `${SITE_URL}/blog`,
    ogType: 'website',
  },
  '/contato': {
    title: 'Contato — Wescley Júnior',
    description:
      'Entre em contato com Wescley Júnior Gonçalves Navarro pelo formulário direto ou pelas redes oficiais (GitHub e LinkedIn).',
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

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderHeadTags(pathname: string): string {
  const meta = getRouteSeo(pathname);
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  const includeProfileJsonLd = normalized === '/' || normalized === '/sobre';

  const tags = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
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
    `<meta property="og:site_name" content="${escapeHtmlAttr(ENTITY.shortName)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og-image.png" />`,
  ];

  if (includeProfileJsonLd) {
    const jsonLd = JSON.stringify(buildProfilePageJsonLd());
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join('\n    ');
}
