import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles/global.css';

const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Pages rendered by blog-api carry simplified markup: replace it instead of hydrating.
const isSsrFallback = Boolean(
  container.querySelector('[data-ssr-fallback]') || document.getElementById('initial-data'),
);

if (container.hasChildNodes() && !isSsrFallback) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
