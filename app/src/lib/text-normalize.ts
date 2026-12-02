// Diacritic-insensitive text matching so "rugaciune" finds "rugăciune".

/** Lower-cases and strips accents (ă, â, î, ș, ț ...). */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
