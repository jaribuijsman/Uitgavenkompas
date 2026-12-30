# WORKPACKAGE 0.7.40 — Knowledge-herstelaudit

**Status: definitieve kandidaat geslaagd; promotie gestart, publicatie nog te verifiëren.** Ontwikkelbranch `work/memento-0.7.40`, basis `a2051d41d4945e6996f3415f9f364b503211c16e`. Gepubliceerde versie blijft 0.7.39. Opdracht 30 december 2026: volledige afronding door ChatGPT zelf, implementatie en publicatie na groene poorten, geen Codex. Geen versie- of releasewijziging zolang dit pakket niet compleet is.

## Acceptatie (alleen geheel groen bij werkelijk bewijs)

1. Audits 01–07: exacte goedgekeurde referenties en functiepariteit inclusief Atlas-leesstand, navigatie, terugkeer, gekoppelde vervolgacties. OPEN.
2. Audit 08: alle items bereikbaar, behoud van IDs, relaties en selectie, één leesrenderer en eigenschappen per verzameling; pariteit presets, weergaven, filters, berekeningen. DEELS: bereikbaarheid, relatiekeuze en gedeelde leesrenderer lokaal bewezen; volledige pariteit en geïntegreerde acceptatie OPEN.
3. Audit 09: veilige importpreview, hiërarchie, bronidentiteit, herimport, staging, rollback, bijlagen en conflicten. DEELS: lokaal gewijzigde bron beschermd; volledige hiërarchie, preview en opslag-/integratiebewijs OPEN.
4. Audits 10–11: exact goedgekeurde Schrijfblad v04 en Sjablonen B, pariteit invoer/blokken/templates. OPEN.
5. Behoud data, schema, overige domeinen, backup/restore, offline en toegankelijkheid. Geen schemawijziging in huidige patch; integrale verificatie OPEN.
6. Visuele en interactieacceptatie op exacte Android-kandidaat, SuperDark/Contour/Signature en systeemgedrag. OPEN.
7. Onafhankelijke read-only review of gedocumenteerde tegencontrole, brongebonden bewijs, alle verplichte CI-poorten. OPEN.
8. Eenmalige definitieve ondertekende APK, gecontroleerde promotie en gepubliceerde release. OPEN.

## Uitgevoerde correcties
- Atlas: gewone en slimme notities gebruiken één leesrenderer. Lijst, tabel en galerij openen deze direct; eigenschappen per verzameling, volledige inhoud, bijlagen, beheeracties en terugkeercontext blijven beschikbaar. Bestaande journalroute behouden.
- `assets/memento-knowledge.js`: paginering per 30 in gewone lijsten, Inbox en slimme lijst/tabel/galerij; handmatige sortering blijft onbegrensd, bord en kalender ongewijzigd. Bestaande notitie koppelen doorzoekt de volledige set. Relaties: volledige zoekbare lijst met tijdelijke selectie, annuleren, expliciete bewaring, conflict- en opslagfoutbescherming.
- `assets/memento-knowledge-workspace.js`: bestaande niet-beschikbare relaties behouden, nieuwe ongeldige relaties weigeren.
- `assets/memento-knowledge-notion-import.js`: expliciete update alleen wanneer de laatst geïmporteerde revisie aantoonbaar nog intact is. Onbekende provenance en lokaal gewijzigde notities: behouden of bewuste kopie; hercontrole bij commit vóór staging. Geen datamigratie.
- `assets/memento-knowledge.css`: compacte paginering en relatiedialoog; titel/header gecorrigeerd na lokale visuele controle.
- `tests/knowledge-3-core.test.cjs`: drie gerichte regressietests toegevoegd aan bestaande suite; volledige suite nog niet uitgevoerd.

## Werkelijk bewijs 30 december
De APK-webbundel van 0.7.39 werd uit het bestaande releaseartifact gehaald; SHA-vergelijking bevestigde exact overeenkomende Git-blobs voor de geraakte productbestanden. Geen volledige clone beschikbaar (DNS); lokale HTTP-browserroute geblokkeerd. Geïsoleerde Chromium-tests met echte modules en fictieve gegevens/mockbridge op 393 CSS-px, en Node met echte Notion-parser/core en mockopslag, zijn uitgevoerd. Dit is geen volwaardige Android- of productieopslagtest.
- Baseline: 100 van 171 notities zichtbaar, opgeslagen relatie buiten selectielimiet ontbreekt in keuzelijst, lokaal gewijzigd importrecord overschrijfbaar.
- Definitieve productbytes: pagina's, terugkeer vanuit smart-detail, volledige zoekset, tabel/galerij, koppelen met behoud van primaire map/ID, Inbox; relatie annuleren, 168 kandidaten, opslagfout, selectie behouden, stale draft en nieuwe gearchiveerde doelen weigeren; herimport met ongewijzigde revisie, wijziging tussen preview en commit, gewijzigde lokale bron zonder metadata/blobmutatie, expliciete kopie, doublure, ontbrekende provenance. Alle drie lokaal uitgevoerde testreeksen exit 0.
- Git-blobs definitieve geteste bytes: JS `1926555866c241ba7aa60462c75c35345f2af423`, CSS `d0a97fd3387e3ba0dba468a8183faeab0de772b2`, workspace `c12041d191e6c9b375da1c155f170c543ac5db78`, importer `5f7df13f16be42fea651d731754d6833a4b7a309`. Node-syntaxcontrole op gewijzigde JS geslaagd.
- Privébewijspakket in ChatGPT-gesprek: originele testlogs, scripts, patch en screenshot. Geen persoonlijke data of private ontwerpreferenties in repository.
- Nog te doen: ontbrekende exacte referenties/matrices 01–02 ophalen, resterende toepasselijke documentatie-/functieaudit afronden; alle open acceptatiepunten uitvoeren, volledige bestaande regressies inclusief nieuwe tests, 393px kandidaatbeelden, Android-back/IME/TalkBack, echte opslag/backup/restore en reguliere releasepoorten. Geen claim dat de integrale bron- en visuele acceptatie is voltooid. Geen quality-gate als groen geregistreerd.

## Vervolg 30 december — Atlas-leesstand
- Geteste productblobs: JS `5da09977f83bffa7f834d48f7af8efc742ce855c`, CSS `ddbdc7bb340cd53b1f82b729579284fd9f0189a7`.
- Lokale geïsoleerde Chromium-test met echte modules en fictieve mockbridge: directe gedeelde leesstand; globale navigatie verborgen; checklist en mislukte schrijfoperatie; eigenschappen per verzameling op één notitie-ID; locatiekeuze annuleren; AI en contextmenu; lijst/tabel/galerij en terugkeer; expliciete legacy-bewerking; 360px overflow en runtimefouten. Exit 0. JS-syntaxcontrole geslaagd. Geen echte Android- of productieopslagtest.
- Bestaande geïntegreerde test aangepast aan uitklapbare Gegevens zonder statusassertie te schrappen; uitvoering daarvan nog OPEN. Geen volledige functiepariteit of visuele acceptatie geclaimd. Geen kandidaat of publicatie gestart.

## Testsanering 30 december — Atlas-leesstand
- [Visual Review 52752087579](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52752087579) op `4cd407fc8cfa161947cdee1c1e19cc690d87e624`: contracts-core geslaagd; 360/393/412/480 browserjobs dezelfde timeout op `.kc-direct-editor` in `tests/helpers/knowledge-portal-browser-checks.cjs:89`. De huidige `renderDetail` opent bij actief Knowledge Workspace aantoonbaar `renderAtlasReader`; de directe editverwachting is dus verouderd, niet bewijs van een runtime- of opslagdefect.
- Testcorrectie `5c9a962e4ffc3108f096e29f5cc94f9c76d18024`: de oude directe editor en optionele legacy titel-fold niet meer als voorwaarde voor de actuele leesroute testen. Nieuwe controle: opgeslagen titel/inhoud en labels in de leesstand, geen directe editor, passage via contextmenu, expliciete bewerkactie met behoud van titel/inhoud, terugkeer en ongewijzigde records. Recept-/schaal-/kookroute, ZIP/IndexedDB, Notion, opslag-, overige domein- en financiële assertions behouden. De bestaande gedeelde testrunner en CI-selectie blijven intact. Twaalf relevante test-/visual-consumenten gecontroleerd op de oude selector, screenshotnamen en foldtekst: geen aanvullende treffers.
- Broncorrectie teruggelezen en vergeleken met actuele renderer/handlers. Uitvoering geslaagd: [Visual Review 52756424662](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52756424662), bron `656bfabc66fc03592bcf19a3ccf217922d71abd1`; contracts-core en alle vier browserjobs groen. Geldig voor deze bron, geen volledige Android-acceptatie. Geen herstart van de oude commit, geen kandidaat, publicatie of gewijzigde veiligheidsgrens. Overige open herstelwerkzaamheden blijven OPEN.

## Vervolg — Audit 04 Inbox
- Voorbereiding: exacte v02 in het gecontroleerde private herstelpakket (SHA256SUMS geslaagd), actuele 393px CI-artifact `knowledge-393` (18243218751), werkbranch `656bfabc66fc03592bcf19a3ccf217922d71abd1`, AGENTS/DESIGN, Signature, Android UX en relevante skills. Afwijking: permanente tabs, dubbele kop en ontbrekende Verwerken-route. De bestaande ordenroute ging bij annuleren naar het hoofdscherm en bij bewaren naar de reader, niet de oorspronkelijke lijst.
- Vervang permanente tabs door toegankelijk Notitielijsten-menu met dezelfde bestemmingen en Prullenbak; compacte telling, filtericoon, Verwerken/Stop verwerken op de bestaande inline ontvouwing. Behoud zoek-, sorteer-, filter-, pagina-, AI-, bewerk-, archief- en verwijderroutes. Ordenen bewaart de oorspronkelijke lijst en scrollpositie bij annuleren/bewaren; bestaande W.setLocations en bewaakte opslag ongewijzigd. Geen schemawijziging.
- Gerichte assertions aan de bestaande Knowledge-journey toegevoegd: menu, alternatieve lijstnaam, verwerken/stoppen, annuleren van ordenen zonder notitiemutatie en behoud van ontvouwde notitie. JS en testbron syntactisch geparseerd in V8. Runtime, visuele vergelijking en volledige Android-acceptatie OPEN; geen extra workflow gestart vóór definitieve kandidaat.

## Vervolg — Audit 02/03 mappen en navigatie (afgebakend)
- Exacte Audit 02 vergelijking-PNG en Mappenbeheer v03 HTML uit het geverifieerde herstelpakket geraadpleegd; actuele 393px kandidaatbeelden tonen bestaande vlakke broodkruimel en beheerroute. De gewone en slimme map delen nu één stabiele-ID voorouderroute; alle voorouders zijn bereikbaar. Geen verplaatsing/migratie van bestaande mappen.
- Bestaande workspace-mapboom krijgt compacte zoekbediening, hoofdmaptelling, ingeklapte hiërarchie met automatische zoekcontext zonder opslagwrites, contextopties en stille terugkeer naar beheer na bewaren/annuleren. Bestaande archief/herstel/ordening en import zijn bereikbaar. Geen nieuwe schema- of opslaglogica; bestaande expliciete bewerk- en volgorderoutes blijven eigenaar. Volledige v03-pariteit (illustratie, staged order en zichtbaarheid) nog OPEN.
- Bestaande Knowledge-journey uitgebreid met zoek/mapopties, annuleren en behoud van maprecords. JS/testsyntax geparseerd in V8; geïntegreerde werking/visuele acceptatie niet bewezen. Geen extra CI gestart.

## Tegencontrole huidige deelimplementatie
- Inbox-commit `99a953697765419c0aa8a9e1e1fbbf1acdf7f771`, mapbeheercommit `2e8b08f502dcb4d2ccb33cdeb78622df31133bdb`. Bij bronreview één onjuist relatief geneste Playwright-locator gecorrigeerd in `1bf384f55f85a3c0606af72221f5908c6d84d9f3`.
- Actuele JS en browserhelper opnieuw syntactisch geparseerd. Geïsoleerde uitvoer van de actuele managementMatches/atlasPath-functies met fictieve records en mockhelpers: vijf controles groen (identiteiten bij gelijke namen, voorouders behouden/uitvouwen, lege zoekopdracht, volgorde kruimelpad, cyclusbeveiliging). Geen bewijs van Android-runtime of volledige visuele/functiepariteit.
- Directe Git-clone opnieuw geblokkeerd door DNS; GitHub-connector werkt. Referentiehashes van het private herstelpakket gecontroleerd. De geslaagde Visual Review van `656bfabc` geldt voor die versie; de latere wijzigingen vereisen toepasselijke verificatie op hun uiteindelijke bron.
- Geen releaseversie verhoogd, geen releasebranch gewijzigd. Open criteria blijven open. Geen dubbele volledige test gestart; definitieve kandidaat pas na volledige implementatie en bewezen voorbereiding.

## CI-omgeving — expliciete reviewcheckpoint
- Structurele oplossing voor geblokkeerde lokale Git/Chromium en ontbrekende workflow-dispatchactie: bestaande Visual Review kan op `work/memento-<versie>` via exact commitsubject `Review Android knowledge` (of icons/journal/fitness) worden gestart, standaard 393px, optioneel ` matrix`. Gewone pushes laten jobs overslaan. Centrale fail-closed routing in tests/ci-plan.cjs, regressiecontract in bestaande ci-plan-regression; handmatige modes, kandidaat, signing, release en bestaande controles behouden. Geen wijziging productcode of versie door deze toolingcorrectie.
- Bewijs: checkpointrouter lokaal in geïsoleerde V8 gevalideerd; werkelijk GitHub-trigger- en jobbewijs volgt uit deze commit, nog niet groen gemeld. De test op de actuele Knowledge-bron is gericht en geen Android-acceptatie.

- Werkelijke uitvoering: [Visual Review 52760970872](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52760970872), event push, exact `b6e5630441834164de66a5864ae45ea3f6095dd6`, alle drie uitgevoerde jobs geslaagd (route, contracts-core, specialist-browser 393). Artifact `knowledge-393` (18244757764). Kandidaat en werkpakket-QA overgeslagen. Vier toolingbestanden op vaste Android-branch geïntegreerd in `57089de6267d7662398e92862c9f14be9788f0fa`, alleen tooling en roadmap. Geen APK of appversie gewijzigd. Bestaande werkbranch bijgewerkt met die releasebranch als tweede ouder; overige productcode identiek aan de geteste commit. Geen nieuwe review gestart voor docs-only. Volledige Android-acceptatie en resterende implementatie blijven open.

## Vervolg — Audit 09 Notion-hiërarchie
- Bron `89013104f02bd9cd150426806a7b44e277a253ba`; exacte herstelpakketreferenties en checksummanifest opnieuw gecontroleerd. De huidige importeur gebruikte één bestemming; bronpad werd alleen als herkomst bewaard. Nu expliciete hiërarchiepreview voor ZIP-paden (inclusief bijbehorende pagina- en CSV-mappen), keuze bestaande lokale map of aparte map, geen samenvoeging op naam. Diepte blijft maximaal drie bestaande mapniveaus; te diepe takken blokkeren totdat bewust een geldige bestemming is gekozen. Gebruiker kan expliciet één bestemming kiezen. Bron-ID waar bewijsbaar; eerdere stabiele mappings hergebruiken alleen bij unieke geldige mapping onder verwachte ouder. Naamconflict krijgt zichtbare aparte naam.
- Preview schrijft niets; de exacte selectie/route wordt onder het bestaande importtoken vóór staging en metadata-commit herberekend. Nieuwe mappen en notities worden in dezelfde bewaakte metadata-commit geschreven; bestaande note-ID, revisie-, snapshot-, stage-/recover- en rollbackgrenzen behouden. Optionele historische folderMappings gevalideerd; geen destructieve migratie. Rollback behoudt mappen expliciet (geen cascade of verwijderen van mogelijk gebruikte map). De UI toont bron-/bestemmingspad, mappingkeuze, eventuele dieptefout en resultaatmappen.
- Twee gerichte core-tests toegevoegd aan bestaande suite (ZIP-hiërarchie, conflictscheiding, reimport, backup, diepte, stale preview, expliciet directe bestemming). Knowledge Review draait nu ook die bestaande core-suite. Geen APK gestart; gerichte runtimeverificatie volgt.

## UI-herstel na Notion-core
- Notion review [52762914530](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52762914530) op `45102c9`: router, core (incl. beide nieuwe hiërarchie-tests) en 393-browser geslaagd.
- Visuele vergelijking met goedgekeurde referenties en daadwerkelijk 393px-bewijs uit 52760970872: rustiger Knowledge-bosachtergrond (artwork behouden), compacte HQ-kaarten en tokenkleuren, eigen Mappenbeheer-scrollroute zonder globale Plus/nav, Schrijfblad-v04-oppervlak, Inbox-acties met Contour, Ritual rustige begeleide navigatie. Bestaande lokale/Notion-mapping, gebruikerkeuzes, inhoud, editor- en template-IDs blijven behouden.
- Notion-mapkeuze blijft zichtbaar na herberekening. Uitgebreide browserjourney voor ZIP-hiërarchie en extra screenshots van AI Hub en B-bibliotheek. Geen nieuwe productfuncties buiten herstel.

- [Matrixreview 52764182935](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52764182935): core groen; browser liep pas bij nieuwe ZIP-testfixture vast (`Buffer.from(Blob)`). Test converteert nu via `await arrayBuffer()`. Mapvolgorde vanuit beheer is tijdelijk tot expliciet Opslaan; annuleren schrijft niets. Onder bewaakte write wordt de oorspronkelijke siblinglijst/revisie opnieuw gecontroleerd. De bestaande sorteeractie buiten beheer blijft ongewijzigd.

## Laatste visuele tegencontrole
- [Review 52764543893](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52764543893) op `da36ae0`: core en alle vier browserbreedtes 360/393/412/480 geslaagd. Artifact 18247375268 (393px) gedownload, echte beeldstaten naast de exacte privé-referenties beoordeeld. Functionele routes voor hiërarchie, staged sort-cancel, AI, B-sjablonen, reader, Ritual en schrijfblad doorlopen. Geconstateerde verbeterpunten: hoofdkwartierbeheer met overlappende globale navigatie; AI-groepsrijen door specificiteit nog afzonderlijke zware kaarten; B-bibliotheek geen schermvullende compositie; bosbeeld sterker dan referentie. Correcties bij bestaande render-/CSS-eigenaren: beheer zonder globale nav, compacte AI-bronrij met Beheren en zes groepstellingen, gedeeld lijstvlak, schermvullende B-bibliotheek, rustigere achtergrond. Geen verandering AI-prompts, deeltoestemming of opslaggedrag.

## Definitieve bronvoorbereiding 0.7.40
- Laatste cascadecontrole: SuperDark is eigenaar van de scene-veil. Verplaats de Knowledge-specifieke veil naar die bestaande eigenaar; gedeelde glass.css terug op ongewijzigde releasebasis. Alleen het Knowledge-scherm wordt rustiger, artwork en alle andere thema-/domeinregels blijven behouden.
- Versie eenmalig verhoogd naar 0.7.40; Android-build gebruikt package.json, genereert native versie-URL's en retireert oude PWA-worker volgens bestaande code. De gewijzigde gedeelde asset-URL's in index en CORE exact gesynchroniseerd en cache v252; worker-lifecycle ongewijzigd. Geen dependency-/key-/signing-/nativewijziging.
- Review op `ed84035` loopt bij vastlegging. Definitieve bytes krijgen de verplichte kandidaatcontrole; visuele acceptatie pas na beoordeling van het werkelijke kandidaatartifact. Geen publicatie geclaimd.

## Kandidaat 0.7.40 — scope, bewijs en resterende verificatie
- Actuele basis vaste branch `2c4128fda6065e52ded489668bea3cb314e20b52`; daadwerkelijk gepubliceerde baseline tag android-v0.7.39 `5b1fabeff955e1c0cfb7257bd27568d762d2dd96`. Laatste bron `bc2cb73161b0deedc33e1f858dd4f9fd1a33b9c2`. Diff 19 paden uitsluitend Knowledge-herstel, Ritual-css, SuperDark Knowledge-scene, gesynchroniseerde cache/versie, gerichte tests en bestaande logs. Geen wijziging aan signing, rechten, financieel model, native bridge, dependencies of user data.
- Autorisatie: Jari, 30 december 2026, expliciet volledige implementatie/publicatie van 0.7.40, eerder ook bevoegdheid om procedurele hindernissen te vereenvoudigen met behoud veiligheid. Alle oorspronkelijke ontwerpkeuzes blijven leidend. Bronvoorbereiding: actuele AGENTS, DESIGN, productbesluiten, toepasselijke Signature/Android UX/gegevensveiligheid, CI-planner, workflows en Memento Skills geraadpleegd; exacte herstelpakket en SHA256SUMS gecontroleerd. Voor 01/02 beschikbare goedgekeurde vergelijkingsbeelden gebruikt; geen afzonderlijke HTML voor die twee gevonden. Geen nieuw ontwerp of extra productfunctie.
- 01–07: bestaande HQ-cover/visibility/Notion-bestemming expliciet gehouden, overzicht, management, Inbox, één Atlas-lezer, contextselectie/AI-resultaat, Ritual en terugkeer hersteld/behouden. 08: volledige paginering/relatiekeuze, bestaande veldtypen/views behouden, geen nieuwe eigenaar. 09: herimportbescherming, ZIP-padpreview en expliciete lokale mapping, atomaire import, bestaande staging/backup/rollback; diepere exporttakken vragen bewuste geldige mapping (max drie lokale niveaus). 10–11: oorspronkelijke schrijf-/sjabloonrenderers, behouden blokken, B-voorvertoning inline, full-screen bibliotheek en bestaande favorieten/recent/eigen/picker; geen reconstructie van persoonlijke data.
- Werkelijke gerichte preflight: [52764543893](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52764543893) core + vier schermbreedtes groen, [52765099884](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52765099884) core + 393px groen; artifacts 18247375268 en 18246912048 gedownload en daadwerkelijk bekeken. Core: nieuwe importer/backup/relatie-/conflictgevallen. Browser: geselecteerde AI-context, linked result, B-insert, editor concept/keyboard korte viewport, drag-annuleren, normale en slimme reader, lijst/tabel, nested ZIP-import, resultaat, rollback en Ritual-save. Laatste diff na groene review beperkt tot versie/cache-URL's en Knowledge-specifieke scene-veil bij werkelijke SuperDark-eigenaar; verplichte eindcontrole op exacte bron. Tweede eigen tegencontrole (geen onafhankelijk agent): testfixture Blob/Buffer gecorrigeerd, screenshot-discrepanties en CSS-specificiteit opgelost, mapping-conflict/rollback en private-data-grens beoordeeld. Geen bekende blokkerende functionele fout in geteste scope; kleine compositie-/labelverschillen, behoud van bestaande kaartbewerking en handmatige mapkeuze waar geen bewezen ID; niet iedere historische demo-interactie individueel gereproduceerd. Fysieke A54/TalkBack/echte gebruikersdata niet getest. Geïntegreerde Android QA en finale kandidaatbeeldvergelijking nog open; geen groenstelling daarvan vooraf.

```quality-gate
{
  "schema": 1,
  "version": "0.7.40",
  "baseline": "5b1fabeff955e1c0cfb7257bd27568d762d2dd96",
  "sourceCommit": "a40d1fd58c58c6812929cd12a6180149fdf450c8",
  "scope": "Geautoriseerd Knowledge-herstelscope 01–11, bestaande functie-eigenaars behouden; definitieve kandidaat met volledige toepasselijke Android-veiligheidscontrole",
  "authorization": "Jari, ChatGPT-opdracht 30 december 2026: @Memento Skills Volledig implementeren en publiceren van 0.7.40.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Werkpakket: Tegencontrole, Laatste visuele tegencontrole, Kandidaat 0.7.40; echte review-artifacts 18247375268 en 18246912048."
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "Kandidaat 0.7.40: actuele branch, baseline, toepasselijke AGENTS/DESIGN/skills/productbronnen, exacte referentiechecksums en echte voorafbeelden"
      ]
    },
    "design": {
      "status": "pass",
      "evidence": [
        "Bestaand goedgekeurd herstelpakket 01–11; functiematrix, behouden eigenaars, expliciete ID-mapping en guarded commit, concrete correcties en gerichte journeys in dit werkpakket. Geen nieuw ontwerp."
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "Gerichte preflight 52764543893 en 52765099884; definitieve bron diff/syntax/assetcontrole en tweede eigen review. Volledige kandidaatcontrole volgt, niet vooraf groen gemeld.",
        "Triggerdiagnose: docs-only evidencecommit 057fdfe startte geen android-build door ontbrekend WORKPACKAGE-pad. Alleen pathfilter toegevoegd in 2d01017; bestaande commit-prefix, plan, beveiligings- en signing-poorten ongewijzigd.",
        "Kandidaat 52765867099: build, alle vier browserbreedtes en day/fitness/settings/knowledge groen; offline upgrade-test verwachtte ten onrechte globale navigatie in immersieve lezer. Hersteld met echte terugroute en extra asserties. Android-header cascade gecorrigeerd, daarom nieuwe volledige kandidaat.",
        "Definitieve kandidaat 52766811979, poging 2, voltooid success; alle 13 vereiste jobs groen inclusief beide Android 15 emulatortests; signed artifact 18246843795 beschikbaar. Alleen mindfulness na CDP-timeout herstart; overige bewijs en APK hergebruikt."
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Werkelijke definitieve 393px Android-bundelbeelden uit kandidaat 52766811979, Knowledge-artifact 18247886182; beoordeeld in voorafgaande uitvoeringssessie naast de eerder gecontroleerde exacte herstelreferenties. Atlas immersieve chrome gecorrigeerd en zichtbaar bevestigd. Eerdere vergelijkingen 18246912048 en 18247375268; vier kandidaatbreedtes geslaagd. Kleine compositie-/labelverschillen geregistreerd; fysieke A54/TalkBack niet getest."
      ]
    }
  }
}
```

- Kandidaattrigger gerepareerd: `.github/workflows/android-build.yml` bevat nu `docs/WORKPACKAGE-*.md` naast bestaande productpaden. De noodzakelijke brongebonden eindreceipt kan daardoor een candidate-run starten zonder kunstmatige productwijziging. De reeds bestaande prefix-, plan- en releasechecks blijven beslissend. Definitieve bron inclusief trigger: `2d010175aa292b061c8ad2c014e792075230bc29`.

## Kandidaatherstel
52765867099: opslagjob stopte bij onzichtbare globale taaknavigatie direct na het openen van de immersieve lezer. Geen aangetoond dataverlies; volledige offline datavergelijking bleef daardoor onbereikt. Test gebruikt nu de echte terugknop en bewaart alle bestaande upgrade-asserties. De native header had een display-override; uitsluitend binnen de Atlas-lezer nu alle globale chrome verborgen, top-inset behouden. Bron 73dc322401755fe3657abb6198959a60cdb5d919; nieuwe kandidaat vereist wegens CSS-wijziging. Native acceptatie en definitief beeldbewijs nog open.

## Definitieve kandidaat — 30 december 2026
- [52766811979](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52766811979), poging 2, bron `a40d1fd58c58c6812929cd12a6180149fdf450c8`: alle 13 vereiste jobs geslaagd. Opslagupgrade inclusief bestaande data, PIN, bijlagehash en negatieve cachetests groen. De eerste mindfulness CDP-timeout is door uitsluitend die job te herstarten opgelost. Geen extra APK-build of regressie gevraagd.
- Definitieve Android-bundelbeelden 393px (18247886182) beoordeeld; immersieve lezer zonder globale navigatie; voorafgaande visuele vergelijkingen blijven geldig voor ongewijzigde staten. Kleine compositie-/labelverschillen, maximaal drie lokale mapniveaus, fysieke A54/TalkBack niet getest; geen bekende materiële afwijking in beoordeelde scope. Geen universele visuele certificering geclaimd.
- Jari bevestigde directe publicatie zonder reruns. Reguliere releasepromotie van exact dezelfde ondertekende kandidaat (18246843795); uitsluitend deze twee statusdocumenten verschillen. Publicatie en downloadcontrole volgen uit de bestaande workflow, niet vooraf groen gemeld.
