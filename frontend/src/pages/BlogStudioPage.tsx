import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BlogPost,
  BlogSection,
  deletePostApi,
  estimateReadTime,
  fetchPosts,
  publishPost,
  uploadImageApi,
  verifyStudioHash,
} from '../data/posts';

const SESSION_HASH_KEY = 'wj_studio_hash';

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
    if (current.heading || current.paragraphs.length > 0 || current.code || current.image) {
      sections.push(current);
    }
  };

  for (const block of blocks) {
    if (!block.value.trim()) continue;

    if (block.type === 'heading') {
      pushCurrent();
      current = { heading: block.value.trim(), paragraphs: [] };
    } else if (block.type === 'paragraph') {
      if (current.code || current.image) {
        pushCurrent();
        current = { paragraphs: [block.value.trim()] };
      } else {
        current.paragraphs.push(block.value.trim());
      }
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

function sectionsToBlocks(sections: BlogSection[]): EditorBlock[] {
  const blocks: EditorBlock[] = [];
  let counter = 1;
  for (const s of sections) {
    if (s.heading) {
      blocks.push({ id: `b-${counter++}`, type: 'heading', value: s.heading });
    }
    for (const p of s.paragraphs) {
      blocks.push({ id: `b-${counter++}`, type: 'paragraph', value: p });
    }
    if (s.code) {
      blocks.push({ id: `b-${counter++}`, type: 'code', value: s.code });
    }
    if (s.image) {
      blocks.push({
        id: `b-${counter++}`,
        type: 'image',
        value: s.image.url,
        alt: s.image.alt,
      });
    }
  }
  return blocks.length > 0 ? blocks : [{ id: '1', type: 'paragraph', value: '' }];
}

function parseRawTextToBlocks(rawText: string): EditorBlock[] {
  const blocks: EditorBlock[] = [];
  let counter = 1;
  const codeFenceRegex = /```[^\n]*\n([\s\S]*?)```/g;
  let lastIndex = 0;

  const pushTextChunk = (chunk: string) => {
    const trimmed = chunk.trim();
    if (!trimmed) return;

    const mdImageMatch = trimmed.match(/^!\[(.*?)\]\((https?:\/\/\S+)\)$/);
    if (mdImageMatch) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'image',
        value: mdImageMatch[2].trim(),
        alt: mdImageMatch[1].trim(),
      });
      return;
    }

    if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(trimmed)) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'image',
        value: trimmed,
        alt: '',
      });
      return;
    }

    const mdHeadingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (mdHeadingMatch) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'heading',
        value: mdHeadingMatch[1].trim(),
      });
      return;
    }

    if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'paragraph',
        value: trimmed,
      });
      return;
    }

    const isSingleLine = !trimmed.includes('\n');
    const endsWithSentencePunctuation = /[.!?:]$/.test(trimmed);
    if (isSingleLine && trimmed.length <= 90 && !endsWithSentencePunctuation) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'heading',
        value: trimmed,
      });
      return;
    }

    blocks.push({
      id: `auto-${Date.now()}-${counter++}`,
      type: 'paragraph',
      value: trimmed,
    });
  };

  const processPlainSegment = (segment: string) => {
    const parts = segment.split(/\n\s*\n+/);
    for (const part of parts) {
      pushTextChunk(part);
    }
  };

  let match: RegExpExecArray | null;
  while ((match = codeFenceRegex.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      processPlainSegment(rawText.slice(lastIndex, match.index));
    }
    const codeBody = match[1].replace(/\n$/, '');
    if (codeBody.trim()) {
      blocks.push({
        id: `auto-${Date.now()}-${counter++}`,
        type: 'code',
        value: codeBody,
      });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawText.length) {
    processPlainSegment(rawText.slice(lastIndex));
  }

  return blocks;
}

export function BlogStudioPage() {
  const [studioHash, setStudioHash] = useState<string>('');
  const [credential, setCredential] = useState('');
  const [authError, setAuthError] = useState('');

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('Engenharia de Software, Arquitetura');
  const [rawText, setRawText] = useState('');
  const [blocks, setBlocks] = useState<EditorBlock[]>([
    { id: '1', type: 'heading', value: 'Introdução' },
    { id: '2', type: 'paragraph', value: '' },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);

  const authenticated = Boolean(studioHash);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedHash = sessionStorage.getItem(SESSION_HASH_KEY);
    if (savedHash) {
      verifyStudioHash(savedHash).then((ok) => {
        if (ok) {
          setStudioHash(savedHash);
          fetchPosts().then(setPosts);
        } else {
          sessionStorage.removeItem(SESSION_HASH_KEY);
        }
      });
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let meta = document.querySelector('meta[name="robots"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    const prev = meta.getAttribute('content');
    meta.setAttribute('content', 'noindex, nofollow');
    return () => {
      if (created) {
        meta?.remove();
      } else if (prev !== null) {
        meta?.setAttribute('content', prev);
      }
    };
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const inputHash = await sha256Hex(credential);
    const ok = await verifyStudioHash(inputHash);
    if (ok) {
      sessionStorage.setItem(SESSION_HASH_KEY, inputHash);
      setStudioHash(inputHash);
      setCredential('');
      fetchPosts().then(setPosts);
    } else {
      setAuthError('Credencial inválida ou STUDIO_HASH não configurado na VPS.');
    }
  }

  function resetEditor() {
    setEditingSlug(null);
    setTitle('');
    setSeoTitle('');
    setDescription('');
    setSeoDescription('');
    setTagsInput('Engenharia de Software, Arquitetura');
    setRawText('');
    setBlocks([
      { id: '1', type: 'heading', value: 'Introdução' },
      { id: '2', type: 'paragraph', value: '' },
    ]);
    setStatusMsg(null);
  }

  function handleEditPost(post: BlogPost) {
    setEditingSlug(post.slug);
    setTitle(post.title);
    setSeoTitle(post.seoTitle ?? post.seo_title ?? '');
    setDescription(post.description);
    setSeoDescription(post.seoDescription ?? post.seo_description ?? '');
    setTagsInput(post.tags.join(', '));
    setBlocks(sectionsToBlocks(post.sections));
    setStatusMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeletePost(slug: string) {
    try {
      await deletePostApi(slug, studioHash);
      const updated = await fetchPosts();
      setPosts(updated);
      if (editingSlug === slug) {
        resetEditor();
      }
      setStatusMsg('Artigo removido permanentemente do blog.');
    } catch {
      setStatusMsg('Erro ao remover artigo no servidor.');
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

  function moveBlock(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || toIndex < 0) return;
    setBlocks((prev) => {
      if (toIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  async function handleImageUpload(blockId: string, file: File, currentAlt?: string) {
    setUploadingId(blockId);
    setStatusMsg(null);
    try {
      const url = await uploadImageApi(file, studioHash);
      updateBlock(blockId, {
        value: url,
        alt: currentAlt || file.name.replace(/\.[^.]+$/, ''),
      });
      setStatusMsg('Imagem enviada para o servidor com sucesso.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploadingId(null);
    }
  }

  async function handleDropNewImageFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    for (const file of imageFiles) {
      const newId = String(Date.now() + Math.random());
      const defaultAlt = file.name.replace(/\.[^.]+$/, '');
      setBlocks((prev) => [...prev, { id: newId, type: 'image', value: '', alt: defaultAlt }]);
      await handleImageUpload(newId, file, defaultAlt);
    }
  }

  const computedSlug = useMemo(
    () => editingSlug || slugify(title) || 'novo-artigo',
    [editingSlug, title],
  );

  const computedSections = useMemo(() => buildSections(blocks), [blocks]);

  const computedReadTime = useMemo(
    () => estimateReadTime(title, description, computedSections),
    [title, description, computedSections],
  );

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setSaving(true);
    setStatusMsg(null);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const existing = posts.find((p) => p.slug === computedSlug);

      const post: BlogPost = {
        slug: computedSlug,
        title: title.trim(),
        seoTitle: seoTitle.trim() || undefined,
        description: description.trim() || title.trim(),
        seoDescription: seoDescription.trim() || undefined,
        datePublished: existing?.datePublished ?? today,
        dateModified: existing ? today : undefined,
        readTime: computedReadTime,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        excerpt: description.trim() || title.trim(),
        sections: computedSections,
      };

      await publishPost(post, studioHash);
      const updated = await fetchPosts();
      setPosts(updated);
      setEditingSlug(post.slug);
      setStatusMsg(`Artigo "${post.title}" publicado e visível para todos em /blog/${post.slug}!`);
    } catch {
      setStatusMsg('Erro ao salvar artigo no servidor.');
    } finally {
      setSaving(false);
    }
  }

  if (!authenticated) {
    return (
      <article className="studio-auth">
        <header className="page-header">
          <p className="eyebrow">Acesso Restrito</p>
          <h1>Studio de Publicação</h1>
          <p className="lead">Insira sua credencial para gerenciar os artigos do blog.</p>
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
        <p className="eyebrow">Studio Privado · {computedReadTime}</p>
        <h1>{editingSlug ? 'Editar Artigo' : 'Novo Artigo'}</h1>
        <p className="lead">
          Crie, edite ou apague artigos diretamente no servidor. Todos os posts publicados ficam
          visíveis publicamente para qualquer visitante.
        </p>
      </header>

      <form onSubmit={handlePublish}>
        <section className="studio-meta prose">
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="post-title">Título</label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Arquitetura de APIs com Django REST"
              />
            </div>
            <div className="form-field">
              <label htmlFor="post-tags">Tags (separadas por vírgula)</label>
              <input
                id="post-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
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
              placeholder="Resumo curto que aparece na listagem do blog."
            />
          </div>

          <div className="form-grid" style={{ marginTop: '1rem' }}>
            <div className="form-field">
              <label htmlFor="post-seo-title">
                Título SEO (seo_title) — {seoTitle.trim().length}/60 chars
              </label>
              <input
                id="post-seo-title"
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Ex: Por que o WordPress não vai morrer (38,2%) — Wescley Júnior"
              />
            </div>
            <div className="form-field">
              <label htmlFor="post-seo-desc">
                Descrição SEO (seo_description) — {seoDescription.trim().length}/155 chars
              </label>
              <input
                id="post-seo-desc"
                type="text"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Descrição completa para a SERP (ideal 120–155 caracteres)."
              />
            </div>
          </div>
        </section>

        <section className="prose" aria-labelledby="raw-text-heading">
          <h2 id="raw-text-heading">Texto Corrido (Auto-formatação)</h2>
          <p>
            Escreva ou cole o artigo completo separando seções por linha em branco. Linhas curtas
            sem ponto final viram subtítulos, blocos com <code>```</code> viram código e URLs de
            imagem viram blocos de imagem.
          </p>
          <div className="form-field" style={{ marginTop: '0.75rem' }}>
            <textarea
              rows={8}
              className="search-input"
              placeholder={'Introdução\n\nPrimeiro parágrafo do artigo...\n\n```ts\nconsole.log("exemplo");\n```'}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
          </div>
          <div className="form-actions" style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const parsed = parseRawTextToBlocks(rawText);
                if (parsed.length > 0) {
                  setBlocks(parsed);
                  setStatusMsg(
                    `Texto convertido em ${parsed.length} bloco(s). Você pode ajustar qualquer tipo abaixo.`,
                  );
                }
              }}
            >
              Auto-formatar em blocos
            </button>
          </div>
        </section>

        <section className="studio-blocks">
          <div className="studio-toolbar">
            <button type="button" className="btn btn-secondary" onClick={() => addBlock('heading')}>
              + Subtítulo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => addBlock('paragraph')}
            >
              + Parágrafo
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => addBlock('code')}>
              + Bloco de Código
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => addBlock('image')}>
              + Imagem
            </button>
          </div>

          <label
            className={`image-dropzone${dropzoneActive ? ' active' : ''}`}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setDropzoneActive(true);
              }
            }}
            onDragLeave={() => setDropzoneActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDropzoneActive(false);
              handleDropNewImageFiles(e.dataTransfer.files);
            }}
          >
            <span>
              Arraste e solte imagens aqui (ou clique para selecionar) — um novo bloco será criado
              automaticamente
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              hidden
              onChange={(e) => {
                handleDropNewImageFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>

          <div className="studio-block-list">
            {blocks.map((block, idx) => (
              <div
                key={block.id}
                className={`studio-block${dragIndex === idx ? ' dragging' : ''}${dragOverIndex === idx && dragIndex !== idx ? ' drag-over' : ''}`}
                draggable
                onDragStart={(e) => {
                  setDragIndex(idx);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIndex !== idx) setDragOverIndex(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== idx) {
                    moveBlock(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
              >
                <div className="studio-block-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span className="drag-handle" title="Arraste para reordenar" aria-hidden="true">
                      ⋮⋮
                    </span>
                    <span className="eyebrow" style={{ margin: 0 }}>
                      #{idx + 1}
                    </span>
                    <select
                      className="block-type-select"
                      aria-label={`Tipo do bloco ${idx + 1}`}
                      value={block.type}
                      onChange={(e) =>
                        updateBlock(block.id, { type: e.target.value as BlockType })
                      }
                    >
                      <option value="heading">Subtítulo</option>
                      <option value="paragraph">Parágrafo</option>
                      <option value="code">Código</option>
                      <option value="image">Imagem</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <button
                      type="button"
                      className="a11y-btn"
                      aria-label={`Mover bloco ${idx + 1} para cima`}
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, idx - 1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="a11y-btn"
                      aria-label={`Mover bloco ${idx + 1} para baixo`}
                      disabled={idx === blocks.length - 1}
                      onClick={() => moveBlock(idx, idx + 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => removeBlock(block.id)}
                    >
                      Remover
                    </button>
                  </div>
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
                  <div
                    className="image-block-drop"
                    style={{ display: 'grid', gap: '0.75rem' }}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes('Files')) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    onDrop={(e) => {
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        e.preventDefault();
                        e.stopPropagation();
                        const file = Array.from(e.dataTransfer.files).find((f) =>
                          f.type.startsWith('image/'),
                        );
                        if (file) {
                          handleImageUpload(block.id, file, block.alt);
                        }
                      }
                    }}
                  >
                    <div className="form-grid">
                      <input
                        type="text"
                        className="search-input"
                        placeholder="URL da imagem ou arraste/envie um arquivo abaixo"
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                      <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                        {uploadingId === block.id ? 'Enviando...' : 'Subir imagem (PNG/JPG/WEBP/GIF)'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          hidden
                          disabled={uploadingId === block.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) {
                              handleImageUpload(block.id, file, block.alt);
                            }
                          }}
                        />
                      </label>
                      {block.value && (
                        <img
                          src={block.value}
                          alt={block.alt || 'Pré-visualização'}
                          style={{
                            maxHeight: '72px',
                            border: '1px solid var(--border)',
                            objectFit: 'cover',
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="form-actions" style={{ marginTop: '1.75rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : editingSlug ? 'Salvar alterações' : 'Publicar no blog'}
          </button>
          {editingSlug && (
            <button type="button" className="btn btn-secondary" onClick={resetEditor}>
              Novo artigo
            </button>
          )}
          <Link to={`/blog/${computedSlug}`} className="btn btn-secondary">
            Ver no blog ↗
          </Link>
        </div>

        {statusMsg && (
          <p className="form-status success" style={{ marginTop: '1rem' }} role="status">
            {statusMsg}
          </p>
        )}
      </form>

      <section className="prose" style={{ marginTop: '3rem' }}>
        <h2>Artigos Publicados ({posts.length})</h2>
        <div className="studio-block-list">
          {posts.map((post) => (
            <div key={post.slug} className="studio-block">
              <div className="studio-block-header">
                <div>
                  <strong>{post.title}</strong>
                  <div className="post-meta" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                    <span>{post.datePublished}</span> · <span>{post.readTime}</span>
                  </div>
                </div>
                <div className="project-links">
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => handleEditPost(post)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => handleDeletePost(post.slug)}
                  >
                    Apagar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
