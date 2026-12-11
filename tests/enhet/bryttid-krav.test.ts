import { describe, expect, test } from 'vitest';

import { arForeBryttid } from '../../src/leverans';

// R2 i docs/teststrategi.md (US-1:3 och verksamhetens punkt 1).
// Bryttiden är söndag 23.59 veckan före leveransveckan, i svensk tid sommar som vinter.
// Måndag 00.00.00 svensk tid är för sent, eftersom plocklistan skapas då.
// Tidpunkterna skrivs i UTC: vintertid är UTC+1, sommartid UTC+2.

describe('R2 bryttiden i svensk tid', () => {
  test('TF-2.1 vintertid: söndag 8/11 23:59:59 går att beställa till vecka 46', () => {
    expect(arForeBryttid(new Date('2026-11-08T22:59:59Z'), '2026-W46')).toBe(true);
  });

  test('TF-2.2 vintertid: måndag 9/11 00:00:00 är för sent för vecka 46', () => {
    expect(arForeBryttid(new Date('2026-11-08T23:00:00Z'), '2026-W46')).toBe(false);
  });

  test('TF-2.3 sommartid: söndag 28/6 23:59:59 går att beställa till vecka 27', () => {
    expect(arForeBryttid(new Date('2026-06-28T21:59:59Z'), '2026-W27')).toBe(true);
  });

  test('TF-2.4 sommartid: måndag 29/6 00:00:00 är för sent för vecka 27', () => {
    expect(arForeBryttid(new Date('2026-06-28T22:00:00Z'), '2026-W27')).toBe(false);
  });
});
