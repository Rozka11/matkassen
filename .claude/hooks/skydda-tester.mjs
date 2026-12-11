import { existsSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';

// PreToolUse för Edit och Write: stoppar ändringar i tester som redan finns.
// Nya testfiler får skapas. Ett test som är fel ändrar en människa.

const indata = JSON.parse(readFileSync(0, 'utf8').trim());
const fil = (indata.tool_input?.file_path ?? '').split(sep).join('/');
const arTestfil = /(^|\/)tests\/.*\.(test|spec)\.ts$/.test(fil);

if (arTestfil && existsSync(fil)) {
  console.error(`Stoppad: ${fil} är ett test som redan finns.`);
  console.error('Agenten ändrar inte befintliga tester.');
  console.error('Beskriv ändringen och varför, så avgör en människa.');
  console.error('Nya testfiler får du skapa.');
  process.exit(2);
}
