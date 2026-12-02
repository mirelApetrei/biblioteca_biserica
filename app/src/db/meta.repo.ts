// Small key/value store (catalog version, last sync time).
import { db } from './db';

/** Reads a stored value, or undefined. */
export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

/** Stores a value. */
export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
