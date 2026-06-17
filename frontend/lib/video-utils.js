export function getThumbnailUrl(thumbnail) {
  // Use a generic local/neutral fallback instead of the Netflix logo
  const fallback = "https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&q=80"; // A road/scenery image
  
  if (!thumbnail || thumbnail === "") return fallback;
  if (thumbnail.startsWith('http')) return thumbnail;
  
  // Direct IP bypass for localhost
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    const directBase = 'http://192.168.1.19:5000';
    const cleanThumbnail = thumbnail.replace(/^\/api\//, '/');
    return cleanThumbnail.startsWith('/') ? `${directBase}${cleanThumbnail}` : `${directBase}/${cleanThumbnail}`;
  }
  
  // Use relative path to leverage Next.js rewrites/proxies
  return thumbnail.startsWith('/') ? thumbnail : `/${thumbnail}`;
}

export function getVideoUrl(url) {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  
  // Direct IP bypass for localhost to avoid Cloudflare streaming limits/delays
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    const directBase = 'http://192.168.1.19:5000';
    // Remove /api prefix if it exists in the URL to match backend static path
    const cleanUrl = url.replace(/^\/api\//, '/');
    return cleanUrl.startsWith('/') ? `${directBase}${cleanUrl}` : `${directBase}/${cleanUrl}`;
  }
  
  return url.startsWith('/') ? url : `/${url}`;
}
