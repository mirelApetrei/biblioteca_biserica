// Tests for diacritic-insensitive normalization and money parsing.
import { describe, expect, it } from 'vitest';
import { fitWithin } from './image-resize';
import { parseMoney } from './money';
import { normalizeText } from './text-normalize';

describe('lib helpers', () => {
  it('strips Romanian diacritics (both comma and cedilla forms)', () => {
    expect(normalizeText('Rugăciune ȘI Țară')).toBe('rugaciune si tara');
    expect(normalizeText('Şcoală Ţară')).toBe('scoala tara');
  });

  it('parses decimal commas and rejects empty input', () => {
    expect(parseMoney('35,50')).toBe(35.5);
    expect(parseMoney('')).toBeNaN();
  });

  it('fits images within the long edge without upscaling', () => {
    expect(fitWithin(3000, 2000, 1200)).toEqual({ width: 1200, height: 800 });
    expect(fitWithin(600, 400, 1200)).toEqual({ width: 600, height: 400 });
  });
});
