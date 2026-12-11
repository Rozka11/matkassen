import { fakerSV as faker } from '@faker-js/faker';

// Syntetisk testdata för Matkassen: kunder och beställningar ur regler och slump.
// Samma seed ger samma data. Inga uppgifter hämtas från riktiga kunder.

const ALLERGIER = ['laktos', 'gluten', 'nötter', 'ägg', 'fisk', 'skaldjur'];

function vanligKund(nummer: number) {
  return {
    namn: `${faker.person.firstName()} ${faker.person.lastName()}`,
    epost: `kund${nummer}@example.com`,
    postnummer: `${faker.number.int({ min: 10, max: 19 })}${faker.string.numeric(3)}`,
    // Fördelning: ungefär 15 procent av kunderna anger en allergi.
    allergier: faker.datatype.boolean(0.15) ? [faker.helpers.arrayElement(ALLERGIER)] : [],
    kantfall: '',
  };
}

export type Testkund = ReturnType<typeof vanligKund>;

// Kantfallen kommer ur verksamhetens lista över domänrisker.
const KANTFALL: Array<(kund: Testkund) => Testkund> = [
  (k) => ({
    ...k,
    postnummer: `${k.postnummer.slice(0, 3)} ${k.postnummer.slice(3)}`,
    kantfall: 'postnummer med mellanslag',
  }),
  (k) => ({ ...k, namn: faker.person.firstName(), kantfall: 'ett enda namn' }),
  (k) => ({
    ...k,
    namn: `${faker.person.firstName()}-${faker.person.firstName()} von ${faker.person.lastName()}`,
    kantfall: 'dubbelnamn',
  }),
  (k) => ({ ...k, epost: k.epost.toUpperCase(), kantfall: 'e-post med stora bokstäver' }),
  (k) => ({ ...k, allergier: [...ALLERGIER], kantfall: 'alla allergier' }),
  (k) => ({ ...k, postnummer: '10000', kantfall: 'lägsta postnumret i området' }),
  (k) => ({ ...k, postnummer: '19999', kantfall: 'högsta postnumret i området' }),
];

export function generera(antal: number, seed: number) {
  faker.seed(seed);
  const kunder = Array.from({ length: antal }, (_, plats) => {
    const nummer = plats + 1;
    const kund = vanligKund(nummer);
    // Var tolfte kund blir ett kantfall. Det ger drygt 8 procent.
    if (nummer % 12 !== 0) return kund;
    return KANTFALL[(nummer / 12 - 1) % KANTFALL.length](kund);
  });

  // Relation: varje beställning pekar på en kund som finns.
  // Fördelning: hälften av beställningarna är snabbkassar, och två kassar är nästan lika vanligt som en.
  const bestallningar = Array.from({ length: antal * 2 }, () => ({
    kund: faker.number.int({ min: 0, max: antal - 1 }),
    kasse: faker.helpers.weightedArrayElement([
      { weight: 5, value: 'snabb' },
      { weight: 3, value: 'vego' },
      { weight: 2, value: 'familj' },
    ]),
    antal: faker.helpers.weightedArrayElement([
      { weight: 5, value: 1 },
      { weight: 4, value: 2 },
      { weight: 1, value: 3 },
    ]),
  }));

  return { seed, kunder, bestallningar };
}
