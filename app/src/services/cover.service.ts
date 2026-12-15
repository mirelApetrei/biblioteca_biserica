// Book photos: shrink on the phone (1200 px + 320 px thumbnail), then upload both.
import type { BookFields } from '@librarie/shared';
import { uploadImage } from '../api/images.api';
import { resizeToJpeg } from '../lib/image-resize';

/** The four photo places of a book. */
export type PhotoKey = 'coverFrontUrl' | 'coverBackUrl' | 'inside1Url' | 'inside2Url';
export type PhotoFiles = Record<PhotoKey, File | null>;

export const noPhotos = (): PhotoFiles => ({
  coverFrontUrl: null,
  coverBackUrl: null,
  inside1Url: null,
  inside2Url: null,
});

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

/** Uploads the chosen photos. A failed upload is reported, not thrown. */
export async function uploadCovers(files: PhotoFiles) {
  const urls: Partial<Pick<BookFields, PhotoKey>> = {};
  let failed = false;
  for (const [key, photo] of Object.entries(files) as [PhotoKey, File | null][]) {
    if (!photo) continue;
    try {
      urls[key] = await uploadCover(photo);
    } catch {
      failed = true;
    }
  }
  return { urls, failed };
}
