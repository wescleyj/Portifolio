import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ENTITY, getRouteSeo } from '../config/seo';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = getRouteSeo(pathname);
    document.title = meta.title;
  }, [pathname]);

  return (
    <div className="site-shell">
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
          </nav>
        </div>
      </header>

      <main className="site-main">
        <div className="container">{children}</div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <p className="footer-name">{ENTITY.name}</p>
            <p className="footer-tagline">
              Engenharia de Computação (CEFET-MG) · Diretor de Projetos na Commit Jr.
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
                Currículo Lattes
              </a>
            </li>
            <li>
              <a href="/llms.txt">llms.txt</a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
