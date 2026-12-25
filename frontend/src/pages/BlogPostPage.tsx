import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArticleAssistant } from '../components/ArticleAssistant';
import { CodeBlock } from '../components/CodeBlock';
import { RichText } from '../components/RichText';
import { formatDate, getLocaleFromPath, useAlternateUrl } from '../config/i18n';
import { ENTITY, SITE_URL } from '../config/seo';
import { BlogPost, fetchPostBySlug, readInitialData, webpUrl } from '../data/posts';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const locale = getLocaleFromPath(pathname);
  const isEn = locale === 'en';
  const blogBase = isEn ? '/en/blog' : '/blog';
  const { setAlternatePath } = useAlternateUrl();

  const [initial] = useState(() => {
    const data = readInitialData();
    return data?.lang === locale ? data.post : undefined;
  });
  const [post, setPost] = useState<BlogPost | undefined>(
    initial?.slug === slug ? initial : undefined,
  );
  const [loading, setLoading] = useState<boolean>(Boolean(slug) && initial?.slug !== slug);
  const [progress, setProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!slug) {
      setPost(undefined);
      setLoading(false);
      setAlternatePath(null);
      return;
    }

    let active = true;
    if (initial?.slug !== slug) {
      setPost(undefined);
      setLoading(true);
    }

    fetchPostBySlug(slug, locale).then((loaded) => {
      if (!active) return;
      setPost(loaded);
      setLoading(false);
    });

    return () => {
      active = false;
      setAlternatePath(null);
    };
  }, [slug, locale, setAlternatePath, initial]);

  useEffect(() => {
    if (!post) return;
    // Mesma regra do servidor: o nome do autor sai quando não cabe.
    const full = `${post.title} — ${ENTITY.shortName}`;
    document.title = post.seoTitle || post.seo_title || (full.length <= 60 ? full : post.title);
  }, [post]);

  useEffect(() => {
    if (!post) {
      setAlternatePath(isEn ? '/blog' : '/en/blog');
      return;
    }
    if (post.alternateSlug) {
      setAlternatePath(
        isEn
          ? `/blog/${encodeURIComponent(post.alternateSlug)}`
          : `/en/blog/${encodeURIComponent(post.alternateSlug)}`,
      );
    } else {
      setAlternatePath(isEn ? '/blog' : '/en/blog');
    }
  }, [post, isEn, setAlternatePath]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [post?.slug]);

  const tocItems = useMemo(() => {
    if (!post) return [];
    return post.sections
      .map((s, index) => ({ heading: s.heading?.trim() || '', index }))
      .filter(
        (item) =>
          item.heading.length > 0 &&
          !(item.heading.startsWith('$$') && item.heading.endsWith('$$')),
      );
  }, [post]);

  if (loading) {
    return (
      <article className="page-blog-post">
        <header className="page-header">
          <p className="eyebrow">{isEn ? 'Loading' : 'Carregando'}</p>
          <h1>{isEn ? 'Loading article...' : 'Carregando artigo...'}</h1>
        </header>
      </article>
    );
  }

  if (!post) {
    return (
      <article className="page-blog-post">
        <header className="page-header">
          <p className="eyebrow">{isEn ? '404 · Article not found' : '404 · Artigo não encontrado'}</p>
          <h1>{isEn ? 'Article not found' : 'Artigo não encontrado'}</h1>
          <p className="lead">
            {isEn
              ? 'The requested article does not exist or has been moved.'
              : 'O artigo solicitado não existe ou foi movido.'}
          </p>
          <div className="hero-actions">
            <Link to={blogBase} className="btn btn-primary">
              {isEn ? 'Back to blog' : 'Voltar para o blog'}
            </Link>
          </div>
        </header>
      </article>
    );
  }

  const url = `${SITE_URL}${blogBase}/${post.slug}`;
  const firstImage = post.sections.findIndex((section) => section.image);
  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <article className="page-blog-post">
      <div
        className="reading-progress"
        style={{ width: `${progress}%` }}
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={isEn ? 'Reading progress' : 'Progresso de leitura'}
      />

      <nav className="back-nav" aria-label={isEn ? 'Article navigation' : 'Navegação do artigo'}>
        <Link to={blogBase} className="back-link">{isEn ? '← Back to all articles' : '← Voltar para todos os artigos'}</Link>
      </nav>

      <header className="page-header">
        <div className="post-meta">
          <span>
            {isEn ? 'By ' : 'Por '}
            <Link to={isEn ? '/en/about' : '/sobre'} rel="author">
              {ENTITY.name}
            </Link>
          </span>
          <span>·</span>
          <time dateTime={post.datePublished}>{formatDate(post.datePublished, locale)}</time>
          <span>·</span>
          {post.dateModified && post.dateModified > post.datePublished && (
            <>
              <span>
                {isEn ? 'Updated ' : 'Atualizado em '}
                <time dateTime={post.dateModified}>{formatDate(post.dateModified, locale)}</time>
              </span>
              <span>·</span>
            </>
          )}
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

      <ArticleAssistant post={post} locale={locale} />

      {tocItems.length >= 2 && (
        <nav className="article-toc" aria-label={isEn ? 'Article table of contents' : 'Sumário do artigo'}>
          <p className="eyebrow" style={{ marginBottom: '0.5rem' }}>
            {isEn ? 'In this article' : 'Neste artigo'}
          </p>
          <ol>
            {tocItems.map((item) => (
              <li key={item.index}>
                <a href={`#sec-${item.index}`}>{item.heading}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="article-full">
        {post.sections.map((section, index) => (
          <section key={section.heading ?? index} id={`sec-${index}`} className="article-section">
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
            {section.code && <CodeBlock code={section.code} locale={locale} />}
            {section.image && (
              <figure className="article-figure">
                <img
                  src={webpUrl(section.image.url)}
                  alt={section.image.alt || section.heading || post.title}
                  width={section.image.width}
                  height={section.image.height}
                  // A primeira imagem pode ser o maior elemento da tela (LCP): não adiar.
                  loading={index === firstImage ? undefined : 'lazy'}
                  fetchPriority={index === firstImage ? 'high' : undefined}
                />
                {section.image.alt && <figcaption>{section.image.alt}</figcaption>}
              </figure>
            )}
          </section>
        ))}

        {post.projects && post.projects.length > 0 && (
          <nav className="related-posts" aria-labelledby="projects-heading">
            <h2 id="projects-heading">{isEn ? 'Related project' : 'Projeto relacionado'}</h2>
            <ul>
              {post.projects.map((item) => (
                <li key={item.path}>
                  <Link to={item.path}>{item.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {post.related && post.related.length > 0 && (
          <nav className="related-posts" aria-labelledby="related-heading">
            <h2 id="related-heading">{isEn ? 'Read next' : 'Leia também'}</h2>
            <ul>
              {post.related.map((item) => (
                <li key={item.slug}>
                  <Link to={`${blogBase}/${item.slug}`}>{item.title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <footer className="article-share">
          <span className="eyebrow" style={{ margin: 0 }}>
            {isEn ? 'Share article' : 'Compartilhar artigo'}
          </span>
          <div className="hero-actions">
            <button type="button" className="btn btn-secondary" onClick={handleCopyUrl}>
              {copiedLink ? (isEn ? 'Link copied!' : 'Link copiado!') : isEn ? 'Copy link' : 'Copiar link'}
            </button>
            <a
              className="btn btn-secondary"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn ↗
            </a>
            <a
              className="btn btn-secondary"
              href={`https://x.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              X ↗
            </a>
            <a
              className="btn btn-secondary"
              href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp ↗
            </a>
          </div>
        </footer>
      </div>
    </article>
  );
}
