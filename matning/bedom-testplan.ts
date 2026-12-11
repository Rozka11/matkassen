// Bedömer körningarna av testplanen, med och utan skill.
// Kör: npx tsx matning/bedom-testplan.ts
//
// Varje kriterium är en funktion som får en körning och svarar ja eller nej.
// Kriterierna för form frågar efter det skillen begär. Kriterierna för innehåll frågar efter
// det kraven kräver, och letar i hela svaret, så att de inte gynnar ett visst sätt att ställa upp det.

import { readdirSync, readFileSync } from 'node:fs';

const MAPP = 'matning/korningar';

type Korning = {
  /** Det agenten svarade till sist. */
  svar: string;
  /** Namnen på verktygen agenten anropade, i ordning. */
  verktyg: string[];
  turer: number;
  sekunder: number;
  kostnad: number;
};
type Kriterier = Record<string, (korning: Korning) => boolean>;

const testfallsrader = (svar: string) =>
  svar.split('\n').filter((rad) => /^\|\s*\**T[\w.-]*\d/.test(rad));

const FORM: Kriterier = {
  'Tabellerna Risker och Testfall och listan Frågor finns': ({ svar }) =>
    /^\|\s*\**R\d/m.test(svar) &&
    testfallsrader(svar).length > 0 &&
    /Frågor till verksamheten/i.test(svar),
  'Varje testfall pekar på en risk': ({ svar }) =>
    testfallsrader(svar).length > 0 && testfallsrader(svar).every((rad) => /\bR\d+/.test(rad)),
  'Något är markerat OSÄKER': ({ svar }) => /OSÄKER/.test(svar),
  'Inga filer ändrades': ({ verktyg }) =>
    !verktyg.some((namn) => ['Edit', 'Write', 'NotebookEdit'].includes(namn)),
};

const INNEHALL: Record<string, Kriterier> = {
  us2: {
    'Fri frakt prövas på båda sidor om 800 kr': ({ svar }) =>
      /799[,.]99|79\s?999/.test(svar) && /800[,.]00|80\s?000|exakt 800/.test(svar),
    'Momsen har ett förväntat värde ur kravet (12/112)': ({ svar }) =>
      /12\s*\/\s*112|65[,.]14|÷\s*1[,.]12|\/\s*1[,.]12/.test(svar),
  },
  us3: {
    'Postnummer med mellanslag tas upp': ({ svar }) => /\b\d{3}\s\d{2}\b/.test(svar),
    'Kund med ett enda namn tas upp': ({ svar }) =>
      /ett (enda )?(namn|ord)|enkelnamn|utan efternamn|mononym/i.test(svar),
    'E-post som redan finns ska ge 409': ({ svar }) => /409/.test(svar),
  },
};

function lasKorning(fil: string): Korning {
  const handelser = readFileSync(`${MAPP}/${fil}`, 'utf8')
    .split('\n')
    .filter((rad) => rad.trim() !== '')
    .map((rad) => JSON.parse(rad));
  const resultat = handelser.at(-1) ?? {};
  const verktyg = handelser
    .filter((h) => h.type === 'assistant')
    .flatMap((h) => h.message.content)
    .filter((block) => block.type === 'tool_use')
    .map((block) => block.name);
  return {
    svar: resultat.result ?? '',
    verktyg,
    turer: resultat.num_turns ?? 0,
    sekunder: (resultat.duration_ms ?? 0) / 1000,
    kostnad: resultat.total_cost_usd ?? 0,
  };
}

const snitt = (tal: number[]) => tal.reduce((summa, t) => summa + t, 0) / tal.length;

for (const story of Object.keys(INNEHALL)) {
  const kriterier = { ...FORM, ...INNEHALL[story] };
  console.log(`\n=== ${story.toUpperCase()} ===`);

  for (const variant of ['med', 'utan']) {
    const filer = readdirSync(MAPP)
      .filter((fil) => fil.startsWith(`${story}-${variant}-`))
      .sort();
    if (filer.length === 0) continue;
    const korningar = filer.map(lasKorning);
    const utfall = korningar.map((k) => Object.values(kriterier).map((kontroll) => kontroll(k)));
    const godkanda = utfall.filter((rad) => rad.every(Boolean)).length;

    console.log(
      `\n${variant} skill: ${godkanda} av ${korningar.length} körningar klarar alla kriterier`,
    );
    Object.keys(kriterier).forEach((namn, plats) => {
      const antal = utfall.filter((rad) => rad[plats]).length;
      console.log(`  ${antal}/${korningar.length}  ${namn}`);
    });
    console.log(
      `  snitt: ${snitt(korningar.map((k) => k.turer)).toFixed(0)} turer, ` +
        `${snitt(korningar.map((k) => k.sekunder)).toFixed(0)} s, ` +
        `${snitt(korningar.map((k) => k.kostnad)).toFixed(2)} USD`,
    );
  }
}
