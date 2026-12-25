export interface ProjectItem {
  slug: string;
  title: string;
  summary: string;
  problem: string;
  architecture: string;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
  /** 800×500. Diagramas (SVG) invertem no modo escuro; capturas não. */
  image: { src: string; alt: string };
}

export const PROJECTS_PT: ProjectItem[] = [
  {
    slug: 'wescley-dev',
    title: 'Portfólio Pessoal (wescley.dev)',
    summary:
      'Plataforma pessoal otimizada para SEO de Entidade e GEO (Generative Engine Optimization) com pré-renderização estática.',
    problem:
      'SPAs puras renderizadas apenas no cliente dificultam a leitura imediata por rastreadores de busca e motores de IA.',
    architecture:
      'Frontend em React + Vite com build SSG via StaticRouter, dados estruturados Schema.org (ProfilePage + Person), robots.txt e llms.txt servidos via Nginx atrás de Caddy.',
    stack: ['React', 'Vite', 'TypeScript', 'SSG', 'Schema.org', 'Docker'],
    image: { src: '/img/projetos/wescley-dev.webp', alt: 'Captura da página inicial do wescley.dev' },
    repoUrl: 'https://github.com/wescleyj/portfolio',
    demoUrl: 'https://wescley.dev',
  },
  {
    slug: 'rede-social-django',
    title: 'Rede Social MVP',
    summary:
      'Plataforma de rede social moderna e responsiva desenvolvida com Django REST Framework no backend e React (Vite) no frontend.',
    problem:
      'Construir uma aplicação web completa e desacoplada com autenticação, feed, interações entre usuários e API RESTful.',
    architecture:
      'Backend em Python com Django REST Framework expondo endpoints REST e frontend SPA em React (Vite) + JavaScript.',
    stack: ['Python', 'Django REST', 'React', 'Vite', 'JavaScript'],
    image: { src: '/img/projetos/rede-social-django.svg', alt: 'Diagrama: SPA em React conversa em JSON com a API Django REST, que tem os modelos User, Post, Comment, Report e FollowRequest' },
    repoUrl: 'https://github.com/wescleyj/Rede-social-MVP',
  },
  {
    slug: 'lumiere',
    title: 'Lumiere — Plataforma de Gerenciamento de Filmes',
    summary:
      'Plataforma web e banco de dados relacional para gerenciamento de filmes on-line (streaming), desenvolvida para as disciplinas de BD I e LBD I na UFCI/MG (antigo CEFET-MG).',
    problem:
      'Modelar e integrar um banco de dados relacional consistente com uma interface web para catálogo, usuários e gerenciamento de mídia.',
    architecture:
      'PostgreSQL com gatilhos em PL/pgSQL, API REST em Node.js + Express e frontend em React.',
    stack: ['PostgreSQL', 'SQL', 'Node.js', 'React', 'JavaScript'],
    image: { src: '/img/projetos/lumiere.svg', alt: 'Diagrama das 11 tabelas do banco do Lumiere e suas ligações' },
    repoUrl: 'https://github.com/wescleyj/Lumiere',
  },
  {
    slug: 'visao-robo-c',
    title: 'Autonomous Robot Vision (C)',
    summary:
      'Sistema de processamento de imagens em Linguagem C para navegação autônoma de robô, que reconhece a pista com autômatos finitos determinísticos (DFA).',
    problem:
      'Reconhecer a pista, estimar o formato e detectar obstáculos a partir de linhas de pixels.',
    architecture:
      'Implementação em C puro com listas encadeadas e autômatos finitos determinísticos (DFA).',
    stack: ['Linguagem C', 'Autômatos', 'DFA', 'Algoritmos'],
    image: { src: '/img/projetos/visao-robo-c.svg', alt: 'Diagrama: a linha de pixels vira códigos, passa por um autômato e leva a pista encontrada, reta ou curva, ou impedimento' },
    repoUrl: 'https://github.com/wescleyj/Autonomous-Robot-Vision-C',
  },
  {
    slug: 'processador-mips-verilog',
    title: 'Processador MIPS 32-bits Monociclo',
    summary:
      'Implementação em Verilog de um processador MIPS 32-bit monociclo cobrindo todo o datapath.',
    problem:
      'Projetar e simular em hardware a execução completa de instruções MIPS em ciclo único.',
    architecture:
      'Descrição de hardware em Verilog incluindo Control Unit, ALU, Register File e gerenciamento de Instruction/Data Memory.',
    stack: ['Verilog', 'Arquitetura de Computadores', 'MIPS', 'Hardware'],
    image: { src: '/img/projetos/processador-mips-verilog.svg', alt: 'Diagrama simplificado do caminho de dados do processador MIPS monociclo' },
    repoUrl: 'https://github.com/wescleyj/Processador-MIPS-32bits-Monociclo',
  },
  {
    slug: 'vila-da-folha-java',
    title: 'Vila da Folha — Gestão em Java',
    summary:
      'Aplicação desktop desenvolvida em Java (Swing) para gerenciamento de moradores e missões utilizando arquitetura MVC.',
    problem:
      'Estruturar uma aplicação desktop orientada a objetos com separação clara de responsabilidades e persistência local.',
    architecture:
      'Java Swing seguindo o padrão Model-View-Controller (MVC) com persistência de dados em arquivos CSV.',
    stack: ['Java', 'Java Swing', 'MVC', 'CSV'],
    image: { src: '/img/projetos/vila-da-folha-java.svg', alt: 'Diagrama das classes principais em MVC, com persistência em CSV' },
    repoUrl: 'https://github.com/wescleyj/VilaDaFolha',
  },
];

export const PROJECTS_EN: ProjectItem[] = [
  {
    slug: 'wescley-dev',
    title: 'Personal Portfolio (wescley.dev)',
    summary:
      'Personal platform optimized for Entity SEO and GEO (Generative Engine Optimization) with static pre-rendering.',
    problem:
      'Pure client-rendered SPAs make immediate parsing harder for search crawlers and AI engines.',
    architecture:
      'React + Vite frontend with SSG build via StaticRouter, Schema.org structured data (ProfilePage + Person), robots.txt, and llms.txt served via Nginx behind Caddy.',
    stack: ['React', 'Vite', 'TypeScript', 'SSG', 'Schema.org', 'Docker'],
    image: { src: '/img/projetos/wescley-dev.webp', alt: 'Screenshot of the wescley.dev home page' },
    repoUrl: 'https://github.com/wescleyj/portfolio',
    demoUrl: 'https://wescley.dev/en',
  },
  {
    slug: 'rede-social-django',
    title: 'Social Network MVP',
    summary:
      'Modern, responsive social network platform built with Django REST Framework on the backend and React (Vite) on the frontend.',
    problem:
      'Building a complete decoupled web application with authentication, feed, user interactions, and a RESTful API.',
    architecture:
      'Python backend with Django REST Framework exposing REST endpoints and a React (Vite) + JavaScript SPA frontend.',
    stack: ['Python', 'Django REST', 'React', 'Vite', 'JavaScript'],
    image: { src: '/img/projetos/rede-social-django.svg', alt: 'Diagram: a React SPA talks JSON to the Django REST API, which has the User, Post, Comment, Report and FollowRequest models' },
    repoUrl: 'https://github.com/wescleyj/Rede-social-MVP',
  },
  {
    slug: 'lumiere',
    title: 'Lumiere — Movie Management Platform',
    summary:
      'Web platform and relational database for online movie streaming management, built for DB I and DB Lab I courses at UFCI/MG (formerly CEFET-MG).',
    problem:
      'Modeling and integrating a consistent relational database with a web interface for catalog, users, and media management.',
    architecture:
      'PostgreSQL with PL/pgSQL triggers, a Node.js + Express REST API and a React frontend.',
    stack: ['PostgreSQL', 'SQL', 'Node.js', 'React', 'JavaScript'],
    image: { src: '/img/projetos/lumiere.svg', alt: 'Diagram of the 11 tables in the Lumiere database and how they relate' },
    repoUrl: 'https://github.com/wescleyj/Lumiere',
  },
  {
    slug: 'visao-robo-c',
    title: 'Autonomous Robot Vision (C)',
    summary:
      'Image processing system in C for autonomous robot navigation that recognizes the track with deterministic finite automata (DFA).',
    problem:
      'Recognizing the track, estimating its shape and detecting obstacles from rows of pixels.',
    architecture:
      'Pure C implementation with linked lists and Deterministic Finite Automata (DFA).',
    stack: ['C Language', 'Automata', 'DFA', 'Algorithms'],
    image: { src: '/img/projetos/visao-robo-c.en.svg', alt: 'Diagram: a row of pixels is turned into codes, goes through an automaton and yields track found, straight or curve, or obstacle' },
    repoUrl: 'https://github.com/wescleyj/Autonomous-Robot-Vision-C',
  },
  {
    slug: 'processador-mips-verilog',
    title: 'Single-Cycle 32-bit MIPS Processor',
    summary:
      'Verilog implementation of a single-cycle 32-bit MIPS processor covering the full datapath.',
    problem:
      'Designing and simulating in hardware the complete execution of MIPS instructions in a single clock cycle.',
    architecture:
      'Hardware description in Verilog including Control Unit, ALU, Register File, and Instruction/Data Memory management.',
    stack: ['Verilog', 'Computer Architecture', 'MIPS', 'Hardware'],
    image: { src: '/img/projetos/processador-mips-verilog.svg', alt: 'Simplified datapath diagram of the single-cycle MIPS processor' },
    repoUrl: 'https://github.com/wescleyj/Processador-MIPS-32bits-Monociclo',
  },
  {
    slug: 'vila-da-folha-java',
    title: 'Vila da Folha — Java Management App',
    summary:
      'Desktop application developed in Java (Swing) for managing residents and missions using MVC architecture.',
    problem:
      'Structuring an object-oriented desktop application with clear separation of concerns and local persistence.',
    architecture:
      'Java Swing following the Model-View-Controller (MVC) pattern with CSV file data persistence.',
    stack: ['Java', 'Java Swing', 'MVC', 'CSV'],
    image: { src: '/img/projetos/vila-da-folha-java.svg', alt: 'Diagram of the main classes in MVC, with CSV persistence' },
    repoUrl: 'https://github.com/wescleyj/VilaDaFolha',
  },
];

