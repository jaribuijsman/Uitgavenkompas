# WORKPACKAGE 0.7.39 — Memento Protocol (afgebakende release)

**Autorisatie:** Jari geeft op 30 december 2026 expliciet opdracht 0.7.39 te publiceren zonder de nieuwe signing-Environment en andere niet uitvoerbare onderdelen. De goedgekeurde 27 reviewbesluiten blijven bestaan; de resterende veiligheid/privacymigratie, prototype-import en lockfile gaan naar een apart toekomstig pakket. Baseline `82a88cef4f0ce1815e695fd4b6fc63deb3b26814` (0.7.38). Bestaande ondertekensleutel, release-identiteit en verificaties blijven ongewijzigd.

## Scope en acceptatie

1. AGENTS, DESIGN, Signature, bestaande skills, verwijzingen en roadmap gericht consolideren; proportionele lees-/testregels; geen extra workflows.
2. Aangetroffen persoonlijke waarden uit geselecteerde productdocumentatie verwijderen; geen claim van volledige privacyverwijdering.
3. SuperDark als enige materiaal; bestaande SuperDark-tokens en vormgeving behouden; oude keuzeroute uit beide settings; oude voorkeuren en backup-extras normaliseren; oude deep links veilig terug naar instellingen.
4. Bestaande screenshots-/QA-matrix en testasserties aanpassen naar het ene werkelijk ondersteunde thema; behouden veiligheids-, opslag-, financiële, upgrade- en native controles.
5. Bestaande signing-route uit 0.7.38 behouden; publicatie bevestigt dezelfde releasecommit en APK-bytes bij bestaande release en verifieert de APK na publicatie.
6. Definitieve versie 0.7.39, cache- en assetversies consistent, één geïntegreerde kandidaatcontrole; promotie zonder rebuild uitsluitend bij volledig geldig bewijs.

## Uitstel (geen voltooiingsclaim)

- H2/H4: nieuwe signing-job/Environment en rulesets; bronvoorbereiding op `16965ac974decbe72cacd75e9243d71727a91bdd` in Git-geschiedenis, uit deze release verwijderd. Geen secrets gewijzigd.
- H1: volledige privacy-audit, hardcoded persoonlijke rooster-/weerwaarden naar lokale instellingen, Git-historie/forks/caches apart.
- M4: geanonimiseerde exacte goedgekeurde referenties naar GitHub zodra bytes bereikbaar.
- L7: reproduceerbare lockfile genereren zodra npm-netwerk beschikbaar.
- L6: persoonlijke ChatGPT-instructies afzonderlijk door gebruiker aanpassen indien gewenst.
- Overblijvende globale link-/consumentaudit en verdere consolidatie niet als afgerond markeren.

## Broncontrole vóór kandidaat

Bestaande releasebasis 0.7.38 en huidige releasebranch bevestigd. Vorige vier commits bevatten de documentatieconsolidatie, eerste privacyredactie, SuperDark-bron en voorbereide signing-scheiding. De laatste is nu expliciet uitgesteld: de werkende oude ondertekenroute en bijbehorende testcontracten zijn hersteld; uitsluitend de publicatie-uitkomstcontrole blijft aangepast. De nieuwe versie bevat geen nieuwe secretnaam of Environment-afhankelijkheid. De bestaande QA-matrix doorloopt alleen SuperDark in plaats van drie thema's; geen verlies van bestaande actuele veiligheidsroutes. Eerder uitgevoerde geïsoleerde theme-initialisatiecontrole (zes scenario's) blijft op de ongewijzigde settings-bron toepasselijk. Geïntegreerde CI en daadwerkelijke visuele beoordeling volgen; geen geslaagde CI of fysieke Android-controle geclaimd.

Gerichte controles in deze ronde: zeven exacte JS/CJS bronnen syntactisch geparseerd; vijf geïsoleerde thema-migraties opnieuw uitgevoerd met mock-DOM/storage; zes cacheverwijzingen in HTML en worker exact gelijk; QA-matrix uitvoer 76 actuele schermkeys (was 228). Bestaande signing-secretreferenties en certificaatvergelijking statisch behouden. Geen lokale browser-/APK-uitvoering: GitHub CI is de daadwerkelijke geïntegreerde controle.

```quality-gate
{
  "schema": 1,
  "version": "0.7.39",
  "baseline": "82a88cef4f0ce1815e695fd4b6fc63deb3b26814",
  "sourceCommit": "c086df9522d48eadf1bb6815efd038b2e92bdf25",
  "scope": "SuperDark, instructieconsolidatie, gedeeltelijke privacyredactie en betrouwbare release-uitkomstcontrole; signingmigratie, volledige privacy, referentie-import en lockfile uitgesteld",
  "authorization": "Expliciete opdracht Jari 30 december 2026: publiceer deze update zonder nieuwe beveiligde ondertekenomgeving en overige onbereikbare onderdelen",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Tweede broncontrole in dit werkpakket: scope, legacy signing, thema-consumenten, cachebinding, bestaande QA en resterende risico's"
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "Baseline en branch bevestigd; actuele AGENTS, DESIGN, release-guardian, smart-regression, planner, bestaande workflow en gewijzigde bron/testbestanden geraadpleegd"
      ]
    },
    "design": {
      "status": "not-applicable",
      "evidence": [
        "Expliciete keuze: bestaande SuperDark behouden, twee thema's en hun keuze verwijderen; geen nieuwe ontwerprichting of nieuwe editor"
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "Gerichte bron- en syntaxiscontrole, vijf mock-migraties, cachekoppelingen en uitgevoerde screenshotmatrix in werkpakket; echte eind-CI volgt"
      ]
    },
    "visual": {
      "status": "pending",
      "evidence": [
        "Definitieve kandidaatbeelden moeten nog worden gecontroleerd; geen visuele acceptatie geclaimd"
      ]
    }
  }
}
```
