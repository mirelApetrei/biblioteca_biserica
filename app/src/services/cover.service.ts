// Cover photos: shrink on the phone (1200 px + 320 px thumbnail), then upload both.
import { uploadImage } from '../api/images.api';
import { resizeToJpeg } from '../lib/image-resize';

/** Uploads a photo and returns the public URL of the full-size image. */
export async function uploadCover(photo: Blob): Promise<string> {
  const [full, thumb] = await Promise.all([
    resizeToJpeg(photo, 1200, 0.8),
    resizeToJpeg(photo, 320, 0.7),
  ]);
  const { hash, url } = await uploadImage(full);
  await uploadImage(thumb, hash);
  return url;
}

/** Uploads the chosen front/back photos. A failed upload is reported, not thrown. */
export async function uploadCovers(front: Blob | null, back: Blob | null) {
  const urls: { coverFrontUrl?: string; coverBackUrl?: string } = {};
  let failed = false;
  for (const [photo, key] of [
    [front, 'coverFrontUrl'],
    [back, 'coverBackUrl'],
  ] as const) {
    if (!photo) continue;
    try {
      urls[key] = await uploadCover(photo);
    } catch {
      failed = true;
    }
  }
  return { urls, failed };
}
