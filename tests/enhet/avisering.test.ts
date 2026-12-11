import { expect, test } from 'vitest';

import type { Avisering, Aviserare } from '../../src/avisering';
import { Bestallningar } from '../../src/bestallningar';
import type { Betaltjanst } from '../../src/betalning';
import { Kundregister } from '../../src/kunder';

// Rättad version av tests/instabila/avisering.test.ts (arbete 4, del 3).
// Orsak: testet väntade 120 ms på ett meddelande som tar 60 till 140 ms att skicka.
// Nu sparar en testdubblett meddelandet direkt, så inget i testet tar olika lång tid.

test('kunden får ett meddelande när beställningen är lagd', async () => {
  const kunder = new Kundregister();
  const kund = kunder.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  const skickade: Avisering[] = [];
  const aviserare: Aviserare = {
    skicka: async (kundId, text) => {
      skickade.push({ kundId, text });
    },
  };
  const betaltjanst: Betaltjanst = {
    debitera: async () => ({ referens: 'bet-1' }),
    aterbetala: async () => {},
  };

  await new Bestallningar(kunder, betaltjanst, aviserare).lagg(
    { kundId: kund.id, kasse: 'vego', antal: 1, vecka: '2026-W46' },
    new Date('2026-11-04T10:00:00Z'),
  );

  expect(skickade).toHaveLength(1);
  expect(skickade[0].kundId).toBe(kund.id);
  expect(skickade[0].text).toContain('Vegokassen');
});
