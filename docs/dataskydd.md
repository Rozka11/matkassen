# Dataskydd

Inga riktiga personuppgifter finns i testdata, i agentens kontext, i loggar eller i
sessionsloggar. Testdata skapas syntetiskt, och produktionsutdraget är spärrat för agenten.

## Testdata

- Skapas med skillen `gen-testdata` som kör `npx tsx verktyg/gen-testdata.ts --antal <n> --seed <s>`.
  Samma seed ger samma data, så datan behöver aldrig sparas.
- Kunderna skapas med slump och regler i `verktyg/testdata.ts`. Var tolfte kund (drygt 8 %) är
  ett kantfall ur verksamhetens lista över domänrisker: ett enda namn, dubbelnamn, e-post med
  stora bokstäver, postnummer med mellanslag, lägsta och högsta postnumret, alla allergier.
- Skapade filer (`testdata/*.json`) står i `.gitignore` och hamnar inte i repot.

## Spärrar för agenten

| Spärr                             | Var                     | Vad den gör                                    |
| --------------------------------- | ----------------------- | ---------------------------------------------- |
| `Read(/prod-utdrag/**)`           | `.claude/settings.json` | Agenten kan inte läsa produktionsutdraget      |
| `Read(./.env)`                    | `.claude/settings.json` | Agenten kan inte läsa hemligheter              |
| "Läs aldrig filer i prod-utdrag/" | `gen-testdata/SKILL.md` | Skillen hämtar aldrig data från riktiga kunder |

Spärren är prövad: ett försök att läsa `prod-utdrag/LAS-MIG.md` stoppades med "blocked by a
deny rule".

## Loggar och incidentdata

- Incidentloggarna i `incident/` innehåller kundnummer (k-2764 med flera) men inga namn,
  adresser eller e-postadresser. Regressionstesterna använder bara kundnummer och tider.
- `prod-utdrag/` kom med kursens startkod. Den ska inte läsas av agenten och inte användas i
  tester.

## Sessionsloggar och mätningar

- Sessionsloggarna i `sessions/` sammanfattar arbetet med egna ord; de är inte råa utdrag.
  Ingen e-postadress eller andra personuppgifter skrivs in.
- Spåren från mätningen (`matning/korningar/`) står i `.gitignore`. De innehåller sökvägar på
  den egna datorn och hålls därför utanför repot.
