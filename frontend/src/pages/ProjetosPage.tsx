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
    repoUrl: 'https://github.com/wescleyj/Portifolio',
    demoUrl: 'https://wescley.dev',
  },
  {
    title: 'Rede Social MVP',
    summary:
      'Plataforma de rede social moderna e responsiva desenvolvida com Django REST Framework no backend e React (Vite) no frontend.',
    problem:
      'Construir uma aplicação web completa e desacoplada com autenticação, feed, interações entre usuários e API RESTful.',
    architecture:
      'Backend em Python com Django REST Framework expondo endpoints REST e frontend SPA em React (Vite) + JavaScript.',
    stack: ['Python', 'Django REST', 'React', 'Vite', 'JavaScript'],
    repoUrl: 'https://github.com/wescleyj/Rede-social-MVP',
  },
  {
    title: 'Lumiere — Plataforma de Gerenciamento de Filmes',
    summary:
      'Plataforma web e banco de dados relacional para gerenciamento de filmes on-line (streaming), desenvolvida para as disciplinas de BD I e LBD I na UFCIMG (antigo CEFET-MG).',
    problem:
      'Modelar e integrar um banco de dados relacional consistente com uma interface web para catálogo, usuários e gerenciamento de mídia.',
    architecture:
      'Aplicação web em JavaScript integrada a banco de dados relacional com modelagem SQL normalizada.',
    stack: ['JavaScript', 'SQL', 'Banco de Dados Relacional', 'Web'],
    repoUrl: 'https://github.com/wescleyj/Lumiere',
  },
  {
    title: 'Autonomous Robot Vision (C)',
    summary:
      'Sistema de processamento de imagens em Linguagem C para navegação autônoma de robô, utilizando algoritmos de pattern matching (DFA/KMP).',
    problem:
      'Analisar geometria de pista e detectar obstáculos físicos com baixo overhead computacional em sistemas embarcados/baixo nível.',
    architecture:
      'Implementação em C puro com autômatos finitos determinísticos (DFA) e algoritmo Knuth-Morris-Pratt (KMP) para reconhecimento de padrões.',
    stack: ['Linguagem C', 'Visão Computacional', 'DFA', 'KMP', 'Algoritmos'],
    repoUrl: 'https://github.com/wescleyj/Autonomous-Robot-Vision-C',
  },
  {
    title: 'Processador MIPS 32-bits Monociclo',
    summary:
      'Implementação em Verilog de um processador MIPS 32-bit monociclo cobrindo todo o datapath.',
    problem:
      'Projetar e simular em hardware a execução completa de instruções MIPS em ciclo único.',
    architecture:
      'Descrição de hardware em Verilog incluindo Control Unit, ALU, Register File e gerenciamento de Instruction/Data Memory.',
    stack: ['Verilog', 'Arquitetura de Computadores', 'MIPS', 'Hardware'],
    repoUrl: 'https://github.com/wescleyj/Processador-MIPS-32bits-Monociclo',
  },
  {
    title: 'Vila da Folha — Gestão em Java',
    summary:
      'Aplicação desktop desenvolvida em Java (Swing) para gerenciamento de moradores e missões utilizando arquitetura MVC.',
    problem:
      'Estruturar uma aplicação desktop orientada a objetos com separação clara de responsabilidades e persistência local.',
    architecture:
      'Java Swing seguindo o padrão Model-View-Controller (MVC) com persistência de dados em arquivos CSV.',
    stack: ['Java', 'Java Swing', 'MVC', 'CSV'],
    repoUrl: 'https://github.com/wescleyj/VilaDaFolha',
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
