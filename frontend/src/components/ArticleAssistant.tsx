import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '../config/i18n';
import { BlogPost } from '../data/posts';

type TtsState = 'idle' | 'speaking' | 'paused';
type TtsEngine = 'audio' | 'speech';

function cleanForSpeech(text: string): string {
  return text
    .replace(/\$\$[\s\S]+?\$\$/g, ' fórmula matemática ')
    .replace(/\$[^\n$]+?\$/g, ' expressão ')
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, '$1')
    .replace(/[*_`#]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildArticleText(post: BlogPost): string {
  const parts: string[] = [post.title, post.description];
  for (const section of post.sections) {
    if (section.heading) parts.push(section.heading);
    parts.push(...section.paragraphs);
  }
  return cleanForSpeech(parts.join('\n\n'));
}

function splitIntoSpeechChunks(text: string, maxLen = 180): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences = normalized.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length <= maxLen) {
      if (current && current.length + 1 + sentence.length > maxLen) {
        chunks.push(current);
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const words = sentence.split(' ');
      for (const word of words) {
        if (current && current.length + 1 + word.length > maxLen) {
          chunks.push(current);
          current = word;
        } else {
          current = current ? `${current} ${word}` : word;
        }
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function pickBestVoice(locale: Locale): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = locale === 'en' ? 'en' : 'pt';
  const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (langVoices.length === 0) return null;

  const preferred = langVoices.find(
    (v) =>
      /google|microsoft|luciana|camila|natural|aria|jenny/i.test(v.name) &&
      !/espeak/i.test(v.name),
  );
  if (preferred) return preferred;

  const nonEspeak = langVoices.find((v) => !/espeak/i.test(v.name));
  return nonEspeak ?? langVoices[0];
}

function buildExtractiveSummary(post: BlogPost): string {
  const lines: string[] = [`• ${post.description}`];
  for (const section of post.sections) {
    const firstSentence = section.paragraphs[0]?.split(/(?<=[.!?])\s+/)[0] ?? '';
    if (section.heading && firstSentence) {
      lines.push(`• ${section.heading}: ${firstSentence}`);
    } else if (firstSentence) {
      lines.push(`• ${firstSentence}`);
    }
  }
  return lines.join('\n');
}

function buildLocalAnswer(post: BlogPost, question: string): string {
  const terms = question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const candidates: string[] = [];
  for (const s of post.sections) {
    for (const p of s.paragraphs) {
      candidates.push(...p.split(/(?<=[.!?])\s+/));
    }
  }

  let best = '';
  let bestScore = 0;
  for (const sentence of candidates) {
    const lower = sentence.toLowerCase();
    const score = terms.reduce((acc, term) => (lower.includes(term) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      bestScore = score;
      best = sentence;
    }
  }

  return bestScore > 0
    ? `Com base no artigo: "${best}"`
    : `Resumo relacionado do artigo: ${post.description}`;
}

export function ArticleAssistant({
  post,
  locale = 'pt-BR',
}: {
  post: BlogPost;
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const [ttsState, setTtsState] = useState<TtsState>('idle');
  const [ttsRate, setTtsRate] = useState<number>(1.25);
  const rateRef = useRef<number>(1.25);
  const engineRef = useRef<TtsEngine>('audio');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chunksRef = useRef<string[]>([]);
  const chunkIndexRef = useRef<number>(0);
  const cancelledRef = useRef<boolean>(false);
  const pausedRef = useRef<boolean>(false);

  const [aiOutput, setAiOutput] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [question, setQuestion] = useState('');

  const articleText = useMemo(() => buildArticleText(post), [post]);

  function stopAllTts() {
    cancelledRef.current = true;
    pausedRef.current = false;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    chunksRef.current = [];
    chunkIndexRef.current = 0;
    setTtsState('idle');
  }

  useEffect(() => {
    return () => {
      stopAllTts();
    };
  }, [post.slug]);

  function playSpeechFallbackChunk(index: number) {
    if (
      cancelledRef.current ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      setTtsState('idle');
      return;
    }
    const chunks = chunksRef.current;
    if (index >= chunks.length) {
      setTtsState('idle');
      return;
    }
    chunkIndexRef.current = index;
    const utterance = new SpeechSynthesisUtterance(chunks[index]);
    utterance.lang = locale;
    utterance.rate = rateRef.current;
    const voice = pickBestVoice(locale);
    if (voice) utterance.voice = voice;

    utterance.onend = () => {
      if (!cancelledRef.current && !pausedRef.current) {
        playSpeechFallbackChunk(index + 1);
      }
    };
    utterance.onerror = () => {
      if (!pausedRef.current) {
        setTtsState('idle');
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function playAudioChunk(index: number) {
    if (cancelledRef.current) {
      setTtsState('idle');
      return;
    }
    const chunks = chunksRef.current;
    if (index >= chunks.length) {
      setTtsState('idle');
      return;
    }
    chunkIndexRef.current = index;
    const audio = new Audio(
      `/api/tts?tl=${encodeURIComponent(locale)}&q=${encodeURIComponent(chunks[index])}`,
    );
    audio.playbackRate = rateRef.current;
    audioRef.current = audio;

    audio.onended = () => {
      if (!cancelledRef.current && !pausedRef.current) {
        playAudioChunk(index + 1);
      }
    };

    audio.onerror = () => {
      if (cancelledRef.current || pausedRef.current) return;
      engineRef.current = 'speech';
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        playSpeechFallbackChunk(index);
      } else {
        setTtsState('idle');
      }
    };

    audio.play().catch(() => {
      if (cancelledRef.current || pausedRef.current) return;
      engineRef.current = 'speech';
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        playSpeechFallbackChunk(index);
      } else {
        setTtsState('idle');
      }
    });
  }

  function handleSpeak() {
    stopAllTts();
    const chunks = splitIntoSpeechChunks(articleText, 180);
    if (chunks.length === 0) return;

    cancelledRef.current = false;
    pausedRef.current = false;
    chunksRef.current = chunks;
    chunkIndexRef.current = 0;
    engineRef.current = 'audio';
    setTtsState('speaking');
    playAudioChunk(0);
  }

  function handlePauseResume() {
    if (ttsState === 'speaking') {
      pausedRef.current = true;
      setTtsState('paused');
      if (engineRef.current === 'audio' && audioRef.current) {
        audioRef.current.pause();
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (ttsState === 'paused') {
      pausedRef.current = false;
      setTtsState('speaking');
      if (engineRef.current === 'audio' && audioRef.current) {
        audioRef.current.play().catch(() => {
          if (!pausedRef.current) setTtsState('idle');
        });
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        playSpeechFallbackChunk(chunkIndexRef.current);
      }
    }
  }

  function handleStop() {
    stopAllTts();
  }

  async function askPollinations(userPrompt: string, fallback: () => string) {
    setAiLoading(true);
    try {
      const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: [
            {
              role: 'system',
              content: isEn
                ? 'You are an objective technical assistant. Answer in English using EXCLUSIVELY the content of the article provided below. If something is not in the article, clearly state that it is not in the text.'
                : 'Você é um assistente técnico objetivo. Responda em português do Brasil usando EXCLUSIVAMENTE o conteúdo do artigo fornecido abaixo. Se algo não estiver no artigo, diga claramente que não consta no texto.',
            },
            {
              role: 'user',
              content: `ARTIGO:\n${articleText}\n\nSOLICITAÇÃO:\n${userPrompt}`,
            },
          ],
        }),
      });

      if (!response.ok) throw new Error('API indisponível');
      const text = (await response.text()).trim();
      setAiOutput(text || fallback());
    } catch {
      setAiOutput(fallback());
    } finally {
      setAiLoading(false);
    }
  }

  function handleSummarize() {
    askPollinations(
      isEn
        ? 'Provide a clear, concise summary in 3 to 5 bullet points of the main takeaways from this article.'
        : 'Faça um resumo claro e direto em 3 a 5 tópicos curtos dos principais pontos deste artigo.',
      () => buildExtractiveSummary(post),
    );
  }

  function handleAskQuestion(e: FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    askPollinations(trimmed, () => buildLocalAnswer(post, trimmed));
  }

  function handleRateChange(nextRate: number) {
    setTtsRate(nextRate);
    rateRef.current = nextRate;
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  }

  return (
    <section
      className="article-assistant"
      aria-label={isEn ? 'Reading and AI tools' : 'Ferramentas de leitura e IA'}
    >
      <div className="assistant-toolbar">
        <div className="assistant-group">
          {ttsState === 'idle' ? (
            <button type="button" className="btn btn-secondary" onClick={handleSpeak}>
              {isEn ? '▶ Listen to article (TTS)' : '▶ Ouvir artigo (TTS)'}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={handlePauseResume}>
                {ttsState === 'speaking'
                  ? isEn
                    ? '❚❚ Pause'
                    : '❚❚ Pausar'
                  : isEn
                    ? '▶ Resume'
                    : '▶ Continuar'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleStop}>
                {isEn ? '■ Stop' : '■ Parar'}
              </button>
            </>
          )}
          <select
            className="block-type-select"
            aria-label={isEn ? 'Reading speed' : 'Velocidade da leitura'}
            value={ttsRate}
            onChange={(e) => handleRateChange(Number(e.target.value))}
          >
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={1.75}>1.75x</option>
            <option value={2}>2.0x</option>
          </select>
        </div>

      </div>

      <details className="assistant-ai">
        <summary>{isEn ? 'Summary and questions with AI' : 'Resumo e perguntas com IA'}</summary>
        <div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSummarize}
          disabled={aiLoading}
        >
          {aiLoading
            ? isEn
              ? 'Generating...'
              : 'Gerando...'
            : isEn
              ? '✦ Summarize with AI'
              : '✦ Resumir com IA'}
        </button>
      <form className="assistant-qa-form" onSubmit={handleAskQuestion}>
        <input
          type="text"
          className="search-input"
          aria-label={isEn ? 'Ask about this article' : 'Pergunte sobre este artigo'}
          placeholder={
            isEn ? 'Ask something about this article...' : 'Pergunte algo sobre este artigo...'
          }
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary" disabled={aiLoading}>
          {isEn ? 'Ask' : 'Perguntar'}
        </button>
      </form>

      <p className="assistant-note">
        {isEn
          ? 'Summaries and answers send this article and your question to Pollinations, an external AI service.'
          : 'O resumo e as perguntas enviam este artigo e a sua pergunta ao Pollinations, um serviço externo de IA.'}
      </p>
        </div>
      </details>

      {aiOutput && (
        <div className="assistant-output" aria-live="polite">
          <div className="studio-block-header">
            <span className="eyebrow" style={{ margin: 0 }}>
              {isEn ? 'Answer based on the article' : 'Resposta baseada no artigo'}
            </span>
            <button type="button" className="btn-link" onClick={() => setAiOutput('')}>
              {isEn ? 'Close' : 'Fechar'}
            </button>
          </div>
          <div className="assistant-output-text">{aiOutput}</div>
        </div>
      )}
    </section>
  );
}
