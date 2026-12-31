# Taken v02 · Android 0.7.45

Full Release na verplichte CI. Eén bestaande Leven-opslagroute, optionele velden quiet, park en place, geen migratie of externe gegevensdeling. Metingen en invoer blijven optioneel. Alleen een ingestelde duur voldoet aan een actief tijdsfilter. De template voor kleine stappen is lokaal. Rooster en energie zijn keuzes voor de sessie. De check-in blijft ongewijzigd. De zelf ingevulde plek vervangt de vaste voorbeeldplek.

Lokale browsersimulatie met Chromium, geen fysieke toesteltest. APK, ondertekening, upgrade en publicatie via bestaande workflow.

```quality-gate
{
  "schema": 2,
  "version": "0.7.45",
  "baseline": "5f9d86cd0f264fc1bde9fd2c48f45aa7a4b35752",
  "sourceCommit": "0219602702d52d0222745d48c7270c9113a6f757",
  "scope": "Taken v02 in Leven, lokale voorkeuren en bestaande taakacties. Automatische tijdschatting uitsluitend concept.",
  "authorization": "Jari, 31 december 2026, gesprek Taken. Opdracht implementeren en publiceren, gecorrigeerd naar het laatste interactieve prototype met automatische duurschatting uitgesteld.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Controle op opdracht, productbesluiten, opslag en visuele referentie hieronder. Broncommit op alle 15 gewijzigde Git-blobs teruggelezen. Correctiecommit 3 bestanden afzonderlijk teruggecontroleerd."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "Android-webbundel via prepare-android-web. Lokaal Playwright Android UI 9/9 voor Taken v02 en functional shortcuts op 360/393/411/480 plus herladen op 393. Fictieve data.",
      "day-v3-browser --android-bundle, taken-v4-browser, day-rhythm-storage en sortable-visibility-browser geslaagd. Bestaande checklist- en snelle invoerroutes gemigreerd. Extra controle op groepen per plek, dubbelen, Afstemmen, Ooit, Bewaard, Archief, Prullenbak en aanraakgebieden.",
      "Run 52934183418 vond een verborgen aanmaakknop in de gedeelde opslagroute zonder Plus. Terugvalknop hersteld met CSS en cacheversies aangepast. Ongewijzigde storage-safety-browser lokaal groen, inclusief conflict, quotafout, herstel, ZIP, offline. Android-test Taken v02 opnieuw groen op 393. Andere voorgaande routes gebruiken dezelfde logica."
    ]
  },
  "visual": {
    "status": "pass",
    "evidence": [
      "Memento-Taken-v02.html SHA256 74ceff34990024040d43788564ee48b34767e00963e8c1cdecc07ab82cde4bcc, prototype-check r3 geslaagd. Lokale Android-webbundel op 393×852 vergeleken met main.png, groepen.png en solo.png met dezelfde 40 fictieve taken. Schermbeelden actual.png (e88c01c2), actuallists.png (40ba534c), actualsolo.png (b6b0fb70) privé.",
      "Kop, selectie, lantaarnpad, tabbladen, taken, klok en plus gecontroleerd. De native notificatiebel is toestelgebonden. In geopende categorie is de sleepgreep naast de klok gezet. Vijf bedieningsdoelen inclusief greep en klok afzonderlijk geraakt op hun midden en minimaal 44×44.",
      "Op 393 met Plus zijn de drie hoofdbeelden na deze correctie bytegelijk aan de vorige controle."
    ]
  }
}
```
