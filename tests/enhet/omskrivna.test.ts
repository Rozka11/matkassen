import { describe, expect, test } from 'vitest';

import type { Aviserare } from '../../src/avisering';
import type { Betaltjanst } from '../../src/betalning';
import { Bestallningar } from '../../src/bestallningar';
import { Kundregister } from '../../src/kunder';
import { delsumma, hittaKasse, summera } from '../../src/pris';

// Arbete 4, del 1: omskrivningar av tre tester som inte kunde bli röda.
// De gamla testerna står kvar i pris.test.ts och bestallningar.test.ts tills en
// människa tar bort dem: agenten ändrar inte tester som finns.
// Beviset för varje omskrivning (vilken rad som bröts och att testet blev rött)
// står i docs/teststrategi.md under Arbete 4.

const vego = hittaKasse('vego');

describe('omskrivna tester som kan bli röda', () => {
  // Ersätter "noll kassar går inte att beställa": kontrollen låg i catch,
  // så testet var grönt också när inget fel kastades.
  test('noll kassar går inte att beställa', () => {
    expect(() => delsumma(vego, 0)).toThrow('OGILTIGT_ANTAL');
  });

  // Ersätter "en beställning går att summera": toBeDefined() gäller för vilket
  // kvitto som helst. Beloppen är räknade för hand ur US-2.
  test('en vegokasse summeras till 608 kr, varav 65,14 kr moms', () => {
    expect(summera(vego, 1, 0)).toEqual({
      delsummaOre: 54900,
      rabattOre: 0,
      fraktOre: 5900,
      attBetalaOre: 60800,
      momsOre: 6514,
    });
  });

  // Ersätter "kunden debiteras när beställningen läggs": det testet anropade
  // bara sin egen låtsasbetaltjänst och körde aldrig koden i src/.
  test('kunden debiteras beloppet att betala när beställningen läggs', async () => {
    const debiteringar: { kundId: string; beloppOre: number }[] = [];
    const betaltjanst: Betaltjanst = {
      debitera: async (kundId, beloppOre) => {
        debiteringar.push({ kundId, beloppOre });
        return { referens: 'bet-1' };
      },
      aterbetala: async () => {},
    };
    const aviserare: Aviserare = { skicka: async () => {} };
    const register = new Kundregister();
    const kund = register.registrera({
      namn: 'Anna Svensson',
      epost: 'anna@example.com',
      postnummer: '11455',
    });

    await new Bestallningar(register, betaltjanst, aviserare).lagg(
      { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
      new Date('2026-11-04T10:00:00Z'),
    );

    expect(debiteringar).toEqual([{ kundId: kund.id, beloppOre: 60800 }]);
  });
});
