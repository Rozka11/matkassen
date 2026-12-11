import { describe, expect, test } from 'vitest';

import { Kundregister } from '../../src/kunder';

// Rättad version av tests/instabila/kundregister.test.ts (arbete 4, del 3).
// Orsak: de tre testerna delade standardregister, och test två och tre byggde på
// kunden som test ett skapade. I slumpad ordning blev de röda.
// Nu skapar varje test sitt eget register och sin egen kund.

function registerMedAnna() {
  const register = new Kundregister();
  const kund = register.registrera({
    namn: 'Anna Svensson',
    epost: 'anna@example.com',
    postnummer: '11455',
  });
  return { register, kund };
}

describe('kundregistret', () => {
  test('en ny kund registreras', () => {
    const { kund } = registerMedAnna();
    expect(kund.namn).toBe('Anna Svensson');
  });

  test('kunden går att hitta via sin e-postadress', () => {
    const { register } = registerMedAnna();
    expect(register.hittaViaEpost('anna@example.com')?.namn).toBe('Anna Svensson');
  });

  test('registret innehåller en kund', () => {
    const { register } = registerMedAnna();
    expect(register.antal()).toBe(1);
  });
});
