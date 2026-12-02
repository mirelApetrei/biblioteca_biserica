// Staff list from the STAFF secret and PIN checking against it.
import type { Role } from '@librarie/shared';
import { PBKDF2_ITERATIONS, verifyPin } from '../lib/pbkdf2';

export interface StaffEntry {
  name: string;
  role: Role;
  salt: string;
  pinHash: string;
  iterations?: number;
}

/** Parses the STAFF secret; returns [] if it is missing or malformed. */
export function parseStaff(raw: string): StaffEntry[] {
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? (list as StaffEntry[]) : [];
  } catch {
    return [];
  }
}

/** Returns the matching staff entry when name and PIN are correct, else null. */
export async function authenticate(raw: string, name: string, pin: string) {
  const entry = parseStaff(raw).find((s) => s.name.toLowerCase() === name.toLowerCase());
  if (!entry) return null;
  const ok = await verifyPin(pin, entry.salt, entry.pinHash, entry.iterations ?? PBKDF2_ITERATIONS);
  return ok ? entry : null;
}
