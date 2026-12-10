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
 * ATENÇÃO: Substitua os placeholders de `sameAs` e `socialProfiles` pelas URLs exatas
 * dos seus perfis públicos ativos (nunca insira links quebrados ou perfis privados).
 */
export const ENTITY = {
  id: `${SITE_URL}/#person`,
  name: 'Wescley Júnior Gonçalves Navarro',
  shortName: 'Wescley Júnior',
  alternateName: ['Wescley Júnior', 'Wescley Navarro'],
  url: SITE_URL,
  jobTitle: 'Desenvolvedor de Software e Diretor de Projetos',
  description:
    'Estudante de Engenharia de Computação no CEFET-MG, desenvolvedor de software (Java, Python, C e desenvolvimento web) e Diretor de Projetos na Commit Jr.',
  alumniOf: {
    '@type': 'CollegeOrUniversity',
    name: 'Centro Federal de Educação Tecnológica de Minas Gerais (CEFET-MG)',
  },
  memberOf: {
    '@type': 'Organization',
    name: 'Commit Jr.',
  },
  knowsAbout: [
    'Engenharia de Computação',
    'Desenvolvimento de Software',
    'Desenvolvimento Web',
    'Python',
    'Java',
    'Linguagem C',
  ],
  socialProfiles: {
    // TODO: Preencha com suas URLs públicas reais
    linkedin: 'https://www.linkedin.com/in/[seu-usuario-linkedin]',
    github: 'https://github.com/[seu-usuario-github]',
    lattes: 'http://lattes.cnpq.br/[seu-id-lattes]',
  },
} as const;

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Wescley Júnior — Desenvolvedor de Software & Engenharia de Computação',
    description:
      'Portfólio oficial de Wescley Júnior Gonçalves Navarro, estudante de Engenharia de Computação no CEFET-MG, desenvolvedor de software (Java, Python, C, Web) e Diretor de Projetos na Commit Jr.',
    canonical: `${SITE_URL}/`,
    ogType: 'profile',
  },
  '/sobre': {
    title: 'Sobre Wescley Júnior Gonçalves Navarro — CEFET-MG & Commit Jr.',
    description:
      'Biografia técnica de Wescley Júnior Gonçalves Navarro: formação em Engenharia de Computação no CEFET-MG, diretoria de projetos na Commit Jr. e stack em Java, Python, C e desenvolvimento web.',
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
    `<meta property="og:site_name" content="${escapeHtmlAttr(ENTITY.shortName)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
  ];

  if (includeProfileJsonLd) {
    const jsonLd = JSON.stringify(buildProfilePageJsonLd());
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join('\n    ');
}
