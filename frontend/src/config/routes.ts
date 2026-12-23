import { caseStudyPath, CASE_STUDIES } from '../data/caseStudies';
import { STATIC_ROUTE_PAIRS, type RoutePair } from './i18n';
import { ENTITY } from './seo';

export interface SiteRoute extends RoutePair {
  changefreq: 'weekly' | 'monthly';
  priority: string;
  /** Imagens próprias da página, para o sitemap de imagens. */
  images?: string[];
}

const SETTINGS: Record<string, Omit<SiteRoute, 'pt' | 'en'>> = {
  '/': { changefreq: 'weekly', priority: '1.0', images: [ENTITY.image] },
  '/sobre': { changefreq: 'monthly', priority: '0.9', images: [ENTITY.image] },
  '/projetos': { changefreq: 'weekly', priority: '0.9' },
  '/blog': { changefreq: 'weekly', priority: '0.8' },
  '/contato': { changefreq: 'monthly', priority: '0.8' },
};

/** Fonte única das páginas do site: pré-renderização e sitemap saem daqui. */
export const SITE_ROUTES: SiteRoute[] = [
  ...STATIC_ROUTE_PAIRS.map((pair) => ({ ...pair, ...SETTINGS[pair.pt] })),
  ...CASE_STUDIES.map((study) => ({
    pt: caseStudyPath(study.slug, 'pt-BR'),
    en: caseStudyPath(study.slug, 'en'),
    changefreq: 'monthly' as const,
    priority: '0.7',
  })),
];
