export const CONSENT_KEY = "medical-digital-cookie-consent:v2";
export const CONSENT_EVENT = "cookie-consent-change";

export type ConsentCategory = "funcional" | "analitica" | "marketing";

export function readConsent(): Record<string, boolean> | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasConsent(category: ConsentCategory): boolean {
  return readConsent()?.[category] === true;
}
