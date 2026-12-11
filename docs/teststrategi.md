# Teststrategi för Matkassen

Den här filen säger vad som testas, på vilken nivå, vad som inte testas och varför.
Den ändras med commits och granskas som kod.

Regel: ett fel rättas först när ett test som visar felet finns i repot och är rött.
Det förväntade resultatet räknas ur kravet eller kontraktet, aldrig ur koden.

## Risker

S är sannolikhet och K konsekvens, båda 1–3. Värde är S × K.

| Id  | Risk                                                                         | S   | K   | Värde | Källa                              |
| --- | ---------------------------------------------------------------------------- | --- | --- | ----- | ---------------------------------- |
| R1  | Momsen på kvittot räknas fel. Kund och bokföring får fel belopp.             | 3   | 3   | 9     | US-2:6, verksamheten punkt 4       |
| R2  | En beställning tas emot efter bryttiden. Kunden betalar men får ingen kasse. | 2   | 3   | 6     | US-1:3, verksamheten punkt 1 och 8 |
| R3  | Frakt tas ut fast summan ger fri frakt. Kunden betalar 59 kr för mycket.     | 3   | 2   | 6     | US-2:5, verksamheten punkt 5       |
| R8  | Postnummer med mellanslag (114 55) avvisas. Kunden kan inte registrera sig.  | 3   | 2   | 6     | US-3:2, verksamheten punkt 2       |
| R9  | Namn med en, två eller flera delar ger fel etikett eller krasch.             | 2   | 2   | 4     | US-3:6, verksamheten punkt 3       |
| R5  | Rabattkoden för första beställningen ger rabatt flera gånger.                | 2   | 2   | 4     | US-2:2–4                           |
| R11 | API:et svarar med annan statuskod eller felkod än kontraktet.                | 2   | 2   | 4     | openapi.yaml                       |
| R4  | Kunden debiteras men ingen beställning skapas när betaltjänsten strular.     | 1   | 3   | 3     | US-1:4, verksamheten punkt 7       |
| R10 | Allergier hamnar i loggar, testdata eller hos fel person.                    | 1   | 3   | 3     | US-3:5, verksamheten punkt 6       |
| R6  | Ett felmeddelande hjälper inte kunden att rätta sitt fel.                    | 1   | 2   | 2     | US-3:2                             |
| R7  | En kasse har fel namn i listan.                                              | 1   | 1   | 1     | US-2                               |

## Hur nivån väljs

Varje testfall ligger på den lägsta nivå där felet syns.

- **Enhet**: en regel som går att anropa direkt (uträkning, gräns, beslutstabell, tidsregel).
- **Integration**: det som bara syns genom ett HTTP-anrop: statuskod, felkod och samspelet
  mellan delarna. Klocka och betaltjänst byts ut, resten körs på riktigt.
- **E2e**: bara flöden där sidan, API:et och kvittot måste fungera ihop, och som ingen lägre
  nivå kan visa.

Ett fel som syns på en lägre nivå testas inte en gång till högre upp.

## Testfall

Beloppen står i kronor i tabellen och i ören i testerna.

| Id      | Risk | Nivå        | Indata                                                | Förväntat resultat                                 | Skäl till nivån                                                                                   |
| ------- | ---- | ----------- | ----------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| TF-1.1  | R1   | enhet       | 1 snabbkasse, ingen rabatt                            | att betala 459,00 kr, moms 49,18 kr                | Momsen är en uträkning i `summera()`. Den går att anropa direkt.                                  |
| TF-1.2  | R1   | enhet       | 1 vegokasse, ingen rabatt                             | att betala 608,00 kr, moms 65,14 kr                | Som TF-1.1.                                                                                       |
| TF-1.3  | R1   | enhet       | 1 vegokasse, 20 % rabatt                              | att betala 498,20 kr, moms 53,38 kr                | Som TF-1.1. Rabatt före frakt hänger ihop med momsen.                                             |
| TF-1.4  | R1   | enhet       | 3 familjekassar, ingen rabatt                         | att betala 2 097,00 kr, moms 224,68 kr             | Som TF-1.1.                                                                                       |
| TF-3.1  | R3   | enhet       | summa efter rabatt 799,99 kr                          | frakt 59 kr                                        | Gränsvärde i `frakt()`. Tre anrop på några millisekunder.                                         |
| TF-3.2  | R3   | enhet       | summa efter rabatt 800,00 kr                          | frakt 0 kr                                         | Som TF-3.1.                                                                                       |
| TF-3.3  | R3   | enhet       | summa efter rabatt 800,01 kr                          | frakt 0 kr                                         | Som TF-3.1.                                                                                       |
| TF-3.4  | R3   | enhet       | 2 snabbkassar (den vanligaste beställningen)          | att betala 800,00 kr, moms 85,71 kr                | Hela kvittot för gränsfallet, fortfarande en ren uträkning.                                       |
| TF-2.1  | R2   | enhet       | vecka 2026-W46, söndag 8/11 23:59:59 svensk tid       | går att beställa                                   | Tidsregeln testas med en tidpunkt som testet bestämmer.                                           |
| TF-2.2  | R2   | enhet       | vecka 2026-W46, måndag 9/11 00:00:00 svensk tid       | går inte att beställa                              | Som TF-2.1. Sekunden efter gränsen.                                                               |
| TF-2.3  | R2   | enhet       | vecka 2026-W27, söndag 28/6 23:59:59 svensk sommartid | går att beställa                                   | Samma regel på sommartid, där skillnaden mot UTC är två timmar.                                   |
| TF-2.4  | R2   | enhet       | vecka 2026-W27, måndag 29/6 00:00:00 svensk sommartid | går inte att beställa                              | Som TF-2.3.                                                                                       |
| TF-2.5  | R2   | integration | POST /bestallningar efter bryttiden                   | 409 `BRYTTID_PASSERAD`, ingen beställning          | Att API:et avvisar anropet syns först genom ett anrop.                                            |
| TF-2.6  | R2   | integration | DELETE /bestallningar/{id} efter bryttiden            | 409 `BRYTTID_PASSERAD`                             | Som TF-2.5, för avbokning (US-4:2).                                                               |
| TF-5.1  | R5   | enhet       | koden GRATIS                                          | `OKAND_RABATTKOD`                                  | Beslutstabellens fall A. Ett anrop till `rabattprocent()`.                                        |
| TF-5.2  | R5   | enhet       | SOMMAR15 den 4/11 2026                                | `RABATTKOD_UTGANGEN`                               | Fall B.                                                                                           |
| TF-5.3  | R5   | enhet       | VALKOMMEN20, kunden har 1 betald beställning          | `RABATTKOD_BARA_FORSTA`                            | Fall C.                                                                                           |
| TF-5.4  | R5   | enhet       | VALKOMMEN20, kunden har 0 beställningar               | 20 % rabatt                                        | Fall D.                                                                                           |
| TF-5.5  | R5   | enhet       | HOST10 den 4/11 2026                                  | 10 % rabatt                                        | Fall E.                                                                                           |
| TF-5.6  | R5   | enhet       | HOST10 den 2/1 2027                                   | `RABATTKOD_UTGANGEN`                               | Fall B för den andra koden med slutdatum.                                                         |
| TF-4.1  | R4   | integration | POST /bestallningar när betaltjänsten inte svarar     | 502 `BETALTJANST_SVARAR_INTE`, tom plocklista      | Felet uppstår mellan betalningen och sparandet. Betaltjänsten byts ut.                            |
| TF-K.1  | R11  | integration | POST /kunder med giltiga uppgifter                    | 201 och ett kundnummer `k-…`                       | Statuskoder syns bara genom ett HTTP-anrop. Kontraktet är oraklet.                                |
| TF-K.2  | R11  | integration | POST /kunder med tomt namn                            | 400 `NAMN_SAKNAS`                                  | Som TF-K.1.                                                                                       |
| TF-K.3  | R11  | integration | POST /kunder med e-post utan @                        | 400 `OGILTIG_EPOST`                                | Som TF-K.1.                                                                                       |
| TF-K.4  | R11  | integration | POST /kunder med postnummer 1145                      | 400 `OGILTIGT_POSTNUMMER`                          | Som TF-K.1.                                                                                       |
| TF-K.5  | R11  | integration | POST /kunder med postnummer 20000                     | 400 `UTANFOR_LEVERANSOMRADE`                       | Som TF-K.1.                                                                                       |
| TF-K.6  | R11  | integration | POST /kunder två gånger med samma e-post              | 409 `EPOST_FINNS`                                  | Som TF-K.1.                                                                                       |
| TF-B.1  | R11  | integration | POST /bestallningar, 2 vegokassar, vecka 2026-W46     | 201, status `BETALD`, att betala 1 098,00 kr       | Kontraktets 201-svar.                                                                             |
| TF-B.2  | R11  | integration | POST /bestallningar med kassen `stor`                 | 400 `OKAND_KASSE`                                  | Ett test per felkod i kontraktet.                                                                 |
| TF-B.3  | R11  | integration | POST /bestallningar med 4 kassar                      | 400 `OGILTIGT_ANTAL`                               | Som TF-B.2. Ekvivalensklassen "för många" (US-1:2).                                               |
| TF-B.4  | R11  | integration | POST /bestallningar med veckan `vecka 46`             | 400 `OGILTIG_VECKA`                                | Som TF-B.2.                                                                                       |
| TF-B.5  | R11  | integration | POST /bestallningar med koden GRATIS                  | 400 `OKAND_RABATTKOD`                              | Som TF-B.2. Regeln själv testas i TF-5.1.                                                         |
| TF-B.6  | R11  | integration | POST /bestallningar med SOMMAR15 den 4/11 2026        | 400 `RABATTKOD_UTGANGEN`                           | Som TF-B.5.                                                                                       |
| TF-B.7  | R11  | integration | VALKOMMEN20 på kundens andra beställning              | 400 `RABATTKOD_BARA_FORSTA`                        | Som TF-B.5. Kräver en tidigare beställning genom API:et.                                          |
| TF-B.8  | R11  | integration | POST /bestallningar för kunden k-9999                 | 404 `KUND_SAKNAS`                                  | Som TF-B.2.                                                                                       |
| TF-A.1  | R11  | integration | DELETE /bestallningar/{id} före bryttiden             | 200, status `AVBOKAD`                              | Kontraktets 200-svar för avbokning (US-4:1).                                                      |
| TF-A.2  | R11  | integration | DELETE /bestallningar/b-9999                          | 404 `BESTALLNING_SAKNAS`                           | Som TF-A.1.                                                                                       |
| TF-E.1  | –    | e2e         | Beställ en vegokasse genom sidan                      | rubriken "Tack för din beställning", status Betald | Det enda som visar att formulär, API, betalning och kvitto hänger ihop.                           |
| TF-E.2  | –    | e2e         | Beställ och tryck på Avboka                           | status Avbokad                                     | Två steg på samma sida, där det andra bygger på det första.                                       |
| TF-E.3  | R6   | e2e         | Beställ med e-post utan @                             | "E-postadressen ser inte ut att stämma."           | Ett test visar att felkoder blir läsbara meddelanden. Vilka fel som finns testas i TF-K och TF-B. |
| TF-8.1  | R8   | enhet       | Registrera kund med postnummer `114 55`               | kunden skapas med postnummer 11455                 | En regel i `registrera()`. Testas med syntetisk data i arbete 3.                                  |
| TF-9.1  | R9   | enhet       | Etikett för en kund som bara heter Gun                | `GUN, 19499` (verksamhetens beslut)                | En uträkning i `etikett()`. Testas med syntetisk data i arbete 3.                                 |
| TF-10.1 | R10  | integration | Registrera kund med allergier, läs loggen             | allergierna finns inte i loggen                    | Loggen skrivs genom API:et. Loggen är ett beroende som testet byter ut.                           |

## E2e: vilka flöden som ligger kvar, och varför

E2e-sviten gick från 14 tester till 3 (TF-E.1 till TF-E.3).

| Tidigare e2e-test                                            | Beslut   | Skäl                                                                                                                                                             |
| ------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| en kund kan beställa en kasse och får ett kvitto             | behålls  | TF-E.1. Det enda testet som visar att hela köpet fungerar.                                                                                                       |
| en beställning går att avboka                                | behålls  | TF-E.2. Två steg i följd på samma sida.                                                                                                                          |
| en felaktig e-postadress ger ett felmeddelande               | behålls  | TF-E.3. Visar att en felkod blir ett läsbart meddelande.                                                                                                         |
| ett postnummer utanför leveransområdet ger ett felmeddelande | tas bort | Felkoden testas i TF-K.5. Att felkoder visas som text visar redan TF-E.3.                                                                                        |
| fyra kassar går inte att beställa                            | tas bort | Felkoden testas i TF-B.3. Samma skäl som ovan.                                                                                                                   |
| en rabattkod som inte finns ger ett felmeddelande            | tas bort | Felkoden testas i TF-B.5 och regeln i TF-5.1. Samma skäl som ovan.                                                                                               |
| pris.spec.ts, åtta pristester                                | tas bort | Uträkningar. De ligger nu på enhetsnivå (TF-1.x, TF-3.x, TF-5.x). Inget av dem låg på gränsen 800 kr, och momstestet hade facit avskrivet från koden (72,96 kr). |

## Det vi inte testar, och varför

- **R7 Kassens namn i listan (värde 1).** Felet syns direkt för alla och rättas på en minut.
- **Webbsidans utseende.** Ingen risk i matrisen gäller hur sidan ser ut. E2e-testerna läser
  fält på det sätt en användare gör, men kontrollerar inte layout.
- **Den simulerade betaltjänsten och aviseringstjänsten.** De står i stället för andra
  leverantörers tjänster och är inte en del av det vi levererar. De byts ut i testerna.

## Frågor till verksamheten

- Ska postnummer med mellanslag godtas? **Svar: ja** (verksamheten punkt 2).
- Vilken tid gäller bryttiden i? **Svar: svensk tid, sommar som vinter** (punkt 1).
  Kravets "söndag kl. 23.59" tolkas som att beställningar tas emot till och med 23.59.59,
  och att måndag 00.00.00 är för sent, eftersom plocklistan skapas då.
- Hur ska momsen räknas? **Svar: beloppet att betala gånger 12 delat med 112** (punkt 4).
- Vad ska etiketten visa för den som bara har ett namn? **Svar: hela namnet med stora
  bokstäver** (beslut i arbete 3).
- Gäller rabattkodernas sista dag i svensk tid? **OSÄKER.** Kravet säger "till och med
  31 december 2026" men inte i vilken tidszon. Testerna använder därför bara tidpunkter
  som är tydligt före eller efter.
- Vilket fel ska ges om en kod både har gått ut och bara gäller första beställningen?
  **OSÄKER.** Ingen av dagens koder har båda egenskaperna.

## Fördelning och körtid, före och efter arbete 2

Antal med `npm run fordelning`. Körtid som vitest och Playwright rapporterar den
(e2e inklusive att servern startar), uppmätt på en dator den 4 december 2026.

| Nivå        | Tester före | Körtid före | Tester efter | Körtid efter |
| ----------- | ----------- | ----------- | ------------ | ------------ |
| Enhet       | 11 (38 %)   | 0,9 s       | 29 (53 %)    | 1,8 s        |
| Integration | 4 (14 %)    | 0,5 s       | 23 (42 %)    | 1,0 s        |
| E2e         | 14 (48 %)   | 14,0 s      | 3 (5 %)      | 6,2 s        |
| Totalt      | 29          | 15,4 s      | 55           | 9,0 s        |

Sviten har nästan dubbelt så många tester och går fortare. E2e står inte längre för
nästan hela körtiden.

## Fel som testerna hittade och som är rättade

| Test   | Fel                                                    | Rättning                       |
| ------ | ------------------------------------------------------ | ------------------------------ |
| TF-1.x | Momsen räknades som 12 % ovanpå beloppet.              | `momsDel()` delar med 112.     |
| TF-3.2 | Exakt 800,00 kr fick frakt.                            | `frakt()` har `>=`.            |
| TF-2.2 | Bryttiden räknades i UTC, en till två timmar för sent. | `bryttid()` räknar svensk tid. |
| TF-K.6 | `EPOST_FINNS` svarade 400, kontraktet säger 409.       | `registrera()` kastar med 409. |

## Gamla tester som inte stämmer med kravet

- `tests/enhet/pris.test.ts`, testet "momsen räknas på beloppet", räknar sitt facit med
  samma formel som koden hade (kodstyrt test). Efter rättningen av momsen är det rött,
  fast koden nu följer kravet. Rätt facit är `momsDel(54900)` = 5882 (549 × 12 / 112).
  Ändringen görs av en människa, och commit-meddelandet säger varför facit byttes.
- E2e-testet "momsen visas på kvittot" (72,96 kr) hade samma fel. Det är borttaget i och
  med att pristesterna flyttade ner.

## Arbete 4: kan testerna fallera?

Agenten får föreslå ändringar i tester men inte själv ändra dem. Omskrivningarna och de
rättade instabila testerna ligger därför i nya filer. De gamla filerna tas bort av en
människa (se Kvar att göra).

### Tester som inte kunde bli röda

Upptäckt genom att agenten granskade `tests/enhet` och pekade ut testerna. Beviset är att
koden bröts, en rad i taget, och att det gamla testet förblev grönt medan det nya blev rött.

| Gammalt test                                                      | Vad som var fel                                                          | Raden som bröts                                                | Gammalt | Nytt i `omskrivna.test.ts`                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------- | ------- | ------------------------------------------------------------------------- |
| `pris.test.ts`: noll kassar går inte att beställa                 | Kontrollen låg i `catch`. Kastades inget fel kördes ingen `expect`.      | `delsumma()`: antalskontrollen blev `if (false)`               | grönt   | rött: `toThrow('OGILTIGT_ANTAL')`                                         |
| `pris.test.ts`: en beställning går att summera                    | `toBeDefined()` gäller för vilket kvitto som helst.                      | `summera()`: `fraktOre = 0`                                    | grönt   | rött: hela kvittot jämförs med belopp räknade ur US-2                     |
| `bestallningar.test.ts`: kunden debiteras när beställningen läggs | Testet anropade bara sin egen låtsasbetaltjänst och körde aldrig `src/`. | `lagg()`: debiterar `delsummaOre` i stället för `attBetalaOre` | grönt   | rött: riktig `Bestallningar`, betaltjänsten antecknar vad som debiterades |

Dessutom: borttagning av antalsregeln i `delsumma()` gav ett rött test i `npm test`
(TF-B.3, integration). Testet "noll kassar" förblev grönt, vilket bekräftade granskningen.

Ett fjärde test hade **fel facit** men kunde bli rött: `pris.test.ts`, "momsen räknas på
beloppet", räknar facit med kodens gamla formel (kodstyrt). Det är rött sedan momsen
rättades i arbete 2 och väntar på att en människa byter facit till 5882.

### Mutationstest

Mätt den 7 december 2026 på `src/pris.ts` (64 mutanter).

`npm run test:mutation` stannar med "There were failed tests in the initial test run",
eftersom det kodstyrda momstestet i `pris.test.ts` är rött. Mätningen gjordes därför med en
tillfällig konfiguration som var lika med `vitest.mutation.config.ts` men hoppade över
`pris.test.ts`. Den togs bort efteråt. Kör om med `npm run test:mutation` när momstestet
har fått rätt facit.

| Mätning                                          | Dödade | Överlevde | Utan täckning | Poäng   |
| ------------------------------------------------ | ------ | --------- | ------------- | ------- |
| Före: `tests/enhet` utan `pris-mutanter.test.ts` | 51     | 10        | 3             | 79,69 % |
| Efter: med `pris-mutanter.test.ts`               | 64     | 0         | 0             | 100 %   |

Mutanterna som överlevde före, och testet som nu dödar dem:

| Rad i `pris.ts`      | Mutant                                                | Dödas av (`pris-mutanter.test.ts`)                | Facit ur            |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------- | ------------------- |
| 18, 20               | kassens namn blir `""`                                | kassarna har de namn som visas för kunden         | US-2, pristabellen  |
| 25                   | kontrollen av okänd kasse blir `false`, felkoden `""` | en okänd kasse ger OKAND_KASSE med status 400     | openapi.yaml        |
| 31                   | `antal > MAX_KASSAR` blir `false`                     | 4 kassar ger OGILTIGT_ANTAL                       | US-1:2              |
| 39–40 (sju mutanter) | gränserna för rabattprocenten                         | 0 och 100 tillåtna, −1 och 101 ger OGILTIG_RABATT | **koden**, se nedan |
| 73                   | frakt räknas på `delsumma + rabatt`                   | två familjekassar med 50 % rabatt får frakt       | US-2:2 och US-2:5   |

Facit granskat mot kravet: beloppen i frakttestet stämmer (1 398 kr, halva är 699 kr,
under 800 kr ger frakt 59 kr, att betala 758 kr). Testerna för rabattprocenten har däremot
**facit ur koden**: varken kraven eller kontraktet nämner tillåtna procentsatser, och
felkoden `OGILTIG_RABATT` finns inte i `openapi.yaml`. De dödar mutanterna men bevisar bara
att koden gör det den gör i dag. Fråga till verksamheten: vilka procentsatser får en
rabattkod ha?

Ingen mutant överlever, så ingen behövde väljas bort. Om testerna för rabattprocenten tas
bort i väntan på svaret överlever mutanterna på rad 39–40. Det är de som i så fall lämnas,
med skälet att regeln inte finns i kravet.

### Instabila tester

Mätt med `npm run upprepa -- 20 <fil>`, 20 körningar per fil, den 4 december 2026.
Ordningen var: mät, läs koden och ställ en hypotes, pröva hypotesen med en variant av
testet, rätta, mät igen, bryt koden och se det rättade testet bli rött.

| Test                                 | Röda före                               | Orsak                                                                                          | Så visades orsaken                                                                              | Åtgärd                                                                                                  | Röda efter                       |
| ------------------------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------- |
| avisering: kunden får ett meddelande | 8 av 20                                 | Tid. Testet väntar 120 ms på ett meddelande som tar 60–140 ms.                                 | Samma test med 200 ms väntan: 0 av 20. Med 40 ms: 20 av 20.                                     | Testdubblett som sparar meddelandet direkt. Ingen väntan. `tests/enhet/avisering.test.ts`               | 0 av 20                          |
| betalning: beställningen blir betald | 3 av 20                                 | Externt beroende. Simulerade betaltjänsten svarar inte i 15 % av anropen.                      | Samma test med felandel 0: 0 av 20. Med felandel 1: 20 av 20.                                   | Testdubbletter: ett test där tjänsten svarar, ett där den inte gör det. `tests/enhet/betalning.test.ts` | 0 av 20                          |
| kundregister: tre tester             | 0 av 20, men 16 av 20 i slumpad ordning | Delat tillstånd. Testerna delar `standardregister`; test 2 och 3 bygger på kunden från test 1. | Test 2 och 3 körda ensamma (`-t`): båda röda. Slumpad ordning (`--sequence.shuffle`): 16 av 20. | Varje test skapar eget register och egen kund. `tests/enhet/kundregister.test.ts`                       | 0 av 20, också i slumpad ordning |

Att de rättade testerna kan bli röda visades genom att bryta koden: meddelandet utan
kassens namn (avisering rött), en fast betalningsreferens (betalning rött) och
`hittaViaEpost()` som alltid svarar `undefined` (kundregister, test 2 rött).

Inget test behövde karantän, eftersom alla tre gick att rätta direkt.

### Kvar att göra (en människa)

- Ta bort de tre gamla testerna i `tests/enhet/pris.test.ts` och `tests/enhet/bestallningar.test.ts`
  som ersatts av `omskrivna.test.ts`.
- Byt facit i "momsen räknas på beloppet" till 5882 (549 × 12 / 112).
- Ta bort `tests/instabila/`, eftersom de rättade versionerna nu ligger i `tests/enhet`.
- Kör mutationstestet och skriv in poängen före och efter.
