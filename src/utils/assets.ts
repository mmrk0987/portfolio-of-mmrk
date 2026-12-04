export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/public/assets/')) {
    return trimmed.replace(/^\/public/, '');
  }
  return trimmed;
}

export function normalizeExternalUrl(url?: string): string {
  if (!url) return '';
  let cleaned = url.trim().replace(/^["']+|["']+$/g, '').trim();
  if (!cleaned || cleaned === '#' || cleaned.toLowerCase() === 'about:blank') return '';
  if (/^javascript:/i.test(cleaned)) return '';

  // Remove accidental leading slashes before an external URL or domain (e.g. /https://... or /example.com)
  cleaned = cleaned.replace(/^\/+(?=https?:|www\.|[a-z0-9-]+\.[a-z]{2,})/i, '');

  // Handle mailto: and tel:
  if (/^(mailto|tel):/i.test(cleaned)) {
    return cleaned;
  }

  // Fix protocol-relative URLs (//example.com -> https://example.com)
  if (cleaned.startsWith('//')) {
    return `https:${cleaned}`;
  }

  // Fix single-slash or uppercase protocol typos (e.g. HTTPS://, https:/example.com)
  cleaned = cleaned.replace(/^(https?):\/+/i, (_, proto: string) => `${proto.toLowerCase()}://`);

  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }

  // If it's a bare relative path like "/projects", avoid redirecting to the portfolio itself unless empty
  if (cleaned.startsWith('/')) {
    cleaned = cleaned.replace(/^\/+/, '');
    if (!cleaned) return '';
  }

  return `https://${cleaned}`;
}
