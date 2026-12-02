// Cover photo upload.
import { request } from './http';

/** Uploads a JPEG. Pass `thumbOf` (the hash of the full image) to upload its thumbnail. */
export function uploadImage(jpeg: Blob, thumbOf?: string): Promise<{ hash: string; url: string }> {
  const query = thumbOf ? `?thumbOf=${thumbOf}` : '';
  return request('POST', `/images${query}`, undefined, { raw: jpeg, timeoutMs: 60000 });
}
