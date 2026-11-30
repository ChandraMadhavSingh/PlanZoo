/**
 * Safely writes a key/value pair to localStorage, ignoring storage quota
 * or private-browsing security errors without crashing UI flows.
 */
export function safeSetLocalStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore QuotaExceededError / SecurityError in restricted browsing modes
  }
}

/**
 * Safely decodes URL path/query segments without throwing URIError on malformed input.
 */
export function safeDecodeURIComponent(value: string): string {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Validates link targets so only relative app paths ('/...') or http(s) URLs are rendered.
 */
export function getSafeHref(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}
