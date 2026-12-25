import { Link, useLocation, useParams } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';
import { ENTITY } from '../config/seo';
import { caseStudyPath, CASE_STUDIES, findCaseStudy } from '../data/caseStudies';
import { PROJECTS_EN, PROJECTS_PT } from '../data/projects';
import { NotFoundPage } from './NotFoundPage';

export function ProjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const locale = getLocaleFromPath(pathname);
  const isEn = locale === 'en';
  const projects = isEn ? PROJECTS_EN : PROJECTS_PT;
  const project = projects.find((p) => p.slug === slug);
  const study = findCaseStudy(slug);
  if (!project || !study) return <NotFoundPage />;

  const text = isEn ? study.en : study.pt;
  const listPath = isEn ? '/en/projects' : '/projetos';
  const others = CASE_STUDIES.filter((s) => s.slug !== slug);
  const and = isEn ? ' and ' : ' e ';
  const coauthors = study.coauthors.map(
    (name, i) => (i === study.coauthors.length - 1 ? and : ', ') + name,
  );

  return (
    <article className="page-project">
      <nav className="back-nav" aria-label={isEn ? 'Project navigation' : 'Navegação do projeto'}>
        <Link to={listPath} className="back-link">{isEn ? '← All projects' : '← Todos os projetos'}</Link>
      </nav>

      <header className="page-header">
        <p className="eyebrow">{isEn ? 'Case study' : 'Estudo de caso'}</p>
        <h1>{project.title}</h1>
        <p className="lead">{project.summary}</p>
        <ul className="tag-list" aria-label={isEn ? 'Technologies' : 'Tecnologias'}>
          {project.stack.map((tech) => (
            <li key={tech} className="tag">
              {tech}
            </li>
          ))}
        </ul>
        <p className="project-team">
          {study.coauthors.length ? (isEn ? 'Team: ' : 'Equipe: ') : isEn ? 'Author: ' : 'Autor: '}
          <Link to={isEn ? '/en/about' : '/sobre'} rel="author">
            {ENTITY.name}
          </Link>
          {coauthors.join('')}
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
            {isEn ? 'Code on GitHub' : 'Código no GitHub'}
          </a>
          {project.demoUrl && (
            <a className="btn btn-secondary" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
              {isEn ? 'Live site' : 'Site no ar'}
            </a>
          )}
        </div>
      </header>

      <figure className="project-figure">
        <img className="project-shot" src={project.image.src} alt={project.image.alt} width={800} height={500} />
      </figure>

      <div className="article-full">
        {text.sections.map((section) => (
          <section key={section.heading} className="article-section">
            <h2>{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.items && (
              <ul className="rich-list">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {study.articles && (
          <nav className="related-posts" aria-labelledby="project-articles">
            <h2 id="project-articles">{isEn ? 'Related articles' : 'Artigos relacionados'}</h2>
            <ul>
              {study.articles.map((article) => {
                const { slug: articleSlug, title } = isEn ? article.en : article.pt;
                return (
                  <li key={articleSlug}>
                    <Link to={`${isEn ? '/en/blog' : '/blog'}/${articleSlug}`}>{title}</Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {others.length > 0 && (
          <nav className="related-posts" aria-labelledby="other-projects">
            <h2 id="other-projects">{isEn ? 'Other projects' : 'Outros projetos'}</h2>
            <ul>
              {others.map((other) => (
                <li key={other.slug}>
                  <Link to={caseStudyPath(other.slug, locale)}>
                    {projects.find((p) => p.slug === other.slug)?.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </article>
  );
}
