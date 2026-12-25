import type { CaseStudy } from '../caseStudies';

const study: CaseStudy = {
  slug: 'wescley-dev',
  languages: ['TypeScript', 'JavaScript', 'CSS'],
  coauthors: [],
  articles: [
    {
      pt: {
        slug: 'o-seo-perfeito-nao-existe-o-que-sobrou-depois-de-checar-as-fontes',
        title: 'O SEO perfeito não existe: o que sobrou depois de checar as fontes',
      },
      en: {
        slug: 'perfect-seo-does-not-exist-what-was-left-after-checking-sources',
        title: "Perfect SEO doesn't exist: what was left after checking the sources",
      },
    },
  ],
  pt: {
    seoTitle: 'Como fiz o wescley.dev: React, SSG e blog próprio',
    seoDescription: 'Estudo de caso do wescley.dev: páginas pré-renderizadas em React, blog em Node.js sem dependências, dados estruturados e deploy com Docker.',
    sections: [
      {
        heading: 'O problema',
        paragraphs: [
          'Um site feito só em React no navegador entrega um HTML quase vazio: rastreadores e motores de IA dependem de executar JavaScript para ler o conteúdo. Eu queria um portfólio que também fosse meu blog, legível de primeira e publicado sem passos manuais.',
        ],
      },
      {
        heading: 'Como funciona',
        items: [
          'As páginas fixas são pré-renderizadas no build (SSG) e servidas como arquivos estáticos pelo Nginx.',
          'Os artigos passam pela blog-api, um servidor Node.js sem dependências externas que também gera o sitemap, o RSS e o llms.txt.',
          'O Caddy recebe o tráfego vindo da Cloudflare, e o estúdio de publicação fica atrás de login no Authentik.',
          'Cada push na main testa, constrói e publica na VPS pelo GitHub Actions, e avisa os buscadores pelo IndexNow.',
        ],
      },
      {
        heading: 'Decisões',
        paragraphs: [
          'Sem banco de dados: os artigos ficam em um arquivo JSON em um volume, o que basta para um autor só. Os contêineres rodam sem privilégios extras, e o da API tem o sistema de arquivos somente leitura.',
          'Título, descrição, canonical, hreflang e Schema.org saem do mesmo lugar para cada página, e testes conferem isso no HTML gerado.',
        ],
      },
    ],
  },
  en: {
    seoTitle: 'How I built wescley.dev: React, SSG and my own blog',
    seoDescription: 'Case study of wescley.dev: pre-rendered React pages, a dependency-free Node.js blog server, structured data and Docker deployment.',
    sections: [
      {
        heading: 'The problem',
        paragraphs: [
          'A site rendered only by React in the browser ships almost empty HTML: crawlers and AI engines have to run JavaScript to read it. I wanted a portfolio that was also my blog, readable on first load and published with no manual steps.',
        ],
      },
      {
        heading: 'How it works',
        items: [
          'Fixed pages are pre-rendered at build time (SSG) and served as static files by Nginx.',
          'Articles go through blog-api, a Node.js server with no external dependencies that also builds the sitemap, RSS and llms.txt.',
          'Caddy receives traffic coming from Cloudflare, and the publishing studio sits behind an Authentik login.',
          'Every push to main is tested, built and deployed to the VPS by GitHub Actions, which then notifies search engines through IndexNow.',
        ],
      },
      {
        heading: 'Decisions',
        paragraphs: [
          'No database: articles live in a JSON file on a volume, which is enough for a single author. Containers run without extra privileges, and the API one has a read-only file system.',
          'Title, description, canonical, hreflang and Schema.org come from the same place for every page, and tests check them in the generated HTML.',
        ],
      },
    ],
  },
};

export default study;
