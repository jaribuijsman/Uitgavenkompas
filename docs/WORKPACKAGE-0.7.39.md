# WORKPACKAGE 0.7.39 — Memento Protocol

**Autorisatie:** Jari heeft op 30 december 2026 in de reviewchat alle 27 bevindingen (H1–H4, M1–M15, L0–L7) afzonderlijk goedgekeurd en vervolgens implementatie/publicatie opgedragen. Baseline `82a88cef4f0ce1815e695fd4b6fc63deb3b26814` (0.7.38). Werkbranch `work/memento-0.7.39`. Ontwerpwerk elders niet wijzigen.

## Acceptatie (maximaal acht)

1. Permanente bestaande APK-sleutel uitsluitend in afgeschermde ondertekenjob, geen werkbranch- of dependencytoegang; behoud certificaat. Environment/ruleset en onafhankelijke beveiligingsgrens werkelijk geconfigureerd en geverifieerd.
2. Herkenbare privégegevens uit actuele publieke bronnen; historische refs, forks, caches en gevolgen voor releasebewijzen afzonderlijk beoordelen. Geen destructieve history rewrite zonder gecontroleerd plan.
3. Proportionele taakrouter, één normatieve eigenaar, compacte actuele roadmap, actuele Android-contracten, geldige links en skilltriggers; geen extra instructie- of testlagen.
4. Goedgekeurde exacte geanonimiseerde prototypes buiten APK beschikbaar voor agents; onbereikbare bytes expliciet open, niet reconstrueren.
5. SuperDark als enige thema; oude voorkeuren en restores veilig omzetten, andere stijlen en keuze verwijderen zonder gegevensverlies; bestaande schermen behouden.
6. Reproduceerbare dependency-installaties; lockfile werkelijk genereren en verifiëren; bestaande CI-planner niet ongemerkt verzwakken.
7. Release meldt alleen terecht succes; hergebruik aantoonbaar identieke kandidaat, proportioneel visueel bewijs, kleine herstelbare cosmetische afwijkingen registreren.
8. Eén geïntegreerde toepasselijke eindcontrole, behoud bestaande veiligheid en ondertekenidentiteit; publicatie alleen na groene poorten.

## Voortgang

- Baseline/release-run en lege rulesetlijst via GitHub-leestoegang geverifieerd. Werkbranch gemaakt.
- Eerste documentatieconsolidatie: read tiers, één eigenaar, bronrouter, actuele roadmap, skillbeschrijvingen, historische privacyvermeldingen in geselecteerde productdocumenten, actuele Mijn dag-verwijzingen.
- Open: volledige privacy-audit van overige bronnen/refs, signing-/rulesetinstellingen (GitHub-koppeling kan deze niet beheren), signing-workflow en lockfile, SuperDark-bronwijzigingen, referentie-import, visuele en functionele uitvoering. Geen kandidaat of publicatie; geen quality-gate-pass geclaimd.

## Ondertekenroute — voorbereid, niet geverifieerd

Bouw- en kandidaatjobs produceren alleen debug- en unsigned APK. De afzonderlijke sign-job op de releasebranch downloadt de gevalideerde kandidaat, voert geen checkout/npm/Gradle uit en gebruikt uitsluitend nieuwe Environment-secretnamen. Bestaande publicatie blijft certificaat, versiecode, bronbinding en APK verifiëren; bestaande afwijkende release faalt en nieuw gepubliceerde APK wordt opnieuw opgehaald en vergeleken. Gerichte invarianten toegevoegd aan de bestaande planner-regressie, geen extra workflow. De bronbewerking is statisch gecontroleerd in de connector; YAML/shell/runtime en integrale tests nog NIET GEVERIFIEERD.

Vereist vóór integratie: Jari configureert `memento-release-signing` met alleen `feature/android-apk`, onafhankelijke verplichte goedkeuring, geen admin-bypass en bevestigt dat de AI niet kan goedkeuren. Plaats exact dezelfde bestaande keystore en wachtwoord in de Environment-secrets `MEMENTO_RELEASE_KEYSTORE_BASE64` en `MEMENTO_RELEASE_KEYSTORE_PASSWORD`; nooit via chat. Oude repository-secrets pas verwijderen na veilige bevestiging van dezelfde sleutel en gecontroleerde cutover; laat geen release vanaf de oude route lopen tijdens migratie. Geen nieuwe sleutel genereren. GitHub-ruleset en onafhankelijke wijzigingen aan beschermde CI verifiëren. Zonder deze instellingen geen publicatie.

## SuperDark — bronwijziging voorbereid

De oude kaartstijlen en themakeuzeroute zijn uit settings verwijderd. Vaste SuperDark-startmarkering, centrale tokens, oude voorkeuren en backup-extras normaliseren naar SuperDark; forest-illustraties en gedeelde materiaal-/layoutregels blijven behouden. De bestaande portal-/glass-regressie is aangepast aan de nieuwe keuze, inclusief oude voorkeuren; geen nieuwe testsuite. Browser/upgrade/visuele werking nog NIET GEVERIFIEERD. Aanvullende consumentcontrole blijft nodig.

Privacy-aanvulling: actuele broncode bevat ook vaste rooster- en weerslocatiewaarden (fitness-core, fitnessinstellingen, start en inline weerbron). Die vereisen lokale configureerbare waarden en een veilige route voor bestaande instellingen; nog niet afgerond. Geen persoonlijk patroon opnemen in nieuwe documentatie.

## Gerichte broncontrole

- Exacte JS/CJS blobs voor settings, Life, portaltest, materiaaltest en plannerregressie zijn met V8 geparseerd: vijf syntaxiscontroles geslaagd. Geen browser- of Android-runtimeclaim.
- De exacte nieuwe theme-initialisatie afzonderlijk uitgevoerd met gesimuleerde DOM/storage (null, forest, glass, superdark, onbekend, geblokkeerde opslag): zes scenario's geslaagd; oude API/storage-event activeert uitsluitend SuperDark. Dit is een geïsoleerde logische controle, geen echte WebView/backup-restore-test.
- Nieuwe shellregel voor versie-output had onjuiste quote-escaping; gecorrigeerd na lokale reproductie en de gecorrigeerde `printf`-regel afzonderlijk met Bash/Node en fictieve packageversie geverifieerd. Volledige workflow nog niet uitgevoerd.
- Statische controle: tokens hebben geen dubbele definities of glass-selector; oude secretsreferenties afwezig uit nieuwe workflow. Werkelijke Environment/regels nog niet geverifieerd.
- Lockfile ontbreekt op basis en in opgehaalde padgeschiedenis; lokale Git/npm-netwerktoegang ontbreekt. Geen fictieve lockfile of ongeteste `npm ci` activeren. Exacte goedgekeurde referentie-import, privacy-migratie van hardcoded rooster/weer, volledige link-/consumentaudit en echte QA blijven open.
- Productversie bewust nog niet verhoogd; geen kandidaat of publicatie zolang bovenstaande open veiligheids-/implementatiepunten bestaan.
