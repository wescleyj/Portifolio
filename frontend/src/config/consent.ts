export type ConsentLevel = 'all' | 'essential';

const CONSENT_COOKIE = 'wj_consent';
export const A11Y_FONT_KEY = 'wj_a11y_font';
export const A11Y_CONTRAST_KEY = 'wj_a11y_contrast';
export const A11Y_THEME_KEY = 'wj_a11y_theme';
export const CONSENT_EVENT = 'wj-consent-change';

export function getConsent(): ConsentLevel | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  if (!match) return null;
  const value = match.split('=')[1];
  return value === 'all' || value === 'essential' ? value : null;
}

export function canStorePreferences(): boolean {
  return getConsent() === 'all';
}

export function setConsent(value: ConsentLevel): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=31536000; SameSite=Lax`;

  if (value === 'essential' && typeof window !== 'undefined') {
    localStorage.removeItem(A11Y_FONT_KEY);
    localStorage.removeItem(A11Y_CONTRAST_KEY);
    localStorage.removeItem(A11Y_THEME_KEY);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
  }
}
