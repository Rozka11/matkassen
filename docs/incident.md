# Incident 9 november 2026: betalda kassar saknas hos köket

Sju kunder betalade för en kasse till vecka 46 efter att plocklistan hade skapats. Bryttiden
räknades vid midnatt UTC (01.00 svensk tid) i stället för midnatt svensk tid. Rättat i
`src/leverans.ts`, med två regressionstester.

Underlag: loggarna i `incident/`. Radnumren nedan gäller `incident/order.jsonl`.

## Tidslinje (svensk tid, loggarna i UTC)

| Tid (svensk)        | Rad     | Händelse                                                                              |
| ------------------- | ------- | ------------------------------------------------------------------------------------- |
| sö 8/11 23.41       | 97      | `order` 2.14.1 startas: "Snabbare utskrift av plocklistan"                            |
| sö 8/11 23.59.10    | 119     | Sista beställningen före plocklistan (k-2499), bryttid loggad som `2026-11-09T00:00Z` |
| må 9/11 00.00.00    | 121–123 | Plocklistan skapas med 44 beställningar och skickas till köket                        |
| må 9/11 00.03–00.57 | 125–154 | Sju beställningar till vecka 46 godkänns (`fore_bryttid`), debiteras och bekräftas    |
| må 9/11 09.12       | –       | Kundtjänst larmar: sju kunder saknas hos köket                                        |

De sju kunderna: k-2118, k-2764, k-2033, k-2907, k-2450, k-2281 och k-2615.

## Hypoteser

| Hypotes                                                | Prövning                                                                                    | Utfall    |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------- |
| Bryttiden räknas i UTC, inte i svensk tid              | Loggen visar `bryttid: 2026-11-09T00:00:00.000Z` = 01.00 svensk tid. Plocklistan går 00.00. | Bekräftad |
| Version 2.14.1 ("snabbare plocklista") ändrade schemat | Plocklistan gick enligt schema, "måndag 00:00 Europe/Stockholm" (rad 121)                   | Förkastad |
| Betalningen eller aviseringen tappade beställningarna  | Alla sju är debiterade och aviserade; de saknas bara i plocklistan                          | Förkastad |

## Grundorsak

`arForeBryttid()` i `src/leverans.ts` räknade bryttiden som måndag 00.00 **UTC**. Kravet säger
måndag 00.00 svensk tid, och plocklistan körs då. Mellan 00.00 och 01.00 svensk tid (vintertid,
02.00 sommartid) godkändes alltså beställningar som inte kom med i plocklistan. Inget test
prövade bryttiden med en svensk tidpunkt nära midnatt.

## Åtgärd

- **Rättning:** bryttiden räknas som måndag 00.00 i `Europe/Stockholm` (`Intl.DateTimeFormat`),
  och `arForeBryttid` är `nu < bryttid`. Gäller både vinter- och sommartid.
- **Regressionstester**, båda röda före rättningen och gröna efter:
  - `tests/integration/incident-k2764.test.ts` spelar upp k-2764:s anrop (00.11 svensk tid) och
    väntar sig `409 BRYTTID_PASSERAD` och ingen debitering. Kontroll 23.59.59: `201`.
  - `tests/enhet/bryttid-incident.test.ts` prövar de sju beställningstiderna ur loggen (rött 7
    av 8 före) och k-2499 kl. 23.59.10 (före bryttiden).
- **Samma fel kvar:** `src/rabattkoder.ts:33` räknar rabattkodens sista giltighetsdag i UTC.
  Koden gäller därför till 01.00/02.00 svensk tid dagen efter. Inte rättat; frågan till
  verksamheten är om det spelar någon roll.
- **De sju kunderna:** behöver kontaktas och få kassen eller pengarna tillbaka. Ett beslut för
  verksamheten, inte för koden.
