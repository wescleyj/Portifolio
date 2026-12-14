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
      <div className="container cookie-inner">
        <div className="cookie-copy">
          <strong>{isEn ? 'Cookies & Preferences' : 'Cookies e Preferências (LGPD)'}</strong>
          <p>
            {isEn ? (
              <>
                This site does not use advertising trackers. Optional storage only saves your
                appearance and accessibility preferences (font size, dark mode, high contrast)
                across visits. Choosing <strong>Essential only</strong> avoids saving these
                preferences and clears previously stored data.
              </>
            ) : (
              <>
                Este site não usa rastreadores de publicidade. O armazenamento opcional salva apenas
                suas preferências de aparência e acessibilidade (tamanho da fonte, modo escuro e
                alto contraste) entre visitas. Escolhendo <strong>Apenas essenciais</strong>,
                essas preferências não são gravadas e quaisquer dados salvos anteriormente são
                apagados.
              </>
            )}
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
