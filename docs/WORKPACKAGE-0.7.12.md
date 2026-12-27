# 0.7.12 — herstel goedgekeurde instellingen
Basis b4118a31b3c49d1aa5d2d506106f0dd348fc0f1f, gepubliceerd 0.7.11. Gebruiker meldt 27 december dat niet alleen Loonperiodes en Back-up, maar het gehele instellingenpakket moet overeenkomen met de reeds goedgekeurde ontwerpen. Geen nieuwe ontwerpbeslissingen of publicatieautoriteit. De oorspronkelijke chatprototypes zijn bron; 0.7.11 visueel afgekeurd. Persoonlijke screenshots niet opgenomen.
## Acceptatie
1. Bestaand hoofdmenu behouden behalve goedgekeurde verwijdering Leven en hernoeming Categorieën. Detailheader compact, terug links, titel rechts; geen globale periodebalk.
2. Weergave: live fictieve Mijn dag-voorbeeld met drie gelijkwaardige themakeuzes op één rij, direct toepassen.
3. Persoonlijk: haptiek, standaardperiode inline keuzerijen, salarisdag live slider, geen verwacht inkomen/valuta/startbalanstekst; saldo afstemmen vanuit overzicht én Rekeningen.
4. Assistent: artistieke home, week/vrij/organiseren/importeren/undo, periode en domeintegels, privacyselectie, preview en expliciete toestemming; alle bestaande guardrails.
5. Back-up: compacte illustratie + status + primaire versleutelde handmatige actie, gezamenlijke herstel-/controlerijen, gesegmenteerde lokale herstelpunten, geavanceerde opties. Geen auto-back-up.
6. Privacy: PIN-only hero, inline timeoutkeuze, schermprivacy schakelaars, opslagstatus, geavanceerde reset; numerieke PIN-editor, geen biometrie.
7. Prullenbak: illustratie, teller, filters, compacte iconen/rijen, veilige bestaande purge. Categorieën: uitgaven/inkomsten, zoeken, plus, uitklappen en inline bewerken.
8. Loonperiodes: segmenten in plaats van permanente dropdowns, pijl/swipe en selecteerbare datum, compacte resultaatkaart echte grafiek alleen bij gegevens, gegroepeerde rijen, export onderaan, automatische/handmatige controles behouden. Geen lege grafiek.
## Voortgang
Eerste implementatie op werkbranch: alle genoemde detailroutes aangepast, echte segmenten en inline opties, compacte hero en gegroepeerde rijen. Geen wijziging in financiële berekeningen of bestaande beveiligingshandlers. Hersteltest uit 0.7.11 overgenomen. JS-syntax gecontroleerd. Exacte oorspronkelijke uitvoerbare prototypes niet als bestand opgeslagen; eerdere chatontwerpen blijven normatief, geen claim op pixelidentieke overeenkomst. Nog nodig: echte browserbeelden van alle schermen en relevante geopende toestanden vergelijken, native PIN/haptiek, volledige relevante eindcontrole en expliciete publicatieopdracht.

Gerichte QA: werkelijke 393px schermen, assistant consent/import/undo, back-up acties en wachtwoordvenster, prullenbakrestore, periodekeuze/slider, categorie open/editor, periode segmenten en handmatige afsluiting/versiehistorie. Geen Android-release. Native specifieke schermen nog afzonderlijk te verifiëren.

Run 52065810168: core and 393px journeys passed, 31 actual browser screenshots inspected. Residual legacy primary-button colors, gray password actions, nested restore panels and backup file chooser corrected; assistant preview uses labelled fields, subcategory editor at clicked row, native haptic merged with preferences. Additional native bridge simulation tests real JS/CSS but not physical Android security. Still no release.

Loonperiodes: ook bevestigen salaris, review, historie en export nu inline in plaats van oude algemene modals. Bestaande datum-/transactie-/afsluitings-/exporthandlers en controleasserties behouden. Geen publicatie.

Run 52066400459 en 52066559657 groen; daadwerkelijke browserbeelden inclusief gesimuleerde native UI opgehaald en bekeken. Inline salarisflow, onveranderde transacties, versiehistorie en export bewezen in 393px browser. Laatste beeldcorrectie: rechts uitgelijnde schermprivacyschakelaars, uitsluitend zichtbare PIN-punten/keypad (toegankelijk verborgen toetsenbordinvoer), geopend periodepaneel in beeld. Native fysieke werking nog niet geverifieerd; geen release.

Run 52066799108 geslaagd op exacte werkpakket-head b881f1828641f6c842b4272243967ed1b7fb8ef0; laatste 393px schermbeelden opgehaald en bekeken, compacte periode- en back-upbediening en gesimuleerde native PIN/schakelaars zichtbaar. Oorspronkelijke uitvoerbare prototypes ontbreken als bevroren referentie: exacte prototypefideliteit niet geverifieerd. Fysieke Android-werking niet geverifieerd. Jari geeft op 27 december expliciet opdracht de app met het ontwikkelpakket te updaten. Reguliere Android-releasepoort blijft intact; publicatie nog niet bevestigd.
