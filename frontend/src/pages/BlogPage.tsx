import { buildBlogPostingJsonLd, ENTITY, SITE_URL } from '../config/seo';

interface BlogArticle {
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  tags: string[];
  excerpt: string;
}

const ARTICLES: BlogArticle[] = [
  {
    slug: 'arquitetura-seo-de-entidade-e-geo',
    title: 'Como estruturar um portfólio para SEO de Entidade e Motores de IA (GEO)',
    description:
      'Notas práticas sobre HTML estático pré-renderizado (SSG), JSON-LD Schema.org, robots.txt permissivo e llms.txt no domínio wescley.dev.',
    datePublished: '2026-12-10',
    tags: ['SEO Técnico', 'GEO', 'Schema.org', 'React SSG'],
    excerpt:
      'Rastreadores de IA como OAI-SearchBot, PerplexityBot e ClaudeBot leem primariamente o HTML bruto entregue na primeira resposta HTTP. Neste espaço serão publicados artigos técnicos originais com autoria explícita e markup BlogPosting.',
  },
];

export function BlogPage() {
  return (
    <article className="page-blog">
      <header className="page-header">
        <p className="eyebrow">Autoridade Temática &amp; Publicações Técnicas</p>
        <h1>Blog Técnico — {ENTITY.shortName}</h1>
        <p className="lead">
          Artigos técnicos originais, estudos de caso de arquitetura e resoluções de problemas em
          Engenharia de Computação, Python, Django REST, Java, C e desenvolvimento web por{' '}
          <strong>{ENTITY.name}</strong>.
        </p>
      </header>

      <section className="articles-list" aria-label="Artigos publicados">
        {ARTICLES.map((post) => {
          const url = `${SITE_URL}/blog#${post.slug}`;
          const schema = buildBlogPostingJsonLd({
            headline: post.title,
            description: post.description,
            url,
            datePublished: post.datePublished,
            dateModified: post.dateModified,
          });

          return (
            <article key={post.slug} id={post.slug} className="project-card">
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
              />
              <div className="article-meta">
                <span>Por {ENTITY.name}</span>
                <span>·</span>
                <time dateTime={post.datePublished}>{post.datePublished}</time>
              </div>
              <h2>{post.title}</h2>
              <p>{post.excerpt}</p>
              <div className="tag-list">
                {post.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </article>
  );
}
