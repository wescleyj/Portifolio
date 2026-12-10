import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ENTITY } from '../config/seo';
import { BlogPost, fetchPosts, POSTS } from '../data/posts';

export function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>(POSTS);
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('Todos');

  useEffect(() => {
    let active = true;
    fetchPosts().then((loaded) => {
      if (active) setPosts(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    posts.forEach((post) => post.tags.forEach((tag) => tags.add(tag)));
    return ['Todos', ...Array.from(tags)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesTag = selectedTag === 'Todos' || post.tags.includes(selectedTag);
      if (!matchesTag) return false;
      if (!normalizedQuery) return true;
      return (
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.excerpt.toLowerCase().includes(normalizedQuery) ||
        post.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [posts, query, selectedTag]);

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

      <section className="blog-controls" aria-label="Pesquisar e filtrar artigos">
        <input
          type="search"
          className="search-input"
          placeholder="Buscar por título, assunto ou tecnologia..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar artigos"
        />
        <div className="filter-pills" role="group" aria-label="Filtrar por tag">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`filter-pill${selectedTag === tag ? ' active' : ''}`}
              onClick={() => setSelectedTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section className="blog-list" aria-label="Artigos publicados">
        {filteredPosts.length === 0 ? (
          <div className="post-card">
            <p>Nenhum artigo encontrado para "{query}".</p>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <article key={post.slug} className="post-card">
              <div className="post-meta">
                <span>Por {ENTITY.name}</span>
                <span> · </span>
                <time dateTime={post.datePublished}>{post.datePublished}</time>
                <span> · </span>
                <span>{post.readTime}</span>
              </div>
              <h2>
                <Link to={`/blog/${post.slug}`}>{post.title}</Link>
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
                <Link to={`/blog/${post.slug}`} className="read-more">
                  Ler artigo →
                </Link>
              </div>
            </article>
          ))
        )}
      </section>
    </article>
  );
}
