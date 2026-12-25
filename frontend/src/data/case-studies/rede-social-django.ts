import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'rede-social-django',
  languages: ['Python', 'JavaScript'],
  coauthors: ['Thiago'],
  articles: [
    {
      pt: {
        slug: 'qualquer-um-podia-se-cadastrar-como-admin-um-bug-de-mass-assignment-em-django-rest',
        title: 'Qualquer um podia se cadastrar como admin: um bug de Mass Assignment em Django REST',
      },
      en: {
        slug: 'anyone-could-register-as-admin-django-rest-mass-assignment-bug',
        title: 'Anyone could register as admin: A Mass Assignment bug in Django REST',
      },
    },
  ],
  pt: {
    seoTitle: 'Rede social com Django REST e React: estudo de caso',
    seoDescription: 'MVP de rede social com Django REST Framework e React: JWT, perfis privados, moderação e as falhas de acesso corrigidas com testes.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Construir uma rede social completa e desacoplada, com frontend e backend conversando só por uma API REST, incluindo as partes que costumam ficar de fora de um projeto de estudo: privacidade e moderação.',
        ],
      },
      {
        heading: 'O que a aplicação faz',
        items: [
          'Cadastro e login com JSON Web Tokens e renovação automática.',
          'Perfis públicos e privados, com pedido para seguir.',
          'Publicações, curtidas, reposts, comentários e busca de pessoas e posts.',
          'Denúncias e painel de administração para moderar conteúdo.',
        ],
      },
      {
        heading: 'Arquitetura',
        paragraphs: [
          'O backend é Django com Django REST Framework e SQLite; o frontend é uma SPA em React com Vite e Axios. A regra de quem pode ver um conteúdo privado fica em uma função só, usada pelos endpoints que precisam dela.',
        ],
      },
      {
        heading: 'O que aprendi com segurança',
        paragraphs: [
          'O cadastro aceitava o campo is_superuser enviado por qualquer pessoa (mass assignment). Corrigi para que só um administrador possa criar outro e escrevi testes para isso e para o acesso indevido a posts privados. Contei o caso em um artigo no blog.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'Social network with Django REST and React: case study',
    seoDescription: 'Social network MVP with Django REST Framework and React: JWT, private profiles, moderation and the access flaws fixed with tests.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'Building a complete decoupled social network, where frontend and backend talk only through a REST API, including the parts study projects often skip: privacy and moderation.',
        ],
      },
      {
        heading: 'What it does',
        items: [
          'Sign-up and login with JSON Web Tokens and automatic refresh.',
          'Public and private profiles, with follow requests.',
          'Posts, likes, reposts, comments and search for people and posts.',
          'Reports and an admin panel to moderate content.',
        ],
      },
      {
        heading: 'Architecture',
        paragraphs: [
          'The backend is Django with Django REST Framework and SQLite; the frontend is a React SPA with Vite and Axios. The rule for who may see private content lives in a single function, used by the endpoints that need it.',
        ],
      },
      {
        heading: 'What I learned about security',
        paragraphs: [
          'Registration accepted the is_superuser field from anyone (mass assignment). I fixed it so only an administrator can create another one, and wrote tests for that and for unauthorized access to private posts. I wrote about it on the blog.',
        ],
      },
    ],
  },
};

export default study;
