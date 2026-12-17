// How long a librarian may add books: the choices and how the end is shown.

export const PERIODS = ['today', 'week', 'always'] as const;
export type Period = (typeof PERIODS)[number];

/** Far enough to mean "until I close it". */
const ALWAYS = '2999-12-31T00:00:00.000Z';

/** The last moment of the period: end of today, end of the 7th day from now, or never. */
export function periodEnd(period: Period, now = new Date()): string {
  if (period === 'always') return ALWAYS;
  const end = new Date(now);
  end.setDate(end.getDate() + (period === 'week' ? 7 : 0));
  end.setHours(23, 59, 59, 0);
  return end.toISOString();
}

export const isUnlimited = (until: string) => until >= ALWAYS;

/** "azi, ora 23:59" is clearer than a date when it ends today. */
export function formatUntil(until: string, now = new Date()): string {
  const end = new Date(until);
  const time = end.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
  const day =
    end.toDateString() === now.toDateString()
      ? 'azi'
      : end.toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  return `${day}, ora ${time}`;
}
