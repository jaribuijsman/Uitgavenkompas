# WORKPACKAGE 0.7.38 — Memento Knowledge 3.0

- Autorisatie en basis: `feature/android-apk` op `a66900304eb0060349f113777b07baf4ed2776c0`. Datacontracten op `3834c6facffdd39d0865b7eae2cc15ddd37939a1`. Werkbranch `work/memento-0.7.38`. Gepubliceerde tag `android-v0.7.37` op `90fab817bde60e0d19d6ad4cf776e093b54ce559`. De gedownloade APK passeerde de gepubliceerde SHA-256-controle (`89c6a5e640a075d2b94534c5c897dde7a165859a232ec40e50f1fd06a7070f2e`). Historische `main` op `fd5b70fc687b56535a7f3a1a21bd7c864ccedf84`.
- Bronnen: Master AGENTS 2.0 `37d5861ed00149405c9a59284e0aedfbe701d2be`, DESIGN `05fad450e069712c622af39fd15f04b745c2596d`, Signature `5ba935dbf651f48ba8d8556000276acb7abfdc3d`, Android-UX, technische roadmap, productrouter en de zes repositoryskills onder `.agents/skills/`. Privé-overdracht: `SHA256SUMS` en afzonderlijke ZIP- en HTML-hashes in `REFERENTIES.md` komen overeen. Verschillende ontwerpen delen één editor en één opslag. Atlas A is vergeleken met het bijgevoegde werkelijke portalbeeld van de Android-app.
- Eigenaars: Knowledge Core voor notities en collecties, Workspace voor sjablonen/metadata, Knowledge voor editor en Inbox, Portal voor hoofdkwartieren, AI Hub voor externe overdracht, Quality/Mindfulness/Ritual voor welzijn en meditatie. Fitness leest bestaande dagboekscores. Schrijfacties lopen via de Life-bridge, Storage Guard en bestaande bestandenopslag. Back-up en herstel blijven bij de bestaande back-upeigenaars.

## Acceptatie

1. Schrijfblad v04 met echte blokken, vier commando’s per horizontale pagina, handmatige focus, herstelbaar concept, bewaakte save en bereikbare bestaande vervolgacties.
2. Sjablonen B met 24 unieke presets, eigen sjabloon, inline preview en mapstandaard voor nieuwe notities. Bestaande inhoud en ingevulde eigenschappen blijven bewaard.
3. Inbox A met chronologie, ordenen en contextacties. AI Hub v02 met 17 modi, expliciete bronselectie en preview, handmatige handoff, veilig lokaal resultaat en bestaande Notion-bevestiging.
4. Ritual v02 vanuit Levenskwaliteit en meditatie. Schalen met originele waarden, uitleg per meetwaarde, veldconflicten, duurzame concepten, heropening en schaalbewuste consumenten.
5. Atlas A met lokale hoofdkwartieren, expliciete mapping, stabiele kaart- en map-ID’s en meerdere locaties voor hetzelfde item.
6. Slimme verzamelingen v03 met zes presets, getypeerde waarden en relaties, stabiele weergaven, loskoppelen en herstel zonder kopieën.
7. Notion-only v02 met lokale Markdown/CSV/ZIP, selectieve preview, bronidentiteit en hash, veilige verwerking, crashherstel en gerichte rollback.
8. Gemigreerde oude fixtures, back-up/herstel, PIN/offline en gegevensbehoud aantoonbaar. Exacte kandidaat doorloopt toepasselijke geïntegreerde CI, visuele en native controles. Ondertekende APK, monotone versionCode en werkend updatekanaal na publicatie geverifieerd.

## Bewijs en status vóór kandidaat

- Implementatie en lokale voorcontrole voltooid. Geïntegreerde Android-kandidaat met ondertekening, upgrade-, browser- en emulatorjobs wordt via de bestaande workflow gecontroleerd. De visuele kandidaatvergelijking en officiële publicatie staan open.
- `tests/knowledge-3-core.test.cjs` toetst stabiele document-/sjabloon-ID’s, oude schalen, conflictbehoud, lokale mapping, getypeerde relaties en berekeningen, importstaging, herimport, terugdraaien en integriteit van scoped ZIP-back-ups. De gerichte Node-testset en `knowledge-v2-safety.cjs` slaagden. Serviceworker-cachecontrole slaagde. De zeven bestaande statische AI-promptteksten blijven behouden. De AI-browserjourney doorliep 17 modi, expliciete contextselectie, behoud van bewerkte prompts en bewaakte archivering.
- `tests/knowledge-workspace-browser.cjs` op de gegenereerde `www` met fictieve fixture: 19 beelden, geen runtimefouten, de bestaande pixelart-, Notion-intent-, sorteer-, legacy-recept-/notitie- en back-upasserties behouden. De nieuwe routes voor Schrijfblad, Sjablonen B, Inbox, Atlas, slimme lijst/tabel, AI-bronselectie en gekoppelde terugkeer, Ritual en lokale Notion-import/rollback zijn opgenomen. Schrijfblad is ook op 360 × 430 gecontroleerd. `tests/android-ui.spec.cjs` doorliep gericht Health Connect, de eerste meditatie en conceptbehoud, de tijdelijke opslagblokkade van de meditatiekaart en Memento Plus. Dit is browserbewijs, geen A54-installatie.
- Zelfstandige tweede controle: bestaande legacy editor lokaal opnieuw bereikt na herstel van onvoorwaardelijke Schrijfblad-rendering; nieuwe Ritual-schemaversie end-to-end door gevalideerde meditatieopslag; importherstel verwijdert alleen bij de transactie horende, ongerefereerde blobs; werkelijke touchblokkade van oude appchrome in Schrijfblad/Inbox verholpen. Oude paneelgeometrie en Notion-cardlocators vervangen in de browserjourney, behoud van unieke data-, touch- en integriteitsasserties. Zie `tests/helpers/knowledge-portal-browser-checks.cjs`, `tests/helpers/knowledge-3-browser-checks.cjs` en `tests/ai-hub-browser.cjs`.
- Originele lokale uitvoer en beelden staan in de private uitvoerlocatie `/workspace/scratch/mk3-evidence/`. Broncommit bindt product- en QA-bestanden; oorspronkelijke ontwerpbundels blijven privé. APK-publicatie vereist daarnaast de definitieve visuele kandidaatvergelijking en groene workflowjobs.
- De [eerste kandidaat](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52629486517) stopte in de voorcontrole op een verouderde eis voor het vervangen hoofdkwartierenprototype. De actuele regressietest controleert nog steeds de gegenereerde Android-bundel, de gedeelde portaljourney en de MK3-journey. `android-ci-core.cjs` slaagde daarna lokaal. De gerichte visuele vergelijking leidde tot herstel van de afzonderlijke AI-deelpreview, het selectieve Notion-importoverzicht, het sjabloonvoorbeeld en de slimme collectie. Schrijfblad houdt de tekst als duurzaam concept tot een bewuste actie. De AI-Hub-browserjourney slaagde na die wijzigingen opnieuw voor 17 modi, promptbehoud en veilig archiveren.
- De [tweede kandidaat](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52631056002) bouwde een ondertekende APK, met vier groene browserformaten en twee groene native suites. De APK uit deze mislukte run is apart gecontroleerd: versie 0.7.38, versionCode 182 tegenover 176 van 0.7.37, dezelfde certificaatvingerafdruk `3ed8becbc117849acbbd2b7ab08e244fe79f1be04592340955dc734f131fe857`, checksum `af7f76275ff7f5fcebbed2c3df16ddd1bfec1ee26b6b7b7eebb3904afa6c54f1`. De domeincontroles op opslag, Knowledge en Mijn dag faalden door verouderde locators en een onvolledig geïnitialiseerde fixture. De nieuwe bron herstelt de échte veiligheidsasserties, waaronder twee tabbladen, quota, herhalen, lokale bijlagen, ZIP en offline. De drie geraakte routes zijn lokaal gericht opnieuw doorlopen. De nieuwe kandidaat en volledige visuele acceptatie blijven vereist.
- De [volgende kandidaat](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52702554129) doorliep alle dertien technische jobs, inclusief offline upgrade, opslag, de vier browserprojecten en beide native suites. Op 393 × 780 met vergelijkbare fictieve gegevens zijn daarna specifieke verschillen in slimme lijsten, Ritual en het importoverzicht hersteld. Die wijzigingen vereisen gebonden bewijs voor de nieuwe bron. Bij CSV-relatiekolommen is nu een expliciete importkeuze vereist, met een gerichte negatieve test. Welkomstscherm en universeel zoeken zijn met de actuele Schrijfbladroute doorlopen. De visuele poort blijft open tot alle relevante toestanden aan de referenties zijn getoetst.
- [Kandidaat na de beeldcorrecties](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52703849514) heeft eveneens alle dertien technische jobs doorlopen. De actuele bron voegt de afzonderlijke AI-context- en bronselectie toe en brengt de zes slimme presets in lijn met de veldsets, statusweergaven en alleen-lezen berekeningen van v03. Gerichte Node-tests voor veilige URL’s, statusfilters, voortgang, relaties en valuta zijn geslaagd. De Knowledge-journey en de 17 AI-modi slaagden lokaal op gegenereerde `www`. De geïntegreerde Knowledge-job gebruikt dezelfde AI-browserjourney. De private 393 × 780 beeldcontrole is opgeslagen onder `/workspace/scratch/mk3-evidence/matched`.
- De [kandidaat met AI-context en presets](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52704673562) had alle dertien toepasselijke jobs groen. Gedownloade APK en CI-tree geverifieerd: 0.7.38, versionCode 185 tegenover 176 van 0.7.37, dezelfde Memento-ondertekening (v2/v3), SHA-256 `1fdc589aecc17a0a83c0544676769c770a0d912040c6acfbe2b7f393ff50ff43`. Lokale touchcontrole doorloopt beide veegbewegingen, behoudt de pagina bij hoogtewijziging en constateert geen schrijffocus bij handmatige bediening. De nieuwere bron bevat de aparte Atlas-map- en slimme notitiedetails, het inline voorbeeld voor Sjablonen B en de Notion-bevestiging na import en vóór rollback. Lokale gerichte controles en beeldmateriaal onder `/workspace/scratch/mk3-evidence/`. Gepubliceerd kanaal staat op 0.7.37.
- De [kandidaat met nieuwe vervolgschermen](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52706207877) is technisch groen. Gedownloade APK gecontroleerd: versie 0.7.38, versionCode 186, zelfde ondertekening als de gepubliceerde 0.7.37, SHA-256 `16c9e493da81e2d6cbaec7f3d7e590a49cb6e12f2d5800b84b580ca4242f4dc3`. In de Atlas-mapdetailvergelijking bleken de notitieregels te hoog. De actuele bron verkort die regels, behoudt de bestaande coverbron en verbetert het tekstcontrast in de slimme notitiedetails. De lokale Knowledge-journey op 393 px slaagde met die correcties.

- **Overname ChatGPT, 30 december 2026:** Jari geeft opdracht het gestopte Codex-werkpakket af te ronden. De [laatste kandidaat op `d221b1b`](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52706984957) had uitsluitend een falende native platformjob (CDP-time-out bij `#ms-continue`; ADB-opstartwaarschuwingen). Alleen die job opnieuw gestart; attempt 2 geslaagd, geen test afgezwakt. De privé-overdrachtsbundel opnieuw gematerialiseerd en alle SHA256SUMS geverifieerd. Werkelijke 393px Knowledge-artifact `18221608707` gedownload, twaalf referentie/CI-beeldparen geïnspecteerd. Concrete afwijkingen: U+FF0B toont ontbrekende glyph in Schrijfblad/Inbox/Atlas/Ritual; resultaatacties van Notion hebben onvoldoende primaire hiërarchie en ongelijke breedte. Hersteld in broncommit `bac717077c64702adbf625bfb45ef6230f47d38c`: ondersteunde ASCII-plus, één resultaatactiegroep met volle breedte en 48px-aanraakdoelen, bestaande primaire kleur hergebruikt; gerichte asserts in de bestaande Knowledge-journey. JS-syntax van de drie gewijzigde JS/CJS-bestanden geparseerd in V8 zonder uitvoering. Geen lokale runtimeclaim: Codex-scratch is niet bereikbaar vanuit deze omgeving; fixtures en hoogtes van de opgehaalde CI-beelden wijken deels af van het prototype. Exacte kandidaat-CI en herbeoordeling van de gecorrigeerde beelden, resterende relevante schermtoestanden en definitieve visuele poort zijn OPEN. Geen publicatie zolang die poort openstaat.

- Kandidatuur-start: de Android-padfilter start niet bij een afzonderlijke docs-only ontvangstcommit. De aanvullende gerichte assertion op de slimme-verzamelingen-plus en bijgewerkte bronbinding zijn samen in één fast-forward gepusht; de bestaande kandidaatworkflow blijft ongewijzigd.


## Definitieve kandidaatacceptatie — 30 december 2026

- Jari autoriseert definitieve visuele acceptatie en publicatie via hergebruik van de reeds geslaagde kandidaat, zonder nieuwe build of regressietestronde.
- [Kandidaat 52709241510](https://github.com/jaribuijsman/Uitgavenkompas/actions/runs/52709241510) op `f2e9e5ee6695ac035884e1349a07023c891e1e70`: alle 13 toepasselijke jobs geslaagd (plan, preview, vier browserformaten, vijf domeinen, twee native suites). Verschil met werkbranch-head uitsluitend technische roadmap. Getekend APK-artifact 18223393222 gedownload, ZIP-CRC en SHA-256 lokaal geverifieerd: `a5bd6eb8b488aa7e9ac0b303d7fef60ccfd19135cf1f5360fcdb7aa466261564`; versie 0.7.38, baseline `90fab817bde60e0d19d6ad4cf776e093b54ce559`, kandidaat-tree `bf81f444e868b6c942edfbc868a300e091705614` overeenkomend met GitHub. Previewlog bevestigt geldige APK-signing v2/v3 en bestaand certificaat `3ed8becbc117849acbbd2b7ab08e244fe79f1be04592340955dc734f131fe857`. Monotone versionCode en exact artifact worden ook door de bestaande publicatiepoort afgedwongen.
- Visuele eindbeoordeling door ChatGPT: SHA256SUMS van de privé-Codex-overdrachtsbundel opnieuw gecontroleerd, 15 beeldparen van exacte referenties en definitieve CI-artifact 18222498495 werkelijk geïnspecteerd: Schrijfblad normaal/kort, Sjablonen B, Inbox A, AI-preview, Ritual begeleid/overzicht, Atlas hoofdkwartieren/map, slimme lijst/tabel/detail, Notion preview/resultaat/rollbackbevestiging. Native artifact 18223567203: check-in, mindfulness en weekreflectie op Android 15 eveneens bekeken. De eerdere ontbrekende plusglyphs in editor/Inbox/Atlas-map/smart/Ritual en de Notion-resultaatacties zijn visueel hersteld; geen nieuwe materiële blokkerende afwijking in de beoordeelde toestanden. Acceptatie is gebaseerd op deze vergelijking, eerdere vastgelegde Codex-acceptatievoorbereiding en de geïntegreerde journeys; niet pixelidentiek (fictieve data, kaartcovers, viewporthoogten en sommige toestanden verschillen).
- Restpunt, niet verbergen: het afzonderlijke snelle-notitiepictogram naast Inbox op Atlas-hoofdkwartieren toont nog een vierkant wegens U+FF0B in `assets/memento-knowledge-portal.js` (ook plus bij beheerknop in bron). Niet-blokkerende cosmetische afwijking: knop heeft expliciet aria-label Nieuwe notitie, bestaande succesvolle portaljourney test touchdoel, klik, invoer, save en persistentie; de Inbox heeft een zichtbare Notitie-knop. Kleine visuele afwijking geaccepteerd voor deze versie om geteste APK ongewijzigd te promoten; gericht herstellen in volgend toepasselijk UI-pakket. Geen wijziging aan product- of QA-bron na kandidaat. Fysieke A54 en TalkBack niet geverifieerd; niet als bewezen claimen. Geen afzonderlijke onafhankelijke review.
- Publicatie: bestaande releaseworkflow op feature/android-apk, uitsluitend promotie van exact geslaagde kandidaat, met verplichte integriteits-/publicatiecontroles. Definitieve publicatiestatus pas na GitHub-release en updatekanaalcontrole.

```quality-gate
{
  "schema": 1,
  "version": "0.7.38",
  "baseline": "90fab817bde60e0d19d6ad4cf776e093b54ce559",
  "sourceCommit": "2a6cd5dae9393b1f0094f7e9ec50dab6af38782e",
  "scope": "MK3-1–7 · Schrijfblad, sjablonen, Inbox en AI Hub, Ritual, Atlas, slimme verzamelingen en lokale Notion-import",
  "authorization": "Gebruikersopdracht en docs/TECHNISCHE_ROADMAP.md op a66900304eb0060349f113777b07baf4ed2776c0",
  "blockers": [],
  "review": {
    "kind": "self",
    "evidence": "Tweede controle in dit werkpakket, met regressiedekking op document, Ritual en importjournaal"
  },
  "gates": {
    "preparation": {
      "status": "pass",
      "evidence": [
        "Gecontroleerde basis en releasehash, exacte privé-bundels en module-eigenaars bovenaan dit werkpakket"
      ]
    },
    "design": {
      "status": "pass",
      "evidence": [
        "Bindende ontwerpregistratie 3834c6facffdd39d0865b7eae2cc15ddd37939a1; SHA256SUMS en REFERENTIES.md uit overdracht",
        "Acht geïntegreerde criteria in dit werkpakket"
      ]
    },
    "delivery": {
      "status": "pass",
      "evidence": [
        "tests/knowledge-3-core.test.cjs en gerichte oude opslag-, tile-, widget- en cachecontracts",
        "Alle 13 toepasselijke jobs van kandidaat 52709241510 geslaagd; APK/tree/hash en ondertekening gecontroleerd zoals hierboven"
      ]
    },
    "visual": {
      "status": "pass",
      "evidence": [
        "Definitieve kandidaat 52709241510: 15 referentie/CI-beeldparen uit artifact 18222498495 plus drie native beelden uit 18223567203; concrete correcties en niet-blokkerend restpunt hierboven"
      ]
    }
  }
}
```
