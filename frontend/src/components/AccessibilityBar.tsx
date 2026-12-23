import { useEffect, useState } from 'react';
import {
  A11Y_CONTRAST_KEY,
  A11Y_FONT_KEY,
  A11Y_THEME_KEY,
  canStorePreferences,
  CONSENT_EVENT,
} from '../config/consent';
import type { Locale } from '../config/i18n';

const FONT_STEPS = [90, 100, 112, 125] as const;

export function AccessibilityBar({ locale = 'pt-BR' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const [fontScale, setFontScale] = useState<number>(100);
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (canStorePreferences()) {
      const savedFont = Number(localStorage.getItem(A11Y_FONT_KEY));
      if (FONT_STEPS.includes(savedFont as (typeof FONT_STEPS)[number])) {
        setFontScale(savedFont);
      }
    }
    setHighContrast(document.documentElement.dataset.highContrast === 'true');
    setDarkMode(document.documentElement.dataset.theme === 'dark');
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.style.fontSize = `${fontScale}%`;

    if (highContrast) {
      document.documentElement.dataset.highContrast = 'true';
      delete document.documentElement.dataset.theme;
    } else {
      delete document.documentElement.dataset.highContrast;
      if (darkMode) {
        document.documentElement.dataset.theme = 'dark';
      } else {
        delete document.documentElement.dataset.theme;
      }
    }

    if (canStorePreferences() && typeof window !== 'undefined') {
      localStorage.setItem(A11Y_FONT_KEY, String(fontScale));
      localStorage.setItem(A11Y_CONTRAST_KEY, String(highContrast));
      localStorage.setItem(A11Y_THEME_KEY, darkMode ? 'dark' : 'light');
    }
  }, [ready, fontScale, highContrast, darkMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onConsentChange = () => {
      if (canStorePreferences()) {
        localStorage.setItem(A11Y_FONT_KEY, String(fontScale));
        localStorage.setItem(A11Y_CONTRAST_KEY, String(highContrast));
        localStorage.setItem(A11Y_THEME_KEY, darkMode ? 'dark' : 'light');
      }
    };
    window.addEventListener(CONSENT_EVENT, onConsentChange);
    return () => window.removeEventListener(CONSENT_EVENT, onConsentChange);
  }, [fontScale, highContrast, darkMode]);

  function stepFont(delta: -1 | 1) {
    const idx = FONT_STEPS.indexOf(fontScale as (typeof FONT_STEPS)[number]);
    const nextIdx = Math.min(FONT_STEPS.length - 1, Math.max(0, idx + delta));
    setFontScale(FONT_STEPS[nextIdx]);
  }

  return (
    <div className="a11y-bar" role="region" aria-label={isEn ? 'Accessibility and theme' : 'Acessibilidade e tema'}>
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to main content' : 'Pular para o conteúdo principal'}
      </a>
      <div className="container a11y-inner">
        <span className="a11y-label">{isEn ? 'Accessibility' : 'Acessibilidade'}</span>
        <div className="a11y-controls">
          <button
            type="button"
            className="a11y-btn"
            onClick={() => stepFont(-1)}
            disabled={fontScale === FONT_STEPS[0]}
            aria-label={isEn ? 'A- decrease font size' : 'A- diminuir tamanho da fonte'}
          >
            A-
          </button>
          <button
            type="button"
            className="a11y-btn"
            onClick={() => setFontScale(100)}
            aria-label={isEn ? `A (${fontScale}%) reset font size` : `A (${fontScale}%) restaurar tamanho padrão da fonte`}
          >
            A ({fontScale}%)
          </button>
          <button
            type="button"
            className="a11y-btn"
            onClick={() => stepFont(1)}
            disabled={fontScale === FONT_STEPS[FONT_STEPS.length - 1]}
            aria-label={isEn ? 'A+ increase font size' : 'A+ aumentar tamanho da fonte'}
          >
            A+
          </button>
          <button
            type="button"
            className={`a11y-btn${darkMode && !highContrast ? ' active' : ''}`}
            aria-pressed={darkMode && !highContrast}
            onClick={() => {
              setHighContrast(false);
              setDarkMode((prev) => !prev);
            }}
          >
            {isEn ? 'Dark mode' : 'Modo escuro'}
          </button>
          <button
            type="button"
            className={`a11y-btn${highContrast ? ' active' : ''}`}
            aria-pressed={highContrast}
            onClick={() => setHighContrast((prev) => !prev)}
          >
            {isEn ? 'High contrast' : 'Alto contraste'}
          </button>
        </div>
      </div>
    </div>
  );
}
