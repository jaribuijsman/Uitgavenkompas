# Werkpakket Kompas — 0.7.44 (beoogde volgende versie)

**Status: implementatie gereed voor kandidaatcontrole; nog niet vrijgeven.** Autorisatie: Jari, ChatGPT-gesprek Kompas v03, expliciet implementeren en publiceren; agent kiest releaseroute. Full Release gekozen wegens cross-domain gedrag/opslag. Versie 0.7.44; kandidaat voor Full Release, publicatie uitsluitend na geslaagde volledige brongebonden QA en visuele acceptatie.

- Productbasis: 7f3dbef7d09732acba46d65a470e24ae3c786a5d. Laatst gepubliceerde release bij start: android-v0.7.43, 9303a3f0ed359be3b2d20955d6de24cb93714b07.
- Exacte goedgekeurde referentie: privé gesprekbestand Memento-Kompas-v03.html, SHA-256 843446ab06efa4749bebcfec59709406549114f9adc90718b73eb8092371c9a1; bijbehorende 8 schermafbeeldingen en report-v03.json. Bytes daadwerkelijk gelezen en prototype-check geslaagd. Niet herontwerpen. Geen privébeelden in publieke bron.
- Definitieve scope: één Slim Kopen-hoofdkwartier met beide ingangen, geordende openstaande/geplande/onderzoek/wensen, later, gekocht en prullenbak; zoek/filter/sorteren, compacte wenseditor, rechtstreeks nieuw onderzoek. Eén dossier per wens, bestaande zelfstandige en aankoopgekoppelde dossiers toegankelijk, behoud IDs/links/herstel. Alternatieven, twee onderzoeksfasen met expliciete eisenprofielgoedkeuring, volledige bestaande prompt, handmatige overdracht en gecontroleerde lokale opslag; hergoedkeuring bij relevante wijzigingen. Bedenktijd, geplande actie in bestaande Mijn dag/Taken met stabiele relatie, afronden taak != gekocht. Expliciete overdracht naar bestaande Aankopen, gekochte historie, transactie-editor of koppeling/ontkoppeling van bestaande transactie zonder automatische boeking. Geen raming vrij besteedbaar of link Geldcoach op hoofdkwartier. Geldcoach zelf en bestaande bestemmingsschermen behouden.
- Eerste gedragssnede: contextuele wenscomposer op bestaande Life editor en bewaakte mutate-route, behoud form IDs, dictatie, optionele eigenschappen en samenvatting, invoervalidatie, annuleren, bereikbare footer; verwijder raming en Geldcoach-link uit bestaande Slim Kopen-weergave en uitsluitend bijbehorende renderberekening. Synchroniseer gewijzigde assetversies in index en CORE/worker. Geen schemawijziging.
- Bewijs van deze snede: lokaal uit de release-APK afkomstige webbron (Life JS en UI CSS gelijk aan GitHub-blob), syntaxiscontrole; component-harness met echte productie-editor, CSS, fonts en Contour-assets op 360/393/412/480 px, 350px hoogte, wisselen eigenschappen, ongeldige link, foutbehoud met gesimuleerde mutate-fout, opslaan en annuleren. Geen volledige runtimeacceptatie: localhost en file-navigatie door browserbeleid geblokkeerd; echte bewaakte writes, terugkeer, volledige appcascade, fysieke IME en geïntegreerde browser/CI nog niet geverifieerd. Note-to-wish programmatische voorinvulling/samenvatting en bestaande tests/consumenten nog specifiek controleren.
- Nog te implementeren: volledige samengevoegde lijst/detail/navigatie, onderzoeksintegratie met bestaande Finance-eigenaar, planning, alternatieven, aankopen/werkelijke transactie-koppelingen en historie volgens exacte v03, behoud legacy/negatieve migratie- en veiligheidsfixtures en onafhankelijke reviews. Geen parallelle state of prompts, geen geldmutaties op wensstatus. Toets alle echte handlers en oude routes incl. zoek/delen/herstel/backup en ongebonden dossiers.
- Vereist vóór publicatie: finale source diff, toepasselijke planner, volledige functionele en visuele acceptatie van finale Android-bundel t.o.v. v03, bewijsreceipt volgens release-guardian, Full Release op feature/android-apk. Geen `quality-gate`-blok zolang onvolledig; geen CI/release-trigger op deze tussencommit.

- Tweede gedragssnede: gedeeld Slim Kopen-register vanuit beide Index-ingangen; compacte groepen, detail, zoeken/sorteren/filteren en bestaande onderzoeksoverzichten inclusief zelfstandige, aankoopgekoppelde en verweesde dossiers; bestaande Finance-editor/prompt als vervolgroute, verse onderzoeksinvoer en teruglink. Additieve optionele wish-relaties naar bestaande taak, product en transactie, alternatieven en bedenktijd met validatie; expliciete gebruikersacties via bewaakte Life-mutate, bestaande taakafronding en aparte transactie-editor. Nieuwe gegevensvalidatie bij save/import. Syntaxcontrole van de vijf gewijzigde scripts en negen gerichte geïsoleerde projectie-/validatieasserties uitgevoerd in JavaScript; volledige app-browser, daadwerkelijke opslag, integratie, onderzoek in het dossier zelf en visual acceptance nog open. Geen kandidaat/releasetrigger. Herzie oude testconsumenten, test cross-key dossiers/restore/undo en exacte v03-interacties voordat publicatie is toegestaan.

- Derde gedragssnede: bestaande Finance-onderzoekseditor (dezelfde DOM, velden, bewaakte opslag en volledige promptbuilder) wordt in het Kompas-dossier gemount. Oude 4-tab-compositie vervangen door fase-1/eisenprofiel/fase-2/uitkomst. Bestaande losse en aankoopgekoppelde dossiers gebruiken dezelfde route; legacy ingangen behouden. Niet-opgeslagen concepten vereisen expliciete verwerping bij vertrek; Android-terug en automatische startschermnavigatie respecteren deze route. Relevante wijzigingen aan aankoopgegevens maken eerder goedgekeurde eisen opnieuw te beoordelen via additieve revisie, oude resultaten blijven bewaard. Dossiers en transactie-koppelingen niet vanuit demomodus of geblokkeerde financiële opslag. Syntaxcontrole zes scripts geslaagd; daadwerkelijke browsertest, appcascade en visueel bewijs nog open.

- Vierde gedragssnede: bronreview en correcties voor oude dossier-ID's, dubbele aankoopoverdracht, expliciete groepssortering, focus bij her-rendering, veilige feedback en terugkeer. Detailcompositie en compacte secties aangescherpt naar v03. Bestaande browser- en bundeltests omgezet naar de nieuwe eigenaren, zonder goedkeurings- of datacontroles te verwijderen. Werkelijke CI/visuele acceptatie nog niet aangetoond.

- Vijfde gedragssnede: finale versie 0.7.44, directe routeverwachting in Android-smoke, bestaande compatibilitytests aangepast aan gedeelde eigenaar en afzonderlijke voorbereiding; nieuwe daadwerkelijke browserjourney voor invoer, fase-2-consent, stabiel onderzoeks-ID, revisie, taak, alternatieven, aankoopoverdracht en transactiekoppeling zonder boekingen, herladen. Fase 2 blijft expliciete gebruikersactie. Productlink meegenomen in revisie en handmatige prompt. CI en beeldbeoordeling moeten nog plaatsvinden, niet gepubliceerd.

## Kandidaatcontrole

- Exacte productbron: `9ccf5452209365cfb762d65bec4490d92c6a81f3`. Releasebasis en gepubliceerde tag opnieuw gecontroleerd, niet gewijzigd. De vijf implementatiesneden staan op de werkbranch. Historische open punten hierboven zijn voortgangsnotities; de laatste snede is de te toetsen kandidaat.
- Preflight op exact deze productbron: 16 JS/CJS-bestanden incl. buildscript en vijf inline scripts syntactisch gecompileerd; alle zeven gewijzigde gedeelde webassets hebben identieke index/CORE-versies; native-experience uitsluitend via bestaande Android-buildinvoeging. 17 geïsoleerde bronasserties geslaagd: voorkeursdossier-ID, revisie, legacy/losse dossiers, taakprojectie, groepen en zoeken; phase-2 expliciet akkoord en niet-leeg profiel, phase-1 zonder akkoord, actuele wenscontext; oude en additieve data, drie ongeldige bedragen; idempotente overdracht, herstel oorspronkelijke product-ID, verplaatste producten niet verdubbeld. Geïsoleerde test gebruikt gecontroleerde stubs voor UI/mutatie; geen runtimeclaim.
- Zelfreview (geen onafhankelijk reviewer beschikbaar): aparte normencontrole (AGENTS, DESIGN, guarded opslag, geen nieuw promptmodel, geen automatische geldmutatie, bestaande routes, offline, geen dataverlies of signingwijziging), en specificatiecontrole (exact v03 en Jari's goedgekeurde wijzigingen, register, contextuele composer, dossier, onderzoek, planning, alternatieven, aankopen, historie en transactie). Concrete bevindingen gecorrigeerd in vorige twee commits. Bewijs blijft afhankelijk van echte runtime-uitkomst.
- De volledige productieapp kan hier niet worden gestart door lokale browser-navigatiebeperking. Kandidatenworkflow is de bestaande route voor Android-bundel, core, opslag/upgrade, browser en native bewijs. Nieuwe Playwright-journey in `tests/android-ui.spec.cjs` voert werkelijke handlers uit en levert overzicht/composer/detail/onderzoeksbeelden. Visuele poort **pending / NIET GEVERIFIEERD**: vergelijk na kandidaat de daadwerkelijke beelden met de bevroren v03-referentie (393px, overige relevante breedtes). Geen uitzondering verleend. Kandidaat is geen publicatie; alle fouten corrigeren vóór release. Geen tweede gebruikersakkoord nodig na volledige acceptatie.


## Geïsoleerd herstel kandidaat 52926921751

De day-test wachtte op oude markup die door Kompas v03 is vervangen. De oude selector- en menujourney is gemigreerd naar het actuele register, dossier, composer en prullenbak. Unieke checks op status, budget, notitie, link, annuleren, verwijderen, herstel en ongewijzigde financiële data blijven behouden; extra read-only invariant bij dossier openen. Alleen het aan day toegewezen zelfstandige testbestand is gewijzigd. Geen product-, APK-, workflow- of veiligheidswijziging. Hergebruik van geslaagde jobs en originele APK uitsluitend na automatische bron-/artifactverificatie volgens android-ci-reuse. Visuele acceptatie blijft pending.

```quality-gate
{
  "schema": 2,
  "version": "0.7.44",
  "baseline": "9303a3f0ed359be3b2d20955d6de24cb93714b07",
  "sourceCommit": "3bb5ca583a3827fbcb211d74378f536d1689634f",
  "scope": "Kompas v03: één Slim Kopen register met bestaande Life/Finance eigenaren, contextuele composer, onderzoek met twee fasen, alternatieven, taakplanning, aankoopoverdracht, expliciete transactie-relaties en veilige upgrade.",
  "authorization": "Jari: goedgekeurde Kompas v03, expliciet implementeren en publiceren; agent kiest releaseroute. Full Release, cross-domain. Laatste instructie: Ga door.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Werkpakket Kandidaatcontrole: afzonderlijke normen- en specificatiecontrole op 9ccf5452209365cfb762d65bec4490d92c6a81f3; correcties in commit 609d11333d184dcdc2dfa212aa89ee6a22cb25b8 en finale bron.; herstelreview day-regressie 3bb5ca583a3827fbcb211d74378f536d1689634f: oude markup vervangen, actuele gebruikersroute en alle oorspronkelijke data-invarianten behouden."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "Brongebonden syntaxcontrole 16 JS/CJS + 5 inline scripts; index/CORE synchronisatie voor 7 gedeelde gewijzigde assets, native-only buildinvoeging geverifieerd.",
      "17 geïsoleerde asserties op finale bron: legacy/dedup/revisie/projectie, phase-2 consent, geldvalidatie en idempotente aankoopoverdracht. UI/mutaties gecontroleerd gesimuleerd; daadwerkelijke browser/native QA staat open.",
      "Volledige nieuwe en aangepaste browserjourneys opgenomen in bestaande kandidaatmatrix. Exacte v03 SHA-256 843446ab06efa4749bebcfec59709406549114f9adc90718b73eb8092371c9a1; eerder brongebonden prototypebewijs en componentharness.",
      "Kandidaat 52926921751: plan, preview, vier browserprojecten, storage, fitness, knowledge, settings en beide native jobs geslaagd. Day faalde op vervallen .ml-wish-meta-selector. Alleen tests/day-v3-browser.cjs gewijzigd; syntaxis geslaagd, geen oude wensselectors meer; echte hercontrole vereist."
    ]
  },
  "visual": {
    "status": "pending",
    "evidence": [
      "Kandidaat moet echte Android-bundelbeelden opleveren; v03 referentie bevroren. Geen visuele acceptatie geclaimd, geen release totdat geverifieerd."
    ]
  }
}
```

