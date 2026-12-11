import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { startaTestserver, type Testserver } from './hjalp';

// POST /kunder enligt openapi.yaml: ett test per svar i kontraktet (R11).
// Kontraktet är oraklet. Varje test skapar sin egen kund med en egen e-postadress.

let lopnummer = 0;
const giltig = () => ({
  namn: 'Anna Svensson',
  epost: `kund-${++lopnummer}@example.com`,
  postnummer: '11455',
});

describe('POST /kunder enligt kontraktet', () => {
  let server: Testserver;

  beforeAll(async () => {
    server = await startaTestserver();
  });

  afterAll(async () => {
    await server.stang();
  });

  test('TF-K.1 201 och ett kundnummer för giltiga uppgifter', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', giltig());
    expect(status).toBe(201);
    expect(svar.id).toMatch(/^k-\d+$/);
  });

  test('TF-K.2 400 NAMN_SAKNAS när namnet är tomt', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', { ...giltig(), namn: '' });
    expect(svar.fel).toBe('NAMN_SAKNAS');
    expect(status).toBe(400);
  });

  test('TF-K.3 400 OGILTIG_EPOST när e-postadressen saknar @', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig(),
      epost: 'anna.example.com',
    });
    expect(svar.fel).toBe('OGILTIG_EPOST');
    expect(status).toBe(400);
  });

  test('TF-K.4 400 OGILTIGT_POSTNUMMER när postnumret har fyra siffror', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig(),
      postnummer: '1145',
    });
    expect(svar.fel).toBe('OGILTIGT_POSTNUMMER');
    expect(status).toBe(400);
  });

  test('TF-K.5 400 UTANFOR_LEVERANSOMRADE för postnummer 20000', async () => {
    const { status, svar } = await server.anropa('POST', '/kunder', {
      ...giltig(),
      postnummer: '20000',
    });
    expect(svar.fel).toBe('UTANFOR_LEVERANSOMRADE');
    expect(status).toBe(400);
  });

  test('TF-K.6 409 EPOST_FINNS när e-postadressen redan hör till en kund', async () => {
    const kund = giltig();
    await server.anropa('POST', '/kunder', kund);
    const { status, svar } = await server.anropa('POST', '/kunder', kund);
    expect(svar.fel).toBe('EPOST_FINNS');
    expect(status).toBe(409);
  });
});
