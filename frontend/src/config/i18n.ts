import { createContext, createElement, useContext, useState, type ReactNode } from 'react';
import { caseStudyPath, findCaseStudy } from '../data/caseStudies';

export type Locale = 'pt-BR' | 'en';

export interface RoutePair {
  pt: string;
  en: string;
}

export const STATIC_ROUTE_PAIRS: RoutePair[] = [
  { pt: '/', en: '/en' },
  { pt: '/sobre', en: '/en/about' },
  { pt: '/projetos', en: '/en/projects' },
  { pt: '/blog', en: '/en/blog' },
  { pt: '/contato', en: '/en/contact' },
];

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

export function getLocaleFromPath(pathname: string): Locale {
  const normalized = normalizePathname(pathname);
  if (normalized === '/en' || normalized.startsWith('/en/')) {
    return 'en';
  }
  return 'pt-BR';
}

export function getStaticRoutePair(pathname: string): RoutePair | undefined {
  const normalized = normalizePathname(pathname);
  const slug = normalized.match(/^\/(?:projetos|en\/projects)\/([^/]+)$/)?.[1];
  if (findCaseStudy(slug)) {
    return { pt: caseStudyPath(slug!, 'pt-BR'), en: caseStudyPath(slug!, 'en') };
  }
  return STATIC_ROUTE_PAIRS.find((pair) => pair.pt === normalized || pair.en === normalized);
}

export function getAlternateStaticPath(pathname: string): string {
  const normalized = normalizePathname(pathname);
  const pair = getStaticRoutePair(normalized);
  if (pair) {
    return getLocaleFromPath(normalized) === 'en' ? pair.pt : pair.en;
  }
  if (normalized.startsWith('/en/blog/')) {
    return '/blog';
  }
  if (normalized.startsWith('/blog/')) {
    return '/en/blog';
  }
  return getLocaleFromPath(normalized) === 'en' ? '/' : '/en';
}

interface AlternateUrlContextValue {
  alternatePath: string | null;
  setAlternatePath: (path: string | null) => void;
}

const AlternateUrlContext = createContext<AlternateUrlContextValue>({
  alternatePath: null,
  setAlternatePath: () => {},
});

export function AlternateUrlProvider({ children }: { children: ReactNode }) {
  const [alternatePath, setAlternatePath] = useState<string | null>(null);
  return createElement(
    AlternateUrlContext.Provider,
    { value: { alternatePath, setAlternatePath } },
    children,
  );
}

export function useAlternateUrl() {
  return useContext(AlternateUrlContext);
}

/** "2026-12-22" as "22 de dez. de 2026" / "Dec 22, 2026". */
export function formatDate(isoDate: string, locale: Locale): string {
  const date = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}
