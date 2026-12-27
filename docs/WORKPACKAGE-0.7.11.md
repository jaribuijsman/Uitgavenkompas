# Werkpakket 0.7.11 — instellingen Signature 2.0
Basis: f489b057beaace3393604f5ca6ea2006c9f2188c (gepubliceerde Android 0.7.10). Bron akkoord: gesprek 27 december 2026; individuele prototypes 01–09 en opdracht “Dan zijn we er toch? Kan je deze update uitvoeren. Behoud je wel aan de afgesproken ontwerpen.” Geen persoonlijke screenshots of gegevens in repository. Originele interactieve chatprototypes zijn referentie; onderstaande reconstructie beschrijft de expliciete afspraken, geen claim op pixelidentieke referentie.
 
## Acceptatie (8 criteria)
1. Instellingen: compacte terugpijl links/titel rechts, geen globale financiële filters op instellingen, geen kaarten-in-kaarten of permanent geopende formulieren. 393px; alle interacties ≥44px, opgeslagen waarde onmiddellijk zichtbaar; geen duplicatie tussen Leven en Financiën. Leven-snelkoppeling verwijderen; Categorieën zelfstandig; Loonperiodes financieel bereikbaar.
2. Weergave: live voorbeeld Mijn dag, routine 3/5, slaap 7u24m, meditatie 12m; drie visuele keuzes Bosgroen/Glas/Super Dark, bestaande opslag en onmiddellijke wijziging. Geen nieuwe thema's of losse achtergrondkeuze.
3. Voorkeuren: haptiekschakelaar; standaardperiode inline keuze; salarisdag inline 1–31. Alleen actuele gegevens in kasraming, geen verwacht maandinkomen; historische data niet wissen. Startsaldotekst en enkelvoudige valutaselectie weg. Saldo afstemmen vanuit Rekeningen en direct dashboard, per rekening; bestaande datumankerlogica behouden.
4. Assistent: Weekreflectie (7 dagen), Vrije analyse (7/30/aangepast), Organiseren; selecteer afzonderlijke domeinen, eigen vraag, inspecteer concrete export, expliciet akkoord; prompt in export, JSON handmatige fallback, Android-deelmenu uitsluitend indien aantoonbaar ondersteund; persoonlijke reflecties niet vooraf geselecteerd, lees-only analyse, bestaande toegestane importvelden/expected/undo intact. Voorstelcontrole per item, bevestigen, fout/leeg/herstellen.
5. Back-up: handmatig, versleuteld standaard; laatste geregistreerde exportdatum eerlijk; export, herstel, controle, lokale herstelpunten; oudere formaten en afzonderlijke exports onder geavanceerd; CSV bij Transacties; demomodus uit menu zonder onbedoelde gegevensmutatie.
6. Privacy: uitsluitend PIN, huidig/nieuw/herhaal met compacte numerieke bediening; automatisch vergrendelen 0/1/5/15/30/handmatig; schermprivacy switches met recents afhankelijkheid; noodzakelijke privacyinformatie, opslagdetails en vernietigende reset afgeschermd, geen biometrie.
7. Prullenbak: centraal Leven/Financiën, filters, afzonderlijke veilige restore; bestaande domeinroutes behouden; gezamenlijk definitief legen via bestaande expliciete VERWIJDEREN bevestiging en bijlage-/back-upbewaking; geen auto purge. Categorieën: uitgaven/inkomsten, zoeken, plus, compacte uitklapbare subcategorieën, inline naam/subcategorie toevoegen of bewerken, bestaande referentie-/validatiebeveiliging.
8. Loonperiodes: pijlen/swipe + scope, compacte periode-resultaat kaart en grafiek, details, bevestiging bestaande salarisboeking of datum zonder dubbel inkomen, periodehistorie en JSON/CSV; automatisch doorgaan naar actuele periode, alleen aantoonbaar complete gecontroleerde periodes automatisch afsluiten; handmatige correctie/herafsluiting; onvolledige/voorlopige periodes nooit als compleet. Geen fictieve salarisdatums of transacties.

## Status
Ontwerp goedgekeurd; implementatie en echte 393px scherm-/interactieverificatie nog open. Volledige app niet publiceren zolang acceptatiecriteria ontbreken. Geen persoonlijke data gebruikt. Werkbranch zonder automatische Android-release.

### Eerste implementatietranche
Weergave live preview, compacte instellingenrouting, voorkeuren (inkomensraming verwijderd), categorieën inline met bestaande referentiebeveiliging, directe rekeningactie dashboard, compacte back-up/privacypresentatie. Syntax gecontroleerd in JS-isolate. Centrale prullenbak-bridge, privacy PIN-bediening, uitgebreide assistent, salarisautomatisering en echte browserverificatie nog open. Niet publiceren.

### Tweede implementatietranche (core)
Assistent: afzonderlijke gedateerde, expliciet geselecteerde analyseprojectie met privacytest; centraal prullenbak read/restore voor alle bestaande soft-delete types met validatie en bestaande gezamenlijke purge. Syntax en pure privacyprojectie geslaagd; assistentinterface en browser/Android nog open. Niet publiceren.

### Assistentinterface
Home met Weekreflectie/Vrije analyse/Organiseren, tijdselectie, domeinkeuze, exacte exportpreview, expliciete toestemming, download inclusief instructie en optionele bestanddeling uitsluitend via beschikbare Web Share API. Bestaande voorstelreview/undo intact. Syntaxis geslaagd; echte browserflow nog niet bewezen.

### Privacy en periodes
PIN-stappen via bestaande native change API; switches; periodepijlen en swipe, echte verhouding inkomsten/netto-uitgaven, behoud bestaande salarisboeking/handmatige review/export/versies. Automatische herkenning uitsluitend unieke geboekte categorie Salaris op persoonlijke rekening in actuele maand; bestaande bevestigingen blijven staan. Automatische afsluiting uitsluitend afgelopen bevestigde periode met alle scope-rekeningen aantoonbaar op de eindgrens afgestemd en overeenkomend, geen ontbrekende periode; geen automatische hersluiting. Handmatige controle blijft. Syntax en pure veiligheidsgevallen geslaagd. Browser-, echte native- en prototypeverificatie nog open.

- CSV-import/export verplaatst naar Transacties; categorie-invoer sluit na opslaan; dagwissel ook tijdens geopend scherm; backupdatum expliciet als klaargezette export. Assistent-browsertest aangepast aan daadwerkelijke nieuwe routes en toestemming.

- Run 52063001571: opslag/migratie en assistent-core groen; browser stopte vóór instellingen op verouderde menurasterselector (instellingen staat in #mementoMenuSettings). Correctie test gebruikt echte knop, bewaart 393px schermen en behoudt toestemmings-/restoreasserties. Lokale Chromium-navigatie werd door containerbeleid geblokkeerd; browsercontrole via GitHub runner.

- Run 52063230482 geslaagd. Werkelijke 393px schermen geïnspecteerd: drie themakeuzes stonden op twee rijen door oudere superdark-CSS; keuzetegels assistent liepen tegen de selectie-indicator; periodepagina kon met verborgen titel openen. Gerichte reparatie en geometrieasserties toegevoegd. Native PIN/haptiek niet bewezen met browserbeelden.

- Run 52063529637: gerichte mobiele test en geometrieasserties groen; 393px schermbeelden daadwerkelijk opgehaald en bekeken, geconstateerde drie afwijkingen hersteld. Publicatie door Jari expliciet opgedragen. Reguliere Android releasecontrole inclusief migratie, browser en native QA blijft verplicht. Fysiek toestel niet gecontroleerd.
