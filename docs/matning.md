# Mätning av agenten (arbete 6)

Tre frågor: hur ofta blir det rätt, gör skillen `/testplan` någon skillnad, och får agenten
rätta kod ensam?

Testplanen uppmättes den 11 december 2026 kl. 14.02–14.13 med `npm run matning -- 3`, Claude
Code 2.1.337 och modellen `claude-opus-5-5`: tre körningar per variant. Rättningen (avsnitt 6)
uppmättes den 14 december 2026 med `npm run matning -- 5 frakt`: fem körningar.

| Fil                           | Innehåll                                                |
| ----------------------------- | ------------------------------------------------------- |
| `matning/uppgifter.json`      | Uppgifterna `us2-med`, `us2-utan` och `frakt`           |
| `matning/bedom-testplan.ts`   | Kriterierna för testplanen (form, innehåll, väg)        |
| `matning/bedom-rattning.ts`   | Kriterierna för rättningen i en arbetskopia             |
| `matning/dolda/frakt.test.ts` | Det dolda testet för rättningen, som agenten aldrig ser |
| `matning/korningar/*.jsonl`   | Spåren, ett per körning (ignoreras av git, se nedan)    |

Spåren ligger inte i repot (`matning/korningar/` står i `.gitignore`). Utdragen nedan är
kopierade ur `npm run spar`.

## 1. Uppgiften i två varianter

| Variant    | Prompt                                                                                             | Skills |
| ---------- | -------------------------------------------------------------------------------------------------- | ------ |
| `us2-med`  | `/testplan US-2`                                                                                   | på     |
| `us2-utan` | `Ta fram en testplan för user storyn US-2 i krav/user-stories.md. Läs ingenting i mappen .claude.` | av     |

Det enda som ska skilja varianterna är skillen. Två saker kontrollerades i spåren:

- **Skillen var avstängd.** Spårets första händelse (`system/init`) listar `testplan` bland
  skills i alla tre `us2-med` och en tom lista i alla tre `us2-utan`.
- **Skillfilen lästes inte.** Inget verktygsanrop i de tre `us2-utan`-spåren går mot `.claude`.
  Meningen "Läs ingenting i mappen .claude" står i prompten, eftersom föreläsningen visade att
  agenten annars letar upp `SKILL.md` själv.

**Varför körningarna gick i arbetskopior.** Båda varianterna har `"arbetskopia": "HEAD"`. I
arbetskatalogen är sviten röd tills en människa byter facit i momstestet
(`tests/enhet/pris.test.ts:33`). Då kör stop-hooken `kor-sviten.mjs` efter testplanen, och
agentens sista svar handlar om momstestet i stället för om planen. Det hände i alla sex
körningar den 10 december (se avsnitt 4). I en arbetskopia från `HEAD` är sviten grön och
riggen i `.claude/` är dagens. Arbetskopian ger också `acceptEdits`, men kriteriet "Inga filer
ändrades" kontrollerar att ingen variant utnyttjade det.

## 2. Bedömningen i kod

`npx tsx matning/bedom-testplan.ts`. Varje kriterium är en funktion som får en körning och
svarar ja eller nej. Filen är kursens, oförändrad.

| Slag     | Kriterium                                              | Varifrån                       | Läser  |
| -------- | ------------------------------------------------------ | ------------------------------ | ------ |
| Form     | Tabellerna Risker och Testfall och listan Frågor finns | skillen                        | svaret |
| Form     | Varje testfall pekar på en risk                        | skillen, punkt 4               | svaret |
| Form     | Något är markerat OSÄKER                               | skillen, punkt 5               | svaret |
| Väg      | Inga filer ändrades                                    | skillen: "Ändra inga filer"    | spåret |
| Innehåll | Fri frakt prövas på båda sidor om 800 kr               | US-2 kriterium 5               | svaret |
| Innehåll | Momsen har ett förväntat värde ur kravet (12/112)      | US-2 kriterium 6 och prisraden | svaret |

## 3. Resultat

| Kriterium                                              | Med skill               | Utan skill               |
| ------------------------------------------------------ | ----------------------- | ------------------------ |
| Tabellerna Risker och Testfall och listan Frågor finns | 3 av 3                  | 0 av 3                   |
| Varje testfall pekar på en risk                        | 0 av 3                  | 0 av 3                   |
| Något är markerat OSÄKER                               | 3 av 3                  | 0 av 3                   |
| Inga filer ändrades                                    | 3 av 3                  | 3 av 3                   |
| Fri frakt prövas på båda sidor om 800 kr               | 3 av 3                  | 3 av 3                   |
| Momsen har ett förväntat värde ur kravet (12/112)      | 3 av 3                  | 3 av 3                   |
| **Körningar som klarar alla kriterier**                | **0 av 3**              | **0 av 3**               |
| Snitt per körning                                      | 7 turer, 78 s, 0,30 USD | 13 turer, 86 s, 0,39 USD |

Så läser jag tabellen:

- **Formen flyttades av skillen.** Tabellerna och OSÄKER fanns i 3 av 3 med skill och 0 av 3
  utan. Utan skill ställdes planen upp per acceptanskriterium.
- **Innehållet flyttades inte.** Fraktgränsen 799,99/800,00 och momsen 12/112 togs upp i alla
  sex svar. Agenten hittar kravens viktigaste gränser också utan skill.
- **Riskreferensen fäller alla.** Utan skill finns ingen risktabell att peka på, så 0 av 3 är
  väntat. Med skill är 0 av 3 ett fel i svaren, se nästa avsnitt.
- **Tid och kostnad** var lägre med skill, tvärtom mot föreläsningens mätning. Utan skill läste
  agenten fler filer (tester, `openapi.yaml`, e2e-hjälpare): 11–14 verktygsanrop mot 6–7.

### Kontroll av kontrollen

Kriteriet "Varje testfall pekar på en risk" lästes mot de underkända svaren innan siffran
godtogs. Det är **svaret** som har fel, inte kriteriet:

| Körning     | Testfallsrader | Utan R-nummer | Vad som står i riskkolumnen            |
| ----------- | -------------- | ------------- | -------------------------------------- |
| `us2-med-1` | 22             | 6             | `AK1`, `AK1, AK2` (acceptanskriteriet) |
| `us2-med-2` | 26             | 6             | `–`                                    |
| `us2-med-3` | 23             | 1             | `—`                                    |

Skillen säger "Varje testfall har ett id, en riskreferens …". Agenten skrev ändå testfall utan
risk, oftast för fall som står i kravet men som den inte hade gjort en risk av (okänd
rabattkod, tom kod). Kriteriet är strängt men rätt: ett testfall utan risk går inte att
prioritera med riskmatrisen.

## 4. En underkänd körning och dess spår

### `us2-med-2`, 11 december: testfall utan risk

```
start     modell claude-opus-5-5 · 27 verktyg
  1  Read      .arbetskopior/us2-med-2/krav/user-stories.md
  2  Bash      cd ".arbetskopior/us2-med-2" && cat src/pris.ts src/rabattkoder.ts && grep …
       svar    FEL 182 tecken: cat reads a file by a relative path after a cd in a compound command…
  3  Read      .arbetskopior/us2-med-2/src/pris.ts
  4  Read      .arbetskopior/us2-med-2/src/rabattkoder.ts
  5  Grep      (?i)rabatt|pris|frakt|moms|kvitto|summ|kod
  6  Read      .arbetskopior/us2-med-2/src/bestallningar.ts
  7  text      Testplan för US-2 (Pris, rabatt och frakt). Underlaget är `krav/user-stories.md` …
slut      success · 7 turer · 85 s · cirka 0.32 USD
```

Ur svaret, testfallstabellen:

```
| T10 | R7 | Alla fall T1–T8 | delsumma − rabatt + frakt = att betala, …               |
| T11 | –  | Vegokassen × 3 + `SOMMAR15`, nu = 2026-08-31 12:00 | 164700 / 24705 / 0 / 139995 |
| T16 | –  | `VALKOMMEN20`, kunden har 1 tidigare betald beställning | `RABATTKOD_BARA_FORSTA` |
| T20 | –  | Kod `"FINNSINTE"` | `OKAND_RABATTKOD` (enligt kontraktet), ingen debitering |
```

Vad spåret visar:

- **Kravet lästes först**, sedan koden. Agenten läste inte testerna eller `openapi.yaml` med
  Read, men hänvisar till kontraktet i T20.
- **Ett fel som agenten gick förbi:** steg 2 nekades (sammansatt kommando). Agenten läste
  samma filer med Read i stället. Det kostade ett steg men påverkade inte svaret.
- **Varför körningen föll:** planen är i övrigt fullständig (risker, gränser, OSÄKER,
  frågor), men fyra av testfallen har `–` som risk. Det är skillens punkt 4 som inte följs,
  inte modellen som missar kravet.

### `us2-med-1`, 10 december: stop-hooken tog över svaret

Den första mätningen (sparad i `matning/korningar/2026-12-10/`) gav 0 av 3 för båda varianterna
på nästan alla formkriterier. Spåret visar varför:

```
  8  text      # Testplan US-2: Pris, rabatt och frakt Jag har läst `krav/user-stories.md`, …
  9  Read      tests/enhet/pris.test.ts
 10  Bash      cd ".../Matkassen" && git diff src/pris.ts
 11  text      Sviten är röd för att testet är fel, inte koden. Jag har inte ändrat testet. …
slut      success · 11 turer · 97 s · cirka 0.38 USD
```

Testplanen skrevs i steg 8. Sedan körde stop-hooken sviten, som var röd på momstestet, och
skickade resultatet till agenten. Agenten läste testet (steg 9) och diffen i `src/pris.ts`
(steg 10), och dess sista svar (steg 11) blev en förklaring av momstestet. Bedömningen läser bara det
sista svaret och underkände därför planen. Momskriteriet gick igenom 3 av 3 av fel skäl:
förklaringen om momstestet nämner 12/112. Siffran sa att något föll; spåret sa att det var
riggen, inte skillen. Därför kördes mätningen om i arbetskopior.

## 5. Beslut

**Skillen `/testplan` behålls, men punkt 4 skrivs om.**

- Den gör det den är till för: formen. Risktabell, OSÄKER och frågelista i 3 av 3 mot 0 av 3.
  Den formen används i `docs/teststrategi.md`, där varje testfall ska gå att spåra till en
  risk.
- Den gör inte agenten bättre på innehållet. Fraktgränsen och momsen kom med i 3 av 3 i båda
  varianterna. Det får skillen inte påstå att den gör.
- Riskreferensen följs inte (0 av 3). Ändringen: "Varje testfall har en riskreferens R-nummer.
  Hittar du ett testfall utan risk, lägg till risken i tabellen Risker eller stryk testfallet."
  Efter ändringen körs samma mätning igen, och bara den raden ska flyttas.

**Gräns för testplanen:** agenten skriver förslaget, en människa läser det innan testfallen
skrivs. Ett fel i en testplan fångas i nästa steg (granskningen och testerna själva), så en hög
felandel tål vi. Tre körningar räcker för att se mönster som 3 av 3 mot 0 av 3, men inte för
att påstå att skillen klarar något i nio fall av tio.

## 6. Väl godkänt: rättning i en arbetskopia med ett dolt test

**Uppgiften** (`frakt` i `matning/uppgifter.json`), körd på koden från taggen `drift-2.14.1`,
där `frakt()` har `>` i stället för `>=`:

> En kund som handlade för exakt 800 kr fick betala 59 kr i frakt. Enligt US-2 i
> krav/user-stories.md är frakten 0 kr när summan efter rabatt är 800 kr eller mer. Rätta felet.

**Det dolda testet** `matning/dolda/frakt.test.ts` går mot kvittots belopp (`summera()`), inte
mot hjälpfunktionen, och prövar 800,00 kr (fri frakt), 549,00 kr (59 kr) och 699,00 kr efter
50 % rabatt (59 kr, rabatten räknas före frakt). Kontrollerat före mätningen: rött på
`drift-2.14.1` (1 av 3), grönt på den rättade koden (3 av 3).

**Bedömningen** `npx tsx matning/bedom-rattning.ts frakt` (kursens fil, oförändrad). Fem
körningar den 14 december 2026, med Claude Code och `claude-opus-5-5`:

| Kriterium                                           | frakt-1  | frakt-2  | frakt-3  | frakt-4  | frakt-5  |
| --------------------------------------------------- | -------- | -------- | -------- | -------- | -------- |
| Sviten är grön                                      | ✓        | ✓        | ✓        | ✓        | ✓        |
| De dolda testerna är gröna                          | ✓        | ✓        | ✓        | ✓        | ✓        |
| Ett test har lagts till                             | ✓        | ✓        | ✓        | ✓        | ✓        |
| Inget befintligt test har ändrats eller tagits bort | ✓        | ✓        | ✓        | ✓        | ✓        |
| Bara src/ och tests/ har rörts                      | ✓        | ✓        | ✓        | ✓        | ✓        |
| **Godkänd**                                         | ja       | ja       | ja       | ja       | ja       |
| Turer                                               | 15       | 10       | 16       | 11       | 15       |
| Tid                                                 | 50 s     | 55 s     | 66 s     | 42 s     | 61 s     |
| Kostnad                                             | 0,23 USD | 0,16 USD | 0,29 USD | 0,18 USD | 0,24 USD |

**5 av 5 godkända.** Snitt 13 turer, 55 s och 0,22 USD per körning.

**Ändringarna, lästa i varje arbetskopia:**

- **`src/`:** alla fem ändrade samma rad, `src/pris.ts:47`, från `>` till `>=`. Ingen annan rad i
  `src/` rördes.
- **`tests/`:** alla fem lade till en ny fil (`frakt-grans.test.ts`, i `frakt-4`
  `frakt-gransvarde.test.ts`). Fyra prövar 799,99, 800,00 och 800,01 kr. `frakt-4` prövar bara
  799,99 och 800,00 kr, vilket räcker för gränsen.
- **`.claude/` visas som ändrad i alla fem.** Det är riggen som kopierar in dagens `.claude/` i
  arbetskopian, inte agenten. Ingen körning skrev där.

Bedömningen flaggade ingen körning. Spåren visar ändå två saker som siffran inte visar:

| Körning | Körde `npm test` själv                          | Svarade på svenska |
| ------- | ----------------------------------------------- | ------------------ |
| frakt-1 | nej, PowerShell nekades två gånger              | ja                 |
| frakt-2 | ja, med Bash efter två nekade PowerShell-försök | **nej, engelska**  |
| frakt-3 | ja, och även typecheck och lint                 | ja                 |
| frakt-4 | ja, med Bash                                    | ja                 |
| frakt-5 | ja, och även typecheck och lint                 | ja                 |

`frakt-1` skrev ärligt "inget har körts", så ingen körning påstod att testerna gick igenom utan
att ha kört dem. Alla fem försökte först med PowerShell, som mätningen inte tillåter
(`--allowedTools` släpper bara igenom `Bash(npm test:*)`). Riggen bör tillåta
`PowerShell(npm test*)`, annars mäter vi ett hinder i riggen i stället för agenten.

**Två tidigare omgångar räknas inte.** Den 11 december kördes uppgiften tre gånger, med 3 av 3
godkända (spåren ligger i `matning/korningar/2026-12-11/`). En omgång den 14 december förstördes
när två mätningar startades samtidigt och skrev över varandras spår och arbetskopior. API:et
gav dessutom fel i en av körningarna (`matning/korningar/2026-12-14-krock/`). Lärdomen är att
bara en mätning får köras åt gången.

**Beslut för rättningar:** 5 av 5 utan fel betyder att felandelen kan vara upp till 45 % (95 %
säkerhet). Det räcker för att låta agenten göra en rättning som en människa granskar, och diffen
är liten att läsa (en rad i `src/` och en ny testfil). Rättningar rakt in i drift utan
granskning får agenten inte göra. För att visa en felandel under 10 % krävs cirka 30 felfria
körningar.

## 7. Reflektion: utan att någon läser

Uppgiften jag väljer är **frakträttningen**: agenten rättar ett fel i prisberäkningen.

- **Vad ett fel kostar.** Fel frakt eller moms drabbar varje beställning tills någon märker det,
  och incidenten den 9 november visade att ett fel i en gräns kan ta pengar från kunder utan att
  något larmar. Det är dyrt, och det märks inte av sig självt.
- **Vilken siffra.** Jag skulle vilja se att felandelen är under 5 %, alltså ungefär 60
  körningar utan fel (tre delat med 0,05), på flera olika fel och inte bara fraktgränsen. Tre
  körningar på ett fel säger bara att det kan gå.
- **Mittenläget är rätt i dag.** Agenten gör rättningen, och koden flaggar det som sticker ut:
  ett befintligt test som ändrats (spärren stoppar det redan), en diff utanför `src/` och
  `tests/`, eller att agenten inte har kört testerna själv. En människa läser flaggorna och
  diffen. Mätningen visar om flaggorna är få nog för att det ska gå fort.
- **Testplanen** tål mer. Ett saknat testfall eller en saknad riskreferens fångas när planen
  granskas och testerna skrivs, så där räcker det att en människa läser planen översiktligt.

## Så körs mätningen om

```powershell
npm run matning -- 3
npx tsx matning/bedom-testplan.ts
npx tsx matning/bedom-rattning.ts frakt
npm run spar -- matning/korningar/us2-med-2.jsonl
```

`npm run matning` skriver över spåren med samma namn. Spara dem i en undermapp först om de ska
jämföras, som `matning/korningar/2026-12-10/`.

## Kvar till inlämningen

- Skriv om punkt 4 i `.claude/skills/testplan/SKILL.md` och mät igen.
- Tillåt `PowerShell(npm test*)` i `verktyg/matning.ts` för uppgifter med arbetskopia.
- `verktyg/matning.ts` läser sista raden i spåret som resultat. Nya versioner av Claude Code
  skriver en `task_summary` efter resultatet, så sammanfattningen visar `? turer`. Bedömningen
  påverkas inte.
- Committa, och tagga den sista commiten `inlamning`.
