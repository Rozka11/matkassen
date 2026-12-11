import { mkdirSync, writeFileSync } from 'node:fs';
import { generera } from './testdata';

// Skriver syntetisk testdata till testdata/data.json och en rapport om den.
// Kör: npx tsx verktyg/gen-testdata.ts --antal 200 --seed 42

/** Läser ett heltal efter --namn på kommandoraden, annars standardvärdet. */
function flagga(namn: string, standard: number): number {
  const plats = process.argv.indexOf(`--${namn}`);
  if (plats === -1) return standard;
  const varde = Number(process.argv[plats + 1]);
  if (!Number.isInteger(varde)) {
    console.error(`--${namn} ska vara ett heltal.`);
    process.exit(1);
  }
  return varde;
}

const data = generera(flagga('antal', 200), flagga('seed', 42));
mkdirSync('testdata', { recursive: true });
writeFileSync('testdata/data.json', JSON.stringify(data, null, 2));

const procent = (del: number, helhet: number) => ((del / helhet) * 100).toFixed(1);
const kantfall = data.kunder.filter((k) => k.kantfall !== '').length;
const medAllergi = data.kunder.filter((k) => k.allergier.length > 0).length;
const kassar = ['snabb', 'vego', 'familj'].map((kasse) => {
  const antal = data.bestallningar.filter((b) => b.kasse === kasse).length;
  return `${kasse} ${procent(antal, data.bestallningar.length)} %`;
});

console.log(`Seed: ${data.seed}`);
console.log(`Kunder: ${data.kunder.length}`);
console.log(`Kantfall: ${kantfall} (${procent(kantfall, data.kunder.length)} %)`);
console.log(`Med allergi: ${medAllergi}`);
console.log(`Beställningar: ${data.bestallningar.length} (${kassar.join(', ')})`);
console.log('Skrev testdata/data.json');
