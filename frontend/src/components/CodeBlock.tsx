import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    hljs?: {
      highlightElement: (element: HTMLElement) => void;
    };
  }
}

export function CodeBlock({ code }: { code: string }) {
  const codeRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyHighlight = () => {
      if (!codeRef.current || !window.hljs) return false;
      codeRef.current.removeAttribute('data-highlighted');
      codeRef.current.textContent = code;
      window.hljs.highlightElement(codeRef.current);
      return true;
    };

    if (applyHighlight()) return;

    const timer = window.setInterval(() => {
      if (applyHighlight()) {
        window.clearInterval(timer);
      }
    }, 150);
    const timeout = window.setTimeout(() => window.clearInterval(timer), 6000);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(timeout);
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
        {copied ? 'Copiado!' : 'Copiar'}
      </button>
      <pre className="code-block">
        <code ref={codeRef}>{code}</code>
      </pre>
    </div>
  );
}
