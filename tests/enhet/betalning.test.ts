import { describe, expect, test } from 'vitest';

import type { Aviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import type { Betaltjanst } from '../../src/betalning';
import { Fel } from '../../src/fel';
import { Kundregister } from '../../src/kunder';

// Rättad version av tests/instabila/betalning.test.ts (arbete 4, del 3).
// Orsak: testet använde den simulerade betaltjänsten, som inte svarar i 15 procent
// av anropen. Nu bestämmer testet själv om tjänsten svarar: ett test för varje utfall.

const aviserare: Aviserare = { skicka: async () => {} };
const onsdag = new Date('2026-11-04T10:00:00Z');

function uppsattning(betaltjanst: Betaltjanst) {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Bo Lind',
    epost: 'bo@example.com',
    postnummer: '12630',
  });
  return { kund, bestallningar: new Bestallningar(kunder, betaltjanst, aviserare) };
}

describe('betalning', () => {
  test('en beställning blir betald och får betaltjänstens referens', async () => {
    const { kund, bestallningar } = uppsattning({
      debitera: async () => ({ referens: 'bet-42' }),
      aterbetala: async () => {},
    });

    const bestallning = await bestallningar.lagg(
      { kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W46' },
      onsdag,
    );

    expect(bestallning.status).toBe('BETALD');
    expect(bestallning.betalningsreferens).toBe('bet-42');
  });

  test('ingen beställning skapas när betaltjänsten inte svarar (US-1:4)', async () => {
    const { kund, bestallningar } = uppsattning({
      debitera: async () => {
        throw new Fel('BETALTJANST_SVARAR_INTE', 502);
      },
      aterbetala: async () => {},
    });

    await expect(
      bestallningar.lagg({ kundId: kund.id, kasse: 'familj', antal: 1, vecka: '2026-W46' }, onsdag),
    ).rejects.toThrow('BETALTJANST_SVARAR_INTE');
    expect(bestallningar.forKund(kund.id)).toEqual([]);
  });
});
