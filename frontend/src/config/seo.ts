import { caseStudyPath, findCaseStudy, type CaseStudy } from '../data/caseStudies';
import { PROJECTS_EN, PROJECTS_PT } from '../data/projects';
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
  image: string;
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
  image: `${SITE_URL}/wescley-junior-goncalves-navarro.jpg`,
  jobTitle: 'Desenvolvedor de Software',
  description:
    'Estudante de Engenharia de Computação na UFCI/MG (antigo CEFET-MG), estagiário em desenvolvimento na EloGroup, desenvolvedor de software (Java, Python, C, TypeScript e desenvolvimento web) e Diretor de Projetos na Commit Jr.',
  alumniOf: {
    '@type': 'CollegeOrUniversity',
    name: 'Universidade Federal de Ciência e Inovação de Minas Gerais',
    alternateName: [
      'UFCI/MG',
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
    // Nomes em inglês. Cada página só declara os que aparecem no texto dela.
    'Computer Engineering',
    'Software Development',
    'Web Development',
    'Software Architecture',
    'C Language',
    'Scrum/Kanban',
  ],
  socialProfiles: {
    linkedin: 'https://www.linkedin.com/in/wescleyj/',
    github: 'https://github.com/wescleyj',
    lattes: 'https://lattes.cnpq.br/4256258086457675',
    devto: 'https://dev.to/wescleyj',
  },
} as const;

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Wescley Júnior — Desenvolvedor de Software Full Stack',
    description:
      'Portfólio de Wescley Júnior, desenvolvedor de software em Python, Java, C, React e TypeScript. Veja projetos, artigos e contato.',
    canonical: `${SITE_URL}/`,
    ogType: 'profile',
  },
  '/sobre': {
    title: 'Sobre Wescley Júnior — Desenvolvedor de Software | UFCI/MG',
    description:
      'Sobre Wescley Júnior: Engenharia de Computação na UFCI/MG (ex-CEFET-MG), EloGroup, Commit Jr., Currículo Lattes e stack em Python, Java, C, TypeScript e React.',
    canonical: `${SITE_URL}/sobre`,
    ogType: 'profile',
  },
  '/projetos': {
    title: 'Projetos de Software em Python, Java e C — Wescley Júnior',
    description:
      'Projetos de desenvolvimento de software de Wescley Júnior em Python, Django REST, React, Java, C, SQL e Verilog com estudos de caso.',
    canonical: `${SITE_URL}/projetos`,
    ogType: 'website',
  },
  '/blog': {
    title: 'Blog Técnico — Wescley Júnior | Software e Segurança',
    description:
      'Artigos técnicos sobre segurança, engenharia de software, desenvolvimento web, código aberto e IA na programação, escritos por Wescley Júnior.',
    canonical: `${SITE_URL}/blog`,
    ogType: 'website',
  },
  '/contato': {
    title: 'Contato — Wescley Júnior | Desenvolvedor de Software',
    description:
      'Entre em contato com o desenvolvedor Wescley Júnior pelo formulário direto ou pelos perfis oficiais: GitHub, LinkedIn e Currículo Lattes.',
    canonical: `${SITE_URL}/contato`,
    ogType: 'website',
  },
  '/en': {
    title: 'Wescley Júnior — Software Developer & Computer Engineering',
    description:
      'Portfolio of Wescley Júnior, Software Developer (Python, Java, C, React, TypeScript), and Computer Engineering student at UFCI/MG in Brazil.',
    canonical: `${SITE_URL}/en`,
    ogType: 'profile',
  },
  '/en/about': {
    title: 'About Wescley Júnior — Software Developer | UFCI/MG',
    description:
      'About Wescley Júnior Gonçalves Navarro: Computer Engineering at UFCI/MG, Software Development Intern at EloGroup and Project Director at Commit Jr.',
    canonical: `${SITE_URL}/en/about`,
    ogType: 'profile',
  },
  '/en/projects': {
    title: 'Software Projects & Case Studies — Wescley Júnior',
    description:
      'Software engineering projects by Wescley Júnior in Python, Django REST, React, TypeScript, Java, C, SQL, and Verilog with technical case studies.',
    canonical: `${SITE_URL}/en/projects`,
    ogType: 'website',
  },
  '/en/blog': {
    title: 'Tech Blog — Wescley Júnior | Software Engineering & Systems',
    description:
      'Technical articles on software engineering, application security, web development, open source, and AI-assisted coding by Wescley Júnior.',
    canonical: `${SITE_URL}/en/blog`,
    ogType: 'website',
  },
  '/en/contact': {
    title: 'Contact Wescley Júnior — Software Developer in Brazil',
    description:
      'Get in touch with Software Developer Wescley Júnior via direct contact form or official profiles: GitHub, LinkedIn, and Lattes CV.',
    canonical: `${SITE_URL}/en/contact`,
    ogType: 'website',
  },
};

export function getRouteSeo(pathname: string): RouteSeoMeta {
  const normalized = normalizePathname(pathname);
  const study = findCaseStudyByPath(normalized);
  if (study) {
    const text = getLocaleFromPath(normalized) === 'en' ? study.en : study.pt;
    return {
      title: text.seoTitle,
      description: text.seoDescription,
      canonical: `${SITE_URL}${normalized}`,
      ogType: 'article',
    };
  }
  return ROUTE_SEO[normalized] ?? ROUTE_SEO['/'];
}

function findCaseStudyByPath(path: string): CaseStudy | undefined {
  return findCaseStudy(path.match(/^\/(?:projetos|en\/projects)\/([^/]+)$/)?.[1]);
}

/** Nome do site nos resultados de busca: o Google lê este schema na página inicial. */
export function buildWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: ENTITY.shortName,
    alternateName: ['Wescley Dev', 'wescley.dev'],
    url: `${SITE_URL}/`,
    publisher: { '@id': ENTITY.id },
  };
}

export function buildProjectJsonLd(study: CaseStudy, lang: Locale = 'pt-BR') {
  const path = caseStudyPath(study.slug, lang);
  const project = (lang === 'en' ? PROJECTS_EN : PROJECTS_PT).find((p) => p.slug === study.slug)!;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    inLanguage: lang,
    name: project.title,
    description: project.summary,
    url: `${SITE_URL}${path}`,
    codeRepository: project.repoUrl,
    programmingLanguage: study.languages,
    author: [buildPersonReference(), ...study.coauthors.map((name) => ({ '@type': 'Person', name }))],
  };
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
      image: ENTITY.image,
      jobTitle: isEn ? 'Software Developer & Computer Engineering Student' : ENTITY.jobTitle,
      description: isEn
        ? 'Computer Engineering student at UFCI/MG (formerly CEFET-MG), Software Development Intern at EloGroup, software developer (Java, Python, C, TypeScript, React), and Project Director at Commit Jr.'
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
    image: post.image,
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
      itemListElement: (lang === 'en' ? PROJECTS_EN : PROJECTS_PT).map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: project.title,
        url: findCaseStudy(project.slug)
          ? `${SITE_URL}${caseStudyPath(project.slug, lang)}`
          : project.repoUrl,
      })),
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

const BREADCRUMB_LABELS: Record<string, string> = {
  '/sobre': 'Sobre',
  '/projetos': 'Projetos',
  '/blog': 'Blog',
  '/contato': 'Contato',
  '/en/about': 'About',
  '/en/projects': 'Projects',
  '/en/blog': 'Blog',
  '/en/contact': 'Contact',
};

/** Home > page. The home pages have no trail. */
function buildBreadcrumbJsonLd(path: string): object | null {
  const isEn = path.startsWith('/en/');
  const study = findCaseStudyByPath(path);
  const project = study && (isEn ? PROJECTS_EN : PROJECTS_PT).find((p) => p.slug === study.slug);
  const parent = isEn ? '/en/projects' : '/projetos';
  const trail = project ? [parent, path] : [path];
  if (!project && !BREADCRUMB_LABELS[path]) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isEn ? 'Home' : 'Início',
        item: isEn ? `${SITE_URL}/en` : `${SITE_URL}/`,
      },
      ...trail.map((step, index) => ({
        '@type': 'ListItem',
        position: index + 2,
        name: BREADCRUMB_LABELS[step] ?? project!.title,
        item: `${SITE_URL}${step}`,
      })),
    ],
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

const ENTITIES: Record<string, string> = { '&amp;': '&', '&#x27;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>' };

/** O texto que o visitante lê, para o dado estruturado não citar o que não está na tela. */
function visibleText(html: string): string {
  return html
    .split('<!-- -->')
    .join('')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|#x27|quot|lt|gt);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function keepVisible(schema: any, text: string) {
  const shown = (terms: string[]) => terms.filter((term) => text.includes(term.toLowerCase()));
  if (schema.mainEntity?.knowsAbout) schema.mainEntity.knowsAbout = shown(schema.mainEntity.knowsAbout);
  const school = schema.mainEntity?.alumniOf;
  if (school) {
    const [name, ...others] = shown([school.name, ...school.alternateName]);
    schema.mainEntity.alumniOf = { ...school, name, alternateName: others };
  }
  if (schema.programmingLanguage) schema.programmingLanguage = shown(schema.programmingLanguage);
  return schema;
}

/** Título da aba. Endereço desconhecido não herda o título da página inicial. */
export function documentTitle(pathname: string): string {
  const normalized = normalizePathname(pathname);
  if (ROUTE_SEO[normalized] || findCaseStudyByPath(normalized)) return getRouteSeo(normalized).title;
  const notFound = getLocaleFromPath(normalized) === 'en' ? 'Page not found' : 'Página não encontrada';
  return `${notFound} — ${ENTITY.shortName}`;
}

export function renderHeadTags(pathname: string, bodyHtml: string): string {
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
    `<meta name="author" content="${escapeHtmlAttr(ENTITY.name)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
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
  const study = findCaseStudyByPath(normalized);
  const schemas = [
    normalized === '/' ? buildWebSiteJsonLd() : null,
    study ? buildProjectJsonLd(study, locale) : jsonLdBuilder?.(),
    buildBreadcrumbJsonLd(normalized),
  ].filter(Boolean);
  const text = visibleText(bodyHtml);
  for (const schema of schemas) {
    const jsonLd = JSON.stringify(keepVisible(schema, text)).replace(/<\//g, '<\\/');
    tags.push(`<script type="application/ld+json">${jsonLd}</script>`);
  }

  return tags.join('\n    ');
}
