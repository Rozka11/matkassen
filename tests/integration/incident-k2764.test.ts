import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import type { Betaltjanst, Kvitto } from '../../src/betalning';
import { startaTestserver, type Testserver } from './hjalp';

// Regressionstest för incidenten natten mot måndag 9 november 2026.
// Ur incident/order.jsonl, api.jsonl och betalning.jsonl, korrelations-id req-f83605:
//   23:11:09Z (00:11 svensk tid) POST /bestallningar, kund k-2764, snabb x 1, vecka 2026-W46
//   bryttid_kontroll "bryttid":"2026-11-09T00:00:00.000Z", "resultat":"fore_bryttid"
//   debitering_klar 45900 öre, svar 201 b-7460, bekräftelse "levereras tisdag vecka 46"
// Plocklistan för vecka 46 skapades 23:00:00Z (måndag 00:00 svensk tid) utan b-7460.
// Kravet (US-1, kriterium 3): bryttiden är söndag 23.59 veckan före leveransveckan,
// i svensk tid. Kl. 00:11 svensk tid har den passerat.

const NATTEN_K2764 = new Date('2026-11-08T23:11:09Z');
// Söndag 8/11 23:59:59 svensk tid: sista sekunden då vecka 46 går att beställa.
const PRECIS_FORE = new Date('2026-11-08T22:59:59Z');

/** Betaltjänst som räknar debiteringar, så att testet ser om kunden fick betala. */
class RaknandeBetaltjanst implements Betaltjanst {
  debiteringar = 0;
  async debitera(): Promise<Kvitto> {
    this.debiteringar++;
    return { referens: `bet-test-${this.debiteringar}` };
  }
  async aterbetala(): Promise<void> {}
}

describe('incident 9/11: beställning till vecka 46 efter plocklistan (k-2764)', () => {
  let server: Testserver;
  let nu = NATTEN_K2764;
  const betaltjanst = new RaknandeBetaltjanst();
  let lopnummer = 0;

  beforeAll(async () => {
    server = await startaTestserver({ klocka: () => nu, betaltjanst });
  });

  beforeEach(() => {
    betaltjanst.debiteringar = 0;
  });

  afterAll(async () => {
    await server.stang();
  });

  async function bestallSomK2764() {
    const { svar: kund } = await server.anropa('POST', '/kunder', {
      namn: 'Kim Berg',
      epost: `k2764-${++lopnummer}@example.com`,
      postnummer: '11455',
    });
    return server.anropa('POST', '/bestallningar', {
      kundId: kund.id,
      kasse: 'snabb',
      antal: 1,
      vecka: '2026-W46',
    });
  }

  test('00:11 svensk tid avvisas med 409 BRYTTID_PASSERAD och kunden debiteras inte', async () => {
    nu = NATTEN_K2764;
    const { status, svar } = await bestallSomK2764();
    expect(svar.fel).toBe('BRYTTID_PASSERAD');
    expect(status).toBe(409);
    expect(betaltjanst.debiteringar).toBe(0);
  });

  test('kontroll: söndag 23:59:59 svensk tid godkänns och debiteras 400 kr', async () => {
    nu = PRECIS_FORE;
    const { status, svar } = await bestallSomK2764();
    expect(status).toBe(201);
    expect(svar.attBetalaOre).toBe(45900);
    expect(betaltjanst.debiteringar).toBe(1);
  });
});
