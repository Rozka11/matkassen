import { expect, test } from '@playwright/test';

import { bestall, kvittorad } from './hjalp';

// De tre flöden som ligger på e2e, och skälen, står i docs/teststrategi.md.
// Uträkningar testas på enhetsnivå och felkoder genom API:et i tests/integration.

test('TF-E.1 en kund kan beställa en kasse och får ett kvitto', async ({ page }) => {
  await bestall(page);
  await expect(page.getByRole('heading', { name: 'Tack för din beställning' })).toBeVisible();
  await expect(kvittorad(page, 'status')).toHaveText('Betald');
});

test('TF-E.2 en beställning går att avboka', async ({ page }) => {
  await bestall(page);
  await page.getByRole('button', { name: 'Avboka' }).click();
  await expect(kvittorad(page, 'status')).toHaveText('Avbokad');
});

test('TF-E.3 en felaktig e-postadress ger ett felmeddelande', async ({ page }) => {
  await bestall(page, { epost: 'anna.example.com' });
  await expect(page.getByRole('alert')).toHaveText('E-postadressen ser inte ut att stämma.');
});
