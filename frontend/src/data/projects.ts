export interface ProjectItem {
  slug: string;
  title: string;
  summary: string;
  problem: string;
  architecture: string;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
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
      'Aplicação web em JavaScript integrada a banco de dados relacional com modelagem SQL normalizada.',
    stack: ['JavaScript', 'SQL', 'Banco de Dados Relacional', 'Web'],
    repoUrl: 'https://github.com/wescleyj/Lumiere',
  },
  {
    slug: 'visao-robo-c',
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
    slug: 'processador-mips-verilog',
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
    slug: 'vila-da-folha-java',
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
      'JavaScript web application integrated with a normalized SQL relational database.',
    stack: ['JavaScript', 'SQL', 'Relational Database', 'Web'],
    repoUrl: 'https://github.com/wescleyj/Lumiere',
  },
  {
    slug: 'visao-robo-c',
    title: 'Autonomous Robot Vision (C)',
    summary:
      'Image processing system in C for autonomous robot navigation using pattern matching algorithms (DFA/KMP).',
    problem:
      'Analyzing track geometry and detecting physical obstacles with minimal computational overhead on embedded/low-level systems.',
    architecture:
      'Pure C implementation using Deterministic Finite Automata (DFA) and Knuth-Morris-Pratt (KMP) for pattern recognition.',
    stack: ['C Language', 'Computer Vision', 'DFA', 'KMP', 'Algorithms'],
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
    repoUrl: 'https://github.com/wescleyj/VilaDaFolha',
  },
];

