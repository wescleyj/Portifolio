import { useEffect, useState } from 'react';
import { getConsent, setConsent } from '../config/consent';

interface CookieBannerProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export function CookieBanner({ forceOpen = false, onClose }: CookieBannerProps) {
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
      aria-label="Preferências de cookies e armazenamento"
      aria-live="polite"
    >
      <div className="container cookie-inner">
        <div className="cookie-copy">
          <strong>Cookies e Preferências (LGPD)</strong>
          <p>
            Este site não usa rastreadores de publicidade. O armazenamento opcional salva apenas
            suas preferências de aparência e acessibilidade (tamanho da fonte, modo escuro e alto
            contraste) entre visitas. Escolhendo <strong>Apenas essenciais</strong>, essas
            preferências não são gravadas e quaisquer dados salvos anteriormente são apagados.
          </p>
        </div>
        <div className="cookie-actions">
          <button type="button" className="btn btn-secondary" onClick={() => choose('essential')}>
            Apenas essenciais
          </button>
          <button type="button" className="btn btn-primary" onClick={() => choose('all')}>
            Aceitar todos
          </button>
        </div>
      </div>
    </aside>
  );
}
