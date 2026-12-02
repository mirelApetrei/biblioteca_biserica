// Component test: the badge shows the right Romanian label and warns on negative stock.
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import StockBadge from './StockBadge.svelte';

describe('StockBadge', () => {
  it('shows "În stoc" with the quantity', () => {
    render(StockBadge, { stock: 5, lowStockAt: 1 });
    expect(screen.getByText('În stoc: 5')).toBeTruthy();
  });

  it('shows "Epuizat" and a review warning for negative stock', () => {
    render(StockBadge, { stock: -1, lowStockAt: 1 });
    expect(screen.getByText('Epuizat: -1')).toBeTruthy();
    expect(screen.getByText('Necesită verificare')).toBeTruthy();
  });
});
