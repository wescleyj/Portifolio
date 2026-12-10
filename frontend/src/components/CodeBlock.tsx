import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    hljs?: {
      highlightElement: (element: HTMLElement) => void;
    };
  }
}

export function CodeBlock({ code }: { code: string }) {
  const codeRef = useRef<HTMLElement | null>(null);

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

  return (
    <pre className="code-block">
      <code ref={codeRef}>{code}</code>
    </pre>
  );
}
