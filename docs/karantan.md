# Karantän

Inga tester ligger i karantän. Senast kontrollerat 14 december 2026.

| Test | Orsak | Ansvarig | Senaste datum för åtgärd |
| ---- | ----- | -------- | ------------------------ |
| –    | –     | –        | –                        |

De tre instabila testerna (avisering, betalning, kundregister) diagnostiserades och rättades
direkt den 4 december 2026, och var därefter röda 0 av 20 gånger. Se
`docs/teststrategi.md`, avsnittet Instabila tester.

## Regler

- Ett instabilt test körs aldrig om tills det blir grönt. Det diagnostiseras, rättas eller
  läggs här.
- Ett test i karantän hoppas över med `test.skip` och en kommentar som pekar hit.
- Varje rad har en orsak, en namngiven ansvarig och ett datum. Är datumet passerat rättas
  testet eller tas bort.
