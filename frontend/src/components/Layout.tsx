import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ENTITY, getRouteSeo } from '../config/seo';
import { AccessibilityBar } from './AccessibilityBar';
import { CookieBanner } from './CookieBanner';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();
  const [cookieOpen, setCookieOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const meta = getRouteSeo(pathname);
    document.title = meta.title;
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
      <AccessibilityBar />
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label={ENTITY.name}>
            <span className="brand-mark">&lt;/&gt;</span>
            <span>{ENTITY.shortName}</span>
          </Link>
          <nav aria-label="Navegação principal" className="main-nav">
            <NavLink to="/" end>
              Início
            </NavLink>
            <NavLink to="/sobre">Sobre</NavLink>
            <NavLink to="/projetos">Projetos</NavLink>
            <NavLink to="/blog">Blog</NavLink>
            <NavLink to="/contato">Contato</NavLink>
          </nav>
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
              Engenharia de Computação (UFCIMG, antigo CEFET-MG) · Estagiário na EloGroup · Diretor de Projetos na Commit Jr.
            </p>
          </div>
          <ul className="footer-links" aria-label="Perfis oficiais">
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
              <a href="/rss.xml">RSS</a>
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
          aria-label="Voltar ao topo"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          ↑ Topo
        </button>
      )}
      <CookieBanner forceOpen={cookieOpen} onClose={() => setCookieOpen(false)} />
    </div>
  );
}
