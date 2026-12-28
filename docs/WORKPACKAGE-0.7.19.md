# Werkpakket 0.7.19 — Afspraakeditor v26

- Besluit 28 december 2026: Jari: “Mee eens. Implementeer en publiceer.” Exact v26-prototype is bindende referentie; release Android expliciet toegestaan.
- Basis: gepubliceerde Android 0.7.18, releasebranch bba8968773c43c1b50e923efc0ae6c168699379b, geslaagde run 52192246253.
- Bevroren referentie: ChatGPT-bibliotheek /Memento/0.7.14/Daglijn/Memento-afspraakeditor-v26-referentie.zip (libfile_d829cda5dfe48191bd9994204a15d8de), ZIP SHA256 f683b09f4d9a8e5600b4e207ffc803591fb6c178e1724b96b56f1d2fe93005, HTML SHA256 632fd78bff518e8e1e1992878e467f5f331aac317d0243f402a8cac05c41483c. De oorspronkelijke referentie blijft ongewijzigd.

## Implementatie
- Compacte bestaande editorshell (56px header, vaste footer, zelfstandig scrollende inhoud); één bestaande renderer, behoud van veld-ID's en opslagroute.
- Titel, microfoon en bron; datum, tijd, hele dag, live duur, inline herhaling/herinneringen, locatie, notitie, status en beheer; bestaande eigen datum-/tijdkeuze, reeksafhandeling, validatie en native koppelingen behouden.
- Bestaande taakeditor v25 blijft in dezelfde gedeelde shell; geen wijziging van opslagcontract of externe Google-route.
- 48px titelveld in productie voor toegankelijkheid; status/hele dag als goedgekeurde schakelaar met volledig label als tikdoel.
- Gerichte regressieasserties voor schakelaargeometrie (voorheen vierkante checkbox), titel, duur, hele dag en behoud van begin/eindtijd bij opslag/herladen. Assetversies en cache bijgewerkt, releaseversie 0.7.19.

## Bewijs en grenzen
- Werkelijke JS/CSS uit debugartifact 18007444895 van 0.7.18 gecontroleerd op overeenkomst met releaseblobs; gemodificeerde productieblobs JS 45a17260a8f83de234151a455435dcaff1e1332f, CSS 0543e054dda963ff11c132ab8e7c81ce2ab1e76e.
- JS-syntaxcontrole en geïsoleerde Chromium-componentfixture met werkelijke gewijzigde productie-renderers/handlers en APK-stijlvolgorde geslaagd op 393×808, 360×700, 412×480. Fictieve data, gesimuleerde opslag/native brug; header 56, footer 68, titel 48, geen horizontale overflow of overlappende footer, scroll bij korte viewport; duur, hele dag met tijdbehoud, herhaling, meerdere herinneringen, locatie/notitie, ongeldige eindtijd en herstel, opslag via bestaande functie en geen JS-fouten in fixture. Schermbeelden zelf gecontroleerd; geen onafhankelijke reviewer beschikbaar.
- Geen volledige lokale apprun, fysieke A54, TalkBack, microfoon of echte notificatie getest. Geen claim op pixelidentieke productiepariteit. Nieuwe CI-regressies moeten op de volledige kandidaat draaien; bestaande officiële releaseworkflow bepaalt publicatie. Geen verlaagde veiligheidscontroles.
