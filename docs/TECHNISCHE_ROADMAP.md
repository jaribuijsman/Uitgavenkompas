# Memento — technische roadmap

**Enige actuele technische voortgangsbron.** Android-only. [AGENTS.md](../AGENTS.md) bepaalt bron en werkwijze.

- Bijgewerkt: 30 december 2026; gepubliceerde baseline `82a88cef4f0ce1815e695fd4b6fc63deb3b26814`.
- Gepubliceerd: [0.7.38](https://github.com/jaribuijsman/Uitgavenkompas/releases/tag/android-v0.7.38), [release-run 52710708557](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52710708557) geslaagd.
- Actief: [Memento Protocol 0.7.39](WORKPACKAGE-0.7.39.md), werkbranch `work/memento-0.7.39`; geautoriseerde implementatie en publicatie na verificatie.
- Volgende stap: één geïntegreerde eindcontrole van SuperDark, instructies en bestaande releasecontrole; publicatie na geslaagde poorten.
- Afgesplitst op expliciet verzoek van Jari (30 december): signing-Environment/rulesets, lokale rooster-/weerinstellingen en volledige privacy-audit/Git-historie, exacte prototype-import en dependency-lockfile. Niet opgelost; aparte toekomstige update. Voorbereide signing-bron blijft terugvindbaar op commit `16965ac974decbe72cacd75e9243d71727a91bdd` (geen productieconfiguratie).
- Goedgekeurde referenties: [productbesluiten](product/03_BESLUITEN_EN_ROADMAP.md), [0.7.38](WORKPACKAGE-0.7.38.md) en eerdere werkpakketten. Alleen geanonimiseerde exacte referenties mogen publiek worden bewaard.

## Resterende technische aandachtspunten (geen automatische bouwopdracht)

| Onderwerp | Status |
| --- | --- |
| F3-B2/B3 / AE2-C | Historische globale referentiedekking was onvolledig. Gebruik per actuele route de exacte werkelijk goedgekeurde referentie; controleer de nieuwere privébundels uit deze roadmap en historische workpackages. Fysieke A54/TalkBack niet generiek geverifieerd. |
| F4/F5/F6 / AE2-B | Eerdere afgebakende UI/CSS/moduleverbeteringen zijn historisch bewezen; resterende cascade en gemengde Life/Finance-modules risicogestuurd saneren, geen risicodowngrade. |
| F7-A / AE2-D | Bestaande ADB/CDP/Logcat- en browserroute behouden; fysieke Android- en effectmeting per relevante wijziging nog nodig. Geen parallelle testinfrastructuur zonder aangetoonde meerwaarde. |
| Back-up / Drive | [0.7.33](WORKPACKAGE-0.7.33.md) gepubliceerd; echte account-/toestelrestore uitsluitend met geautoriseerde testdata. Geen schemawijziging door cleanup. |
| Vaste lasten | [0.7.34](WORKPACKAGE-0.7.34.md) gepubliceerd. Behoud Register B en datacontract. |

## Historisch bewijs (alleen indien relevant)

Eerdere werkpakketlogs en bronhistorie blijven beschikbaar; geen oude procedures activeren. [Knowledge 3.0-uitvoering](WORKPACKAGE-0.7.38.md), [Quality Gates en CI 3.0](WORKPACKAGE-0.7.37.md), [Clean Slate](WORKPACKAGE-0.7.36.md), [CI 3.0](WORKPACKAGE-0.7.35.md), [Vaste lasten](WORKPACKAGE-0.7.34.md), [Drive](WORKPACKAGE-0.7.33.md). De eerdere roadmap is een historische tijdsopname in de Git-geschiedenis, geen actuele procedure.

- CI-hergebruik: werkbranch `work/memento-ci-reuse` (afzonderlijke toolingfix; 0.7.39-kandidaat niet annuleren/herbouwen). Integreren na bevestigde 0.7.39-publicatie en gerichte validatie. Zie `scripts/android-ci-reuse.cjs` en bestaande plannerregressie.
