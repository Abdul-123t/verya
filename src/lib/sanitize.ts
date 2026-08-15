/**
 * URL Sanitization & Security Utility
 * Strictly allows http:// and https:// protocols.
 * Rejects javascript:, data:, vbscript:, file:, etc.
 */

export function isValidUrl(urlStr: string | null | undefined): boolean {
  if (!urlStr || typeof urlStr !== 'string') return false;
  const trimmed = urlStr.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    // If URL parsing fails, check if it starts with http:// or https:// and contains no control chars
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      // Basic sanity check against control chars or javascript: embedded
      return !/[\s<>"']/.test(trimmed) && !lower.includes('javascript:');
    }
    return false;
  }
}

export function sanitizeUrl(urlStr: string | null | undefined): string {
  if (!urlStr || typeof urlStr !== 'string') return '';
  const trimmed = urlStr.trim();
  if (!trimmed) return '';

  if (isValidUrl(trimmed)) {
    return trimmed;
  }
  return '';
}

/**
 * Text Trimming & Length Validation Utility
 */
export function sanitizeString(
  input: any,
  maxLength: number,
  fallback = ''
): string {
  if (input === null || input === undefined || typeof input !== 'string') {
    return fallback;
  }
  const trimmed = input.trim();
  if (trimmed.length > maxLength) {
    return trimmed.slice(0, maxLength);
  }
  return trimmed;
}
