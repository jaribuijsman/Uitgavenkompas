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

```quality-gate
{
  "schema": 1,
  "version": "0.7.42",
  "baseline": "80319121a273b12416e97ffd88572220bf342fa7",
  "sourceCommit": "2b94d21677634761f07f77a7b47b21c6cd04f84e",
  "scope": "Schrijfblad v05 voor de visuele notitie-editor, blokacties en menu’s",
  "authorization": "Jari, 30 december 2026, akkoord op Schrijfblad v05 en vervolgens “Ja, volledige release starten”.",
  "blockers": [],
  "review": {
    "kind": "independent",
    "evidence": "Read-only review van editor en browsercheck. Grensfout dupliceren hersteld met C.validateDocument vóór mutatie. Test met 10.001 tekens op definitieve bron hieronder."
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "AGENTS.md, DESIGN.md, product 01–03, Android UX, release-guardian, smart-regression, tests/ci-plan.cjs en android-build.yml op 44e7705cd9ae764961cec218674f1b53491e4567. Toestelbeeld 1000069026.jpg, goedgekeurde v04 en Compact v02 geraadpleegd."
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
        "node --check voor editor en aangepaste browsertest, scripts/prepare-android-web.cjs en lokale Chromium-controle van www op versie 0.7.42. Alle vier bronbestanden bytegelijk teruggelezen. Ruwe output hieronder. Volledige CI en ondertekening door releaseworkflow."
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Lokale Android-webbundel in Chromium vergeleken met v05 op 393×820 en lage stand 360×430. Zes basisacties, vier tabs, blokopties en gegroepeerde notitieacties bekeken. Hoogte gecorrigeerd en opnieuw gecontroleerd. Geen fysieke toestelclaim."
      ]
    }
  }
}
```
