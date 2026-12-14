// Tests for amounts in two currencies.
import { describe, expect, it } from 'vitest';
import { currencyOf, formatMoney, formatTotal, sumMoney } from './money';

describe('money', () => {
  it('formats each currency', () => {
    expect(formatMoney(35, 'RON')).toBe('35,00 lei');
    expect(formatMoney(9.5, 'EUR')).toBe('9,50 €');
  });

  it('keeps the currencies apart in totals', () => {
    const total = sumMoney([
      { amount: 10, currency: 'EUR' },
      { amount: 35, currency: 'RON' },
      { amount: 2.5, currency: 'EUR' },
    ]);
    expect(total).toEqual({ RON: 35, EUR: 12.5 });
    expect(formatTotal(total)).toBe('35,00 lei + 12,50 €');
    expect(formatTotal({})).toBe('0');
  });

  it('treats older data without a currency as lei', () => {
    expect(currencyOf({})).toBe('RON');
    expect(currencyOf({ currency: 'EUR' })).toBe('EUR');
  });
});
