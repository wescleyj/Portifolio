import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import type { Locale } from '../config/i18n';

interface PaginationProps {
  page: number;
  pageCount: number;
  locale?: Locale;
  label: string;
  /** Com endereço, cada página é um link que buscadores seguem; sem ele, um botão. */
  hrefFor?: (page: number) => string;
  onSelect: (page: number) => void;
}

/** Primeira, última, atual e vizinhas. */
function visiblePages(page: number, pageCount: number): number[] {
  return Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1,
  );
}

export function Pagination({
  page,
  pageCount,
  locale = 'pt-BR',
  label,
  hrefFor,
  onSelect,
}: PaginationProps) {
  if (pageCount < 2) return null;
  const isEn = locale === 'en';
  const pages = visiblePages(page, pageCount);

  const item = (n: number, text: string, name?: string) => {
    const props = {
      className: 'page-link',
      'aria-label': name,
      'aria-current': name && n === page ? ('page' as const) : undefined,
      onClick: () => onSelect(n),
    };
    return hrefFor ? (
      <Link to={hrefFor(n)} {...props}>
        {text}
      </Link>
    ) : (
      <button type="button" {...props}>
        {text}
      </button>
    );
  };

  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 && item(page - 1, isEn ? '← Previous' : '← Anterior')}
      {pages.map((n, i) => (
        <Fragment key={n}>
          {i > 0 && n - pages[i - 1] > 1 && <span aria-hidden="true">…</span>}
          {item(n, String(n), isEn ? `Page ${n}` : `Página ${n}`)}
        </Fragment>
      ))}
      {page < pageCount && item(page + 1, isEn ? 'Next →' : 'Próxima →')}
    </nav>
  );
}
