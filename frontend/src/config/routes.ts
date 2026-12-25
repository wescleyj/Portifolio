import { caseStudyPath, CASE_STUDIES } from '../data/caseStudies';
import { PROJECTS_EN, PROJECTS_PT } from '../data/projects';
import { STATIC_ROUTE_PAIRS, type RoutePair } from './i18n';
import { ENTITY } from './seo';

export interface SiteRoute extends RoutePair {
  /** Imagens próprias da página, para o sitemap de imagens. */
  images?: string[];
  /** Nas páginas de projeto com artigos: a blog-api usa para ligar cada artigo ao projeto. */
  project?: { pt: string; en: string; articles: { pt: string; en: string }[] };
}

const projectTitle = (projects: typeof PROJECTS_PT, slug: string) => projects.find((p) => p.slug === slug)!.title;

const PAGE_IMAGES: Record<string, string[]> = { '/': [ENTITY.image], '/sobre': [ENTITY.image] };

/** Fonte única das páginas do site: pré-renderização e sitemap saem daqui. */
export const SITE_ROUTES: SiteRoute[] = [
  ...STATIC_ROUTE_PAIRS.map((pair) => ({ ...pair, images: PAGE_IMAGES[pair.pt] })),
  ...CASE_STUDIES.map((study) => ({
    pt: caseStudyPath(study.slug, 'pt-BR'),
    en: caseStudyPath(study.slug, 'en'),
    project: study.articles && {
      pt: projectTitle(PROJECTS_PT, study.slug),
      en: projectTitle(PROJECTS_EN, study.slug),
      articles: study.articles.map(({ pt, en }) => ({ pt: pt.slug, en: en.slug })),
    },
  })),
];
