import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'lumiere',
  languages: ['JavaScript', 'SQL', 'PL/pgSQL'],
  coauthors: [
    'Giovanni Estevam dos Santos',
    'João Vitor Lopes Fagundes',
    'Rafael Eustáquio Pinto',
  ],
  pt: {
    seoTitle: 'Lumiere: banco de dados de streaming em PostgreSQL',
    seoDescription: 'Trabalho de Banco de Dados no CEFET-MG: 11 tabelas, 8 gatilhos PL/pgSQL, relatórios SQL e aplicação web em Node.js e React.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Modelar o núcleo de dados de um serviço de filmes on-line, com assinaturas, perfis com controle parental, catálogo, avaliações e histórico, para as disciplinas de Banco de Dados I e Laboratório de Banco de Dados I.',
        ],
      },
      {
        heading: 'Modelagem',
        paragraphs: [
          'Partimos do diagrama entidade-relacionamento e de 12 regras de negócio, mapeados para 11 tabelas e uma visão no PostgreSQL.',
        ],
      },
      {
        heading: 'Regras no banco',
        paragraphs: [
          'Oito gatilhos em PL/pgSQL garantem as regras mesmo que a aplicação erre: idade mínima do titular, só uma assinatura ativa por vez, limite de classificação dos perfis infantis e a exigência de ao menos um perfil por usuário e um gênero por filme.',
        ],
      },
      {
        heading: 'Aplicação',
        paragraphs: [
          'Uma API REST em Node.js com Express e node-postgres atende um frontend em React, com CRUD de todas as tabelas e cinco relatórios com junções, agrupamentos, HAVING e subconsulta. As senhas são guardadas com scrypt. O sistema não tem tela de login: é um trabalho acadêmico.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'Lumiere: a streaming service database in PostgreSQL',
    seoDescription: 'Database course project at CEFET-MG: 11 tables, 8 PL/pgSQL triggers, SQL reports and a web app built with Node.js and React.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'Modeling the data core of an online movie service, with subscriptions, profiles with parental control, catalog, ratings and watch history, for the Databases I and Database Lab I courses.',
        ],
      },
      {
        heading: 'Modeling',
        paragraphs: [
          'We started from the entity-relationship diagram and 12 business rules, mapped to 11 tables and one view in PostgreSQL.',
        ],
      },
      {
        heading: 'Rules inside the database',
        paragraphs: [
          'Eight PL/pgSQL triggers enforce the rules even if the application fails to: minimum age of the account owner, a single active subscription, rating limits for kids profiles, and at least one profile per user and one genre per movie.',
        ],
      },
      {
        heading: 'Application',
        paragraphs: [
          'A REST API in Node.js with Express and node-postgres serves a React frontend, with CRUD for every table and five reports using joins, grouping, HAVING and a subquery. Passwords are stored with scrypt. There is no login screen: it is a course project.',
        ],
      },
    ],
  },
};

export default study;
