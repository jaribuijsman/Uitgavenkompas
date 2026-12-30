# Memento Android 0.7.41 · Kenniscentrum v02

Basis 0.7.40. Definitieve bron 4ed8403c5c3f546dae6a6b0d087fa48ef20853ec. Werkbranch work/memento-0.7.41.

1. Eén zoekingang voor mappen, notities en taken. Type direct, status en verzameling op aanvraag. Lege zoekopdracht herstellen en vanuit een map terugkeren met behoud van zoektekst.
2. Recent bewaart uitsluitend sessie-IDs. Koude start gebruikt wijzigingsdatum, zonder leesgedrag te veronderstellen. Open notitie en keer terug met uitgeklapte lijst.
3. Lokale plus opent keuze voor notitie, sjabloon en hoofdkwartier. Geen tweede zwevende knop op het overzicht. Bestaande editor en opslagbrug behouden.
4. Hoofdkwartieren blijven geïllustreerd in twee kolommen. Bestaande koppelingen, expliciete bestemmingskeuze en Notion houden voorrang boven fictieve prototypebestemmingen. Tandwiel voor hoofdkwartieren, Mappen beheren voor lokale mappen.
5. Bestaande widgetrenderer voor Mijn overzicht. Geen nieuwe opslagvelden, migratie of wijziging van toegangsrechten.
6. Behoud archief, bijlagen, herstel en offlinecontract. Definitieve vrijgave uitsluitend met geslaagde vereiste CI en geverifieerde ondertekende APK. Fysieke A54 en TalkBack niet geverifieerd.

Visuele review 52786210178 liet tekstafbreking door gedeelde positionering zien. Verholpen bij SuperDark-eigenaar. Nieuwe controle https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52786646321.

Kandidaat 52786986048: drie timeouts op de verborgen notitieknop (jobs 163390286631, 163390286696 en 163390286845). Correctie 0658305c7a97f725a578a2a59509eff9716435d2: vijf instaproutes openen eerst Nieuw en kiezen daarna Nieuwe notitie in het geopende dialoogvenster. Syntax en exacte diff gecontroleerd. Alle gegevensasserties behouden. Geen appwijziging. Opslag en gedeelde helper vallen buiten de lijst voor gedeeltelijk hergebruik.

Kandidaat 52788953803: dag en kennis geslaagd, opslag voorbij de notitieflows maar offline negatief scenario op regel 115 faalde. Dezelfde v252-cache als android-v0.7.40 werd overschreven met de verouderde testfixture. 4ed8403c5c3f546dae6a6b0d087fa48ef20853ec scheidt v253 van v252 zonder wijziging van de workerlevenscyclus. Vervangt ook ontbrekende brede plusglyphs in artifact 18256003757. JS-syntax, gewijzigde CORE-URLs tegen index.html en exacte GitHub-bron gecontroleerd. De volledige offline regressie blijft ongewijzigd.

Definitieve kandidaat 16731b8c59b6861af8f08035387a0cc90ac8059b https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52789411015. Alle 13 toepasselijke jobs geslaagd. Artifact 18257038403: versie en basis gecontroleerd, ZIP-integriteit en SHA256 9d7463c9d4cba0e783bc8725dceacb5a732aeabdbcf09b3c0935651921aa7776 lokaal bevestigd. Promotie zonder nieuwe productwijzigingen.

```quality-gate
{
  "schema": 1,
  "version": "0.7.41",
  "baseline": "e8322ab2f145d5b8063640b0108b58431b49d150",
  "sourceCommit": "4ed8403c5c3f546dae6a6b0d087fa48ef20853ec",
  "scope": "Kenniscentrum v02, Android: Atlas-overzicht, recente notities, nieuwmenu, zoekresultaten, map- en terugroutes.",
  "authorization": "Expliciet akkoord en opdracht implementeren en publiceren in het ontwerpgesprek van 30 december 2026.",
  "blockers": [],
  "review": {
    "kind": "independent",
    "evidence": "Onafhankelijke bronreview fc1d958: bij terugkeer Recent open houden en laatst gewijzigd onderscheiden van gelezen. Verwerkt en gecontroleerd in de vervolgtest, zie onder."
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "AGENTS.md, DESIGN.md, product 01–03 en Android UX op 8c7c09da0e4ccde11d99fdb7b4dc7bb7ed450842; oorspronkelijke bundelbeelden van 0.7.40 uit 52766811979, artifact 18247886182."
      ]
    },
    "design": {
      "status": "pass",
      "evidence": [
        "Goedgekeurd Memento-Kenniscentrum-v02.html SHA256 6189fc46f4ae5ef34cf83975e69b5988bb7daff130ba524ece004866494a9e11. Privécontrolebundel met bron, test en log op 393/360 px. Bestaande Atlas-lezer behouden."
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "Preflight 4ed8403: syntax, CORE/index en teruggelezen bron. Eerdere Visual Review 52786646321 op 49c357d8af8633a87cfa754694ee56de6990af85, contracts-core en specialist-browser 393 px. Ruwe logs in Actions, artifact 18255068936; tests/helpers/knowledge-portal-browser-checks.cjs en knowledge-3-browser-checks.cjs."
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Kandidaat 52789411015, artifact 18257387035. Overzicht 360/393/412, Recent, zoeken en Nieuw 393 vergeleken met v02 en 18255068936. Plus zichtbaar, Atlas in twee kolommen, afzonderlijke bestemmingen en uitgebreide filters behouden. Geen materiële afwijking."
      ]
    }
  }
}
```
