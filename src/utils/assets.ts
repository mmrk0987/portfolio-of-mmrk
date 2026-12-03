export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('/public/assets/')) {
    return url.replace(/^\/public/, '');
  }
  return url;
}
