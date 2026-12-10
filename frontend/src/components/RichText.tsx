import { Fragment, ReactNode, useEffect, useState } from 'react';

declare global {
  interface Window {
    katex?: {
      renderToString: (
        tex: string,
        options?: { displayMode?: boolean; throwOnError?: boolean },
      ) => string;
    };
  }
}

function renderInlineTokens(text: string, katexReady: boolean): ReactNode[] {
  const tokenRegex =
    /(\$\$[\s\S]+?\$\$|\$[^\n$]+?\$|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>);
    }

    const token = match[0];

    if (token.startsWith('$$') && token.endsWith('$$')) {
      const expr = token.slice(2, -2).trim();
      if (katexReady && typeof window !== 'undefined' && window.katex) {
        const html = window.katex.renderToString(expr, {
          displayMode: true,
          throwOnError: false,
        });
        nodes.push(
          <span
            key={key++}
            className="math-display"
            dangerouslySetInnerHTML={{ __html: html }}
          />,
        );
      } else {
        nodes.push(
          <code key={key++} className="math-fallback math-display">
            {expr}
          </code>,
        );
      }
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const expr = token.slice(1, -1).trim();
      if (katexReady && typeof window !== 'undefined' && window.katex) {
        const html = window.katex.renderToString(expr, {
          displayMode: false,
          throwOnError: false,
        });
        nodes.push(
          <span
            key={key++}
            className="math-inline"
            dangerouslySetInnerHTML={{ __html: html }}
          />,
        );
      } else {
        nodes.push(
          <code key={key++} className="math-fallback">
            {expr}
          </code>,
        );
      }
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(<Fragment key={key++}>{token}</Fragment>);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return nodes;
}

export function RichText({ text }: { text: string }) {
  const [katexReady, setKatexReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.katex) {
      setKatexReady(true);
      return;
    }
    const timer = window.setInterval(() => {
      if (window.katex) {
        setKatexReady(true);
        window.clearInterval(timer);
      }
    }, 150);
    const timeout = window.setTimeout(() => window.clearInterval(timer), 6000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(timeout);
    };
  }, []);

  const trimmed = text.trim();
  const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);

  if (lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l))) {
    return (
      <ul className="rich-list">
        {lines.map((line, i) => (
          <li key={i}>{renderInlineTokens(line.replace(/^[-*]\s+/, ''), katexReady)}</li>
        ))}
      </ul>
    );
  }

  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.indexOf('$$', 2) === trimmed.length - 2) {
    return <div className="math-block">{renderInlineTokens(trimmed, katexReady)}</div>;
  }

  return <p>{renderInlineTokens(text, katexReady)}</p>;
}
