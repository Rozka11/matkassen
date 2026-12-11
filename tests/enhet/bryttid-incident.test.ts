import { describe, expect, test } from 'vitest';

import { arForeBryttid } from '../../src/leverans';

// Regressionstest för incidenten natten mot måndag 9 november 2026.
// Plocklistan för vecka 46 skapades 23:00:00Z, måndag 00:00 svensk tid
// (incident/order.jsonl rad 121–122: 44 beställningar, sista b-7457).
// Kravet (US-1, kriterium 3): bryttiden är söndag 23.59 veckan före, i svensk tid.
// Tidpunkterna nedan är bryttidskontrollerna ur incident/order.jsonl.

const SISTA_PA_PLOCKLISTAN = { rad: 119, ts: '2026-11-08T22:59:10.006Z', kund: 'k-2499', id: 'b-7457' };

const DE_SJU_DRABBADE = [
  { rad: 125, ts: '2026-11-08T23:03:41.007Z', kund: 'k-2118', id: 'b-7458' },
  { rad: 131, ts: '2026-11-08T23:11:09.006Z', kund: 'k-2764', id: 'b-7460' },
  { rad: 136, ts: '2026-11-08T23:19:52.004Z', kund: 'k-2033', id: 'b-7462' },
  { rad: 140, ts: '2026-11-08T23:27:30.003Z', kund: 'k-2907', id: 'b-7463' },
  { rad: 144, ts: '2026-11-08T23:38:14.006Z', kund: 'k-2450', id: 'b-7464' },
  { rad: 150, ts: '2026-11-08T23:46:03.004Z', kund: 'k-2281', id: 'b-7466' },
  { rad: 154, ts: '2026-11-08T23:57:48.003Z', kund: 'k-2615', id: 'b-7467' },
];

describe('incident 9/11: vecka 46 stängs när plocklistan skapas', () => {
  test.each(DE_SJU_DRABBADE)(
    '$kund ($id, order.jsonl rad $rad, $ts) är efter bryttiden',
    ({ ts }) => {
      expect(arForeBryttid(new Date(ts), '2026-W46')).toBe(false);
    },
  );

  test('k-2499 (b-7457, order.jsonl rad 119) hann före bryttiden', () => {
    expect(arForeBryttid(new Date(SISTA_PA_PLOCKLISTAN.ts), '2026-W46')).toBe(true);
  });
});
