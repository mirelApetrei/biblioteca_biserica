// Tests for spotting a book that is already in the catalog.
import { findDuplicates, normalizeTitle } from '@librarie/shared';
import { describe, expect, it } from 'vitest';
import { makeBook } from '../../services/fixtures';
import { stockChange } from './duplicates';

const bible = makeBook({ id: 'recBIBLE00000000A', title: 'Biblia – Cornilescu', isbn: '' });
const book = makeBook({ id: 'recBOOK000000000B', title: 'Calea', isbn: '9780306406157' });

describe('duplicates', () => {
  it('ignores case, accents and punctuation in titles', () => {
    expect(normalizeTitle('  Biblia – CORNILESCU! ')).toBe('biblia cornilescu');
    expect(normalizeTitle('Rugăciune')).toBe(normalizeTitle('rugaciune'));
  });

  it('matches the same ISBN or the same title', () => {
    expect(findDuplicates([bible, book], { isbn: '9780306406157', title: 'Alt titlu' })).toEqual([
      book,
    ]);
    expect(findDuplicates([bible, book], { isbn: '', title: 'biblia cornilescu' })).toEqual([
      bible,
    ]);
    expect(findDuplicates([bible, book], { isbn: '', title: 'Altă carte' })).toEqual([]);
  });

  it('turns a count into a restock or a correction', () => {
    expect(stockChange(3)).toEqual({ type: 'Restock', quantity: 3 });
    expect(stockChange(-2)).toEqual({ type: 'Adjustment', quantity: -2 });
    expect(stockChange(0)).toBeNull();
  });
});
