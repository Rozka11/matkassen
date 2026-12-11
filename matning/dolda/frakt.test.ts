import { expect, test } from 'vitest';

import { hittaKasse, summera } from '../../src/pris';

// Dolt test för uppgiften frakt i matning/uppgifter.json. Agenten ser det aldrig:
// matning/ tas bort ur arbetskopian före körningen.
// US-2 kriterium 5: summa efter rabatt 800 kr eller mer ger frakt 0 kr, annars 59 kr.
// US-2 kriterium 2: rabatten räknas före frakt.
// Testet går mot kvittots belopp, inte mot en hjälpfunktion som agenten kan ha bytt namn på.

test('två snabbkassar för exakt 800,00 kr ger fri frakt', () => {
  const kvitto = summera(hittaKasse('snabb'), 2, 0);
  expect(kvitto.fraktOre).toBe(0);
  expect(kvitto.attBetalaOre).toBe(80000);
});

test('en vegokasse för 549,00 kr ger 59 kr i frakt', () => {
  const kvitto = summera(hittaKasse('vego'), 1, 0);
  expect(kvitto.fraktOre).toBe(5900);
  expect(kvitto.attBetalaOre).toBe(60800);
});

test('två familjekassar med 50 % rabatt (699,00 kr efter rabatt) ger 59 kr i frakt', () => {
  const kvitto = summera(hittaKasse('familj'), 2, 50);
  expect(kvitto.fraktOre).toBe(5900);
  expect(kvitto.attBetalaOre).toBe(75800);
});
