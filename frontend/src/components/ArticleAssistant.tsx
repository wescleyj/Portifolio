import { FormEvent, useEffect, useMemo, useState } from 'react';
import { BlogPost } from '../data/posts';

type TtsState = 'idle' | 'speaking' | 'paused';

function buildArticleText(post: BlogPost): string {
  const parts: string[] = [post.title, post.description];
  for (const section of post.sections) {
    if (section.heading) parts.push(section.heading);
    parts.push(...section.paragraphs);
  }
  return parts.join('\n\n');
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

export function ArticleAssistant({ post }: { post: BlogPost }) {
  const [ttsSupported, setTtsSupported] = useState(false);
  const [ttsState, setTtsState] = useState<TtsState>('idle');

  const [aiOutput, setAiOutput] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [question, setQuestion] = useState('');

  const articleText = useMemo(() => buildArticleText(post), [post]);

  useEffect(() => {
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [post.slug]);

  function handleSpeak() {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(articleText);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.02;
    utterance.onend = () => setTtsState('idle');
    utterance.onerror = () => setTtsState('idle');
    setTtsState('speaking');
    window.speechSynthesis.speak(utterance);
  }

  function handlePauseResume() {
    if (!ttsSupported) return;
    if (ttsState === 'speaking') {
      window.speechSynthesis.pause();
      setTtsState('paused');
    } else if (ttsState === 'paused') {
      window.speechSynthesis.resume();
      setTtsState('speaking');
    }
  }

  function handleStop() {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setTtsState('idle');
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
              content:
                'Você é um assistente técnico objetivo. Responda em português do Brasil usando EXCLUSIVAMENTE o conteúdo do artigo fornecido abaixo. Se algo não estiver no artigo, diga claramente que não consta no texto.',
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
      'Faça um resumo claro e direto em 3 a 5 tópicos curtos dos principais pontos deste artigo.',
      () => buildExtractiveSummary(post),
    );
  }

  function handleAskQuestion(e: FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    askPollinations(trimmed, () => buildLocalAnswer(post, trimmed));
  }

  return (
    <section className="article-assistant" aria-label="Ferramentas de leitura e IA">
      <div className="assistant-toolbar">
        {ttsSupported && (
          <div className="assistant-group">
            {ttsState === 'idle' ? (
              <button type="button" className="btn btn-secondary" onClick={handleSpeak}>
                ▶ Ouvir artigo (TTS)
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-secondary" onClick={handlePauseResume}>
                  {ttsState === 'speaking' ? '❚❚ Pausar' : '▶ Continuar'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleStop}>
                  ■ Parar
                </button>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSummarize}
          disabled={aiLoading}
        >
          {aiLoading ? 'Gerando...' : '✦ Resumir com IA'}
        </button>
      </div>

      <form className="assistant-qa-form" onSubmit={handleAskQuestion}>
        <input
          type="text"
          className="search-input"
          placeholder="Pergunte algo sobre este artigo..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary" disabled={aiLoading}>
          Perguntar
        </button>
      </form>

      {aiOutput && (
        <div className="assistant-output" aria-live="polite">
          <div className="studio-block-header">
            <span className="eyebrow" style={{ margin: 0 }}>
              Resposta baseada no artigo
            </span>
            <button type="button" className="btn-link" onClick={() => setAiOutput('')}>
              Fechar
            </button>
          </div>
          <div className="assistant-output-text">{aiOutput}</div>
        </div>
      )}
    </section>
  );
}
