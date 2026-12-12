import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { App } from './App';
import { renderFallbackHeadTags, renderHeadTags } from './config/seo';

export { renderFallbackHeadTags };

export function render(url: string) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );

  const head = renderHeadTags(url);
  return { html, head };
}
