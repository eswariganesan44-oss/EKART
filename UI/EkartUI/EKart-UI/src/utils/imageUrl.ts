/**
 * Converts a Google Drive sharing URL to a directly embeddable image URL.
 * 
 * Public Google Drive links are often blocked by browsers when used directly in <img> tags.
 * This utility transforms them into a direct CDN link using Google's lh3 service.
 */
export function resolveImageUrl(url: string | undefined | null): string {
  if (!url) return '/placeholder.png';
  
  const cleanUrl = url.trim();

  // 1. Handle common 'placeholder' strings or empty input
  if (cleanUrl === '' || cleanUrl.toLowerCase() === 'string') {
    return '/placeholder.png';
  }

  // 2. If it's already an optimized lh3 link, return it as is
  if (cleanUrl.includes('lh3.googleusercontent.com/d/')) {
    return cleanUrl;
  }

  let fileId: string | null = null;

  // 3. Extract ID from /file/d/FILE_ID/... format
  if (cleanUrl.includes('/d/')) {
    const segments = cleanUrl.split('/d/');
    if (segments.length > 1) {
      // The ID is the segment immediately after /d/, before any following /, ?, or #
      fileId = segments[1].split(/[/?#]/)[0];
    }
  }

  // 4. Fallback: Extract ID from ?id=FILE_ID parameter (common in /open or /uc links)
  if (!fileId && cleanUrl.includes('id=')) {
    try {
      // Use URL parser if it looks like a full URL, otherwise fallback to simple search
      const urlToParse = cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`;
      const urlObj = new URL(urlToParse);
      fileId = urlObj.searchParams.get('id');
    } catch {
      const match = cleanUrl.match(/[?&]id=([^&/]+)/);
      if (match) fileId = match[1];
    }
  }

  // 5. If we successfully extracted a Drive ID, return the optimized CDN URL
  if (fileId && (cleanUrl.includes('drive.google.com') || cleanUrl.includes('googleusercontent.com'))) {
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  // 6. Otherwise, return the original URL as it might be a direct image link
  return cleanUrl;
}

