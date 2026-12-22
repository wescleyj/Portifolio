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

const isSsrFallback = Boolean(container.firstElementChild?.hasAttribute('data-ssr-fallback'));

if (container.hasChildNodes() && !isSsrFallback) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
