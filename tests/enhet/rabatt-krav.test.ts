import { describe, expect, test } from 'vitest';

import { rabattprocent } from '../../src/rabattkoder';

// R5 i docs/teststrategi.md: beslutstabellen för rabattkoderna (US-2:2 till 4).
// Varje kolumn i tabellen är ett testfall. Tidpunkterna ligger tydligt före eller
// efter en kods sista dag, eftersom kravet inte säger vilken tidszon som gäller.

const onsdag4November = new Date('2026-11-04T10:00:00Z');

describe('R5 rabattkoder', () => {
  test('TF-5.1 fall A: en kod som inte finns ger OKAND_RABATTKOD', () => {
    expect(() => rabattprocent('GRATIS', 0, onsdag4November)).toThrow('OKAND_RABATTKOD');
  });

  test('TF-5.2 fall B: SOMMAR15 i november ger RABATTKOD_UTGANGEN', () => {
    expect(() => rabattprocent('SOMMAR15', 0, onsdag4November)).toThrow('RABATTKOD_UTGANGEN');
  });

  test('TF-5.3 fall C: VALKOMMEN20 efter en betald beställning ger RABATTKOD_BARA_FORSTA', () => {
    expect(() => rabattprocent('VALKOMMEN20', 1, onsdag4November)).toThrow('RABATTKOD_BARA_FORSTA');
  });

  test('TF-5.4 fall D: VALKOMMEN20 på första beställningen ger 20 procent', () => {
    expect(rabattprocent('VALKOMMEN20', 0, onsdag4November)).toBe(20);
  });

  test('TF-5.5 fall E: HOST10 i november ger 10 procent', () => {
    expect(rabattprocent('HOST10', 3, onsdag4November)).toBe(10);
  });

  test('TF-5.6 fall B: HOST10 den 2 januari 2027 ger RABATTKOD_UTGANGEN', () => {
    expect(() => rabattprocent('HOST10', 0, new Date('2027-01-02T10:00:00Z'))).toThrow(
      'RABATTKOD_UTGANGEN',
    );
  });
});
