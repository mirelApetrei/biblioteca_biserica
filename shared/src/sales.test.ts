// Tests for grouping sales per person and day.
import { describe, expect, it } from 'vitest';
import { groupSales, saleStatus, shopDay, shopHour } from './sales';
import type { Movement } from './types';

const sale = (
  id: string,
  staffName: string,
  occurredAt: string,
  extra: Partial<Movement> = {},
): Movement => ({
  id,
  bookId: 'recA',
  type: 'Sale',
  quantity: 1,
  unitPrice: 10,
  currency: 'EUR',
  payment: 'Numerar',
  occurredAt,
  staffName,
  clientRequestId: id,
  note: '',
  ...extra,
});

describe('sales', () => {
  it('uses the shop time zone for days and hours', () => {
    expect(shopDay('2026-12-13T23:30:00.000Z')).toBe('2026-12-14');
    expect(shopHour(Date.parse('2026-12-15T07:00:00.000Z'))).toBe(8);
    expect(shopHour(Date.parse('2027-07-15T06:00:00.000Z'))).toBe(8);
  });

  it('groups per person and day with totals per currency', () => {
    const groups = groupSales(
      [
        sale('1', 'Ana', '2026-12-13T10:00:00.000Z'),
        sale('2', 'Ana', '2026-12-13T11:00:00.000Z', {
          quantity: 2,
          currency: 'RON',
          unitPrice: 35,
        }),
        sale('3', 'Dan', '2026-12-13T12:00:00.000Z'),
        sale('4', 'Ana', '2026-12-14T12:00:00.000Z'),
      ],
      () => 'Biblia',
    );
    expect(groups.map((g) => `${g.day} ${g.staffName}`)).toEqual([
      '2026-12-14 Ana',
      '2026-12-13 Ana',
      '2026-12-13 Dan',
    ]);
    expect(groups[1]).toMatchObject({ copies: 3, total: { EUR: 10, RON: 70 } });
  });

  it('treats older sales without a status as confirmed', () => {
    expect(saleStatus({})).toBe('Confirmed');
    expect(saleStatus({ status: 'Pending' })).toBe('Pending');
  });
});
