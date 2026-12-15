import { getLocaleFromPath, getStaticRoutePair, normalizePathname, type Locale } from './i18n';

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
  inLanguage?: Locale;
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
    devto: 'https://dev.to/wescley_jr',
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
  '/en': {
    title: 'Wescley Júnior — Software Developer & Computer Engineering',
    description:
      'Portfolio of Wescley Júnior, Software Developer (Python, Java, C, React, TypeScript), Computer Engineering at UFCIMG (formerly CEFET-MG) and Intern at EloGroup.',
    canonical: `${SITE_URL}/en`,
    ogType: 'profile',
  },
  '/en/about': {
    title: 'About Wescley Júnior — Software Developer | UFCIMG & EloGroup',
    description:
      'About Wescley Júnior Gonçalves Navarro: Computer Engineering at UFCIMG (formerly CEFET-MG), Software Development Intern at EloGroup, Project Director at Commit Jr.',
    canonical: `${SITE_URL}/en/about`,
    ogType: 'profile',
  },
  '/en/projects': {
    title: 'Software Projects — Wescley Júnior | Portfolio & Case Studies',
    description:
      'Software engineering projects by Wescley Júnior in Python, Django REST, React, TypeScript, Java, C, SQL, and Verilog with technical case studies.',
    canonical: `${SITE_URL}/en/projects`,
    ogType: 'website',
  },
  '/en/blog': {
    title: 'Tech Blog — Wescley Júnior | Software Engineering & Systems',
    description:
      'Technical articles on software engineering, web architecture, SEO/GEO, Python, Java, C, and Computer Engineering by Wescley Júnior.',
    canonical: `${SITE_URL}/en/blog`,
    ogType: 'website',
  },
  '/en/contact': {
    title: 'Contact — Wescley Júnior | Software Developer',
    description:
      'Get in touch with Software Developer Wescley Júnior via direct contact form or official profiles: GitHub, LinkedIn, and Lattes CV.',
    canonical: `${SITE_URL}/en/contact`,
    ogType: 'website',
  },
};

export function getRouteSeo(pathname: string): RouteSeoMeta {
  const normalized = normalizePathname(pathname);
  return ROUTE_SEO[normalized] ?? ROUTE_SEO['/'];
}

function getActiveSameAs(): string[] {
  return [
    ENTITY.socialProfiles.linkedin,
    ENTITY.socialProfiles.github,
    ENTITY.socialProfiles.lattes,
    ENTITY.socialProfiles.devto,
  ];
}

export function buildProfilePageJsonLd(lang: Locale = 'pt-BR') {
  const isEn = lang === 'en';
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    inLanguage: lang,
    mainEntity: {
      '@type': 'Person',
      '@id': ENTITY.id,
      name: ENTITY.name,
      alternateName: [...ENTITY.alternateName],
      url: isEn ? `${SITE_URL}/en` : ENTITY.url,
      jobTitle: isEn ? 'Software Developer & Computer Engineering Student' : ENTITY.jobTitle,
      description: isEn
        ? 'Computer Engineering student at UFCIMG (formerly CEFET-MG), Software Development Intern at EloGroup, software developer (Java, Python, C, TypeScript, React), and Project Director at Commit Jr.'
        : ENTITY.description,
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
    inLanguage: post.inLanguage ?? 'pt-BR',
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

export function buildCollectionPageJsonLd(lang: Locale = 'pt-BR') {
  const meta = ROUTE_SEO[lang === 'en' ? '/en/projects' : '/projetos'];
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    inLanguage: lang,
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    author: buildPersonReference(),
    mainEntity: {
      '@type': 'ItemList',
      name:
        lang === 'en'
          ? 'Software Engineering Projects — Wescley Júnior'
          : 'Projetos de Engenharia de Software — Wescley Júnior',
    },
  };
}

export function buildBlogJsonLd(lang: Locale = 'pt-BR') {
  const meta = ROUTE_SEO[lang === 'en' ? '/en/blog' : '/blog'];
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    inLanguage: lang,
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    author: buildPersonReference(),
  };
}

export function buildContactPageJsonLd(lang: Locale = 'pt-BR') {
  const meta = ROUTE_SEO[lang === 'en' ? '/en/contact' : '/contato'];
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    inLanguage: lang,
    name: meta.title,
    description: meta.description,
    url: meta.canonical,
    mainEntity: buildPersonReference(),
  };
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
  const normalized = normalizePathname(pathname);
  const locale = getLocaleFromPath(normalized);
  const isEn = locale === 'en';

  const meta = getRouteSeo(pathname);
  const routePair = getStaticRoutePair(normalized);
  const ptHref = routePair ? `${SITE_URL}${routePair.pt}` : `${SITE_URL}/`;
  const enHref = routePair ? `${SITE_URL}${routePair.en}` : `${SITE_URL}/en`;
  const ogAltText = isEn
    ? 'Wescley Júnior Gonçalves Navarro — Portfolio & Tech Blog (wescley.dev)'
    : 'Wescley Júnior Gonçalves Navarro — Portfólio e Blog Técnico (wescley.dev)';

  const tags = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="keywords" content="Wescley Júnior, dev, programador, desenvolvedor, software developer, software engineer, Engenharia de Computação, UFCIMG, CEFET-MG, Python, Java, C, TypeScript, React, Lattes" />`,
    `<meta name="author" content="${escapeHtmlAttr(ENTITY.name)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonical)}" />`,
    ...(routePair
      ? [
          `<link rel="alternate" hreflang="pt-BR" href="${escapeHtmlAttr(ptHref)}" />`,
          `<link rel="alternate" hreflang="en" href="${escapeHtmlAttr(enHref)}" />`,
          `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(ptHref)}" />`,
        ]
      : []),
    `<meta property="og:locale" content="${isEn ? 'en_US' : 'pt_BR'}" />`,
    ...(routePair
      ? [`<meta property="og:locale:alternate" content="${isEn ? 'pt_BR' : 'en_US'}" />`]
      : []),
    `<meta property="og:type" content="${escapeHtmlAttr(meta.ogType)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonical)}" />`,
    `<meta property="og:image" content="${SITE_URL}/og-image.png" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(ogAltText)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(ENTITY.shortName)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/og-image.png" />`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(ogAltText)}" />`,
  ];

  const routeJsonLdMap: Record<string, () => object> = {
    '/': () => buildProfilePageJsonLd('pt-BR'),
    '/sobre': () => buildProfilePageJsonLd('pt-BR'),
    '/projetos': () => buildCollectionPageJsonLd('pt-BR'),
    '/blog': () => buildBlogJsonLd('pt-BR'),
    '/contato': () => buildContactPageJsonLd('pt-BR'),
    '/en': () => buildProfilePageJsonLd('en'),
    '/en/about': () => buildProfilePageJsonLd('en'),
    '/en/projects': () => buildCollectionPageJsonLd('en'),
    '/en/blog': () => buildBlogJsonLd('en'),
    '/en/contact': () => buildContactPageJsonLd('en'),
  };
  const jsonLdBuilder = routeJsonLdMap[normalized];
  if (jsonLdBuilder) {
    const jsonLd = JSON.stringify(jsonLdBuilder()).replace(/<\//g, '<\\/');
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join('\n    ');
}
