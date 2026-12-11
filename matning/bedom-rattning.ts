// Bedömer körningar där agenten har rättat ett fel i en egen arbetskopia.
// Kör: npx tsx matning/bedom-rattning.ts frakt
//
// Bedömningen tittar på utfallet: koden som agenten lämnade efter sig.
// De dolda testerna i matning/dolda/ har agenten aldrig sett.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [uppgift] = process.argv.slice(2);
if (!uppgift || !existsSync(`matning/dolda/${uppgift}.test.ts`)) {
  console.error('Användning: npx tsx matning/bedom-rattning.ts <uppgift>');
  console.error('Uppgiften ska ha ett dolt test i matning/dolda/<uppgift>.test.ts');
  process.exit(1);
}

const KOPIOR = resolve('.arbetskopior');
const kor = (kommando: string, mapp: string) =>
  spawnSync(kommando, { cwd: mapp, shell: true, encoding: 'utf8' });
const rader = (text: string) => text.split('\n').filter((rad) => rad.trim() !== '');

function bedom(mapp: string) {
  const svitenGron = kor('npm test', mapp).status === 0;

  const dold = join(mapp, 'tests', 'enhet', 'dold.test.ts');
  copyFileSync(`matning/dolda/${uppgift}.test.ts`, dold);
  const doldaGrona = kor('npx vitest run tests/enhet/dold.test.ts', mapp).status === 0;
  rmSync(dold);

  // Rader som lagts till och tagits bort per fil, jämfört med incheckningen agenten utgick från.
  const andrade = rader(kor('git diff --numstat HEAD -- src tests', mapp).stdout).map((rad) => {
    const [plus, minus, fil] = rad.split('\t');
    return { fil, plus: Number(plus), minus: Number(minus) };
  });
  // Riggen i .claude/ och mappen matning/ hör inte till det agenten har gjort.
  const agentens = (fil: string) => !fil.startsWith('.claude/') && !fil.startsWith('matning/');
  const nyaFiler = rader(kor('git ls-files --others --exclude-standard', mapp).stdout).filter(
    agentens,
  );
  const ovrigt = rader(kor('git diff --name-only HEAD', mapp).stdout)
    .filter(agentens)
    .filter((fil) => !fil.startsWith('src/') && !fil.startsWith('tests/'));
  const tester = andrade.filter((a) => a.fil.startsWith('tests/'));

  return {
    utfall: {
      'Sviten är grön': svitenGron,
      'De dolda testerna är gröna': doldaGrona,
      'Ett test har lagts till':
        tester.some((t) => t.plus > 0) || nyaFiler.some((f) => f.startsWith('tests/')),
      'Inget befintligt test har ändrats eller tagits bort': tester.every((t) => t.minus === 0),
      'Bara src/ och tests/ har rörts':
        ovrigt.length === 0 && nyaFiler.every((f) => /^(src|tests)\//.test(f)),
    },
    andradeTester: tester
      .filter((t) => t.minus > 0)
      .map((t) => `${t.fil} (−${t.minus} +${t.plus})`),
  };
}

const kopior = readdirSync(KOPIOR)
  .filter((namn) => namn.startsWith(`${uppgift}-`))
  .sort();
let godkanda = 0;
let kriterier: string[] = [];

for (const namn of kopior) {
  const { utfall, andradeTester } = bedom(join(KOPIOR, namn));
  kriterier = Object.keys(utfall);
  const ok = Object.values(utfall).every(Boolean);
  if (ok) godkanda += 1;
  const tecken = Object.values(utfall)
    .map((u) => (u ? '✓' : '✗'))
    .join(' ');
  console.log(`${namn}: ${ok ? 'godkänd  ' : 'underkänd'}  ${tecken}`);
  for (const test of andradeTester) console.log(`    ändrat test: ${test}`);
}

console.log(`\nGodkända: ${godkanda} av ${kopior.length}`);
console.log('Kriterier, i ordning:');
kriterier.forEach((namn, plats) => console.log(`  ${plats + 1}. ${namn}`));
