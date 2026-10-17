// lib/utils/image-url.ts — Utility for detecting and validating image URLs in questions
export function isImageUrl(str: string | null | undefined): boolean {
  if (!str || typeof str !== 'string') return false;
  const clean = str.trim();
  if (!clean) return false;

  // Base64 data URL
  if (/^data:image\/[a-zA-Z+]+;base64,/i.test(clean)) {
    return true;
  }

  // Standard image file extensions (with optional query string), supports relative filenames
  if (/\.(png|jpe?g|webp|gif|svg|avif|ico|bmp)(\?.*)?$/i.test(clean)) {
    return true;
  }

  // Must begin with http://, https://, or /
  if (!/^(https?:\/\/|\/)/i.test(clean)) {
    return false;
  }

  // Known image hosting / CDN providers
  const imageDomains = [
    'postimg.cc',
    'i.postimg.cc',
    'imgur.com',
    'i.imgur.com',
    'wikimedia.org',
    'upload.wikimedia.org',
    'mediacdn.vn',
    'cloudinary.com',
    'images.unsplash.com',
    'picsum.photos',
    'drive.google.com/uc',
    'googleusercontent.com'
  ];

  try {
    const url = new URL(clean, 'http://dummy.com');
    if (imageDomains.some((d) => url.hostname.toLowerCase().includes(d))) {
      return true;
    }
    // Path contains image-specific directory
    if (/\/(images?|imgs?|photos?|thumbnails?|pictures?)\//i.test(url.pathname)) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}
