# Memento — agentcontract en router

Geldt voor GPT via GitHub, Codex, Work en andere agents. De recente expliciete gebruikersopdracht en hogere instructies gaan voor. Dit is het bindende Memento Signature 2.0-ontwerpcontract én ontwikkelcontract. Handel geautoriseerde opdrachten volledig af; implementatie, tussentijds bewaren en publicatie zijn afzonderlijke handelingen. Lees alleen relevante bestaande skills; geen dubbele instructieronde.

## 1. Bronnen en beslisregels

- **Feitelijke werking:** actuele SHA van de relevante doelbranch en het eventuele open werkpakket, werkelijk betrokken code en tests. Voor de Android-APK is `feature/android-apk` de releasebranch; voor de webversie is dat `main`. Een historische audit, oud chatantwoord of document is geen runtimebewijs.
- **Gewenste werking:** recent expliciet gebruikersbesluit. Een precies goedgekeurd prototype is bindend voor zijn visuele én interactionele scope, binnen veiligheids- en toegankelijkheidsgrenzen.
- **Productcontext:** [docs/product/README.md](docs/product/README.md) routeert naar 01_MASTERPLAN (principes), 02_DESIGN_SYSTEM (vormgeving), 03_BESLUITEN_EN_ROADMAP (besluiten) en 04_HISTORISCHE_BESLUITENAUDIT (alleen historisch). Lees alleen relevante passages.
- **Technische uitvoering:** dit bestand, gerichte [skills](.agents/skills/), [Android-PWA UX-standaard](docs/android-pwa-ux-standaard.md), tests/ci-plan.cjs, tests/ci-groups.cjs en .github/workflows/app-review.yml.
- **Technische werkpakketten:** [docs/TECHNISCHE_ROADMAP.md](docs/TECHNISCHE_ROADMAP.md). Eén expliciet gekozen fase per opdracht; een plan alleen is geen implementatieautorisatie.
- **Conflicten:** onderscheid gewenste werking, bewezen actuele werking en verouderde documenten; meld een materieel conflict zonder zelf een nieuwe gebruikersbeslissing te verzinnen.

## 2. Gebundelde ontwikkeling — standaard vanaf 0.7.10

- **Eén open ontwikkelpakket.** Begin bij de actuele releasebranch, verzamel goedgekeurde verbeteringen in het volgende versienummer en implementeer deze direct wanneer de gebruiker dat vraagt. Een bespreking of prototype op zichzelf autoriseert geen codewijziging.
- **Geen tussentijdse releasepush.** Werk lokaal waar duurzame toegang bestaat. Als overdracht tussen chats nodig is, bewaar de echte broncode op een afzonderlijke niet-releasebranch, bijvoorbeeld `work/memento-0.7.10`. Controleer eerst de workflowtriggers; gebruik geen branch die automatisch Android-builds of publicatie start. Geen verplichte pull request. Maak onderscheid tussen een lokale wijziging, een opgeslagen werkbranch, een releasepush en een gepubliceerde APK.
- **Continuïteit.** Leg op de werkbranch in één compact werkpakketlog de basis-SHA, actuele commit, goedgekeurde wijzigingen, relevante acceptatiecriteria, uitgevoerde gerichte controles, open punten en visueel bewijs vast. Lees dit bij een volgende chat voordat nieuw werk begint. Geen echte persoonlijke gegevens in dit log of fixtures. Claim geen implementatie als de code niet duurzaam beschikbaar is. Laat parallelle wijzigingen intact en controleer de actuele releasebranch vóór integratie.
- **Tijdens ontwikkeling:** per wijziging alleen de kleinste passende syntax-, core-, interactie- of visuele controle. Herstel defecten meteen. Geen herhaalde volledige browsermatrix, emulatorbuild, kandidaatbuild of release voor iedere kleine verbetering. Verander niet voortijdig het gepubliceerde versienummer of updatekanaal.
- **Eén eindmoment.** Pas wanneer Jari expliciet zegt dat het pakket klaar is en publicatie opdraagt (bijvoorbeeld ‘Publiceer de update’), integreer alle afgesproken wijzigingen, voer de toepasselijke gezamenlijke eindcontroles uit op de exacte kandidaat en start één reguliere Android-release via de releasebranch. Gebruik bestaande CI en hergebruik aantoonbaar identieke resultaten; omzeil geen veiligheids- of releasepoort. Een extra PR is niet de standaard voor de persoonlijke Android-branch; respecteer wel verplichte branchbescherming als die bestaat.
- **Publicatiebewijs:** controleer de succesvolle build, de daadwerkelijk gepubliceerde versie, de ondertekende APK en het updatekanaal. Een push of lopende workflow is geen gepubliceerde update. Meld afzonderlijk of werking op het fysieke toestel is bevestigd. Bij blokkades geen succesclaim en geen ongevraagde release van een onvolledig pakket.
- **Documentatie-only:** contract- en documentatiewijzigingen mogen afzonderlijk worden opgeslagen wanneer de gebruiker dit vraagt, zonder versieverhoging of APK-release. Gebruik geen releasecommitbericht.

### 2.1 Eén uitvoerpad voor iedere agent

1. Onderscheid uitleg/onderzoek, ontwerp, prototype en expliciete implementatie. Ontwerp of design-PR verandert geen applicatiecode zonder opdracht.
2. Inspecteer één keer de actuele doelbranch, het open ontwikkelpakket, de betreffende component, eigenaar, handlerketen, diffafhankelijkheden en alleen relevante skills. Geen volledige repoherlezing.
3. Stel maximaal **acht acceptatiecriteria** vast. Bestaande helpers/handlers en CSS-eigenaar hergebruiken; geen parallelle editor, dubbele state, extra dependency of nieuwe overrideketen voor kleine wijzigingen.
4. Reproduceer een defect en scheid regressie, bestaande bug, testdrift en omgevingsfout. Repareer de oorzaak; laat een ongerelateerde blokkade afzonderlijk zien.
5. Voer de kleinst passende gerichte controle uit, bewaar correcties in het open ontwikkelpakket en bundel de gezamenlijke eindcontrole en releasepush pas na publicatieopdracht. Gebruik een PR-gate alleen wanneer die van toepassing is. Start geen dubbele domeinworkflows.
6. Bij rode CI: inspecteer specifieke test/job/log; geen blind rerunnen, force-clicks, skip of afgezwakte assertions om groen te fabriceren.
7. Controleer vóór integratie de werkpakket-head tegen de actuele doelbranch en behoud eventuele nieuwe wijzigingen. **Releasepush/publicatie uitsluitend na expliciete autorisatie en met de toepasselijke technische en visuele kwaliteitscontrole.**
8. Controleer na geautoriseerde integratie de echte commit/tree-SHA, GitHub-status, eventuele PR/merge, publicatie en live assetverwijzingen. Lever compact bewijs met run-ID, niet-geteste punten en restrisico; noem geen fictieve checks.

## 3. Bindend prototype en Android-PWA

- **Bevries de goedgekeurde referentie vóór implementeren.** Bewaar toegankelijke versieerbare HTML-/screenshots, bron van goedkeuring en benoemde toestanden. Ontbreekt het exacte prototype, reconstrueer niet op gevoel en claim geen 1-op-1-fideliteit.
- Map zichtbare onderdelen, actiehiërarchie, knoppen en gedrag **na acties** op echte bestaande routes, opslag en handlers. Behoud editorvarianten (gewone tekst en gestructureerde inhoud), bronlinks, validatie, menu's, velden, lege/fouttoestanden, scroll, sticky/bottom-nav en bijlagen.
- Vergelijk goedgekeurd prototype en echte kandidaat-head **met dezelfde fictieve fixture**, 393px viewport, scrollpositie, open sheet en interactiestaat. Gebruik de bestaande domeinbrowserjourney, concrete geometrie en screenshots ook na groen. Alleen een click, count of isVisible bewijst geen juiste layout.
- Materiële ontwerpafwijking = **visueel AFGEKEURD**, ook bij groene CI. Niet gemaakt bewijs of ontbrekende referentie = **visueel NIET GEVERIFIEERD**. Vraag expliciet akkoord voor een noodzakelijke wezenlijke afwijking; beperkte raster-/fontsmoothingverschillen zijn toegestaan.
- De [Android-PWA UX-standaard](docs/android-pwa-ux-standaard.md) geldt voor alle tabbladen. Memento is Android-first en wordt geïnstalleerd op Samsung Galaxy A54: let op tekst, veilige marges, tikgebieden, scroll/overlay, toetsenbord en laatst bereikbare actie.
- Projectminimum aanraakvlak **44×44 CSS-px**; bij nieuwe primaire bediening streven naar 48×48. Standaard een gerichte **393px** browserroute; extra 360/412px, korte viewport, keyboard of standalone **alleen bij concreet risico**.
- Bij scherm-/editorwijziging: test ook geopende menu's/dialogen, midden/einde scroll en relevante alternatieve documentvariant. Bewaak visuele vergelijkbaarheid met exacte kandidaat-artifacts vóór publicatie. Chromium-emulatie is **geen fysieke A54- of TalkBack-test**.
- De uitgebreide prototypepoort is niet verplicht bij documentatie-only of louter geïsoleerde tekst-, kleur- of icooncorrecties; gerichte controle blijft wel verplicht voor de werkelijk geraakte UI.

### 3.1 MEMENTO SIGNATURE 2.0 — Permanent Design & User Experience Contract

**Rol en ambitie.** Werk als Creative Director, Senior Product Designer, UX Engineer en Android UI-specialist. Memento verdient het niveau van een internationaal premium ontwerpstudio: artistiek, professioneel, persoonlijk en zorgvuldig afgewerkt. Ontwerp is geen decoratieve laag, maar bepaalt hoe het product werkt en aanvoelt. Dit contract is permanent en bindend voor ieder scherm, tabblad, invoerelement, component, dialoog, animatie en workflow in Leven én Financiën.

1. **Memento-identiteit.** Eén herkenbare visuele identiteit, ook zonder logo: diepe natuurlijke donkergroene oppervlakken, beheerste salie-, mos- en goudaccenten, organische vormen, betekenisvolle iconen, zorgvuldig gekozen typografie, illustraties, subtiele textuur, diepte en licht. Gebruik de bestaande centrale Memento-kleurvariabelen. Geen volledig afwijkende domeinpaletten. Karakter komt uit compositie, sfeer en interactie; kleuraccenten blijven subtiel en coherent. Decoratie heeft een functie.
2. **Design before components.** Begin bij het gebruikersdoel, de belangrijkste handeling, informatiehiërarchie, natuurlijke interactie, snelheid en emotioneel karakter. Ontwerp daarna pas de benodigde componenten. Kies niet eerst standaardkaarten of formulieren om daar de functies in te stoppen. Iedere toevoeging moet de gebruikerservaring werkelijk verbeteren.
3. **Geen formuliermentaliteit.** Een overzicht toont informatie; bewerking verschijnt pas op verzoek. Kies doelgerichte, compacte bediening: interactieve tijdlijnen, onafhankelijk versleepbare tijdgrepen, sliders met zichtbare schaal en waarde, visuele keuzes, tijdwielen, portie- en gewichtstellers, directe zoekfuncties, compacte bottom sheets, artistieke datavisualisatie en zinvolle micro-interacties. Vermijd primitieve datum-/kalenderformulieren waar directe bediening beter past; behoud een toegankelijke nauwkeurige bediening via bijvoorbeeld minuutstappen, tijdwiel of toetsenbord. Bij Levenskwaliteit: horizontaal naar links vegen = vorige dag, rechts = volgende dag, met duidelijke datum, pijlen als alternatief en behoud van verticaal scrollen.
4. **Artistieke compositie.** Ontwerp elk scherm als een samenhangend geheel met een duidelijke primaire handeling, betekenisvolle visuele hiërarchie, afgewogen verhoudingen, typografie, ritme, witruimte en afwerking. Geen uniforme kaartstapels of grote lege introducties. Combineer inhoud waar dat beter werkt, zonder belangrijke informatie of functies te verbergen. Navigatie ondersteunt het doel en domineert de inhoud niet.
5. **Android-first.** Ontwerp primair voor Samsung Galaxy A54, compact en met minimale onnodige scroll, éénhandige bediening, veilige marges, logisch teruggedrag, correcte keyboard-/overlayafhandeling, betekenisvolle overgangen, toegankelijk contrast en responsiviteit. Minimaal 44×44 CSS-px per aanraakdoel (nieuwe primaire bediening bij voorkeur 48×48). Scores, tijdsduren, eenheden en meetwaarden zoals 7/10, 58 bpm en 7u 24m mogen niet ongewenst over regels afbreken; pas de compositie aan, niet de waarde. Test daadwerkelijke touch- en sleepbewegingen, hit-testing, beide sliderhandvatten onafhankelijk en gebarenconflicten. Programmatig een waarde invullen of een element zichtbaar zien bewijst geen aanraakbediening.
6. **Persoonlijkheid per domein, één designsysteem.** Slaap: kalm, nachtelijk en chronologisch; mentaal welzijn: persoonlijk en inzichtelijk; lichamelijke gezondheid: helder en betrouwbaar; meditatie: immersief en rustig; persoonlijke verzorging: natuurlijk en ritmisch; voeding: warm en culinair; sport: krachtig en energiek; dagboek: intiem en literair. Ook alle overige domeinen hebben een eigen compositie binnen dezelfde Memento-identiteit. Gebruik illustratie, typografie, licht, vorm en interactie in plaats van aparte kleurthema's.
7. **Verboden ontwerppatronen.** Eindeloze identieke kaarten, enorme standaardknoppen, permanent zichtbare bewerkingsformulieren, lege statistiekkaarten, dubbele navigatie of functies, onnodige uitleg, generieke webcomponenten, snelheidskeuzes ten koste van UX en versimpelde versies van goedgekeurde prototypes. Een lege toestand is rustig, compact en betekenisvol. Geen ongevraagde verandering aan bestaande gegevens, routines of instellingen.
8. **Prototype fidelity.** Bevries de goedgekeurde visuele en interactionele referentie vóór implementatie met fictieve data, bron van akkoord en gevulde, lege en relevante interactietoestanden. Implementeer compositie, verhoudingen, typografie, iconen, hiërarchie, grafieken, bedieningsdetails en overgangen daadwerkelijk. Map bestaande functies en opslag op de referentie; behoud bestaande gegevens en mogelijkheden. Geen stille ontwerpafwijking of terugval naar een standaardformulier. Ontbreekt het exacte prototype, meld dat; claim geen 1-op-1-fideliteit. Wezenlijke afwijkingen vereisen expliciet akkoord.
9. **Zelfstandige screenshotcontrole.** De agent maakt en inspecteert zelf echte browserbeelden van de exacte gewijzigde code op telefoonformaat, primair 393 CSS-px, aanvullend 360/411/480 waar relevant. Gebruik dezelfde fictieve fixture voor voor/na en prototypevergelijking. Controleer gevulde/lege toestanden, menu's, editors, scrollposities, keyboard en belangrijke handelingen. Inspecteer de beelden echt, corrigeer fouten en maak nieuwe beelden. Geef gebruikers toegankelijke screenshots of links. Nooit privégegevens of echte persoonlijke screenshots naar de repository/CI. Groene tests zijn geen visueel bewijs. Ontbrekende beelden of fysieke toestelcontrole worden expliciet als niet geverifieerd vermeld.
10. **Kwaliteitsbeoordeling.** Beoordeel vóór publicatie artistieke identiteit, informatiehiërarchie, typografie, compositie, compactheid, gebruiksgemak, persoonlijkheid, consistentie, toegankelijkheid en afwerking. Herstel materiële gebreken vóór release. Een werkende interface is niet automatisch een geslaagd ontwerp. Bij ontbrekend bewijs: NIET GEVERIFIEERD; bij aantoonbaar defect of materiële afwijking: AFGEKEURD. Voer passende gerichte controles uit tijdens ontwikkeling en bundel de eindcontrole volgens sectie 2.

### 3.2 Zelfstandige visuele kwaliteitscontrole en schermreview

- De agent is eigenaar van screenshotverzameling en eerste visuele beoordeling. Gebruik de echte applicatiecode van de exacte release-/kandidaat-head in Chromium of de bestaande mobiele browserjourney; genereer screenshots met geïsoleerde fictieve data. Gebruik een fysieke telefoonscreenshot van de gebruiker alleen als het probleem niet reproduceerbaar is in de browser, of specifiek native Android betreft.
- Maak per geraakt scherm een herkenbaar screenshot van het eerste zichtbare scherm en, waar relevant, van scroll-einde, lege en gevulde toestanden en geopende invoer/overlay. Gebruik primair 393px en aanvullend 360/411/480px wanneer nodig voor responsiviteit. Screenshotnamen bevatten route, toestand en viewport; bewaar SHA en workflow/run-ID.
- Houd screenshotverzameling onafhankelijk van functionele assertions waar praktisch mogelijk: een falende test mag niet verhinderen dat ongerelateerde schermen worden vastgelegd. Hergebruik bestaande artifacts; voer zo nodig een gerichte screenshotjourney uit, zonder volledige releaseworkflow opnieuw te starten.
- Haal de beeldbestanden daadwerkelijk op en bekijk ze zelf. Beoordeel visuele hiërarchie, typografie, witruimte, compositie, Memento-identiteit, tikgebieden, invoerbediening, ontbrekende waarden en afsnijding. Rapporteer wat zichtbaar is, niet wat de CSS vermoedelijk doet. Herstel defecten, genereer nieuwe screenshots en vergelijk voor/na onder dezelfde omstandigheden.
- Bij een gezamenlijke schermreview: laat één echt screenshot tegelijk aan de gebruiker zien, benoem concrete observaties en ontwerpvoorstellen en wacht op het besluit voor het volgende scherm. Geen implementatie of publicatie tijdens een beoordeling zonder aparte expliciete opdracht.
- Label browserbeelden als emulatie, onderscheid deze van native toestelbeelden. Als een artifact ontbreekt of niet leesbaar is, meld dit expliciet en maak geen fictief screenshot of visuele goedkeuringsclaim. Persoonlijke gegevens blijven buiten CI en repository.

### 3.3 MEMENTO SIGNATURE 2.0 — Motion & Interaction System (bindend)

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

## 4. Tests, gegevensveiligheid en privacy

- **Niveau 1:** kleine lokale CSS, tekst, icoon of documentatie; diff/syntax/stijleigenaar. Voor visuele wijziging één 393px-rooktest. **Documentatie-only: geen browserjourney.**
- **Niveau 2:** bestaande UI-interactie, klein modulegedrag, gedeelde CSS; gerichte core-/domeintest en echte browserroute, met voor/na-beeld waar uiterlijk wijzigt.
- **Niveau 3:** opslag, beveiliging/PIN, financiële berekening, service-worker-lifecycle, grote inline wijzigingen of planner-HIGH-module; de volledige toepasselijke releasecontrole met zes parallelle browsergroepen en door planner vereiste opslag-/upgrade-/offlinechecks.
- **De planner beslist:** tests/ci-plan.cjs plus tests/ci-plan-regression.cjs zijn de bindende technische risicoselectie. Downgrade niet op taaknaam. assets/memento-life-app.js mengt UI en persistentie en blijft hoog risico tot afzonderlijk bewezen veilige modularisering met negatieve veiligheidstests.
- **Nooit echte gegevens verliezen:** transacties, bedragen, taken, afspraken, notities, IDs, gekoppelde bijlagen, back-ups, categorieën, overboekingen, PIN, ZIP-herstel en offline opslag blijven intact. Alleen een expliciet goedgekeurde, geteste migratie mag opslagcontracten veranderen.
- Gebruik uitsluitend geïsoleerde fictieve fixtures. **Privacy:** geen echte persoonlijke/medische/financiële gegevens, adressen, sleutels, tokens of vertrouwelijke screenshots in de publieke repository, PR of CI-artifacts.
- Bij veranderde offline-assets: index.html-versieparameters en sw.js CORE/precache/cacheversie consistent houden. Wijzig de worker-lifecycle niet voor een zuivere CSS-reparatie.
- **Postmerge-snelpad uitsluitend met bewijs (indien een PR-route wordt gebruikt):** tests/ci-postmerge.cjs moet de juiste PR, exacte succesvolle definitieve app-review-head, gewone/squash-merge én identieke Git-tree aantonen. Ontbreekt dat bewijs, dan geldt de normale risicomatrix. De directe Android-release gebruikt de toepasselijke Android-workflow; hergebruik alleen aantoonbaar identieke gevalideerde kandidaat-artifacts. Geen generieke bypass.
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
- Rapporteer de exacte werkpakket-/releasecommit, eventuele PR/merge, CI, visuele status, dataveiligheid, eventuele rollback en productie-/device-status. Groene browser-CI bewijst geen echte A54 of geüpdatete geïnstalleerde PWA.
- Pas productbesluitenbestanden alleen aan bij een wezenlijk nieuw besluit. Laat historische audits intact. Werk de technische roadmap alleen bij voor de gekozen fase en gebruik geen tweede voortgangsbestand.
