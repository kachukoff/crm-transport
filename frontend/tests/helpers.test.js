import { describe, expect, it } from 'vitest';

import {
  formatCurrency,
  formatDate,
  formatNumber,
} from '../src/lib/format.js';

describe('format helpers', () => {
  it('formats rubles', () => {
    expect(formatCurrency(37430, 'ru')).toMatch(/37/);
  });

  it('returns dash for empty values', () => {
    expect(formatCurrency(null)).toBe('—');
    expect(formatNumber(null)).toBe('—');
  });

  it('formats date', () => {
    expect(formatDate('2026-12-09T12:00:00', 'ru')).toContain('09.12.2026');
  });
});