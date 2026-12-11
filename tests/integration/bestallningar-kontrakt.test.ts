import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { Fel } from '../../src/fel';
import { startaTestserver, type Testserver } from './hjalp';

// POST och DELETE /bestallningar enligt openapi.yaml: ett test per svar i kontraktet.
// Det som ligger utanför systemet byts ut: klockan står på ett datum som testet väljer,
// och i R4-testet byts betaltjänsten mot en som inte svarar. Resten körs på riktigt.

// Onsdag 4 november 2026. Vecka 46 går att beställa till fram till söndag 8/11 23.59.
const ONSDAG = new Date('2026-11-04T10:00:00Z');
// Måndag 9 november 00.00 svensk tid. Bryttiden för vecka 46 har passerat.
const MANDAG = new Date('2026-11-08T23:00:00Z');

let lopnummer = 0;

async function nyKund(server: Testserver): Promise<string> {
  const { svar } = await server.anropa('POST', '/kunder', {
    namn: 'Bo Lind',
    epost: `bestallare-${++lopnummer}@example.com`,
    postnummer: '12630',
  });
  return svar.id;
}

describe('POST och DELETE /bestallningar enligt kontraktet', () => {
  let server: Testserver;
  let nu = ONSDAG;

  beforeAll(async () => {
    server = await startaTestserver({ klocka: () => nu });
  });

  beforeEach(() => {
    nu = ONSDAG;
  });

  afterAll(async () => {
    await server.stang();
  });

  const bestall = async (andringar: Record<string, unknown> = {}) =>
    server.anropa('POST', '/bestallningar', {
      kundId: await nyKund(server),
      kasse: 'vego',
      antal: 2,
      vecka: '2026-W46',
      ...andringar,
    });

  test('TF-B.1 201 och en betald beställning', async () => {
    const { status, svar } = await bestall();
    expect(status).toBe(201);
    expect(svar.status).toBe('BETALD');
    expect(svar.attBetalaOre).toBe(109800);
  });

  test('TF-B.2 400 OKAND_KASSE för en kasse som inte finns', async () => {
    const { status, svar } = await bestall({ kasse: 'stor' });
    expect(svar.fel).toBe('OKAND_KASSE');
    expect(status).toBe(400);
  });

  test('TF-B.3 400 OGILTIGT_ANTAL för fyra kassar', async () => {
    const { status, svar } = await bestall({ antal: 4 });
    expect(svar.fel).toBe('OGILTIGT_ANTAL');
    expect(status).toBe(400);
  });

  test('TF-B.4 400 OGILTIG_VECKA för en vecka i fel format', async () => {
    const { status, svar } = await bestall({ vecka: 'vecka 46' });
    expect(svar.fel).toBe('OGILTIG_VECKA');
    expect(status).toBe(400);
  });

  test('TF-B.5 400 OKAND_RABATTKOD för en kod som inte finns', async () => {
    const { status, svar } = await bestall({ rabattkod: 'GRATIS' });
    expect(svar.fel).toBe('OKAND_RABATTKOD');
    expect(status).toBe(400);
  });

  test('TF-B.6 400 RABATTKOD_UTGANGEN för SOMMAR15 i november', async () => {
    const { status, svar } = await bestall({ rabattkod: 'SOMMAR15' });
    expect(svar.fel).toBe('RABATTKOD_UTGANGEN');
    expect(status).toBe(400);
  });

  test('TF-B.7 400 RABATTKOD_BARA_FORSTA för VALKOMMEN20 på andra beställningen', async () => {
    const kundId = await nyKund(server);
    const forsta = { kundId, kasse: 'vego', antal: 1, vecka: '2026-W46' };
    await server.anropa('POST', '/bestallningar', { ...forsta, rabattkod: 'VALKOMMEN20' });
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      ...forsta,
      rabattkod: 'VALKOMMEN20',
    });
    expect(svar.fel).toBe('RABATTKOD_BARA_FORSTA');
    expect(status).toBe(400);
  });

  test('TF-B.8 404 KUND_SAKNAS för en kund som inte finns', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: 'k-9999',
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(svar.fel).toBe('KUND_SAKNAS');
    expect(status).toBe(404);
  });

  test('TF-2.5 409 BRYTTID_PASSERAD när bryttiden har passerat', async () => {
    const kundId = await nyKund(server);
    nu = MANDAG;
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId,
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(svar.fel).toBe('BRYTTID_PASSERAD');
    expect(status).toBe(409);
  });

  test('TF-A.1 200 och status AVBOKAD när beställningen avbokas före bryttiden', async () => {
    const { svar: bestallning } = await bestall();
    const { status, svar } = await server.anropa('DELETE', `/bestallningar/${bestallning.id}`);
    expect(status).toBe(200);
    expect(svar.status).toBe('AVBOKAD');
  });

  test('TF-A.2 404 BESTALLNING_SAKNAS för en beställning som inte finns', async () => {
    const { status, svar } = await server.anropa('DELETE', '/bestallningar/b-9999');
    expect(svar.fel).toBe('BESTALLNING_SAKNAS');
    expect(status).toBe(404);
  });

  test('TF-2.6 409 BRYTTID_PASSERAD när avbokningen kommer efter bryttiden', async () => {
    const { svar: bestallning } = await bestall();
    nu = MANDAG;
    const { status, svar } = await server.anropa('DELETE', `/bestallningar/${bestallning.id}`);
    expect(svar.fel).toBe('BRYTTID_PASSERAD');
    expect(status).toBe(409);
  });
});

describe('R4 betaltjänsten svarar inte', () => {
  let server: Testserver;

  const betaltjanstSomInteSvarar = {
    debitera: async () => {
      throw new Fel('BETALTJANST_SVARAR_INTE', 502);
    },
    aterbetala: async () => {},
  };

  beforeAll(async () => {
    server = await startaTestserver({
      klocka: () => ONSDAG,
      betaltjanst: betaltjanstSomInteSvarar,
    });
  });

  afterAll(async () => {
    await server.stang();
  });

  test('TF-4.1 502 BETALTJANST_SVARAR_INTE och ingen beställning på plocklistan', async () => {
    const { status, svar } = await server.anropa('POST', '/bestallningar', {
      kundId: await nyKund(server),
      kasse: 'vego',
      antal: 1,
      vecka: '2026-W46',
    });
    expect(svar.fel).toBe('BETALTJANST_SVARAR_INTE');
    expect(status).toBe(502);

    const plocklista = await server.anropa('GET', '/plocklista?vecka=2026-W46');
    expect(plocklista.svar).toEqual([]);
  });
});
