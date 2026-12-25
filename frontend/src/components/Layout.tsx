import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  getAlternateStaticPath,
  getLocaleFromPath,
  getStaticRoutePair,
  useAlternateUrl,
} from '../config/i18n';
import { documentTitle, ENTITY } from '../config/seo';
import { AccessibilityBar } from './AccessibilityBar';
import { CookieBanner } from './CookieBanner';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname, search } = useLocation();
  const locale = getLocaleFromPath(pathname);
  const isEn = locale === 'en';
  const { alternatePath } = useAlternateUrl();
  const [cookieOpen, setCookieOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const staticPair = getStaticRoutePair(pathname);
  const resolvedAlternate = alternatePath ?? getAlternateStaticPath(pathname);
  const ptSwitchHref = isEn ? resolvedAlternate : staticPair?.pt ?? pathname;
  const enSwitchHref = isEn ? staticPair?.en ?? pathname : resolvedAlternate;

  useEffect(() => {
    // Article pages set their own title once the post is loaded.
    if (pathname.startsWith('/_studio')) document.title = 'Studio de Publicação';
    else if (!/^(\/en)?\/blog\/./.test(pathname)) {
      const page = /\/blog$/.test(pathname) ? new URLSearchParams(search).get('page') : null;
      document.title = `${documentTitle(pathname)}${page ? ` — ${isEn ? 'Page' : 'Página'} ${page}` : ''}`;
    }
    document.documentElement.lang = locale;
  }, [pathname, search, locale, isEn]);

  // Client-side navigation keeps the scroll position: go to the top of the new page
  // and move focus there for keyboard and screen reader users.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="site-shell">
      <AccessibilityBar locale={locale} />
      <header className="site-header">
        <div className="container header-inner">
          <Link to={isEn ? '/en' : '/'} className="brand" aria-label={ENTITY.name}>
            <span className="brand-mark">&lt;/&gt;</span>
            <span>{ENTITY.shortName}</span>
          </Link>
          <div className="header-right">
            <nav
              aria-label={isEn ? 'Main navigation' : 'Navegação principal'}
              className="main-nav"
            >
              <NavLink to={isEn ? '/en' : '/'} end>
                {isEn ? 'Home' : 'Início'}
              </NavLink>
              <NavLink to={isEn ? '/en/about' : '/sobre'}>
                {isEn ? 'About' : 'Sobre'}
              </NavLink>
              <NavLink to={isEn ? '/en/projects' : '/projetos'}>
                {isEn ? 'Projects' : 'Projetos'}
              </NavLink>
              <NavLink to={isEn ? '/en/blog' : '/blog'}>Blog</NavLink>
              <NavLink to={isEn ? '/en/contact' : '/contato'}>
                {isEn ? 'Contact' : 'Contato'}
              </NavLink>
            </nav>
            <nav
              className="lang-switcher"
              aria-label={isEn ? 'Language switcher' : 'Selecionar idioma'}
            >
              <a
                href={ptSwitchHref}
                hrefLang="pt-BR"
                className={`lang-link${!isEn ? ' active' : ''}`}
                aria-current={!isEn ? 'page' : undefined}
              >
                PT
              </a>
              <span aria-hidden="true">/</span>
              <a
                href={enSwitchHref}
                hrefLang="en"
                className={`lang-link${isEn ? ' active' : ''}`}
                aria-current={isEn ? 'page' : undefined}
              >
                EN
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="site-main">
        <div className="container">{children}</div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <p className="footer-name">{ENTITY.name}</p>
            <p className="footer-tagline">
              {isEn
                ? 'Computer Engineering (UFCI/MG, formerly CEFET-MG) · Software Dev Intern at EloGroup · Project Director at Commit Jr.'
                : 'Engenharia de Computação (UFCI/MG, antigo CEFET-MG) · Estagiário na EloGroup · Diretor de Projetos na Commit Jr.'}
            </p>
          </div>
          <ul
            className="footer-links"
            aria-label={isEn ? 'Official profiles' : 'Perfis oficiais'}
          >
            <li>
              <a
                href={ENTITY.socialProfiles.github}
                target="_blank"
                rel="noopener noreferrer me"
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                href={ENTITY.socialProfiles.linkedin}
                target="_blank"
                rel="noopener noreferrer me"
              >
                LinkedIn
              </a>
            </li>
            <li>
              <a
                href={ENTITY.socialProfiles.lattes}
                target="_blank"
                rel="noopener noreferrer me"
              >
                Lattes
              </a>
            </li>
            <li>
              <a href={ENTITY.socialProfiles.devto} target="_blank" rel="noopener noreferrer me">
                DEV
              </a>
            </li>
            <li>
              <a href={isEn ? '/en/rss.xml' : '/rss.xml'}>RSS</a>
            </li>
            <li>
              <a href="/llms.txt">llms.txt</a>
            </li>
            <li>
              <button
                type="button"
                className="btn-link"
                onClick={() => setCookieOpen(true)}
              >
                Cookies
              </button>
            </li>
          </ul>
        </div>
      </footer>
      {showTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label={isEn ? 'Back to top' : 'Voltar ao topo'}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          {isEn ? '↑ Top' : '↑ Topo'}
        </button>
      )}
      <CookieBanner
        locale={locale}
        forceOpen={cookieOpen}
        onClose={() => setCookieOpen(false)}
      />
    </div>
  );
}
