import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';
import { caseStudyPath, findCaseStudy } from '../data/caseStudies';
import { PROJECTS_EN, PROJECTS_PT } from '../data/projects';

const PROJECT_FILTERS_PT = ['Todos', 'Python', 'Java', 'Linguagem C', 'React', 'Verilog', 'SQL'] as const;
const PROJECT_FILTERS_EN = ['All', 'Python', 'Java', 'C Language', 'React', 'Verilog', 'SQL'] as const;

export function ProjetosPage() {
  const { pathname } = useLocation();
  const isEn = getLocaleFromPath(pathname) === 'en';
  const allLabel = isEn ? 'All' : 'Todos';
  const projects = isEn ? PROJECTS_EN : PROJECTS_PT;
  const filters = isEn ? PROJECT_FILTERS_EN : PROJECT_FILTERS_PT;

  const [techFilter, setTechFilter] = useState<string>(allLabel);

  const activeFilter = filters.includes(techFilter as never) ? techFilter : allLabel;

  const visibleProjects =
    activeFilter === allLabel
      ? projects
      : projects.filter((p) =>
          p.stack.some((s) => s.toLowerCase().includes(activeFilter.toLowerCase())),
        );

  return (
    <article className="page-projetos">
      <header className="page-header">
        <h1>{isEn ? 'Software Engineering Projects' : 'Projetos de Engenharia de Software'}</h1>
        <p className="lead">
          {isEn
            ? 'Systems I built, from a MIPS processor in Verilog to web platforms. Each one has its case study.'
            : 'Sistemas que desenvolvi, de um processador MIPS em Verilog a plataformas web. Cada um tem seu estudo de caso.'}
        </p>
      </header>

      <div
        className="filter-pills"
        role="group"
        aria-label={isEn ? 'Filter projects by technology' : 'Filtrar projetos por tecnologia'}
        style={{ marginBottom: '1.5rem' }}
      >
        {filters.map((tech) => (
          <button
            key={tech}
            type="button"
            className={`filter-pill${activeFilter === tech ? ' active' : ''}`}
            aria-pressed={activeFilter === tech}
            onClick={() => setTechFilter(tech)}
          >
            {tech}
          </button>
        ))}
      </div>

      <section className="projects-grid" aria-label={isEn ? 'Project list' : 'Lista de projetos'}>
        {visibleProjects.map((project, index) => (
          <article key={project.slug} className="project-card compact">
            <img
              className="project-shot"
              src={project.image.src}
              alt={project.image.alt}
              width={800}
              height={500}
              loading={index < 2 ? undefined : 'lazy'}
            />
            <div className="project-card-body">
              <h2>
                {findCaseStudy(project.slug) ? (
                  <Link to={caseStudyPath(project.slug, isEn ? 'en' : 'pt-BR')}>{project.title}</Link>
                ) : (
                  project.title
                )}
              </h2>
              <p>{project.summary}</p>
              <ul className="tag-list" aria-label={isEn ? 'Technologies' : 'Tecnologias'}>
                {project.stack.map((tech) => (
                  <li key={tech} className="tag">
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
            {!findCaseStudy(project.slug) && (
              <details className="project-case">
                <summary>{isEn ? 'Case study' : 'Estudo de caso'}</summary>
                <dl className="project-details">
                  <div>
                    <dt>{isEn ? 'Problem solved' : 'Problema resolvido'}</dt>
                    <dd>{project.problem}</dd>
                  </div>
                  <div>
                    <dt>{isEn ? 'Architecture' : 'Arquitetura'}</dt>
                    <dd>{project.architecture}</dd>
                  </div>
                </dl>
              </details>
            )}
            <div className="project-links">
              {findCaseStudy(project.slug) && (
                <Link to={caseStudyPath(project.slug, isEn ? 'en' : 'pt-BR')}>
                  {isEn ? 'Read the case study' : 'Ler o estudo de caso'}
                </Link>
              )}
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                {isEn ? 'Code on GitHub' : 'Código no GitHub'}
              </a>
              {project.demoUrl && (
                <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  {isEn ? 'Live site' : 'Site no ar'}
                </a>
              )}
            </div>
          </article>
        ))}
      </section>
    </article>
  );
}
