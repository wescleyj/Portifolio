import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../config/i18n';

export function CodeBlock({ code, locale = 'pt-BR' }: { code: string; locale?: Locale }) {
  const isEn = locale === 'en';
  const codeRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    // highlight.js is only downloaded when a code block is on screen.
    Promise.all([
      import('highlight.js/lib/common'),
      import('highlight.js/styles/github-dark.min.css'),
    ]).then(([{ default: hljs }]) => {
      if (!active || !codeRef.current) return;
      codeRef.current.removeAttribute('data-highlighted');
      codeRef.current.textContent = code;
      hljs.highlightElement(codeRef.current);
    });
    return () => {
      active = false;
    };
  }, [code]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="code-block-wrap">
      <button type="button" className="code-copy-btn" onClick={handleCopy}>
        {copied ? (isEn ? 'Copied!' : 'Copiado!') : isEn ? 'Copy' : 'Copiar'}
      </button>
      <pre className="code-block">
        <code ref={codeRef}>{code}</code>
      </pre>
    </div>
  );
}
