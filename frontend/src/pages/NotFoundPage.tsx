import { Link, useLocation } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';

export function NotFoundPage() {
  const isEn = getLocaleFromPath(useLocation().pathname) === 'en';
  return (
    <article className="page-header">
      <h1>{isEn ? 'Page not found' : 'Página não encontrada'}</h1>
      <p className="lead">
        {isEn
          ? 'This address does not exist or has moved.'
          : 'Este endereço não existe ou foi movido.'}
      </p>
      <div className="hero-actions">
        <Link to={isEn ? '/en' : '/'} className="btn btn-primary">
          {isEn ? 'Back to home' : 'Voltar para o início'}
        </Link>
        <Link to={isEn ? '/en/projects' : '/projetos'} className="btn btn-secondary">
          {isEn ? 'Projects' : 'Projetos'}
        </Link>
        <Link to={isEn ? '/en/blog' : '/blog'} className="btn btn-secondary">
          Blog
        </Link>
      </div>
    </article>
  );
}
