// Remembers the last chosen currency on this device, as the start value for the next new book.
import { CURRENCIES, type Currency } from '@librarie/shared';

const KEY = 'librarie.currency';

export function lastCurrency(): Currency {
  const saved = localStorage.getItem(KEY) as Currency | null;
  return saved && CURRENCIES.includes(saved) ? saved : 'EUR';
}

export function rememberCurrency(currency: Currency): void {
  localStorage.setItem(KEY, currency);
}
