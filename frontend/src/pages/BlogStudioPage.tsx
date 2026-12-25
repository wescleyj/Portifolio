import { FormEvent, useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../components/Pagination';
import { formatDate } from '../config/i18n';
import { SITE_URL } from '../config/seo';
import {
  BlogPost,
  BlogSection,
  deletePostApi,
  estimateReadTime,
  fetchPosts,
  matchesSearch,
  pageCountOf,
  POSTS_PER_PAGE,
  publishPostPair,
  translatePostApi,
  uploadImageApi,
  checkStudioAccess,
} from '../data/posts';

const DRAFT_KEY = 'wj_studio_draft';
const GEMINI_KEY_STORAGE = 'wj_gemini_api_key';
const GEMINI_MODEL_STORAGE = 'wj_gemini_model';
const DEFAULT_GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-helium',
];
const RETIRED_GEMINI_MODEL = /^gemini-(1\.|2\.)/;

type BlockType = 'heading' | 'paragraph' | 'code' | 'image';

interface EditorBlock {
  id: string;
  type: BlockType;
  value: string;
  alt?: string;
}

interface EnglishDraft {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  seoDescription: string;
  tagsInput: string;
  blocks: EditorBlock[];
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

    const mdImageMatch = trimmed.match(/^!\[(.*?)\]\(((?:https?:\/\/|\/)\S+)\)$/);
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

function absolutizeRelativeUrls(text: string, baseUrl = SITE_URL): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return text
    .replace(/(!?\[[^\]]*\]\()(\/(?!\/)[^)\s]+)(\))/g, `$1${cleanBase}$2$3`)
    .replace(/(\b(?:href|src)=["'])(\/(?!\/)[^"']+)(["'])/g, `$1${cleanBase}$2$3`);
}

function blocksToRawText(
  blocks: EditorBlock[],
  absoluteUrls = false,
  baseUrl = SITE_URL,
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const parts: string[] = [];

  for (const block of blocks) {
    const trimmed = block.value.trim();
    if (!trimmed) continue;

    if (block.type === 'heading') {
      parts.push(`## ${trimmed}`);
    } else if (block.type === 'paragraph') {
      parts.push(absoluteUrls ? absolutizeRelativeUrls(trimmed, cleanBase) : trimmed);
    } else if (block.type === 'code') {
      parts.push(`\`\`\`\n${block.value}\n\`\`\``);
    } else if (block.type === 'image') {
      const url =
        absoluteUrls && trimmed.startsWith('/') && !trimmed.startsWith('//')
          ? `${cleanBase}${trimmed}`
          : trimmed;
      parts.push(`![${(block.alt ?? '').trim()}](${url})`);
    }
  }

  return parts.join('\n\n');
}

export function BlogStudioPage() {
  const [access, setAccess] = useState<'checking' | 'ok' | 'denied'>('checking');

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [listQuery, setListQuery] = useState('');
  const [listPage, setListPage] = useState(1);
  const listRef = useRef<HTMLElement>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [translationKey, setTranslationKey] = useState<string | null>(null);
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<{ id: string; message: string } | null>(null);
  const [dropzoneActive, setDropzoneActive] = useState(false);

  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState(DEFAULT_GEMINI_MODELS[0]);
  const [editorLang, setEditorLang] = useState<'pt-BR' | 'en'>('pt-BR');
  const [enDraft, setEnDraft] = useState<EnglishDraft | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [bothValidated, setBothValidated] = useState(false);
  const [exportAbsoluteUrls, setExportAbsoluteUrls] = useState(false);
  const [copiedExport, setCopiedExport] = useState(false);

  // Rascunho: o que foi digitado fica neste navegador até ser publicado ou descartado.
  const snapshot = JSON.stringify({
    editingSlug, translationKey, title, seoTitle, description, seoDescription, tagsInput, rawText, blocks, enDraft,
  });
  const cleanSnapshot = useRef(snapshot);
  const lastLoad = useRef(0);
  const [loadId, setLoadId] = useState(0);
  const [restored, setRestored] = useState(false);
  const dirty = restored && loadId === lastLoad.current && snapshot !== cleanSnapshot.current;

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (d && Array.isArray(d.blocks)) {
        setEditingSlug(d.editingSlug ?? null);
        setTranslationKey(d.translationKey ?? null);
        setTitle(d.title ?? '');
        setSeoTitle(d.seoTitle ?? '');
        setDescription(d.description ?? '');
        setSeoDescription(d.seoDescription ?? '');
        setTagsInput(d.tagsInput ?? '');
        setRawText(d.rawText ?? '');
        setBlocks(d.blocks);
        setEnDraft(d.enDraft ?? null);
        setStatusMsg('Rascunho não publicado recuperado.');
      }
    } catch {
      // Sem armazenamento disponível: segue com o editor vazio.
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      if (loadId !== lastLoad.current) {
        lastLoad.current = loadId;
        cleanSnapshot.current = snapshot;
        localStorage.removeItem(DRAFT_KEY);
      } else if (snapshot !== cleanSnapshot.current) {
        localStorage.setItem(DRAFT_KEY, snapshot);
      } else {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch {
      // Sem armazenamento disponível: o aviso ao sair continua valendo.
    }
  }, [snapshot, loadId, restored]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** O editor passa a mostrar o que está salvo: não há rascunho a guardar. */
  const markClean = () => setLoadId((n) => n + 1);
  const mayDiscard = () =>
    !dirty || window.confirm('Há alterações não publicadas. Descartar e continuar?');

  // Arquivo solto fora da área de imagem faria o navegador abri-lo no lugar do Studio.
  useEffect(() => {
    const keep = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    window.addEventListener('dragover', keep);
    window.addEventListener('drop', keep);
    return () => {
      window.removeEventListener('dragover', keep);
      window.removeEventListener('drop', keep);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE);
    const stored = localStorage.getItem(GEMINI_MODEL_STORAGE);
    const savedModel = stored && !RETIRED_GEMINI_MODEL.test(stored) ? stored : null;
    if (savedKey) setGeminiApiKey(savedKey);
    if (savedModel) setGeminiModel(savedModel);

    checkStudioAccess().then((ok) => {
      setAccess(ok ? 'ok' : 'denied');
      if (ok) fetchPosts(undefined, true).then(setPosts);
    });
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

  function handleSaveAiConfig(nextKey: string, nextModel: string) {
    setGeminiApiKey(nextKey);
    setGeminiModel(nextModel);
    if (typeof window !== 'undefined') {
      if (nextKey.trim()) {
        localStorage.setItem(GEMINI_KEY_STORAGE, nextKey.trim());
      } else {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
      if (nextModel.trim()) {
        localStorage.setItem(GEMINI_MODEL_STORAGE, nextModel.trim());
      }
    }
  }

  function resetEditor() {
    setEditingSlug(null);
    setTranslationKey(null);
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
    setEnDraft(null);
    setEditorLang('pt-BR');
    setReviewOpen(false);
    setBothValidated(false);
    setStatusMsg(null);
    setErrorMsg(null);
    markClean();
  }

  function handleEditPost(post: BlogPost) {
    if (!mayDiscard()) return;
    const tKey = post.translationKey || post.slug;
    const ptPost =
      (post.lang ?? 'pt-BR') === 'pt-BR'
        ? post
        : posts.find((p) => p.translationKey === tKey && (p.lang ?? 'pt-BR') === 'pt-BR') ?? post;
    const enPost = posts.find((p) => p.translationKey === tKey && p.lang === 'en');

    setEditingSlug(ptPost.slug);
    setTranslationKey(tKey);
    setTitle(ptPost.title);
    setSeoTitle(ptPost.seoTitle ?? ptPost.seo_title ?? '');
    setDescription(ptPost.description);
    setSeoDescription(ptPost.seoDescription ?? ptPost.seo_description ?? '');
    setTagsInput(ptPost.tags.join(', '));
    setBlocks(sectionsToBlocks(ptPost.sections));

    if (enPost) {
      setEnDraft({
        slug: enPost.slug,
        title: enPost.title,
        seoTitle: enPost.seoTitle ?? enPost.seo_title ?? '',
        description: enPost.description,
        seoDescription: enPost.seoDescription ?? enPost.seo_description ?? '',
        tagsInput: enPost.tags.join(', '),
        blocks: sectionsToBlocks(enPost.sections),
      });
    } else {
      setEnDraft(null);
    }

    setEditorLang('pt-BR');
    setReviewOpen(false);
    setBothValidated(false);
    setStatusMsg(null);
    setErrorMsg(null);
    markClean();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeletePost(slug: string) {
    const name = posts.find((p) => p.slug === slug)?.title ?? slug;
    if (!window.confirm(`Apagar "${name}" em português e inglês? Não dá para desfazer.`)) return;
    try {
      await deletePostApi(slug);
      const updated = await fetchPosts(undefined, true);
      setPosts(updated);
      if (editingSlug === slug) {
        resetEditor();
      }
      setStatusMsg('Artigo removido permanentemente do blog (PT-BR e EN).');
    } catch {
      setErrorMsg('Erro ao remover artigo no servidor.');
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
    setUploadError(null);
    setStatusMsg(null);
    try {
      const url = await uploadImageApi(file);
      updateBlock(blockId, {
        value: url,
        alt: currentAlt || '',
      });
      setStatusMsg('Imagem enviada para o servidor com sucesso.');
    } catch (err) {
      // Shown next to the button: the status line at the end of the form is off screen.
      const message = err instanceof Error ? err.message : 'Erro ao enviar imagem.';
      setUploadError({ id: blockId, message });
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
      setBlocks((prev) => [...prev, { id: newId, type: 'image', value: '', alt: '' }]);
      await handleImageUpload(newId, file);
    }
  }

  const computedSlug = useMemo(
    () => editingSlug || slugify(title) || 'novo-artigo',
    [editingSlug, title],
  );

  const computedSections = useMemo(() => buildSections(blocks), [blocks]);

  const computedReadTime = useMemo(
    () => estimateReadTime(title, description, computedSections, 'pt-BR'),
    [title, description, computedSections],
  );

  const ptPosts = useMemo(
    () => posts.filter((p) => (p.lang ?? 'pt-BR') === 'pt-BR'),
    [posts],
  );

  const foundPosts = useMemo(() => {
    const english = new Map(posts.filter((p) => p.lang === 'en').map((p) => [p.translationKey, p]));
    return ptPosts.filter((post) => {
      const en = english.get(post.translationKey || post.slug);
      return matchesSearch(
        listQuery,
        [post, en].flatMap((p) =>
          p
            ? [
                p.title,
                p.description,
                p.slug,
                p.datePublished,
                p.datePublished && formatDate(p.datePublished, p.lang ?? 'pt-BR'),
                ...p.tags,
              ]
            : [],
        ),
      );
    });
  }, [posts, ptPosts, listQuery]);

  const listPageCount = pageCountOf(foundPosts.length);
  // Apagar o último artigo de uma página volta para a anterior.
  const currentListPage = Math.min(listPage, listPageCount);

  function showListPage(page: number) {
    setListPage(page);
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView();
  }

  const activeExportBlocks = useMemo(
    () => (editorLang === 'en' && enDraft ? enDraft.blocks : blocks),
    [editorLang, enDraft, blocks],
  );

  const exportedRawText = useMemo(() => {
    const body = blocksToRawText(activeExportBlocks, exportAbsoluteUrls);
    if (!body) return '';
    const canonicalUrl =
      editorLang === 'en' && enDraft
        ? `${SITE_URL}/en/blog/${slugify(enDraft.slug || enDraft.title) || `${computedSlug}-en`}`
        : `${SITE_URL}/blog/${computedSlug}`;
    return `${body}\n\n---\n\n*Originally published at [wescley.dev](${canonicalUrl}).*`;
  }, [activeExportBlocks, exportAbsoluteUrls, editorLang, enDraft, computedSlug]);

  async function handleCopyExportedText() {
    if (!exportedRawText) return;
    try {
      await navigator.clipboard.writeText(exportedRawText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = exportedRawText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedExport(true);
    setStatusMsg('Texto corrido copiado para a área de transferência.');
    window.setTimeout(() => setCopiedExport(false), 2000);
  }

  function initEmptyEnDraft() {
    setEnDraft({
      slug: slugify(title) ? `${slugify(title)}-en` : 'english-article',
      title: title.trim(),
      seoTitle: seoTitle.trim(),
      description: description.trim(),
      seoDescription: seoDescription.trim(),
      tagsInput,
      blocks: blocks.map((b) => ({ ...b })),
    });
  }

  function addEnBlock(type: BlockType) {
    setEnDraft((prev) =>
      prev
        ? {
            ...prev,
            blocks: [
              ...prev.blocks,
              { id: String(Date.now() + Math.random()), type, value: '', alt: '' },
            ],
          }
        : prev,
    );
  }

  function updateEnBlock(id: string, patch: Partial<EditorBlock>) {
    setEnDraft((prev) =>
      prev
        ? {
            ...prev,
            blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
          }
        : prev,
    );
  }

  function removeEnBlock(id: string) {
    setEnDraft((prev) =>
      prev
        ? {
            ...prev,
            blocks: prev.blocks.filter((b) => b.id !== id),
          }
        : prev,
    );
  }

  function moveEnBlock(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || toIndex < 0) return;
    setEnDraft((prev) => {
      if (!prev || toIndex >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, blocks: next };
    });
  }

  async function runAiTranslation() {
    if (!title.trim()) return;
    setTranslating(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const translated = await translatePostApi(
        {
          apiKey: geminiApiKey.trim() || undefined,
          model: geminiModel.trim() || DEFAULT_GEMINI_MODELS[0],
          post: {
            title: title.trim(),
            seoTitle: seoTitle.trim() || undefined,
            description: description.trim() || title.trim(),
            seoDescription: seoDescription.trim() || undefined,
            tags,
            blocks,
          },
        },
      );
      setEnDraft({
        slug: translated.slug,
        title: translated.title,
        seoTitle: translated.seoTitle ?? '',
        description: translated.description,
        seoDescription: translated.seoDescription ?? '',
        tagsInput: translated.tags.join(', '),
        blocks: translated.blocks,
      });
      setBothValidated(false);
      setReviewOpen(true);
      setStatusMsg(
        `Tradução concluída com ${translated.usedModel ?? 'Gemini'}. Revise e dê check nas 2 versões para publicar.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao traduzir artigo com Google AI Studio.',
      );
    } finally {
      setTranslating(false);
    }
  }

  async function handleStartReview(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    if (enDraft) {
      setBothValidated(false);
      setReviewOpen(true);
      setErrorMsg(null);
      return;
    }

    await runAiTranslation();
  }

  async function handleConfirmPublishPair() {
    if (!enDraft || !bothValidated) return;

    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const existingPt = posts.find(
        (p) => p.slug === computedSlug && (p.lang ?? 'pt-BR') === 'pt-BR',
      );
      const sharedKey = translationKey || existingPt?.translationKey || computedSlug;
      const existingEn = posts.find(
        (p) => p.translationKey === sharedKey && p.lang === 'en',
      );

      const ptPost: BlogPost = {
        slug: computedSlug,
        lang: 'pt-BR',
        translationKey: sharedKey,
        title: title.trim(),
        seoTitle: seoTitle.trim() || undefined,
        description: description.trim() || title.trim(),
        seoDescription: seoDescription.trim() || undefined,
        datePublished: existingPt?.datePublished ?? today,
        dateModified: existingPt ? today : undefined,
        readTime: computedReadTime,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        excerpt: description.trim() || title.trim(),
        sections: computedSections,
      };

      const enSections = buildSections(enDraft.blocks);
      if ([...computedSections, ...enSections].some((s) => s.image?.url && !s.image.alt?.trim())) {
        setErrorMsg('Descreva cada imagem (texto alternativo) antes de publicar.');
        setSaving(false);
        return;
      }
      const enSlugClean = slugify(enDraft.slug || enDraft.title) || `${computedSlug}-en`;
      const enPost: BlogPost = {
        slug: enSlugClean,
        lang: 'en',
        translationKey: sharedKey,
        title: enDraft.title.trim(),
        seoTitle: enDraft.seoTitle.trim() || undefined,
        description: enDraft.description.trim() || enDraft.title.trim(),
        seoDescription: enDraft.seoDescription.trim() || undefined,
        datePublished: existingEn?.datePublished ?? today,
        dateModified: existingEn ? today : undefined,
        readTime: estimateReadTime(enDraft.title, enDraft.description, enSections, 'en'),
        tags: enDraft.tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        excerpt: enDraft.description.trim() || enDraft.title.trim(),
        sections: enSections,
      };

      await publishPostPair(ptPost, enPost, editingSlug ? sharedKey : undefined);
      const updated = await fetchPosts(undefined, true);
      setPosts(updated);
      setEditingSlug(ptPost.slug);
      setTranslationKey(sharedKey);
      setReviewOpen(false);
      markClean();
      setStatusMsg(
        `Artigo publicado em PT-BR (/blog/${ptPost.slug}) e EN (/en/blog/${enPost.slug})!`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao salvar artigos PT-BR e EN no servidor.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (access !== 'ok') {
    return (
      <article className="studio-auth">
        <header className="page-header">
          <h1>Studio de Publicação</h1>
          <p className="lead" role="status">
            {access === 'checking'
              ? 'Verificando seu acesso...'
              : 'Sua conta do authentik não tem permissão para publicar.'}
          </p>
          {access === 'denied' && (
            <a className="btn btn-secondary" href="/outpost.goauthentik.io/sign_out">
              Entrar com outra conta
            </a>
          )}
        </header>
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
        <nav aria-label="Seções do Studio" className="studio-nav">
          <a href="#escrever">Escrever</a>
          <a href="#publicados">Publicados ({ptPosts.length})</a>
        </nav>
      </header>

      <section className="prose" aria-labelledby="ai-config-heading">
        <h2 id="ai-config-heading">Configuração Google AI Studio (Tradução EN)</h2>
        <p>
          Ao publicar ou editar um artigo, o Studio traduz bloco a bloco para inglês mantendo a
          ordem, códigos e imagens (traduzindo o texto alt). A chave fica salva apenas neste
          navegador (ou usa <code>GEMINI_API_KEY</code> no servidor, se configurada).
        </p>
        <div className="form-grid" style={{ marginTop: '0.85rem' }}>
          <div className="form-field">
            <label htmlFor="gemini-api-key">Chave API Google AI Studio (opcional se global)</label>
            <input
              id="gemini-api-key"
              type="password"
              value={geminiApiKey}
              onChange={(e) => handleSaveAiConfig(e.target.value, geminiModel)}
              placeholder="AIza..."
              autoComplete="off"
            />
          </div>
          <div className="form-field">
            <label htmlFor="gemini-model-preset">Modelo rápido (presets)</label>
            <select
              id="gemini-model-preset"
              className="search-input"
              value={DEFAULT_GEMINI_MODELS.includes(geminiModel) ? geminiModel : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  handleSaveAiConfig(geminiApiKey, e.target.value);
                }
              }}
            >
              {DEFAULT_GEMINI_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
              <option value="custom">Outro modelo (digite ao lado)</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="gemini-model-input">ID exato do modelo (editável)</label>
            <input
              id="gemini-model-input"
              type="text"
              value={geminiModel}
              onChange={(e) => handleSaveAiConfig(geminiApiKey, e.target.value)}
              placeholder="Ex: gemini-3.8-flash"
            />
          </div>
        </div>
      </section>

      <form id="escrever" onSubmit={handleStartReview}>
        <div
          className="filter-pills"
          role="tablist"
          aria-label="Idioma em edição"
          style={{ marginBottom: '1.25rem' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={editorLang === 'pt-BR'}
            className={`filter-pill${editorLang === 'pt-BR' ? ' active' : ''}`}
            onClick={() => setEditorLang('pt-BR')}
          >
            Editando: Português (PT-BR)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorLang === 'en'}
            className={`filter-pill${editorLang === 'en' ? ' active' : ''}`}
            onClick={() => setEditorLang('en')}
          >
            {enDraft ? 'Editando: English (EN)' : 'English (EN — sem rascunho)'}
          </button>
        </div>

        {editorLang === 'en' ? (
          !enDraft ? (
            <section className="prose">
              <h2>Versão em Inglês (EN)</h2>
              <p>
                Este artigo ainda não possui um rascunho em inglês carregado. Você pode traduzir
                automaticamente via Google AI Studio ou criar o rascunho manualmente a partir dos
                blocos em PT-BR.
              </p>
              <div className="form-actions" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={translating || !title.trim()}
                  onClick={runAiTranslation}
                >
                  {translating ? 'Traduzindo...' : 'Gerar tradução EN com AI Studio'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={initEmptyEnDraft}
                >
                  Criar rascunho EN manualmente
                </button>
              </div>
            </section>
          ) : (
            <>
              <section className="studio-meta prose">
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="edit-en-title">Title (EN)</label>
                    <input
                      id="edit-en-title"
                      type="text"
                      value={enDraft.title}
                      onChange={(e) => setEnDraft({ ...enDraft, title: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="edit-en-slug">Slug (EN — /en/blog/...)</label>
                    <input
                      id="edit-en-slug"
                      type="text"
                      value={enDraft.slug}
                      onChange={(e) => setEnDraft({ ...enDraft, slug: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-field" style={{ marginTop: '1rem' }}>
                  <label htmlFor="edit-en-tags">Tags (EN, comma-separated)</label>
                  <input
                    id="edit-en-tags"
                    type="text"
                    value={enDraft.tagsInput}
                    onChange={(e) => setEnDraft({ ...enDraft, tagsInput: e.target.value })}
                  />
                </div>
                <div className="form-field" style={{ marginTop: '1rem' }}>
                  <label htmlFor="edit-en-desc">Description (EN)</label>
                  <textarea
                    id="edit-en-desc"
                    rows={2}
                    value={enDraft.description}
                    onChange={(e) => setEnDraft({ ...enDraft, description: e.target.value })}
                  />
                </div>
                <div className="form-grid" style={{ marginTop: '1rem' }}>
                  <div className="form-field">
                    <label htmlFor="edit-en-seo-title">
                      SEO Title (EN) — {enDraft.seoTitle.trim().length}/60 chars
                    </label>
                    <input
                      id="edit-en-seo-title"
                      type="text"
                      value={enDraft.seoTitle}
                      onChange={(e) => setEnDraft({ ...enDraft, seoTitle: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="edit-en-seo-desc">
                      SEO Description (EN) — {enDraft.seoDescription.trim().length}/155 chars
                    </label>
                    <input
                      id="edit-en-seo-desc"
                      type="text"
                      value={enDraft.seoDescription}
                      onChange={(e) => setEnDraft({ ...enDraft, seoDescription: e.target.value })}
                    />
                  </div>
                </div>
              </section>

              <section className="studio-blocks">
                <div className="studio-toolbar">
                  <button type="button" className="btn btn-secondary" onClick={() => addEnBlock('heading')}>
                    + Heading (EN)
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => addEnBlock('paragraph')}>
                    + Paragraph (EN)
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => addEnBlock('code')}>
                    + Code (EN)
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => addEnBlock('image')}>
                    + Image (EN)
                  </button>
                </div>

                <div className="studio-block-list">
                  {enDraft.blocks.map((block, idx) => (
                    <div key={block.id} className="studio-block">
                      <div className="studio-block-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <span className="eyebrow" style={{ margin: 0 }}>
                            #{idx + 1}
                          </span>
                          <select
                            className="block-type-select"
                            value={block.type}
                            onChange={(e) =>
                              updateEnBlock(block.id, { type: e.target.value as BlockType })
                            }
                          >
                            <option value="heading">Heading</option>
                            <option value="paragraph">Paragraph</option>
                            <option value="code">Code</option>
                            <option value="image">Image</option>
                          </select>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <button
                            type="button"
                            className="a11y-btn"
                            disabled={idx === 0}
                            onClick={() => moveEnBlock(idx, idx - 1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="a11y-btn"
                            disabled={idx === enDraft.blocks.length - 1}
                            onClick={() => moveEnBlock(idx, idx + 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => removeEnBlock(block.id)}
                          >
                            Remover
                          </button>
                        </div>
                      </div>

                      {block.type === 'heading' && (
                        <input aria-label={`Conteúdo do bloco (${block.type})`}
                          type="text"
                          className="search-input"
                          value={block.value}
                          onChange={(e) => updateEnBlock(block.id, { value: e.target.value })}
                        />
                      )}
                      {block.type === 'paragraph' && (
                        <textarea aria-label={`Conteúdo do bloco (${block.type})`}
                          rows={4}
                          className="search-input"
                          value={block.value}
                          onChange={(e) => updateEnBlock(block.id, { value: e.target.value })}
                        />
                      )}
                      {block.type === 'code' && (
                        <textarea aria-label={`Conteúdo do bloco (${block.type})`}
                          rows={5}
                          className="search-input"
                          style={{ fontFamily: 'var(--font-mono)' }}
                          value={block.value}
                          onChange={(e) => updateEnBlock(block.id, { value: e.target.value })}
                        />
                      )}
                      {block.type === 'image' && (
                        <div className="form-grid">
                          <input aria-label="Endereço da imagem"
                            type="text"
                            className="search-input"
                            placeholder="Image URL"
                            value={block.value}
                            onChange={(e) => updateEnBlock(block.id, { value: e.target.value })}
                          />
                          <input aria-label="Descrição da imagem (texto alternativo)"
                            type="text"
                            className="search-input"
                            placeholder="Alt text (EN)"
                            value={block.alt ?? ''}
                            onChange={(e) => updateEnBlock(block.id, { alt: e.target.value })}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )
        ) : (
          <>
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
                Título SEO (seo_title) — {seoTitle.trim().length} caracteres (sugestão: até 60)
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
                Descrição SEO (seo_description) — {seoDescription.trim().length} caracteres (sugestão: até 155)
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
            <textarea aria-label="Texto corrido para auto-formatar"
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
                  <input aria-label={`Conteúdo do bloco (${block.type})`}
                    type="text"
                    className="search-input"
                    placeholder="Título da seção..."
                    value={block.value}
                    onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                  />
                )}

                {block.type === 'paragraph' && (
                  <textarea aria-label={`Conteúdo do bloco (${block.type})`}
                    rows={4}
                    className="search-input"
                    placeholder="Texto do parágrafo..."
                    value={block.value}
                    onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                  />
                )}

                {block.type === 'code' && (
                  <textarea aria-label={`Conteúdo do bloco (${block.type})`}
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
                      <input aria-label="Endereço da imagem"
                        type="text"
                        className="search-input"
                        placeholder="URL da imagem ou arraste/envie um arquivo abaixo"
                        value={block.value}
                        onChange={(e) => updateBlock(block.id, { value: e.target.value })}
                      />
                      <input aria-label="Descrição da imagem (texto alternativo)"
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
                      {uploadError?.id === block.id && (
                        <p className="form-status error" role="alert">
                          Não foi possível enviar: {uploadError.message}
                        </p>
                      )}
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
          </>
        )}

        {(editorLang === 'pt-BR' || enDraft) && (
          <section className="prose" aria-labelledby="export-raw-heading" style={{ marginTop: '2rem' }}>
            <h2 id="export-raw-heading">
              Exportar Texto Corrido ({editorLang === 'en' ? 'EN' : 'PT-BR'})
            </h2>
            <p>
              Copie o artigo inteiro em formato contínuo (Markdown) para revisar ou repostar em
              outras plataformas como o dev.to.
            </p>
            <label className="review-check" style={{ marginTop: '0.75rem' }}>
              <input
                id="export-absolute-urls"
                type="checkbox"
                checked={exportAbsoluteUrls}
                onChange={(e) => setExportAbsoluteUrls(e.target.checked)}
              />
              <span>
                Substituir caminhos relativos (/images/..., /en/...) por URL absoluta ({SITE_URL}
                /...) — ideal para dev.to
              </span>
            </label>
            <div className="form-field" style={{ marginTop: '0.75rem' }}>
              <textarea
                rows={8}
                className="search-input"
                readOnly
                aria-label="Texto corrido exportado"
                value={exportedRawText}
              />
            </div>
            <div className="form-actions" style={{ marginTop: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!exportedRawText}
                onClick={handleCopyExportedText}
              >
                {copiedExport ? 'Copiado!' : 'Copiar texto corrido'}
              </button>
            </div>
          </section>
        )}

        <div className="form-actions" style={{ marginTop: '1.75rem' }}>
          <button type="submit" className="btn btn-primary" disabled={translating || saving}>
            {translating
              ? 'Traduzindo com AI Studio...'
              : enDraft
                ? 'Revisar e Validar (PT-BR + EN)'
                : 'Traduzir e Revisar (PT-BR + EN)'}
          </button>
          {dirty && !editingSlug && (
            <button type="button" className="btn btn-secondary" onClick={() => mayDiscard() && resetEditor()}>
              Descartar rascunho
            </button>
          )}
          {editingSlug && (
            <button type="button" className="btn btn-secondary" onClick={() => mayDiscard() && resetEditor()}>
              Novo artigo
            </button>
          )}
          {editingSlug && (
            <Link to={`/blog/${editingSlug}`} target="_blank" rel="noopener" className="btn btn-secondary">
              Ver no blog ↗
            </Link>
          )}
        </div>

        {errorMsg && (
          <p className="form-status error" style={{ marginTop: '1rem' }} role="alert">
            {errorMsg}
          </p>
        )}

        {statusMsg && (
          <p className="form-status success" style={{ marginTop: '1rem' }} role="status">
            {statusMsg}
          </p>
        )}
      </form>

      {reviewOpen && enDraft && (
        <section className="studio-review prose" aria-labelledby="review-heading">
          <div className="studio-block-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <h2 id="review-heading" style={{ margin: 0 }}>
              Validação Bilíngue (PT-BR + EN)
            </h2>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={translating}
                onClick={runAiTranslation}
              >
                {translating ? 'Re-traduzindo...' : 'Re-traduzir EN com IA'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setReviewOpen(false)}
              >
                Fechar revisão
              </button>
            </div>
          </div>
          <p>
            Confira as duas versões abaixo. O artigo só sobe para o ar após você marcar o check nas
            duas versões.
          </p>

          <div className="review-columns">
            <div className="review-column">
              <div className="review-col-head">
                <span className="eyebrow" style={{ margin: 0 }}>
                  Português (PT-BR)
                </span>
                <code>/blog/{computedSlug}</code>
              </div>
              <p>
                <strong>Título:</strong> {title}
              </p>
              {seoTitle.trim() && (
                <p>
                  <strong>SEO Title:</strong> {seoTitle}
                </p>
              )}
              <p>
                <strong>Descrição:</strong> {description || title}
              </p>
              {seoDescription.trim() && (
                <p>
                  <strong>SEO Description:</strong> {seoDescription}
                </p>
              )}
              <p>
                <strong>Tags:</strong> {tagsInput}
              </p>
              <div className="studio-block-list">
                {blocks.map((b, idx) => (
                  <div key={b.id} className="studio-block">
                    <div className="post-meta">
                      #{idx + 1} · {b.type.toUpperCase()}
                    </div>
                    {b.type === 'image' ? (
                      <div>
                        <p style={{ marginBottom: '0.35rem' }}>
                          <strong>Alt:</strong> {b.alt || '(vazio)'}
                        </p>
                        {b.value && (
                          <img
                            src={b.value}
                            alt={b.alt || ''}
                            style={{ maxHeight: '72px', border: '1px solid var(--border)' }}
                          />
                        )}
                      </div>
                    ) : (
                      <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{b.value}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="review-column">
              <div className="review-col-head">
                <span className="eyebrow" style={{ margin: 0 }}>
                  English (EN)
                </span>
                <code>/en/blog/{enDraft.slug}</code>
              </div>

              <div className="contact-form" style={{ marginTop: 0 }}>
                <div className="form-field">
                  <label htmlFor="en-title">Title (EN)</label>
                  <input
                    id="en-title"
                    type="text"
                    value={enDraft.title}
                    onChange={(e) => setEnDraft({ ...enDraft, title: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="en-slug">Slug (EN)</label>
                  <input
                    id="en-slug"
                    type="text"
                    value={enDraft.slug}
                    onChange={(e) => setEnDraft({ ...enDraft, slug: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="en-desc">Description (EN)</label>
                  <textarea
                    id="en-desc"
                    rows={2}
                    value={enDraft.description}
                    onChange={(e) => setEnDraft({ ...enDraft, description: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="en-seo-title">SEO Title (EN)</label>
                  <input
                    id="en-seo-title"
                    type="text"
                    value={enDraft.seoTitle}
                    onChange={(e) => setEnDraft({ ...enDraft, seoTitle: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="en-seo-desc">SEO Description (EN)</label>
                  <input
                    id="en-seo-desc"
                    type="text"
                    value={enDraft.seoDescription}
                    onChange={(e) => setEnDraft({ ...enDraft, seoDescription: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="en-tags">Tags (EN)</label>
                  <input
                    id="en-tags"
                    type="text"
                    value={enDraft.tagsInput}
                    onChange={(e) => setEnDraft({ ...enDraft, tagsInput: e.target.value })}
                  />
                </div>

                <div className="studio-block-list">
                  {enDraft.blocks.map((b, idx) => (
                    <div key={b.id} className="studio-block">
                      <div className="post-meta">
                        #{idx + 1} · {b.type.toUpperCase()}
                      </div>
                      {b.type === 'heading' && (
                        <input aria-label={`Conteúdo do bloco (${b.type})`}
                          type="text"
                          className="search-input"
                          value={b.value}
                          onChange={(e) => {
                            const nextBlocks = enDraft.blocks.map((item) =>
                              item.id === b.id ? { ...item, value: e.target.value } : item,
                            );
                            setEnDraft({ ...enDraft, blocks: nextBlocks });
                          }}
                        />
                      )}
                      {b.type === 'paragraph' && (
                        <textarea aria-label={`Conteúdo do bloco (${b.type})`}
                          rows={4}
                          className="search-input"
                          value={b.value}
                          onChange={(e) => {
                            const nextBlocks = enDraft.blocks.map((item) =>
                              item.id === b.id ? { ...item, value: e.target.value } : item,
                            );
                            setEnDraft({ ...enDraft, blocks: nextBlocks });
                          }}
                        />
                      )}
                      {b.type === 'code' && (
                        <pre className="code-block" style={{ margin: 0 }}>
                          <code>{b.value}</code>
                        </pre>
                      )}
                      {b.type === 'image' && (
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                          <input aria-label="Descrição da imagem (texto alternativo)"
                            type="text"
                            className="search-input"
                            placeholder="Image alt text (EN)"
                            value={b.alt ?? ''}
                            onChange={(e) => {
                              const nextBlocks = enDraft.blocks.map((item) =>
                                item.id === b.id ? { ...item, alt: e.target.value } : item,
                              );
                              setEnDraft({ ...enDraft, blocks: nextBlocks });
                            }}
                          />
                          {b.value && (
                            <img
                              src={b.value}
                              alt={b.alt || ''}
                              style={{ maxHeight: '72px', border: '1px solid var(--border)' }}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <label className="review-check" style={{ marginTop: '1.25rem' }}>
            <input
              type="checkbox"
              checked={bothValidated}
              onChange={(e) => setBothValidated(e.target.checked)}
            />
            <span>Confirmo que revisei e validei as duas versões (PT-BR e EN)</span>
          </label>

          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving || !bothValidated}
              onClick={handleConfirmPublishPair}
            >
              {saving ? 'Publicando PT-BR + EN...' : 'Publicar Artigo (PT-BR + EN)'}
            </button>
          </div>
          {errorMsg && (
            <p className="form-status error" style={{ marginTop: '1rem' }} role="alert">
              {errorMsg}
            </p>
          )}
        </section>
      )}

      <section
        id="publicados"
        ref={listRef}
        tabIndex={-1}
        className="prose studio-published"
        aria-labelledby="publicados-heading"
      >
        <h2 id="publicados-heading">Artigos Publicados ({ptPosts.length})</h2>
        <input
          type="search"
          className="search-input"
          placeholder="Buscar por título, tag, data ou endereço, em português ou inglês..."
          aria-label="Buscar artigos publicados"
          value={listQuery}
          onChange={(e) => {
            setListQuery(e.target.value);
            setListPage(1);
          }}
        />
        <p className="post-meta" role="status">
          {foundPosts.length === 0
            ? listQuery.trim()
              ? `Nenhum artigo encontrado para "${listQuery.trim()}".`
              : 'Nenhum artigo publicado ainda.'
            : `${foundPosts.length} ${foundPosts.length === 1 ? 'artigo' : 'artigos'} · página ${currentListPage} de ${listPageCount}`}
        </p>
        <div className="studio-block-list">
          {foundPosts
            .slice((currentListPage - 1) * POSTS_PER_PAGE, currentListPage * POSTS_PER_PAGE)
            .map((post) => {
            const tKey = post.translationKey || post.slug;
            const enSibling = posts.find((p) => p.translationKey === tKey && p.lang === 'en');
            return (
              <div key={post.slug} className="studio-block">
                <div className="studio-block-header">
                  <div>
                    <strong>{post.title}</strong>
                    <div className="post-meta" style={{ marginTop: '0.25rem', marginBottom: 0 }}>
                      <span>{post.datePublished}</span> · <span>{post.readTime}</span> ·{' '}
                      <span className="tag" style={{ marginLeft: '0.25rem' }}>
                        {enSibling ? `PT-BR + EN (/en/blog/${enSibling.slug})` : 'Somente PT-BR'}
                      </span>
                    </div>
                  </div>
                  <div className="project-links">
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => handleEditPost(post)}
                    >
                      {enSibling ? 'Editar / Atualizar EN' : 'Editar / Traduzir EN'}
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
            );
          })}
        </div>
        <Pagination
          page={currentListPage}
          pageCount={listPageCount}
          label="Páginas de artigos publicados"
          onSelect={showListPage}
        />
      </section>
    </article>
  );
}
