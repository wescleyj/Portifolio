import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { formatDate, getLocaleFromPath } from '../config/i18n';
import { ENTITY } from '../config/seo';
import {
  BlogPost,
  fetchPosts,
  matchesSearch,
  pageCountOf,
  POSTS_PER_PAGE,
  readInitialData,
} from '../data/posts';

export function BlogPage() {
  const { pathname } = useLocation();
  const locale = getLocaleFromPath(pathname);
  const isEn = locale === 'en';
  const allLabel = isEn ? 'All' : 'Todos';
  const blogBase = isEn ? '/en/blog' : '/blog';

  const [initial] = useState(() => {
    const data = readInitialData();
    return data?.lang === locale ? data.posts : undefined;
  });
  const [posts, setPosts] = useState<BlogPost[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>(allLabel);
  const [searchParams, setSearchParams] = useSearchParams();
  const listRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setSelectedTag(allLabel);
    if (!initial) {
      setPosts([]);
      setLoading(true);
    }
    let active = true;
    fetchPosts(locale).then((loaded) => {
      if (!active) return;
      setPosts(loaded);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [locale, allLabel, initial]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    posts.forEach((post) => post.tags.forEach((tag) => tags.add(tag)));
    return [allLabel, ...Array.from(tags)];
  }, [posts, allLabel]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesTag = selectedTag === allLabel || post.tags.includes(selectedTag);
      if (!matchesTag) return false;
      return matchesSearch(query, [post.title, post.excerpt, ...post.tags]);
    });
  }, [posts, query, selectedTag, allLabel]);

  const pageCount = pageCountOf(filteredPosts.length);
  const page = Math.min(Math.max(1, Math.trunc(Number(searchParams.get('page'))) || 1), pageCount);
  const pagePosts = filteredPosts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);

  /** Nova busca ou filtro recomeça da primeira página. */
  const backToFirstPage = () => {
    if (searchParams.has('page')) setSearchParams({}, { replace: true, preventScrollReset: true });
  };

  const showListTop = () => {
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView();
  };

  return (
    <article className="page-blog">
      <header className="page-header">
        <h1>{isEn ? `Tech Blog — ${ENTITY.shortName}` : `Blog Técnico — ${ENTITY.shortName}`}</h1>
        <p className="lead">
          {isEn ? (
            <>
              Original technical articles, architecture case studies, and engineering notes on
              Computer Engineering, Python, Django REST, Java, C, and web development by{' '}
              <strong>{ENTITY.name}</strong>.
            </>
          ) : (
            <>
              Artigos técnicos originais, estudos de caso de arquitetura e resoluções de problemas
              em Engenharia de Computação, Python, Django REST, Java, C e desenvolvimento web por{' '}
              <strong>{ENTITY.name}</strong>.
            </>
          )}
        </p>
      </header>

      <section
        className="blog-controls"
        aria-label={isEn ? 'Search and filter articles' : 'Pesquisar e filtrar artigos'}
      >
        <input
          type="search"
          className="search-input"
          placeholder={
            isEn
              ? 'Search by title, topic, or technology...'
              : 'Buscar por título, assunto ou tecnologia...'
          }
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            backToFirstPage();
          }}
          aria-label={isEn ? 'Search articles' : 'Buscar artigos'}
        />
        <div
          className="filter-pills"
          role="group"
          aria-label={isEn ? 'Filter by tag' : 'Filtrar por tag'}
        >
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`filter-pill${selectedTag === tag ? ' active' : ''}`}
              aria-pressed={selectedTag === tag}
              onClick={() => {
                setSelectedTag(tag);
                backToFirstPage();
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section
        ref={listRef}
        tabIndex={-1}
        className="blog-list"
        aria-label={isEn ? 'Published articles' : 'Artigos publicados'}
      >
        {loading ? (
          <p className="post-meta" role="status">
            {isEn ? 'Loading articles...' : 'Carregando artigos...'}
          </p>
        ) : filteredPosts.length === 0 ? (
          <div className="post-card">
            <p>
              {isEn
                ? query
                  ? `No articles found for "${query}".`
                  : 'No translated articles published in English yet.'
                : `Nenhum artigo encontrado para "${query}".`}
            </p>
          </div>
        ) : (
          pagePosts.map((post) => (
            <article key={post.slug} className="post-card">
              <div className="post-meta">
                <span>{isEn ? `By ${ENTITY.name}` : `Por ${ENTITY.name}`}</span>
                <span> · </span>
                <time dateTime={post.datePublished}>{formatDate(post.datePublished, locale)}</time>
                <span> · </span>
                <span>{post.readTime}</span>
              </div>
              <h2>
                <Link to={`${blogBase}/${post.slug}`}>{post.title}</Link>
              </h2>
              <p>{post.excerpt}</p>
              <div className="post-card-footer">
                <div className="tag-list">
                  {post.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <Link to={`${blogBase}/${post.slug}`} className="read-more">
                  {isEn ? 'Read article →' : 'Ler artigo →'}
                </Link>
              </div>
            </article>
          ))
        )}
        {!loading && (
          <Pagination
            page={page}
            pageCount={pageCount}
            locale={locale}
            label={isEn ? 'Article pages' : 'Páginas de artigos'}
            hrefFor={(n) => (n === 1 ? blogBase : `${blogBase}?page=${n}`)}
            onSelect={showListTop}
          />
        )}
      </section>
    </article>
  );
}
