// Sales made by librarians wait for the admin: grouping them per person and day for review.
import { sumMoney } from './money';
import type { Currency, Money, Movement, Payment, SaleStatus } from './types';

/** Days are counted in the bookshop's time zone. */
export const SHOP_TIME_ZONE = 'Europe/Berlin';

/** "2026-12-14" for the calendar day of `iso` in the shop's time zone. */
export function shopDay(iso: string | number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE }).format(new Date(iso));
}

/** Hour 0-23 of `time` in the shop's time zone. */
export function shopHour(time: number): number {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOP_TIME_ZONE,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(time));
  return Number(hour);
}

/** Sales saved before confirmation existed have no status: they count as confirmed. */
export const saleStatus = (m: Pick<Movement, 'status'>): SaleStatus => m.status ?? 'Confirmed';

export interface SaleLine {
  id: string;
  bookId: string;
  title: string;
  quantity: number;
  amount: number;
  currency: Currency;
  payment: Payment | null;
}

export interface SaleGroup {
  staffName: string;
  day: string;
  copies: number;
  total: Money;
  lines: SaleLine[];
}

/** One group per person and day, newest day first. */
export function groupSales(
  sales: readonly Movement[],
  titleOf: (bookId: string) => string,
): SaleGroup[] {
  const groups = new Map<string, SaleGroup>();
  for (const m of sales) {
    const day = shopDay(m.occurredAt);
    const key = `${day}|${m.staffName}`;
    const group = groups.get(key) ?? {
      staffName: m.staffName,
      day,
      copies: 0,
      total: {},
      lines: [],
    };
    group.lines.push({
      id: m.id,
      bookId: m.bookId,
      title: m.bookTitle ?? titleOf(m.bookId),
      quantity: m.quantity,
      amount: m.quantity * m.unitPrice,
      currency: m.currency ?? 'RON',
      payment: m.payment,
    });
    group.copies += m.quantity;
    group.total = sumMoney(group.lines);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.day.localeCompare(a.day) || a.staffName.localeCompare(b.staffName, 'ro'),
  );
}
