import { useEffect, useState } from 'react';
import {
  A11Y_CONTRAST_KEY,
  A11Y_FONT_KEY,
  canStorePreferences,
  CONSENT_EVENT,
} from '../config/consent';

const FONT_STEPS = [90, 100, 112, 125] as const;

export function AccessibilityBar() {
  const [fontScale, setFontScale] = useState<number>(100);
  const [highContrast, setHighContrast] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (canStorePreferences()) {
      const savedFont = Number(localStorage.getItem(A11Y_FONT_KEY));
      if (FONT_STEPS.includes(savedFont as (typeof FONT_STEPS)[number])) {
        setFontScale(savedFont);
      }
      const savedContrast = localStorage.getItem(A11Y_CONTRAST_KEY) === 'true';
      setHighContrast(savedContrast);
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.style.fontSize = `${fontScale}%`;
    if (highContrast) {
      document.documentElement.dataset.highContrast = 'true';
    } else {
      delete document.documentElement.dataset.highContrast;
    }

    if (canStorePreferences() && typeof window !== 'undefined') {
      localStorage.setItem(A11Y_FONT_KEY, String(fontScale));
      localStorage.setItem(A11Y_CONTRAST_KEY, String(highContrast));
    }
  }, [fontScale, highContrast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onConsentChange = () => {
      if (canStorePreferences()) {
        localStorage.setItem(A11Y_FONT_KEY, String(fontScale));
        localStorage.setItem(A11Y_CONTRAST_KEY, String(highContrast));
      }
    };
    window.addEventListener(CONSENT_EVENT, onConsentChange);
    return () => window.removeEventListener(CONSENT_EVENT, onConsentChange);
  }, [fontScale, highContrast]);

  function stepFont(delta: -1 | 1) {
    const idx = FONT_STEPS.indexOf(fontScale as (typeof FONT_STEPS)[number]);
    const nextIdx = Math.min(FONT_STEPS.length - 1, Math.max(0, idx + delta));
    setFontScale(FONT_STEPS[nextIdx]);
  }

  return (
    <div className="a11y-bar" role="region" aria-label="Acessibilidade">
      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>
      <div className="container a11y-inner">
        <span className="a11y-label">Acessibilidade</span>
        <div className="a11y-controls">
          <button
            type="button"
            className="a11y-btn"
            onClick={() => stepFont(-1)}
            disabled={fontScale === FONT_STEPS[0]}
            aria-label="Diminuir tamanho da fonte"
          >
            A-
          </button>
          <button
            type="button"
            className="a11y-btn"
            onClick={() => setFontScale(100)}
            aria-label="Restaurar tamanho padrão da fonte"
          >
            A ({fontScale}%)
          </button>
          <button
            type="button"
            className="a11y-btn"
            onClick={() => stepFont(1)}
            disabled={fontScale === FONT_STEPS[FONT_STEPS.length - 1]}
            aria-label="Aumentar tamanho da fonte"
          >
            A+
          </button>
          <button
            type="button"
            className={`a11y-btn${highContrast ? ' active' : ''}`}
            aria-pressed={highContrast}
            onClick={() => setHighContrast((prev) => !prev)}
          >
            Alto contraste
          </button>
        </div>
      </div>
    </div>
  );
}
