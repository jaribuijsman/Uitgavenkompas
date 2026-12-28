# Memento 0.7.29 — Illustrative Identity & Signature Motion

Basis: gepubliceerde Android 0.7.28, c7d80dc5a3b3782885c40a7e8e1a61c0c0161095; installatie bevestigd door Jari. AGENTS.md en DESIGN.md op deze basis gelezen. Expliciete opdracht: goedgekeurde maanverlichte bosstijl en motion appbreed integreren, daarna publiceren; bestaande kaarten, typografie, geometrie, navigatie, bediening, financiële rekenlogica en gegevens ongewijzigd.

- Zes goedgekeurde lokale WebP-illustraties bytegetrouw gebundeld (467388 bytes totaal). Eén scène-eigenaar in memento-glass.css; route- en themagerichte achtergrond, rustige instellingen en lees-/schrijfcontext; oude overlappende dagillustratie verwijderd. Super Dark behoudt eigen donkere contrastlaag.
- Bestaande route-events en MementoFeedback uitgebreid. Maximaal twee decoratieve lagen, geen pointer-events, geen per-frame JS of nieuwe dependency. Bij snelle navigatie wint laatste route; reduced motion wordt gerespecteerd. Kaart-, detail- en sheetfeedback opacity-only waar vertaling klikvlakken zou verschuiven; selectie/afvinkfeedback op decoratieve iconen. Finance-dashboard-v9 en berekeningen onaangeroerd; correctie uit 0.7.28 behouden.
- Bestaande layout en bronnen behouden; versie en precache bijgewerkt zonder gewijzigde SW-lifecycle of gegevensmigratie.
- Lokale syntaxcontrole van de vier gewijzigde JS-bestanden geslaagd; exacte 0.7.28 APK bron-tree en bestandshashes gecontroleerd. Geïsoleerde Chromium-fixture met nieuwe productiecode: afbeelding zichtbaar, snelle wissels, tien tikken op stabiel klikvlak, maximaal twee lagen, themawisseling en reduced motion geslaagd. Dit is geen volledige app- of WebView-acceptatie; lokale URL-navigatie werd door de browseromgeving geblokkeerd.
- Bestaande Android-bundeltest uitgebreid met bytevergelijking en precache van zes assets. Bestaande all-themes routejourney uitgebreid met correcte scène en decoratieve laag; geen historische extra workflow. Volledige kandidaat-QA en echte schermafbeeldingen vereist vóór officiële promotie; hergebruik dezelfde gevalideerde tree/APK volgens reguliere releaseprocedure.

Status: kandidaat, geen officiële publicatie totdat reguliere QA en visuele beoordeling zijn afgerond.


## Onafhankelijke CI-sanering — 28 december 2026

Werkbasis `f69e27de1b53946583f93d07872625662a0b8db2`; afzonderlijke niet-releasebranch, niet samengevoegd met de actieve illustratie-/motionkandidaat. Opdracht Jari: terugkerende regressietestdrift structureel elimineren.

- Centrale suitecatalogus was niet bindend voor alle handmatige workflows: de repo-configuratie verwees nog rechtstreeks naar twee retired V1 browsersuites (journal-upgrade en knowledge-covers). Beide uitvoerpaden vervangen door de huidige geregistreerde eigenaar; twee obsolete zelfstandige entrypoints verwijderd. Unieke dagboekdicteer-, expliciete AI-klembord-, toetsenbord- en gegevenscontracten verhuisd naar journal-selfcare via Levenskwaliteit; cover IndexedDB/ZIP-contract naar bestaande Knowledge portaljourney. Historische kern-/migratie-/veiligheidstests blijven ongewijzigd.
- Bestaande plannerregressie uitgebreid met generieke statische controle op ontbrekende, onbekende of retired directe browserverwijzingen in alle workflowbestanden en package.json; bestaande upgrade-uitzondering behouden vanwege vereiste baseline. Webpoort vóór browserjobs; Androidpoort vóór migratie/build op niet-hergebruikroute. Geen extra workflow of dependency, geen productcode, versie of APK gewijzigd.
- Bewijs: actuele workflowconfiguratie eerst rood (2 verwijzingen); gecorrigeerde workflows statisch groen (0); 5/5 aanvullende positieve/negatieve controlefixtures geslaagd. Browser-, volledige Node-planner-, YAML-/Actions- en native uitvoering niet geverifieerd; lokale GitHub-netwerktoegang ontbreekt. Voor integratie: controleer actuele kandidaatdiff en draai bestaande plannerregressie plus geraakte dagboek- en Knowledge-journeys; geen publicatie bij rode verplichte QA.
