import { FormEvent, useEffect, useMemo, useState } from 'react';
import { BlogPost, BlogSection } from '../data/posts';

const DEFAULT_HASH = 'a1a2aa20a3bf3641b43348efd7da530ac89c48b3837ecb7e1e9ea4eae06f5bf4';
const SESSION_KEY = 'wj_studio_auth';
const DRAFT_KEY = 'wj_studio_draft';

type BlockType = 'heading' | 'paragraph' | 'code' | 'image';

interface EditorBlock {
  id: string;
  type: BlockType;
  value: string;
  alt?: string;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildSections(blocks: EditorBlock[]): BlogSection[] {
  const sections: BlogSection[] = [];
  let current: BlogSection = { paragraphs: [] };

  const pushCurrent = () => {
    if (
      current.heading ||
      current.paragraphs.length > 0 ||
      current.code ||
      current.image
    ) {
      sections.push(current);
    }
  };

  for (const block of blocks) {
    if (!block.value.trim()) continue;

    if (block.type === 'heading') {
      pushCurrent();
      current = { heading: block.value.trim(), paragraphs: [] };
    } else if (block.type === 'paragraph') {
      current.paragraphs.push(block.value.trim());
    } else if (block.type === 'code') {
      if (current.code) {
        pushCurrent();
        current = { paragraphs: [], code: block.value };
      } else {
        current.code = block.value;
      }
    } else if (block.type === 'image') {
      if (current.image) {
        pushCurrent();
        current = {
          paragraphs: [],
          image: { url: block.value.trim(), alt: (block.alt ?? '').trim() },
        };
      } else {
        current.image = { url: block.value.trim(), alt: (block.alt ?? '').trim() };
      }
    }
  }

  pushCurrent();
  return sections;
}

export function BlogStudioPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [credential, setCredential] = useState('');
  const [authError, setAuthError] = useState('');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('Engenharia de Software, Arquitetura');
  const [readTime, setReadTime] = useState('5 min de leitura');
  const [blocks, setBlocks] = useState<EditorBlock[]>([
    { id: '1', type: 'heading', value: 'Introdução' },
    { id: '2', type: 'paragraph', value: '' },
  ]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem(SESSION_KEY) === '1') {
      setAuthenticated(true);
    }
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.slug) setSlug(parsed.slug);
        if (parsed.description) setDescription(parsed.description);
        if (parsed.tagsInput) setTagsInput(parsed.tagsInput);
        if (parsed.readTime) setReadTime(parsed.readTime);
        if (Array.isArray(parsed.blocks) && parsed.blocks.length > 0) setBlocks(parsed.blocks);
      } catch {
        // ignore invalid draft
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !authenticated) return;
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ title, slug, description, tagsInput, readTime, blocks }),
    );
  }, [authenticated, title, slug, description, tagsInput, readTime, blocks]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const expectedHash = import.meta.env.VITE_STUDIO_HASH || DEFAULT_HASH;
    const inputHash = await sha256Hex(credential);
    if (inputHash === expectedHash) {
      sessionStorage.setItem(SESSION_KEY, '1');
      setAuthenticated(true);
      setCredential('');
    } else {
      setAuthError('Credencial inválida.');
    }
  }

  function addBlock(type: BlockType) {
    setBlocks((prev) => [
      ...prev,
      { id: String(Date.now() + Math.random()), type, value: '', alt: '' },
    ]);
  }

  function updateBlock(id: string, patch: Partial<EditorBlock>) {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function removeBlock(id: string) {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  const generatedPost: BlogPost = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return {
      slug: slug.trim() || slugify(title) || 'novo-artigo',
      title: title.trim() || 'Título do artigo',
      description: description.trim() || 'Descrição curta do artigo.',
      datePublished: today,
      readTime: readTime.trim() || '5 min de leitura',
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      excerpt: description.trim() || 'Resumo do artigo.',
      sections: buildSections(blocks),
    };
  }, [title, slug, description, readTime, tagsInput, blocks]);

  const tsOutput = useMemo(() => JSON.stringify(generatedPost, null, 2), [generatedPost]);

  async function handleCopy() {
    await navigator.clipboard.writeText(tsOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!authenticated) {
    return (
      <article className="studio-auth">
        <header className="page-header">
          <p className="eyebrow">Acesso Restrito</p>
          <h1>Studio de Publicação</h1>
          <p className="lead">Insira sua credencial para acessar o editor visual de artigos.</p>
        </header>
        <form className="contact-form" onSubmit={handleLogin}>
          <div className="form-field">
            <label htmlFor="studio-cred">Credencial</label>
            <input
              id="studio-cred"
              type="password"
              required
              value={credential}
              onChange={(e) => setCredential(e.target.value)}
              placeholder="••••••••••••"
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              Entrar
            </button>
          </div>
          {authError && <p className="form-status error">{authError}</p>}
        </form>
      </article>
    );
  }

  return (
    <article className="studio-page">
      <header className="page-header">
        <p className="eyebrow">Studio Privado · Rascunho salvo localmente</p>
        <h1>Editor Visual de Artigos</h1>
        <p className="lead">
          Monte seu artigo com subtítulos, parágrafos, blocos de código e imagens. Ao finalizar,
          copie o objeto gerado e cole em <code>frontend/src/data/posts.ts</code>.
        </p>
      </header>

      <section className="studio-meta prose">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="post-title">Título</label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slug) setSlug(slugify(e.target.value));
              }}
              placeholder="Ex: Arquitetura de APIs com Django REST"
            />
          </div>
          <div className="form-field">
            <label htmlFor="post-slug">Slug (URL)</label>
            <input
              id="post-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="arquitetura-apis-django-rest"
            />
          </div>
        </div>

        <div className="form-grid" style={{ marginTop: '1rem' }}>
          <div className="form-field">
            <label htmlFor="post-tags">Tags (separadas por vírgula)</label>
            <input
              id="post-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="post-readtime">Tempo de leitura</label>
            <input
              id="post-readtime"
              type="text"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field" style={{ marginTop: '1rem' }}>
          <label htmlFor="post-desc">Descrição / Resumo</label>
          <textarea
            id="post-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Resumo curto que aparece na listagem do blog e no SEO."
          />
        </div>
      </section>

      <section className="studio-blocks">
        <div className="studio-toolbar">
          <button type="button" className="btn btn-secondary" onClick={() => addBlock('heading')}>
            + Subtítulo
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => addBlock('paragraph')}>
            + Parágrafo
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => addBlock('code')}>
            + Bloco de Código
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => addBlock('image')}>
            + Imagem
          </button>
        </div>

        <div className="studio-block-list">
          {blocks.map((block, idx) => (
            <div key={block.id} className="studio-block">
              <div className="studio-block-header">
                <span className="eyebrow">
                  #{idx + 1} · {block.type.toUpperCase()}
                </span>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => removeBlock(block.id)}
                >
                  Remover
                </button>
              </div>

              {block.type === 'heading' && (
                <input
                  type="text"
                  className="search-input"
                  placeholder="Título da seção..."
                  value={block.value}
                  onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                />
              )}

              {block.type === 'paragraph' && (
                <textarea
                  rows={4}
                  className="search-input"
                  placeholder="Texto do parágrafo..."
                  value={block.value}
                  onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                />
              )}

              {block.type === 'code' && (
                <textarea
                  rows={5}
                  className="search-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  placeholder="Cole seu código aqui..."
                  value={block.value}
                  onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                />
              )}

              {block.type === 'image' && (
                <div className="form-grid">
                  <input
                    type="url"
                    className="search-input"
                    placeholder="URL da imagem (https://...)"
                    value={block.value}
                    onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                  />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Legenda / Alt text"
                    value={block.alt ?? ''}
                    onChange={(e) => updateBlock(block.id, { alt: e.target.value })}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="prose" style={{ marginTop: '2.5rem' }}>
        <div className="project-modal-header">
          <h2>Saída para posts.ts</h2>
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied ? 'Copiado!' : 'Copiar objeto'}
          </button>
        </div>
        <pre className="code-block">
          <code>{tsOutput}</code>
        </pre>
      </section>
    </article>
  );
}
