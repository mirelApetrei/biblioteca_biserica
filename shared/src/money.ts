// Prices in lei or euro. Amounts in different currencies are never added together.
import { CURRENCIES, type Currency, type Money } from './types';

/** Short name shown next to an amount. */
export const CURRENCY_LABELS: Record<Currency, string> = { RON: 'lei', EUR: '€' };

/** Books and sales saved before there was a choice of currency have none: they are in lei. */
export const currencyOf = (item: { currency?: Currency | undefined }): Currency =>
  item.currency ?? 'RON';

const formatter = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 35, 'EUR' -> "35,00 €" */
export function formatMoney(amount: number, currency: Currency): string {
  return `${formatter.format(amount)} ${CURRENCY_LABELS[currency]}`;
}

/** Adds up amounts, separately for each currency. */
export function sumMoney(items: readonly { amount: number; currency: Currency }[]): Money {
  const total: Money = {};
  for (const { amount, currency } of items) total[currency] = (total[currency] ?? 0) + amount;
  return total;
}

/** { RON: 35, EUR: 10 } -> "35,00 lei + 10,00 €". Nothing at all -> "0". */
export function formatTotal(total: Money): string {
  const parts = CURRENCIES.flatMap((c) => {
    const amount = total[c];
    return amount === undefined ? [] : [formatMoney(amount, c)];
  });
  return parts.join(' + ') || '0';
}
