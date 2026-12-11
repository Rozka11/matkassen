---
name: gen-testdata
description: Skapar syntetisk testdata för Matkassen med seed och kantfall. Använd när tester behöver kunder eller beställningar.
---

Skapa syntetisk testdata för Matkassen. $ARGUMENTS anger antal kunder och
seed, till exempel "200 42". Utan argument gäller 200 kunder och seed 42.

1. Kör `npx tsx verktyg/gen-testdata.ts --antal <antal> --seed <seed>`.
2. Läs rapporten som skrivs ut. Kontrollera att minst 5 procent av kunderna
   är kantfall.
3. Svara med rapporten och med vilken seed som användes, så att datan går
   att skapa igen.

Regler:

- Läs aldrig filer i prod-utdrag/. Testdata hämtas aldrig från riktiga
  kunder.
- Behövs ett nytt kantfall läggs det till i verktyg/testdata.ts, med en
  kommentar om varifrån det kommer.
- Ändra inte fördelningarna utan att säga det.
