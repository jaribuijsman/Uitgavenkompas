# Boodschappen v03 · 0.7.46

Alleen kaartstijl. Behoud de bestaande acties en gegevens. Volledige Android-release.

```quality-gate
{
  "schema": 2,
  "version": "0.7.46",
  "baseline": "6dedfb8235e6d98129b1a22b580ab011a3436580",
  "sourceCommit": "7faa2c881404686e42fdf0be505e80106feacbb1",
  "scope": "Boodschappen v03, uitsluitend kaartstijl, cache en versie",
  "authorization": "Jari, 31 december 2026, Boodschappen v03 goedgekeurd, implementatie en publicatie na Quick-blokkade.",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Diff tegen android-v0.7.45 gecontroleerd op vijf bestanden, geen wijziging aan handlers, opslag of navigatie."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "git diff --check, bronblobs gecontroleerd, CSS-versies in index en CORE gelijk bijgewerkt. Planner full.",
      "Chromium met shoppingItemRow en CSS op 320/360/393/430 px, geen horizontale overloop in geteste rijen, checkbox aan en uit."
    ]
  },
  "visual": {
    "status": "pass",
    "evidence": [
      "Vergelijking met goedgekeurd Memento-Boodschappen-v03.html SHA256 127f22336b8a91a4cacf21341d52ea11934ea15554704441fcc046f55f5f6970. Lokale Chromium-componentweergave 393 px met lijst, winkel, product, aankoop en voorraadfixture. Titel 14px, gewone lijstregel 50px, meerregelige aankoop groeit mee. Geen fysieke toesteltest."
    ]
  }
}
```
