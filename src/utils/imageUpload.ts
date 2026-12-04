export interface ImageCompressionOptions {
  maxDimension?: number;
  targetMaxChars?: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid or unsupported image file.'));
    img.src = src;
  });
}

/**
 * Compresses an uploaded image file cleanly in the browser to a compact
 * WebP/JPEG data URL that fits safely inside Firestore document limits
 * without requiring Firebase Storage Blaze billing.
 */
export async function processImageFileForUpload(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, WEBP, or GIF).');
  }

  const maxDimension = options.maxDimension ?? 1200;
  const targetMaxChars = options.targetMaxChars ?? 150000;

  const rawDataUrl = await readFileAsDataUrl(file);
  if (file.type === 'image/svg+xml' && rawDataUrl.length <= targetMaxChars) {
    return rawDataUrl;
  }

  const img = await loadImage(rawDataUrl);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is unavailable in this browser.');
  }

  let scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  let quality = 0.84;
  let resultUrl = '';

  const mimeCandidates = ['image/webp', 'image/jpeg'];

  for (let attempt = 0; attempt < 6; attempt++) {
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const mime of mimeCandidates) {
      const candidate = canvas.toDataURL(mime, quality);
      if (candidate.startsWith(`data:${mime}`)) {
        resultUrl = candidate;
        break;
      }
    }

    if (!resultUrl) {
      resultUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (resultUrl.length <= targetMaxChars) {
      return resultUrl;
    }

    quality = Math.max(0.45, quality - 0.1);
    scale *= 0.82;
  }

  if (resultUrl.length > 340000) {
    throw new Error('Image is too large even after compression. Please pick a smaller image.');
  }

  return resultUrl;
}
