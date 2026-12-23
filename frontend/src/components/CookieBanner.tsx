import { useEffect, useState } from 'react';
import { getConsent, setConsent } from '../config/consent';
import type { Locale } from '../config/i18n';

interface CookieBannerProps {
  locale?: Locale;
  forceOpen?: boolean;
  onClose?: () => void;
}

export function CookieBanner({
  locale = 'pt-BR',
  forceOpen = false,
  onClose,
}: CookieBannerProps) {
  const isEn = locale === 'en';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (forceOpen) {
      setVisible(true);
      return;
    }
    if (getConsent() === null) {
      setVisible(true);
    }
  }, [forceOpen]);

  if (!visible) return null;

  function choose(level: 'all' | 'essential') {
    setConsent(level);
    setVisible(false);
    onClose?.();
  }

  return (
    <aside
      className="cookie-banner"
      role="dialog"
      aria-label={isEn ? 'Cookie and storage preferences' : 'Preferências de cookies e armazenamento'}
      aria-live="polite"
    >
      <div className="container cookie-inner" data-nosnippet="">
        <div className="cookie-copy">
          <strong>{isEn ? 'Cookies & Preferences' : 'Cookies e Preferências (LGPD)'}</strong>
          <p>
            {isEn
              ? 'No ad trackers. “Accept all” also remembers your font size, theme and contrast; “Essential only” saves none of them.'
              : 'Sem rastreadores de publicidade. “Aceitar todos” também guarda fonte, tema e contraste; “Apenas essenciais” não guarda nada disso.'}
          </p>
        </div>
        <div className="cookie-actions">
          <button type="button" className="btn btn-secondary" onClick={() => choose('essential')}>
            {isEn ? 'Essential only' : 'Apenas essenciais'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => choose('all')}>
            {isEn ? 'Accept all' : 'Aceitar todos'}
          </button>
        </div>
      </div>
    </aside>
  );
}
