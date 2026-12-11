import { describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { KASSAR, MAX_KASSAR, delsumma, hittaKasse, rabatt, summera } from '../../src/pris';

// Tester som dödar mutanter i src/pris.ts som överlevde npm run test:mutation.

function felkod(fn: () => unknown): { kod: string; status: number } {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(Fel);
    const fel = e as Fel;
    return { kod: fel.kod, status: fel.status };
  }
  throw new Error('Inget fel kastades');
}

const vego = hittaKasse('vego');

describe('kassarna', () => {
  test('kassarna har de namn som visas för kunden', () => {
    expect(KASSAR.map((k) => [k.id, k.namn])).toEqual([
      ['snabb', 'Snabbkassen'],
      ['vego', 'Vegokassen'],
      ['familj', 'Familjekassen'],
    ]);
  });

  test('en okänd kasse ger OKAND_KASSE med status 400', () => {
    expect(felkod(() => hittaKasse('finns-inte'))).toEqual({ kod: 'OKAND_KASSE', status: 400 });
  });
});

describe('antal kassar', () => {
  test(`${MAX_KASSAR} kassar går att beställa`, () => {
    expect(delsumma(vego, MAX_KASSAR)).toBe(54900 * MAX_KASSAR);
  });

  test(`${MAX_KASSAR + 1} kassar ger OGILTIGT_ANTAL`, () => {
    expect(felkod(() => delsumma(vego, MAX_KASSAR + 1))).toEqual({
      kod: 'OGILTIGT_ANTAL',
      status: 400,
    });
  });
});

describe('rabattens procentsats', () => {
  test('0 och 100 procent är tillåtna gränsvärden', () => {
    expect(rabatt(54900, 0)).toBe(0);
    expect(rabatt(54900, 100)).toBe(54900);
  });

  test('negativ procentsats ger OGILTIG_RABATT med status 400', () => {
    expect(felkod(() => rabatt(54900, -1))).toEqual({ kod: 'OGILTIG_RABATT', status: 400 });
  });

  test('procentsats över 100 ger OGILTIG_RABATT med status 400', () => {
    expect(felkod(() => rabatt(54900, 101))).toEqual({ kod: 'OGILTIG_RABATT', status: 400 });
  });
});

describe('frakten räknas på summan efter rabatt (US-2:2, US-2:5)', () => {
  test('två familjekassar med 50 % rabatt hamnar under 800 kr och får frakt', () => {
    const familj = hittaKasse('familj');
    // 1 398 kr före rabatt, 699 kr efter. Frakt ska räknas på 699 kr.
    expect(summera(familj, 2, 50)).toMatchObject({
      delsummaOre: 139800,
      rabattOre: 69900,
      fraktOre: 5900,
      attBetalaOre: 75800,
    });
  });
});
