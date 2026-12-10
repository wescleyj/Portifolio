import { ENTITY } from '../config/seo';

interface ProjectItem {
  title: string;
  summary: string;
  problem: string;
  architecture: string;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
}

const PROJECTS: ProjectItem[] = [
  {
    title: 'Portfólio & Entity Home (wescley.dev)',
    summary:
      'Plataforma pessoal otimizada para SEO de Entidade e GEO (Generative Engine Optimization) com pré-renderização estática.',
    problem:
      'SPAs puras renderizadas apenas no cliente dificultam a leitura imediata por rastreadores de busca e motores de IA.',
    architecture:
      'Frontend em React + Vite com build SSG via StaticRouter, dados estruturados Schema.org (ProfilePage + Person), robots.txt e llms.txt servidos via Nginx atrás de Caddy.',
    stack: ['React', 'Vite', 'TypeScript', 'SSG', 'Schema.org', 'Docker'],
    repoUrl: ENTITY.socialProfiles.github,
    demoUrl: 'https://wescley.dev',
  },
  {
    title: 'Template de Estudo de Caso — API + Frontend',
    summary:
      'Estrutura pronta para documentação de sistemas completos integrando Django REST Framework no backend e React no frontend.',
    problem:
      'Descreva aqui o problema real de negócio ou engenharia resolvido pelo projeto (substitua pelos seus projetos reais).',
    architecture:
      'API RESTful com autenticação, modelagem relacional e frontend desacoplado em React.',
    stack: ['Python', 'Django REST', 'React', 'PostgreSQL', 'Docker'],
    repoUrl: ENTITY.socialProfiles.github,
  },
];

export function ProjetosPage() {
  return (
    <article className="page-projetos">
      <header className="page-header">
        <p className="eyebrow">Prova Técnica de Competência (E-E-A-T)</p>
        <h1>Projetos de Engenharia de Software</h1>
        <p className="lead">
          Estudos de caso de sistemas desenvolvidos por <strong>{ENTITY.name}</strong>, detalhando
          problema resolvido, decisões de arquitetura, tecnologias utilizadas e código-fonte.
        </p>
      </header>

      <section className="projects-list" aria-label="Lista de projetos">
        {PROJECTS.map((project) => (
          <article key={project.title} className="project-card">
            <h2>{project.title}</h2>
            <p>{project.summary}</p>
            <dl className="project-details">
              <div>
                <dt>Problema resolvido</dt>
                <dd>{project.problem}</dd>
              </div>
              <div>
                <dt>Arquitetura</dt>
                <dd>{project.architecture}</dd>
              </div>
              <div>
                <dt>Tecnologias</dt>
                <dd className="tag-list">
                  {project.stack.map((tech) => (
                    <span key={tech} className="tag">
                      {tech}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <div className="project-links">
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                Repositório no GitHub
              </a>
              {project.demoUrl && (
                <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  Demonstração
                </a>
              )}
            </div>
          </article>
        ))}
      </section>
    </article>
  );
}
