import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArticleAssistant } from '../components/ArticleAssistant';
import { CodeBlock } from '../components/CodeBlock';
import { RichText } from '../components/RichText';
import { buildBlogPostingJsonLd, ENTITY, SITE_URL } from '../config/seo';
import { BlogPost, fetchPostBySlug, getPostBySlug } from '../data/posts';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const initialPost = slug ? getPostBySlug(slug) : undefined;
  const [post, setPost] = useState<BlogPost | undefined>(initialPost);
  const [loading, setLoading] = useState<boolean>(!initialPost && Boolean(slug));

  useEffect(() => {
    if (!slug) {
      setPost(undefined);
      setLoading(false);
      return;
    }

    let active = true;
    const seed = getPostBySlug(slug);
    setPost(seed);
    setLoading(!seed);

    fetchPostBySlug(slug).then((loaded) => {
      if (!active) return;
      setPost(loaded);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <article className="page-blog-post">
        <header className="page-header">
          <p className="eyebrow">Carregando</p>
          <h1>Carregando artigo...</h1>
        </header>
      </article>
    );
  }

  if (!post) {
    return (
      <article className="page-blog-post">
        <header className="page-header">
          <p className="eyebrow">404 · Artigo não encontrado</p>
          <h1>Artigo não encontrado</h1>
          <p className="lead">O artigo solicitado não existe ou foi movido.</p>
          <div className="hero-actions">
            <Link to="/blog" className="btn btn-primary">
              Voltar para o blog
            </Link>
          </div>
        </header>
      </article>
    );
  }

  const url = `${SITE_URL}/blog/${post.slug}`;
  const schema = buildBlogPostingJsonLd({
    headline: post.title,
    description: post.description,
    url,
    datePublished: post.datePublished,
    dateModified: post.dateModified,
  });

  return (
    <article className="page-blog-post">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      <nav className="back-nav" aria-label="Navegação do artigo">
        <Link to="/blog">← Voltar para todos os artigos</Link>
      </nav>

      <header className="page-header">
        <div className="post-meta">
          <span>Por {ENTITY.name}</span>
          <span>·</span>
          <time dateTime={post.datePublished}>{post.datePublished}</time>
          <span>·</span>
          <span>{post.readTime}</span>
        </div>
        <h1>{post.title}</h1>
        <p className="lead">{post.description}</p>
        <div className="tag-list">
          {post.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </header>

      <ArticleAssistant post={post} />

      <div className="article-full">
        {post.sections.map((section, index) => (
          <section key={section.heading ?? index} className="article-section">
            {section.heading &&
              (section.heading.trim().startsWith('$$') &&
              section.heading.trim().endsWith('$$') ? (
                <RichText text={section.heading} />
              ) : (
                <h2>{section.heading}</h2>
              ))}
            {section.paragraphs.map((paragraph, pIndex) => (
              <RichText key={pIndex} text={paragraph} />
            ))}
            {section.code && <CodeBlock code={section.code} />}
            {section.image && (
              <figure className="article-figure">
                <img src={section.image.url} alt={section.image.alt} loading="lazy" />
                {section.image.alt && <figcaption>{section.image.alt}</figcaption>}
              </figure>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
