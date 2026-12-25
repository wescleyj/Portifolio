/// <reference types="vite/client" />
import type { Locale } from '../config/i18n';
import { PROJECTS_PT } from './projects';

export interface CaseSection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}

export interface CaseText {
  /** <title> da página. Sugestão: até 60 caracteres. */
  seoTitle: string;
  /** Meta description única. Sugestão: até 160 caracteres. */
  seoDescription: string;
  sections: CaseSection[];
}

export interface ArticleLink {
  slug: string;
  title: string;
}

export interface CaseStudy {
  /** Parte final da URL: /projetos/<slug> e /en/projects/<slug>. */
  slug: string;
  languages: string[];
  /** Quem mais fez o projeto, além de mim. */
  coauthors: string[];
  /**
   * Artigos do blog que falam deste projeto. O artigo ganha o link de volta sozinho.
   * Os artigos ficam fora do git: se o título ou o endereço mudar no Studio, atualize aqui.
   */
  articles?: { pt: ArticleLink; en: ArticleLink }[];
  pt: CaseText;
  en: CaseText;
}

// Cada arquivo em case-studies/ vira uma página: não há lista para atualizar.
const modules = import.meta.glob<CaseStudy>('./case-studies/*.ts', { eager: true, import: 'default' });

const position = (study: CaseStudy) => PROJECTS_PT.findIndex((p) => p.slug === study.slug);

/** Na mesma ordem da lista de projetos. */
export const CASE_STUDIES: CaseStudy[] = Object.values(modules).sort((a, b) => position(a) - position(b));

export function findCaseStudy(slug: string | undefined): CaseStudy | undefined {
  return CASE_STUDIES.find((study) => study.slug === slug);
}

export function caseStudyPath(slug: string, locale: Locale): string {
  return locale === 'en' ? `/en/projects/${slug}` : `/projetos/${slug}`;
}
