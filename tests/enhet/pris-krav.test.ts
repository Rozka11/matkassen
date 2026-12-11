import { describe, expect, test } from 'vitest';

import { frakt, hittaKasse, summera } from '../../src/pris';

// R1 och R3 i docs/teststrategi.md.
// Förväntade värden är räknade för hand ur krav/user-stories.md, US-2.
// Moms: beloppet att betala gånger 12 delat med 112, avrundat till närmaste öre.

describe('R1 momsen på kvittot (US-2:6)', () => {
  test('TF-1.1 en snabbkasse: att betala 459,00 kr, moms 49,18 kr', () => {
    const kvitto = summera(hittaKasse('snabb'), 1, 0);
    expect(kvitto.attBetalaOre).toBe(45900);
    expect(kvitto.momsOre).toBe(4918);
  });

  test('TF-1.2 en vegokasse: att betala 608,00 kr, moms 65,14 kr', () => {
    const kvitto = summera(hittaKasse('vego'), 1, 0);
    expect(kvitto.attBetalaOre).toBe(60800);
    expect(kvitto.momsOre).toBe(6514);
  });

  test('TF-1.3 en vegokasse med 20 % rabatt: att betala 498,20 kr, moms 53,38 kr', () => {
    const kvitto = summera(hittaKasse('vego'), 1, 20);
    expect(kvitto.rabattOre).toBe(10980);
    expect(kvitto.attBetalaOre).toBe(49820);
    expect(kvitto.momsOre).toBe(5338);
  });

  test('TF-1.4 tre familjekassar: att betala 2 097,00 kr, moms 224,68 kr', () => {
    const kvitto = summera(hittaKasse('familj'), 3, 0);
    expect(kvitto.attBetalaOre).toBe(209700);
    expect(kvitto.momsOre).toBe(22468);
  });
});

describe('R3 fri frakt från 800 kr (US-2:5)', () => {
  test('TF-3.1 799,99 kr ger frakt 59 kr', () => {
    expect(frakt(79999)).toBe(5900);
  });

  test('TF-3.2 800,00 kr ger fri frakt', () => {
    expect(frakt(80000)).toBe(0);
  });

  test('TF-3.3 800,01 kr ger fri frakt', () => {
    expect(frakt(80001)).toBe(0);
  });

  test('TF-3.4 två snabbkassar: att betala 800,00 kr, moms 85,71 kr', () => {
    const kvitto = summera(hittaKasse('snabb'), 2, 0);
    expect(kvitto.fraktOre).toBe(0);
    expect(kvitto.attBetalaOre).toBe(80000);
    expect(kvitto.momsOre).toBe(8571);
  });
});
