# Memento — agentcontract en router

Geldt voor GPT via GitHub, Codex, Work en andere agents. De recente expliciete gebruikersopdracht en hogere instructies gaan voor. Handel geautoriseerde opdrachten volledig af, maar wijzig, merge of publiceer niet zonder de bijbehorende toestemming. Lees alleen de relevante verdieping uit bestaande skills; geen verplichte dubbele instructieronde.

**Verplichte start voor iedere agent:** lees bij iedere Memento-opdracht eerst het actuele [DESIGN.md](DESIGN.md) in de repository-root, naast dit AGENTS.md. Dit is het door Jari op 28 december 2026 goedgekeurde visuele ontwerpcontract voor alle domeinen en schermtoestanden, oorspronkelijk exact uit Google Stitch overgenomen en daarna door Jari expliciet verfijnd (compacte compositie). Gebruik het voor kleuren, typografie, geometrie, motion en UI-tekst; ontwerp en bouw interactieve prototypes zelfstandig vanuit dit bestand, de bestaande productbesluiten en de actuele broncode. Google Stitch is optioneel, nooit een verplichte tussenstap; bij gebruik ontvangt Stitch dezelfde actuele DESIGN.md. Vertaal vastgelegde waarden naar de bestaande centrale CSS-tokens en componenten, zonder een tweede stijlsysteem. Lees bij UI-werk ook de relevante Signature 2.0-verdieping en bestaande code-eigenaars. DESIGN.md vervangt geen eerder expliciet goedgekeurde schermreferentie, functie-, data-, privacy-, toegankelijkheids- of releasecontract; meld een wezenlijk conflict en vraag een ontwerpbesluit vóór afwijking. De in de Stitch-export genoemde `components/`-stickersheets zijn niet meegeleverd: verifieer hun bestaan; gebruik de werkelijke Memento-componenten en centrale tokens, geen verzonnen bestanden of parallel stijlsysteem. Een wijziging van DESIGN.md vereist expliciet akkoord; de huidige broncode wordt alleen binnen goedgekeurde werkpakketten gemigreerd.

**Bindende appbrede verfijning — compacte compositie (28 december 2026, expliciet akkoord Jari):** volg de sectie [Compact Composition](DESIGN.md#compact-composition--binding-refinement-28-december-2026). Inhoud bepaalt vorm en grootte: standaard één gezamenlijke container per inhoudelijke groep, compacte lijstrijen (48–60 CSS-px, transacties circa 56–60), subtiele scheidingslijnen, illustraties circa 32–36px, kaartpadding 12–16px en gerelateerde tussenruimte 8–12px. Geen onnodig grote losse kaarten, kaart-in-kaart, dubbele randen, lege ruimte of uniforme kaartstapels. Grotere oppervlakken alleen bij aantoonbaar inhoudelijk nut. Behoud Memento-identiteit, leesbaarheid, minimaal 44×44px tikvlak en 48px+ primaire acties; de richtmaten zijn geen afkapgrenzen. Verwijder de permanente algemene loonperiodebalk op alle schermen; actuele loonperiode standaard, historie via financiële instellingen, contextuele datum-/periodefilters uitsluitend indien functioneel nodig. Behoud de bijbehorende functies en gegevens. Corrigeer werkelijke cascade/markup bij de stijleigenaar, meet rijgeometrie en controleer het echte 393px Android-scherm met fictieve data, inclusief scroll-einde. Deze expliciete correctie gaat voor op oudere referenties voor de algemene periodebalk en te grote transactierijen; andere ontwerpbesluiten blijven bindend. Geen ongevraagde appbrede implementatie of publicatie door alleen dit contract te wijzigen.


## 1. Bronnen en beslisregels

- **Feitelijke werking:** actuele main-SHA, werkelijk betrokken code en tests. Een historische audit, oud chatantwoord of document is geen runtimebewijs.
- **Gewenste werking:** recent expliciet gebruikersbesluit. Een precies goedgekeurd prototype is bindend voor zijn visuele én interactionele scope, binnen veiligheids- en toegankelijkheidsgrenzen.
- **Productcontext:** [docs/product/README.md](docs/product/README.md) routeert naar 01_MASTERPLAN (principes), 02_DESIGN_SYSTEM (vormgeving), 03_BESLUITEN_EN_ROADMAP (besluiten) en 04_HISTORISCHE_BESLUITENAUDIT (alleen historisch). Lees alleen relevante passages.
- **Technische uitvoering:** dit bestand, gerichte [skills](.agents/skills/), [Android-PWA UX-standaard](docs/android-pwa-ux-standaard.md), tests/ci-plan.cjs, tests/ci-groups.cjs en .github/workflows/app-review.yml.
- **Technische werkpakketten:** [docs/TECHNISCHE_ROADMAP.md](docs/TECHNISCHE_ROADMAP.md). Eén expliciet gekozen fase per opdracht; een plan alleen is geen implementatieautorisatie.
- **Conflicten:** onderscheid gewenste werking, bewezen actuele werking en verouderde documenten; meld een materieel conflict zonder zelf een nieuwe gebruikersbeslissing te verzinnen.

## 2. Eén uitvoerpad voor iedere agent

1. Onderscheid uitleg/onderzoek, ontwerp, prototype en expliciete implementatie. Ontwerp of design-PR verandert geen applicatiecode zonder opdracht.
2. Inspecteer één keer actuele main, de betreffende component, eigenaar, handlerketen, diffafhankelijkheden en maximaal de relevante skills. Geen volledige repoherlezing.
3. Stel maximaal **acht acceptatiecriteria** vast. Bestaande helpers/handlers en CSS-eigenaar hergebruiken; geen parallelle editor, dubbele state, extra dependency of nieuwe overrideketen voor kleine wijzigingen.
4. Reproduceer een defect en scheid regressie, bestaande bug, testdrift en omgevingsfout. Repareer de oorzaak; laat een ongerelateerde blokkade afzonderlijk zien.
5. Voer de kleinst passende lokale test uit, bundel correcties in één samenhangende push en laat de centrale PR-gate de feitelijke diff beoordelen. Start geen dubbele domeinworkflows.
6. Bij rode CI: inspecteer specifieke test/job/log; geen blind rerunnen, force-clicks, skip of afgezwakte assertions om groen te fabriceren.
7. Controleer vóór merge de PR-head tegen de dan actuele main. **Merge/publicatie uitsluitend na expliciete autorisatie, passende groene checks en toepasselijke visuele acceptatie.**
8. Controleer na geautoriseerde merge de echte PR/merge-SHA, GitHub-status, deployment en live assetverwijzingen. Lever compact bewijs met run-ID, niet-geteste punten en restrisico; noem geen fictieve checks.

## 3. Bindend prototype en Android-PWA

- **Bevries de goedgekeurde referentie vóór implementeren.** Bewaar toegankelijke versieerbare HTML-/screenshots, bron van goedkeuring en benoemde toestanden. Ontbreekt het exacte prototype, reconstrueer niet op gevoel en claim geen 1-op-1-fideliteit.
- Map zichtbare onderdelen, actiehiërarchie, knoppen en gedrag **na acties** op echte bestaande routes, opslag en handlers. Behoud editorvarianten (gewone tekst en gestructureerde inhoud), bronlinks, validatie, menu's, velden, lege/fouttoestanden, scroll, sticky/bottom-nav en bijlagen.
- Vergelijk goedgekeurd prototype en echte PR-head **met dezelfde fictieve fixture**, 393px viewport, scrollpositie, open sheet en interactiestaat. Gebruik de bestaande domeinbrowserjourney, concrete geometrie en screenshots ook na groen. Alleen een click, count of isVisible bewijst geen juiste layout.
- Materiële ontwerpafwijking = **visueel AFGEKEURD**, ook bij groene CI. Niet gemaakt bewijs of ontbrekende referentie = **visueel NIET GEVERIFIEERD**. Vraag expliciet akkoord voor een noodzakelijke wezenlijke afwijking; beperkte raster-/fontsmoothingverschillen zijn toegestaan.
- De [Android-PWA UX-standaard](docs/android-pwa-ux-standaard.md) geldt voor alle tabbladen. Memento is Android-first en wordt geïnstalleerd op Samsung Galaxy A54: let op tekst, veilige marges, tikgebieden, scroll/overlay, toetsenbord en laatst bereikbare actie.
- Projectminimum aanraakvlak **44×44 CSS-px**; bij nieuwe primaire bediening streven naar 48×48. Standaard een gerichte **393px** browserroute; extra 360/412px, korte viewport, keyboard of standalone **alleen bij concreet risico**.
- Bij scherm-/editorwijziging: test ook geopende menu's/dialogen, midden/einde scroll en relevante alternatieve documentvariant. Bewaak visuele vergelijkbaarheid met exacte PR-head artifacts vóór merge. Chromium-emulatie is **geen fysieke A54- of TalkBack-test**.
- De uitgebreide prototypepoort is niet verplicht bij documentatie-only of louter geïsoleerde tekst-, kleur- of icooncorrecties; gerichte controle blijft wel verplicht voor de werkelijk geraakte UI.

### 3.1 MEMENTO SIGNATURE 2.0 — Motion & Interaction System (bindend)

**Doel:** Memento voelt als een hoogwaardige native Android-app, niet als een verzameling webformulieren. Beweging verklaart een verandering, ondersteunt aandacht en bediening en geeft betekenisvolle feedback. Motion should explain, not decorate. Dit geldt voor alle huidige en toekomstige schermen, in Leven én Financiën.

**Verplichte ontwerpafweging:** inventariseer bij iedere nieuwe of gewijzigde gebruikersinteractie eerst het gebruikersdoel, de huidige handeling, de benodigde informatie en de minimaal noodzakelijke stappen. Overweeg actief de volledige onderstaande interactiebibliotheek; kies de technieken die aantoonbaar bijdragen aan snelheid, compactheid, begrijpelijkheid, toegankelijkheid of persoonlijkheid. Gebruik niet alle technieken tegelijk en introduceer geen extra animatie alleen om indruk te maken. Geef de voorkeur aan bewerken op de plek waar informatie staat, boven een apart venster, wanneer de handeling eenvoudig en veilig is.

#### Interactiebibliotheek — altijd als ontwerpopties meenemen

| Techniek | Betekenis en mogelijke toepassing |
| --- | --- |
| Inline expansion / collapse | Een bestaande rij of kaart klapt vloeiend open en dicht; detail of bediening verschijnt binnen dezelfde compositie. |
| Inline editing | Een waarde rechtstreeks op de eigen plek wijzigen; slider, chip, teller, tekst of tijdgreep. |
| Morphing / container transform | Een element transformeert vloeiend naar een andere vorm, grootte of bediening, zonder verlies van context. |
| Micro-interactions | Korte visuele reactie op aantikken, selecteren, afvinken, opslaan of fouten. |
| Spring animations | Beheerste natuurlijk verende beweging bij slepen, loslaten en terugveren; geen overmatige bounce. |
| Shared element transitions | Een geselecteerde kaart, afbeelding of titel behoudt visuele continuïteit naar detail en terug. |
| Swipe actions | Veegacties voor taakstatus, archivering of andere passende snelle handelingen; bied zichtbare alternatieven en waar nodig bevestiging/undo. |
| Drag & drop | Versleep taken, agenda-items, volgordes en tijdgrepen met duidelijke doelzones, terugkoppeling en toegankelijke alternatieven. |
| Long press | Contextuele extra opties of verplaatsmodus; nooit de enige route naar een noodzakelijke functie. |
| Haptic feedback | Subtiele, betekenisvolle native trillingsfeedback bij selectie, vastklikken, bevestigen of fout, indien beschikbaar en gewenst. |
| Animated counters | Scores, bedragen, voortgang en tijden veranderen begrijpelijk naar hun nieuwe waarde, zonder nauwkeurigheid te verhullen. |
| Animated charts | Grafieken tonen dataveranderingen vloeiend; interactieve datapunten, tooltips, bereikselectie en toegankelijke tekstalternatieven. |
| Progressive disclosure | Toon eerst de kern; details en minder frequente instellingen verschijnen pas op verzoek. |
| Contextual controls | Bediening verschijnt bij de relevante actie of selectie, niet permanent als extra formulier. |
| Animated state changes | Duidelijke overgangen tussen leeg, actief, geselecteerd, bezig, opgeslagen, voltooid en fout. |
| Undo snackbar | Korte, toegankelijke mogelijkheid een omkeerbare handeling ongedaan te maken; geen vervanging voor noodzakelijke bevestiging. |
| Skeleton loading | Rustige, layoutstabiele tijdelijke inhoud uitsluitend wanneer werkelijk wordt geladen; toon geen schijnvoortgang. |
| Gesture navigation | Horizontale veegbewegingen, natuurlijke terugnavigatie en pagina-/dagovergangen zonder conflict met systeemgebaren of verticaal scrollen. |

Aanvullende patronen: directe manipulatie, sliders met live waardelabel, interactieve tijdlijnen en tijdwielen, portie-/gewichtstellers, chipselecties, geanimeerde voortgangsringen, compacte contextmenu's en bottom sheets, ademhalings-/ritme-animaties en interactieve illustraties. Overweeg afhankelijk van platform en taak CSS transitions, CSS keyframes, Web Animations API, View Transitions API (met feature-detectie en fallback), SVG/CSS, bestaande sortable-hulpmiddelen, native Android-haptics, predictive back en edge-to-edge. Lottie of Rive alleen bij wezenlijke meerwaarde en na controle van afhankelijkheden, offline gedrag en prestaties. Memento gebruikt een hybride Android/WebView-architectuur; verifieer de concrete ondersteuning, claim geen native functie zonder bewijs.

#### Interactieve ontwerpvarianten en prototypes

- Bij een wezenlijke nieuwe of gewijzigde workflow waarbij meerdere betekenisvolle interactieoplossingen plausibel zijn, maak uit eigen initiatief **2–3 daadwerkelijk interactieve, onderscheidende prototypes** vóór implementatie. Bijvoorbeeld A: inline uitklappen met slider, B: morphing/contextuele bediening, C: compacte sheet of directe manipulatie. Varianten verschillen in gedrag en interactie, niet uitsluitend kleur of vorm. Bij een eenvoudige correctie of reeds exact goedgekeurde interactie volstaat de gerichte oplossing; maak geen overbodige varianten.
- Toon de prototypes in een bruikbare vorm in het gesprek of als toegankelijke uitvoerbare HTML-referentie, primair op 393 CSS-px, met dezelfde fictieve inhoud en relevante lege/gevulde, bewerk-, bevestigings- en fouttoestanden. Laat de gebruiker echt kunnen tikken, slepen, selecteren, uitklappen en het resultaat zien; een statische screenshot is geen interactief prototype. Indien een mogelijkheid zoals haptiek niet in de preview werkt, benoem expliciet wat slechts gesimuleerd is.
- Vergelijk per variant compactheid, aantal handelingen, natuurlijke Android-bediening, behoud van context, toegankelijkheid, afwerking en technische haalbaarheid. Geef een onderbouwde voorkeur, laat Jari kiezen wanneer een wezenlijke keuze openstaat en bevries de gekozen referentie. Geen applicatiecodewijziging door alleen een ontwerpvoorstel; respecteer het werkpakket- en publicatiecontract.
- Hergebruik deze bibliotheek ook bij evaluatie van bestaande schermen: signaleer zelfstandig onnodige dialogen, formulieren, klikstappen, abrupte overgangen en onderbenutte Android-mogelijkheden. Benoem de concrete verbetering, geen generieke lijst zonder toepassing.

#### Motion tokens en gedrag

Voorgestelde centrale timings als startpunt (niet als starre eis): aanraken 80 ms, selecteren 120 ms, afvinken 180 ms, inline uitklappen 220 ms, containertransformatie 280 ms, schermovergang 320 ms en afronding 400 ms. Gebruik gedeelde tokens en passende easing (snelle respons, zachte deceleratie, beheerste springs); meditatie mag bewust langer en organischer bewegen. Vermijd vertraging vóór de feitelijke actie en animaties die noodzakelijke handelingen blokkeren. Gebruik waar passend transform/opacity; voorkom onnodige volledige rerenders, layout thrashing, springende scrollposities en dure continue effecten.

**Directe opslag:** bij eenvoudige waarden zoals energie, stemming en pijn toont een inline slider de actuele waarde tijdens het slepen. Sla na bewuste afronding/loslaten of toetsenbordbevestiging eenmaal via de bestaande bewaakte opslagroute op; geef pas na succesvolle opslag visuele/haptische bevestiging. Een geannuleerd gebaar of mislukte opslag mag geen waarde stilzwijgend overschrijven. Bewaar bestaande waarden, laat onbekend onbekend en bied waar passend herstel/undo. Klap de bediening rustig dicht na succes indien dit de workflow bevordert. Geen aparte opslagknop voor veilige eenvoudige acties als directe opslag beter werkt; complexe, financiële, destructieve of moeilijk omkeerbare acties houden passende validatie en expliciete bevestiging.

**Toegankelijkheid en kwaliteitscontrole:** respecteer prefers-reduced-motion en toepasselijke Android-bewegings-/haptiekvoorkeuren; geef een begrijpelijke statische of onmiddellijke variant. Behoud minimale aanraakvlakken, focus, toetsenbord-/TalkBack-alternatieven, contrast, scrollpositie, systeemgebaren, native teruggedrag en gegevensveiligheid. Beweging mag nooit de enige drager van betekenis zijn. Test relevante echte tap-, drag-, swipe-, cancel- en opslagtoestanden op mobiel, inclusief snelle herhaalde acties, offline/fout en heropenen. Controleer animaties visueel tijdens de interactie (niet alleen eindbeeld), prestaties op de doelhardware waar mogelijk en ontbrekend bewijs volgens het bestaande contract. Geen APK-release of volledige testmatrix voor een zuivere documentatiewijziging.

**Voorbeelden per domein:** Mentaal welzijn: inline scores; Slaap: directe tijdgrepen en kwaliteit; Mijn dag/Agenda: verslepen, vloeiend herschikken en daggebaren; Taken: inline prioriteit, checklists en afvinkfeedback; Fitness: inline gewicht/herhalingen, setfeedback en rusttimer; Verzorging: voortgang en uitklapbare routines; Meditatie: organische ritme-animatie en reflectieovergangen; Voeding: portietellers; Dagboek: contextuele invoer; Financiën: datavisualisatie en veilige inline categorisering. Dit zijn ontwerpopties, geen opdracht om alle domeinen automatisch te wijzigen.

### 3.2 MEMENTO SIGNATURE 2.0 — Functionality before redesign (bindend)

**Broncodegestuurde ontwerpfilosofie.** Een herontwerp begint bij bewezen actuele productfunctionaliteit, niet bij een creatieve interpretatie van een screenshot, een oud prototype of een eerdere beschrijving. Creativiteit verbetert de bestaande gebruikerservaring; zij vervangt geen werkende functies of opslagcontracten. Deze regel geldt voor ieder domein, scherm en ieder bereikbaar onderdeel in Leven én Financiën.

1. **Actuele bron vaststellen.** Lees AGENTS.md op de relevante doelbranch, bepaal de exacte SHA en controleer het eventuele open werkpakket. Inspecteer de daadwerkelijke renderer, CSS-eigenaar, gekoppelde modules, eventhandlers, vervolgroutes, validatie, opslag en relevante tests. Een screenshot is aanvullende gebruikersfeedback, geen volledige functie-inventaris. Meld verschillen tussen actuele code, gepubliceerde versie en gewenste werking.
2. **Volledige functie-inventaris vóór ontwerp.** Inventariseer voor de afgebakende scope iedere bestaande knop, link, tikzone, menuoptie, veeg-/sleepactie, invoerveld, editor, dialog, sheet, vervolgstap en conditionele variant. Volg ook de indirect bereikbare functies zoals taakdetails, herhaling, checklists, planning, notities, timers, gekoppelde bronnen, zoekresultaten, integraties, bevestiging, undo, fout- en lege toestanden. Benoem voor elk de echte handler/route, betekenis, betrokken data, toegangsvoorwaarden en resultaat. Onderscheid bestaande functionaliteit van voorstellen. Geen fictieve werkende knop of niet-bestaande integratie.
3. **Functionele dekking als ontwerpgate.** Maak een compacte traceerbare matrix: bestaande functie/bron → doel → behouden, combineren, verkleinen, verplaatsen of voorgestelde verwijdering → gekozen interactiepatroon → prototype-toestand → acceptatiebewijs. Analyseer duplicatie en onnodige stappen. Verwijder geen bestaande functie, gebruikersmogelijkheid, betekenis of gegevens zonder expliciet besluit. Gelijksoortige handelingen mogen visueel worden gecombineerd zolang onderliggende verschillen (zoals deadline versus uitvoeringstijd, herhaling, lokale versus externe afspraken, beveiliging en validatie) behouden blijven.
4. **Ontwerp de volledige interactieketen.** Beoordeel per knop: is hij nodig, wat opent, welke acties zijn relevant, kan het inline, wat kan compacter of gecombineerd worden, wat gebeurt er na opslaan/annuleren/fout? Ontwerp hoofdscherm én alle wezenlijke geopende, bewerk-, bevestigings- en vervolgtoestanden met dezelfde Signature-kwaliteit. Geen generieke knoppenstapels of standaardformulieren achter een premium overzicht. Gebruik de Motion & Interaction-bibliotheek gericht; reserveer aparte editors voor complexe taken. Behoud duidelijke toegang tot minder gebruikte functies.
5. **Werkende, brongetrouwe prototypes.** Bouw 2–3 interactieve varianten voor wezenlijk verschillende oplossingen waar nodig, binnen één samenhangende referentie. Gebruik dezelfde fictieve fixture, 393 CSS-px, echte bediening en gesimuleerde logica die de bestaande contracten zo nauwkeurig mogelijk weerspiegelt. Ondersteun ook lege/gevulde, herhaalde, geplande/ongeplande en relevante fouttoestanden. Label simulaties, niet-werkende externe integraties en niet-nagebouwde routes expliciet; een placeholder, inert icoon, losse screenshot of alleen eerste scherm is geen volledige functionele dekking. Bied een functie-inventaris/coverage-matrix bij het prototype zodat Jari gericht kan toetsen.
6. **Controle vóór goedkeuring.** Vergelijk de gehele prototypeflow met de actuele broninventaris. Klik alle relevante bedieningselementen door; test echte touch-/draginteracties waar mogelijk en beoordeel ook geopende toestanden visueel. Rapporteer concreet wat gedekt, gesimuleerd, niet getest of nog ontbrekend is. Claim geen volledige dekking zonder bewijs. Laat de gebruiker wezenlijke ontwerpkeuzes goedkeuren; bevries daarna de referentie en map deze bij implementatie op bestaande handlers en gegevensveiligheid. Behoud de gebundelde ontwikkelwerkwijze; ontwerp is geen publicatieopdracht.

**Voorbeeld Mijn dag:** de titel opent taakdetails, het klokje plant een onafhankelijk uitvoeringsslot, het menu biedt notitie (indien aanwezig), bewerken, planning, Slim opvolgen en verwijderen. De volledige editor bevat onder meer herhaling, ruimte/categorie, checklist, schatting en tijdmeting. Afspraken hebben eigen reeks-, tijd-, herinnering- en bronregels. Google-items zijn geen lokaal bewerkbare afspraken. Houd de echte zoekfilters, snelle invoervarianten, trainingsroutes, daggebaren, sorteerfunctie, achterstanden, afrondingsregels en herstelmogelijkheden intact. Gebruik zulke verschillen als ontwerpeisen, niet als reden om generieke formulieren te kopiëren.

#### UI-tekst — zelfverklarende bediening (bindend)

- Memento is een dagelijkse gebruiksapp, geen tutorial. Toon uitsluitend tekst die nodig is om informatie te begrijpen, een actie herkenbaar te maken of een betekenisvolle toestand weer te geven. Vermijd permanente bedieningsinstructies zoals 'tik hier', 'schuif deze slider', 'sleep het handvat', 'kies hieronder', uitleg van vanzelfsprekende iconen, ontwerpcommentaar, overbodige subtitels en herhaling van zichtbare labels.
- Laat compositie, zichtbare waarden, iconografie, affordances en microfeedback de bediening begrijpelijk maken. Behoud duidelijke korte veldlabels, toegankelijke namen (aria-label), eenheden, noodzakelijke onderscheidingen, lege toestanden, validatie, risico-/gevolginformatie, privacy, fouten en echte opslagbevestiging. Bied optionele hulp alleen bij daadwerkelijk complexe of onbekende handelingen.
- Ook interactieve prototypes tonen uitsluitend de beoogde productinterface. Plaats uitleg over varianten, ontwerptechnieken, fictieve fixtures, simulaties, beperkingen en testinstructies buiten de nagebootste app (in gesprek, aparte prototypebediening of functiematrix). Laat een niet-nagebouwde route duidelijk als zodanig herkennen; claim geen echte integratie. Geen ontwikkel-/prototypetekst in de uiteindelijke app.
- Controleer bij elke schermreview expliciet alle zichtbare tekst en verwijder of verkort wat geen beslis-, informatie- of bedieningswaarde heeft. Ontwerp niet om het prototype uit te leggen, maar om het product dagelijks efficiënt te gebruiken.

## 4. Tests, gegevensveiligheid en privacy

- **Niveau 1:** kleine lokale CSS, tekst, icoon of documentatie; diff/syntax/stijleigenaar. Voor visuele wijziging één 393px-rooktest. **Documentatie-only: geen browserjourney.**
- **Niveau 2:** bestaande UI-interactie, klein modulegedrag, gedeelde CSS; gerichte core-/domeintest en echte browserroute, met voor/na-beeld waar uiterlijk wijzigt.
- **Niveau 3:** opslag, beveiliging/PIN, financiële berekening, service-worker-lifecycle, grote inline wijzigingen of planner-HIGH-module; de volledige toepasselijke releasecontrole met zes parallelle browsergroepen en door planner vereiste opslag-/upgrade-/offlinechecks.
- **De planner beslist:** tests/ci-plan.cjs plus tests/ci-plan-regression.cjs zijn de bindende technische risicoselectie. Downgrade niet op taaknaam. assets/memento-life-app.js mengt UI en persistentie en blijft hoog risico tot afzonderlijk bewezen veilige modularisering met negatieve veiligheidstests.
- **Nooit echte gegevens verliezen:** transacties, bedragen, taken, afspraken, notities, IDs, gekoppelde bijlagen, back-ups, categorieën, overboekingen, PIN, ZIP-herstel en offline opslag blijven intact. Alleen een expliciet goedgekeurde, geteste migratie mag opslagcontracten veranderen.
- Gebruik uitsluitend geïsoleerde fictieve fixtures. **Privacy:** geen echte persoonlijke/medische/financiële gegevens, adressen, sleutels, tokens of vertrouwelijke screenshots in de publieke repository, PR of CI-artifacts.
- Bij veranderde offline-assets: index.html-versieparameters en sw.js CORE/precache/cacheversie consistent houden. Wijzig de worker-lifecycle niet voor een zuivere CSS-reparatie.
- **Postmerge-snelpad uitsluitend met bewijs:** tests/ci-postmerge.cjs moet de juiste PR, exacte succesvolle definitieve app-review-head, gewone/squash-merge én identieke Git-tree aantonen. Ontbreekt dat bewijs, dan geldt de normale risicomatrix. Directe pushes en handmatige full runs worden niet afgewogen.
- Bij ontbrekende browser-/shelltoegang: lokale check **NIET GEVERIFIEERD** rapporteren; GitHub-CI mag niet als lokale test gepresenteerd worden.

## 5. Verantwoordelijkhedenmatrix — één primaire bron

| Onderwerp | Primaire eigenaar |
| --- | --- |
| Bronhiërarchie, autorisatie, veiligheids- en visuele poort | **AGENTS.md** |
| Productbesluiten/ontwerp/historie | **docs/product/README.md** en relevante 01/02/03/04 |
| Android, keyboard, touch, hit-testing en viewport | [.agents/skills/android-ux-inspector/SKILL.md](.agents/skills/android-ux-inspector/SKILL.md) |
| CSS-eigenaar en visuele componentconsistentie | [.agents/skills/design-system-guardian/SKILL.md](.agents/skills/design-system-guardian/SKILL.md) |
| Nieuwe functies en requirements-to-code | [.agents/skills/feature-architect/SKILL.md](.agents/skills/feature-architect/SKILL.md) |
| Code-audits, duplicatie en veilige refactor | [.agents/skills/code-auditor/SKILL.md](.agents/skills/code-auditor/SKILL.md) |
| CI-risicokeuze en negatieve safetyregressie | [.agents/skills/smart-regression/SKILL.md](.agents/skills/smart-regression/SKILL.md) en tests/ci-plan.cjs |
| Release, artifacts, postmerge, deployment | [.agents/skills/release-guardian/SKILL.md](.agents/skills/release-guardian/SKILL.md) en tests/ci-postmerge.cjs |
| Eén voortgangsbestand voor technische fasen | [docs/TECHNISCHE_ROADMAP.md](docs/TECHNISCHE_ROADMAP.md) |

Lees alleen de relevante bestaande skills, ook wanneer de cloudcatalogus leeg is; handmatig lezen is niet hetzelfde als automatische skillactivering. [docs/agent-efficiency.md](docs/agent-efficiency.md) is voortaan **niet normatief**.

## 6. Oplevering en grenzen

- **GESLAAGD** = bewezen volgens relevante checks; **NIET GEVERIFIEERD** = ontbrekend bewijs; **AFGEKEURD** = bewezen resterend defect of materiële prototypeafwijking.
- Rapporteer exacte PR/head/merge/CI, visuele status, dataveiligheid, eventuele rollback en productie-/device-status. Groene browser-CI bewijst geen echte A54 of geüpdatete geïnstalleerde PWA.
- Pas productbesluitenbestanden alleen aan bij een wezenlijk nieuw besluit. Laat historische audits intact. Werk de technische roadmap alleen bij voor de gekozen fase en gebruik geen tweede voortgangsbestand.
