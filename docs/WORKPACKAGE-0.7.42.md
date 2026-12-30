# Memento Android 0.7.42 · Schrijfblad v05

Volledige release vanaf 0.7.41. Quick Release valt af door de toolingdiff en het gewijzigde menugedrag. Jari volgt GitHub zelf.

1. Directe categorieën met verticale toegang tot alle 21 keuzes. De oude zes pagina’s en pijlen zijn vervangen. tests/helpers/knowledge-3-browser-checks.cjs controleert nu de aantallen, laatste knoppen en bereikbaarheid op een laag scherm.
2. Opmaak via Aa, eigen SVG’s, map, type, labels en blokacties bereikbaar. Bestaande bijlagen en dicteerroute blijven behouden. PDF en afbeelding blijven bijlagen.
3. Ordenen, bewerken en vervolgacties in het notitiemenu, beheer en verwijdering gescheiden. Geen nieuw opslagformaat of rechten.
4. Blok dupliceren en terugdraaien. Valideer vóór wijziging. Checklist opslaan en oorspronkelijke tekst behouden bij overschrijding.
5. Lokale browser met fictieve data, geen volledige APK of fysieke IME/TalkBack-test. Uitgebreide domein-, upgrade- en platformcontroles via GitHub. Handmatige toestelcontrole open.

Bron 2b94d21677634761f07f77a7b47b21c6cd04f84e. Lokale uitvoer van de gebundelde editor met Playwright, normale en gereduceerde beweging.

```text
0.7.42
1 Nieuwe notitie
Opslaan
Inbox
Notitie
+ Nieuw blok
Aa
0 woorden
Structuur 7 {'x': 0, 'y': 181, 'width': 360, 'height': 249}
Media 4 {'x': 0, 'y': 228, 'width': 360, 'height': 202}
Alles 21 {'x': 0, 'y': 181, 'width': 360, 'height': 249}
Basis 6 {'x': 0, 'y': 184, 'width': 360, 'height': 246}
kind Inbox
Checklist
[['checklist', 'Weekend in de duinen\n\nWandelen']]
Overlong copy rejected; original intact
```


## CI-herstel 30 december 2026

[Run 52797934963](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52797934963): 11 jobs geslaagd (plan, preview, vier browserformaten, vier overige domeinen en mindfulness-native); storage en native-platform gefaald; publicatie overgeslagen. Gepubliceerde versie blijft 0.7.41 vóór deze herstart.

- Storage: werkelijke webwijziging met exact dezelfde serviceworker als de gepubliceerde baseline. Nieuwe cache v254 en passende Schrijfblad-versies voor beide gewijzigde JS/CSS-assets in index.html en CORE; worker-lifecycle en datalogica ongewijzigd. De upgrade-assertion blijft actief.
- Native: de oorspronkelijke gecombineerde CDP-opdracht opent Plus, kiest taak en schrijft onmiddellijk naar #lifeTaskTitle; het veld was null. Bestaande route vereist schrijfbare opslag en zichtbare/bruikbare Plus. Test nu gesplitst met begrensde conditionele wachtpunten voor writable storage, bereikbare knoppen, uitgeklapt Plus en echt geopend taakformulier; bij fout screenshot en statusdiagnostiek. De exacte onderliggende native timingoorzaak is nog niet door heruitvoering bewezen. Geen fallback naar verborgen legacy-acties, geen skip of versoepelde opslagasserties. De overige native suite is bytegelijk.
- Herstelbron: c8b75d9b7ee32ef2ffed4d721da01cf19965ce72. Statische controles en syntax van het nieuwe native fragment geslaagd; volledige native emulator en nieuwe offline upgrade lokaal niet beschikbaar. Volledige release opnieuw aan GitHub overgedragen; resultaten en ondertekening open. Zelfcontrole normen en specificatie: alleen drie noodzakelijke bronbestanden gewijzigd, alle vier eerdere browserformaten waren groen, geen ontwerpafwijking door herstel, geen verlaging van testdekking. Geen nieuwe versie nodig zolang 0.7.42 nog niet gepubliceerd is.

```quality-gate
{
  "schema": 1,
  "version": "0.7.42",
  "baseline": "80319121a273b12416e97ffd88572220bf342fa7",
  "sourceCommit": "c8b75d9b7ee32ef2ffed4d721da01cf19965ce72",
  "scope": "Schrijfblad v05 voor de visuele notitie-editor, blokacties en menu’s; herstel cacheversie en native Plus-teststart na mislukte release",
  "authorization": "Jari, 30 december 2026, akkoord op Schrijfblad v05 en vervolgens “Ja, volledige release starten”. Jari vroeg op 30 december 2026 om herstel van run 52797934963 en publicatie.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Oorspronkelijke onafhankelijke editorreview behouden als historisch bewijs. Afzonderlijke herstelreview: normcontrole op AGENTS §3/§5/§7 (geen tests verwijderd, geen worker-lifecycle, dataschema, rechten of signing aangepast); specificatiecontrole op de exacte herstelcommit (uitsluitend index.html, sw.js en native tests; editorassets bytegelijk, oorspronkelijke taakpersistente assertion en volledige overige native suite bytegelijk)."
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "AGENTS.md, DESIGN.md, product 01–03, Android UX, release-guardian, smart-regression, tests/ci-plan.cjs en android-build.yml op 44e7705cd9ae764961cec218674f1b53491e4567. Toestelbeeld 1000069026.jpg, goedgekeurde v04 en Compact v02 geraadpleegd.",
        "Actuele releasebasis 34ab731497fc57d8bcaa6e1fe139111e3ac40cc3; gepubliceerde baseline android-v0.7.41 80319121a273b12416e97ffd88572220bf342fa7. AGENTS, actuele skills smart-regression/release-guardian/code-auditor/android-ux-inspector, data- en UX-contracten, planner, bestaande Android-workflow en werkelijke logs 52797934963 (storage 163428058404, native platform 163429193445) geraadpleegd."
      ]
    },
    "design": {
      "status": "pass",
      "evidence": [
        "Jari keurde Memento-Schrijfblad-v05.html goed, SHA-256 c94f9dc0b6217b94e5b742847d8d621fb44cc58d4173991d72a67bc3a6da9bf9. Appacties en geldige notitietypen blijven leidend."
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "node --check voor editor en aangepaste browsertest, scripts/prepare-android-web.cjs en lokale Chromium-controle van www op versie 0.7.42. Alle vier bronbestanden bytegelijk teruggelezen. Ruwe output hieronder. Volledige CI en ondertekening door releaseworkflow.",
        "Herstelpreflight op c8b75d9b7ee32ef2ffed4d721da01cf19965ce72: alle 3 bestanden exact teruggelezen. Statische rood/groen-broncontrole: oude worker bytegelijk aan gepubliceerde baseline, nieuwe worker en cachenaam verschillend; lifecycle/fetchlogica gelijk; beide gewijzigde assetversies in index en CORE gelijk; overige HTML en editorassets ongewijzigd. Node v22.16.0 --check op het nieuwe native codefragment geslaagd; geen lokale volledige native run. Native prefix en volledige suite vanaf de oorspronkelijke Task not saved-assertion bytegelijk. Nieuwe CI moet de volledige runtime-, upgrade-, platform- en publicatiecontroles uitvoeren."
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Lokale Android-webbundel in Chromium vergeleken met v05 op 393×820 en lage stand 360×430. Zes basisacties, vier tabs, blokopties en gegroepeerde notitieacties bekeken. Hoogte gecorrigeerd en opnieuw gecontroleerd. Geen fysieke toestelclaim.",
        "Herstel verandert geen ontwerp, CSS-/JS-inhoud of gerenderde HTML; alleen twee web-queryversies, cache-identiteit en native teststart. Android-bundelscript herschrijft assetquery's al naar dezelfde native=0.7.42. De bestaande v05-visuele vergelijking en de vier geslaagde browserjobs uit run 52797934963 blijven relevant voor deze ongewijzigde compositie; finale CI nog open."
      ]
    }
  }
}
```
