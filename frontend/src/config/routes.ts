import { caseStudyPath, CASE_STUDIES } from '../data/caseStudies';
import { STATIC_ROUTE_PAIRS, type RoutePair } from './i18n';
import { ENTITY } from './seo';

export interface SiteRoute extends RoutePair {
  /** Imagens próprias da página, para o sitemap de imagens. */
  images?: string[];
}

const PAGE_IMAGES: Record<string, string[]> = { '/': [ENTITY.image], '/sobre': [ENTITY.image] };

/** Fonte única das páginas do site: pré-renderização e sitemap saem daqui. */
export const SITE_ROUTES: SiteRoute[] = [
  ...STATIC_ROUTE_PAIRS.map((pair) => ({ ...pair, images: PAGE_IMAGES[pair.pt] })),
  ...CASE_STUDIES.map((study) => ({
    pt: caseStudyPath(study.slug, 'pt-BR'),
    en: caseStudyPath(study.slug, 'en'),
  })),
];
