// Cover image URL conventions: full image `<hash>.jpg`, thumbnail `<hash>-320.jpg`.

/** Derives the thumbnail URL from a full cover URL. Empty stays empty. */
export function coverThumbUrl(fullUrl: string): string {
  return fullUrl.replace(/\.jpg$/, '-320.jpg');
}

/** Only keys we generated ourselves are served by GET /img/:key. */
export const COVER_KEY_PATTERN = /^[a-f0-9]{64}(-320)?\.jpg$/;
