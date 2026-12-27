# Memento 0.7.10 — saldo afstemmen

Basis Android: `bd007f3709b9417db5e9f0e61e7259e7fe8b696e`.

Goedgekeurd: permanente saldomomenten per rekening, peildatum begin van dag, afzonderlijk van inkomsten/uitgaven, optionele onvolledige registratie. Oude transacties blijven intact; latere boekingen tellen mee en ingehaalde oudere transacties veranderen het huidige anker niet. Saldo controleren blijft beschikbaar. Tests: pure financiële kern, negatieve opslagvalidatie, Android browserjourney met fictieve gegevens. Nog te verifiëren: lokale uitvoering (GitHub niet bereikbaar vanuit shell), browsergeometrie, toepasselijke Android-releasechecks en ondertekende APK. Geen echte gebruikersdata.

## Releaseherstel
Run 52055468071: pure finance- en browsertests geslaagd, preview gestopt op verouderde Life-bootstrapmarker in gedeelde opslagfixture. Oorzaak: oude testhelper verwachtte twee aangrenzende runtime-instructies; checklistmigratie staat inmiddels ertussen. Expliciete unieke grens in beide apps, echte opslag-/herstel-API blijft getest. Regressietest voor gewijzigde/missende/dubbele grens. Bestaande migratiesuite draait één keer in plan vóór build/browser, niet opnieuw in preview. Volledige CI en APK blijven verplicht; geen test overgeslagen.
