// Where cover images live: R2 (default) or KV (fallback if R2 needs a payment method).
import type { Env } from '../env';

export interface StoredImage {
  body: ArrayBuffer | ReadableStream;
  contentType: string;
}

export interface ImageStore {
  put(key: string, bytes: ArrayBuffer): Promise<void>;
  get(key: string): Promise<StoredImage | null>;
  remove(key: string): Promise<void>;
}

const JPEG = 'image/jpeg';

function r2Store(bucket: R2Bucket): ImageStore {
  return {
    async put(key, bytes) {
      await bucket.put(`covers/${key}`, bytes, { httpMetadata: { contentType: JPEG } });
    },
    async get(key) {
      const object = await bucket.get(`covers/${key}`);
      return object ? { body: object.body, contentType: JPEG } : null;
    },
    async remove(key) {
      await bucket.delete(`covers/${key}`);
    },
  };
}

function kvStore(kv: KVNamespace): ImageStore {
  return {
    async put(key, bytes) {
      await kv.put(`img:${key}`, bytes);
    },
    async get(key) {
      const body = await kv.get(`img:${key}`, 'arrayBuffer');
      return body ? { body, contentType: JPEG } : null;
    },
    async remove(key) {
      await kv.delete(`img:${key}`);
    },
  };
}

/** Picks the store from IMAGE_STORE ("r2" or "kv"). */
export function createImageStore(env: Env): ImageStore {
  return env.IMAGE_STORE === 'kv' || !env.IMAGES ? kvStore(env.KV) : r2Store(env.IMAGES);
}
