# Memento — Design System en visuele acceptatie

**Versie:** **1.0**, 30 oktober 2026. **Status:** geconsolideerde expliciete ontwerpkeuzes; uitvoering en rendering steeds afzonderlijk tegen actuele `main` verifiëren. De herkomst/auditdekking staat in `04_HISTORISCHE_BESLUITENAUDIT.md`.

> **Memento Projectkennis 2.0 — 31 oktober 2026**  
> Dit is een herzien kennisdocument, geen instructie om GitHub te wijzigen. Productbesluiten uit versie 1.0 blijven gelden als historische beslisgegevens, niet als automatisch geverifieerde implementaties.  
> **Bronhiërarchie:** actuele expliciete gebruikersopdracht → actuele GitHub `main` en `AGENTS.md` voor techniek/werkelijke code → recent expliciet goedgekeurd ontwerp voor gewenst gedrag → dit document voor productcontext → historisch archief.  
> **Efficiëntie:** laad alleen de passages die een taak nodig heeft. Alle test-, branch-, publicatie- en PWA-procedures volgen de huidige [AGENTS.md](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/AGENTS.md) en relevante `.agents/skills/` op GitHub; deze kennisdocumenten voegen geen tweede verplichte controleworkflow toe.  
> GitHub-referentie bij revisie: `4e17ba69389df9394975b517da2cc725953270a0` (31 oktober 2026), uitsluitend tijdsopname; controleer `main` opnieuw bij implementatie.  

## 1. Visuele identiteit

Memento heeft een elegant, rustig, volwassen bosgroen ontwerp met salie-/diepgroene materiaalvlakken en beheerste goud-/amberaccenten. Het definitieve woordmerk luidt **Memento** met slogan **Reflect · Refine · Conquer**. Behoud bestaande definitieve logo's, pictogrammen, illustraties, bosscènes en afgesproken animaties; vervang deze niet door generieke stockicons of nieuwe iconen zonder expliciete keuze.

Het uitgangspunt is een kalm, informatiegericht scherm: eerst de primaire handeling en relevante inhoud, daarna filter- en beheeropties. Compact betekent **minder visuele massa, niet kleinere bediening**. Geen lange uitleg, statistiekstapels of vele open filters vóór de eigenlijke inhoud als deze secundair zijn.

## 2. Componentregels

- **Kaarten:** consistente radius, afstand, teksthiërarchie, grens/accenten en compacte verticale ritmiek. Taakrijen en afspraakrijen moeten visueel verwant zijn wanneer hun functie vergelijkbaar is.
- **Checkboxen:** zichtbaar circa 22–24 CSS-px volgens `AGENTS.md`, maar minstens 44×44 CSS-px veilig aanklikbaar; vergroot nooit de zichtbare checkbox tot een enorm blok om de hitbox te vergroten.
- **Typografie:** leesbare titels, aantallen en financiële bedragen; geen onbedoelde letterafbreking of minuscule instructietekst.
- **Acties:** één herkenbare hoofdactie per context; overige acties via zorgvuldig gelabelde knoppen/disclosures. Belangrijke velden blijven direct vindbaar.
- **Formulieren:** behoud betekenisvolle velden, foutmeldingen, opslagstatus, labels en toetsenbordgedrag; geen misleidende 'Opgeslagen' vóór echte succesvolle write.
- **Navigatie:** oorspronkelijke tabstructuur en bestaande routes behouden tenzij expliciet anders goedgekeurd; geen extra hoofdtab om één feature toe te voegen.
- **Beweging:** subtiel, zinvol, uit te zetten met `prefers-reduced-motion`; geen voortdurend dure animatie die mobiel scrollen schaadt.

## 2a. Goedgekeurd prototype heeft voorrang binnen zijn scherm

Een door de gebruiker expliciet gekozen, concrete HTML-prototypeversie is de **normatieve UI-referentie** voor de genoemde schermen en interacties. Gebruik de algemene bosgroene ontwerpregels als fallback waar het prototype niets over zegt, niet om een goedgekeurde compositie te vervangen. Behoud de feitelijke bestaande appgegevens, lokale opslag, toegankelijkheid en technische veiligheid.

Visuele gelijkheid omvat niet alleen kleur maar ook **de volgorde en groepering van velden, marges, typografische hiërarchie, relatieve maten, primaire en secundaire acties, bottom sheets, geopende menu's, sticky header, scrollgedrag en gebruikersroutes**. Een prototype met fictieve actieknoppen vergt veilige koppeling aan echte functies zonder de goedgekeurde interface ongemerkt te veranderen. Bij noodzakelijke technische of toegankelijkheidsafwijking: kleinste mogelijke aanpassing, expliciet documenteren en bij wezenlijk ander uiterlijk vooraf toestemming vragen. Zie het uitvoerbare prototypecontract in `AGENTS.md`; maak geen tweede testmatrix.

## 3. Prestatiebesluit: geen dure live glass-blur

In `main` is op 29 oktober de permanente `backdrop-filter` van diverse oppervlakken verwijderd ten gunste van visueel vergelijkbare maar beter presterende dekkende groene lagen. Mobiele bosachtergrond mag meescrollen in plaats van vastgeprikt zijn. Zet geen zware live-blur, nieuwe wereldwijde overrides of DOM-observers terug voor cosmetische redenen. Bron: [glasprestatierapport](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/docs/glass-performance-20261029/README.md).

## 4. Schermprincipes

| Scherm | Gewenste hiërarchie / bewaarde keuze |
| --- | --- |
| Startscherm / Daglijn | Weerkaart, compacte agenda-/takenoverzichten en snelle acties; behoud goedgekeurde bosweergave en gegevenscontext. Niet verwarren met het tabblad Mijn dag. |
| Mijn dag | Vandaag in één oogopslag, taken en afspraken compact; achterstallige taken zichtbaar met oorspronkelijke datum en expliciete vertraging. Geen automatische datumverschuiving. |
| Taken | Leesbare lijst voorop, filters secundair, beheer bereikbaar. Elke taak compact als afspraakrij; checkbox visueel klein en tikvlak groot. |
| Agenda | Afspraken vroeg zichtbaar; verbinding-/roosterdetails ondergeschikt. Alleen echte koppeling als verbonden tonen. |
| Financiën: Overzicht / Transacties / Analyse | Transacties, uitgaven en categorieanalyse centraal. Context/filterpanelen compact; grafieken goed zichtbaar. Interne transfers duidelijk onderscheiden. |
| Budgetten | Budgetten in hun eigen onderdeel, niet als standaard hoofdfocus van Financiën. |
| Notities / Kenniscentrum | Snel terugvinden, Inbox, verzamelingen, recent, duidelijke omslagen/illustraties; teksteditor geeft tekst prioriteit. |
| Boodschappen / Aankopen / Aankoopwensen | Drie aparte doelen; compacte rijen, favorieten en bestaande details behouden. |
| Slim Kopen / Geldcoach | Rustige stappen en relevante informatie; label 'stappen' is niet automatisch een werkende wizard. |
| Fitness | Start/hervat training duidelijk; tijdens actieve set geen verborgen primaire controles, doelranges en eerdere resultaten behouden. |
| Back-up / Instellingen | Volledige ZIP als duidelijke primaire back-upactie; herstel en privacy veilig en duidelijk ingedeeld. |

Een eerder 42-schermen/234-punten-prototype is **geen vrijbrief voor implementatie** en bewijst niet dat alle schermen actueel hetzelfde zijn. De audit van 29 oktober documenteert veel gedeeltelijk overeenkomende schermen; meerdere daarvan kunnen inmiddels gerepareerd zijn.

## 5. Visuele acceptatie op basis van wijzigingsrisico

Vergelijk alleen het **geraakte component en zijn relevante toestanden** met het laatst goedgekeurde ontwerp. Bij een kleine lokale CSS-wijziging geldt de gerichte 393px-rooktest volgens `AGENTS.md`; voeg 360/412px, korte viewport, toetsenbord- of standalone-PWA-controle uitsluitend toe bij daadwerkelijk risico. Bij brede UI-wijzigingen geldt de uitgebreide risicogestuurde dekking. Controleer overflow, tikgebieden, tekstomloop, dialogen en focus waar relevant. Fysieke A54-controle is niet bewezen door Chromium-emulatie. Gebruik bestaande fixtures en screenshots; geen dubbele testmatrix op basis van dit document.

## 6. Ontwerparchief en bronnen

- [Eerdere visuele audit](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/docs/visual-audit-20261029.md)
- [App-glass implementatie](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/docs/app-glass-implementation.md)
- [Startschermontwerp](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/docs/start-design-20261029/README.md)
- [Ontwerpreview en voor/na-bewijs](https://github.com/jaribuijsman/Uitgavenkompas/tree/main/docs/design-review)
- [AGENTS.md — exacte tap-/testregels](https://github.com/jaribuijsman/Uitgavenkompas/blob/main/AGENTS.md)


## 7. Detailbesluiten uit eerdere gesprekken (v1.0)

### 7.1 Startscherm / Daglijn versus Mijn dag

- Deze zijn **verschillende schermcontexten**. Op 29 oktober werd **Daglijn** als uitgangspunt gekozen en werden **Lichtinval** en **Nieuw Glas** voor het startscherm goedgekeurd. De directe invoeracties zijn **Taak**, **(Snelle) notitie** en **Transactie**, gebouwd rond de bestaande formulieren in plaats van functioneel uitgeklede kopieën.
- De op 29 oktober goedgekeurde **compacte transparante weerkaart** voorlopig niet ongemerkt aanpassen; het gevraagde vervolg betrof uitsluitend kaarten **Agenda** en **Mijn dag/taken** eronder. Horizontaal doorveegbare kaarten waren een onderzoeksvariant, niet automatisch de definitieve Mijn dag-indeling.
- Het dagoverzicht Mijn dag moet **minder druk** zijn dan eerdere proefontwerpen. De gebruiker vroeg op 29 oktober opnieuw om een radicaal rustiger nieuw concept: dat verzoek is *ontwerpverkenning*, niet de goedkeuring van één definitief vervangend scherm.
- De datumkop, sectie Nog te doen en dropdown moeten compact zijn; vermijd duplicatie van informatie die al op het openingsscherm bestaat. Eerdere opdrachten verwijderden een dubbele dienst-/weerinformatie op Mijn dag zonder echte planning of acties te verwijderen.
- Afspraak- en taakrijen volgen dezelfde leeslogica. De afspraak heeft tijd, de taak kan **datum** op die plaats tonen. Gebruik vier duidelijke zones: afvinkdoel, tijd/datum, omschrijving, **Bewerk**. Voorkom dat één rij door een extreem brede kaart onnodig wordt uitgerekt.
- In de afspraakbalk: **Google Agenda verbinden/opnieuw verbinden** is gewenst als **aanklikbaar pictogram tussen de diensttijdcapsule en '+ Afspraak'**. De lange verbindingslink onder Afgeronde afspraken vervalt **als** het nieuwe pictogram daadwerkelijk dezelfde actie betrouwbaar uitvoert. Het verzoek is op 30 oktober voor `main` goedgekeurd, maar de technische oplevering is nog afzonderlijk te verifiëren.
- Eerdere keuze van 25 oktober: **Quote en Weer op Mijn dag** waren standaard uitgeklapt. Latere afspraken vereenvoudigden en haalden de dubbele weerkaart weg: laat deze oude voorkeur **niet** zwaarder wegen dan een specifiek later goedgekeurde vereenvoudiging.

### 7.2 Bos, weer en bewegend openingsscherm

- Definitieve sfeer: warm en cosy, illustratief **pixelart-/boskarakter**, met diepgroen, salie, lichte accenten en bestaande merkassets. In oktober werden **zes bosillustraties** met automatische dagdeelrotatie en een optie **Kies bos** geselecteerd; weersinvloeden zoals regen, sneeuw, mist en licht/donker en een **december-/kerstvariant** zijn onderdeel van de historische goedgekeurde richting.
- Het openingsscherm werd later opgevat als dagoverzicht met **Doorgaan**, een actuele **uurverwachting voor vandaag** (Open-Meteo als bestaande gekozen bron), afspraken en taken. Beverwijk was de gekozen plaats voor weersafhankelijkheid. Controleer bij echte appwerking loading, mislukte fetch, offline fallback en tijdzone. Een ontwerp kan niet aantonen dat de meteorologische data realtime binnenkomt.
- Het visuele PIN-/openingsscherm **mag niet impliciet beslissen** of PIN-beveiliging actief is. Een visueel ontwerp vervangt geen beveiligingsacceptatie; zie masterplan §7.4.
- De op 29 oktober ingevoerde performancekeuze (geen permanent zware `backdrop-filter`) gaat voor op oudere voorstellen voor intensiever glas. **Nieuw Glas** is een uitstraling, geen verplichting GPU-belastende live-blur terug te zetten.

### 7.3 Invoer, notities en overige schermen

- Snelle transacties: rekening, bedrag, categorie, **subcategorie** en **aanwijzer** moeten functioneel bereikbaar blijven. Een kleinere kaart of modal is geen reden om velden te schrappen.
- Het dagboek geeft **schrijven** prioriteit; grotere/meegroeiende tekstinvoer, afleidingsvrije mogelijkheid, autosave en zichtbare bewaartoestand. Gebruik de bestaande illustratiestijl; een eerdere pixelart-bosvariant voor het dagboek was een ontwerpvoorkeur, geen vrijbrief de bestaande editor te vervangen.
- Kenniscentrum: geïllustreerde categorieën, hoofdniveau **Levenspad**, visueel aantrekkelijke covers/banners, centrale beeldkeuze, maar vermijd herhaalde tekst en onnodige lege tussenruimte. Bij notitiebanners is **beeldverhouding en volledige breedte** essentieel; niet zomaar crop/contain aanpassen zonder echte vergelijking.
- Leven: Boodschappen, Aankopen en Aankoopwensen visueel verwant maar ondubbelzinnig gescheiden; de AI-/Slim Kopen-ingang bij Aankopen is een expliciete doorklikactie, geen stille datakoppeling.
- Fitness: primaire bediening tijdens actieve sets zichtbaar, voortgang en vorige prestatie compact. Training afsluiten moet duidelijk zijn, zonder extra formulierlagen op mobiele schermen.

### 7.4 Historische controle-eisen en huidige toepassing

Deze eerdere volledige viewportmatrix is een **historische ontwerpacceptatielijst**, geen standaardverplichting voor iedere kleine patch. Kies de werkelijk relevante toestanden en schermformaten via `AGENTS.md`; gebruik de uitgebreide matrix wanneer de wijziging breed of risicovol is. Een 393px Chromium-viewport is **niet** gelijk aan een Samsung Galaxy A54 5G. Als een visuele test niet werkelijk is uitgevoerd, rapporteer **NIET GEVERIFIEERD** en laat dat niet opwegen tegen een mock-up.

## 8. MEMENTO SIGNATURE 2.0 — bindend product- en ontwerpcontract

De volledige vier onderdelen uit het AGENTS.md van het Android-werkpakket 0.7.13 (blob `55f3eff79f54e27d3dd6ecd5ee4602922cb16e89`) zijn hieronder inhoudelijk ongewijzigd geconsolideerd. De Motion & Interaction- en Functionality before redesign-tekst is ook identiek aan de eerdere AE2-A-versie. Alleen kopnummers en één interne verwijzing naar de bundelprocedure zijn aangepast. Alle vier onderdelen zijn **normatief**, niet historisch of optioneel; lees bij ontwerp/UI-werk de relevante passages. AGENTS.md blijft eigenaar van autonomie, uitvoering en acceptatie; voor Android geldt expliciet de kandidaat-`www`-bundel als visueel bronbewijs. Een ouder algemeen ontwerpbesluit wijkt voor een later specifiek goedgekeurd besluit, niet voor een toevallige code- of releaseafwijking.

### 8.1 MEMENTO SIGNATURE 2.0 — Permanent Design & User Experience Contract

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
10. **Kwaliteitsbeoordeling.** Beoordeel vóór publicatie artistieke identiteit, informatiehiërarchie, typografie, compositie, compactheid, gebruiksgemak, persoonlijkheid, consistentie, toegankelijkheid en afwerking. Herstel materiële gebreken vóór release. Een werkende interface is niet automatisch een geslaagd ontwerp. Bij ontbrekend bewijs: NIET GEVERIFIEERD; bij aantoonbaar defect of materiële afwijking: AFGEKEURD. Voer passende gerichte controles uit tijdens ontwikkeling en bundel de eindcontrole volgens AGENTS.md §2.

### 8.2 Zelfstandige visuele kwaliteitscontrole en schermreview

- De agent is eigenaar van screenshotverzameling en eerste visuele beoordeling. Gebruik de echte applicatiecode van de exacte release-/kandidaat-head in Chromium of de bestaande mobiele browserjourney; genereer screenshots met geïsoleerde fictieve data. Gebruik een fysieke telefoonscreenshot van de gebruiker alleen als het probleem niet reproduceerbaar is in de browser, of specifiek native Android betreft.
- Maak per geraakt scherm een herkenbaar screenshot van het eerste zichtbare scherm en, waar relevant, van scroll-einde, lege en gevulde toestanden en geopende invoer/overlay. Gebruik primair 393px en aanvullend 360/411/480px wanneer nodig voor responsiviteit. Screenshotnamen bevatten route, toestand en viewport; bewaar SHA en workflow/run-ID.
- Houd screenshotverzameling onafhankelijk van functionele assertions waar praktisch mogelijk: een falende test mag niet verhinderen dat ongerelateerde schermen worden vastgelegd. Hergebruik bestaande artifacts; voer zo nodig een gerichte screenshotjourney uit, zonder volledige releaseworkflow opnieuw te starten.
- Haal de beeldbestanden daadwerkelijk op en bekijk ze zelf. Beoordeel visuele hiërarchie, typografie, witruimte, compositie, Memento-identiteit, tikgebieden, invoerbediening, ontbrekende waarden en afsnijding. Rapporteer wat zichtbaar is, niet wat de CSS vermoedelijk doet. Herstel defecten, genereer nieuwe screenshots en vergelijk voor/na onder dezelfde omstandigheden.
- Bij een gezamenlijke schermreview: laat één echt screenshot tegelijk aan de gebruiker zien, benoem concrete observaties en ontwerpvoorstellen en wacht op het besluit voor het volgende scherm. Geen implementatie of publicatie tijdens een beoordeling zonder aparte expliciete opdracht.
- Label browserbeelden als emulatie, onderscheid deze van native toestelbeelden. Als een artifact ontbreekt of niet leesbaar is, meld dit expliciet en maak geen fictief screenshot of visuele goedkeuringsclaim. Persoonlijke gegevens blijven buiten CI en repository.

### 8.3 MEMENTO SIGNATURE 2.0 — Motion & Interaction System (bindend)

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

### 8.4 MEMENTO SIGNATURE 2.0 — Functionality before redesign (bindend)

**Broncodegestuurde ontwerpfilosofie.** Een herontwerp begint bij bewezen actuele productfunctionaliteit, niet bij een creatieve interpretatie van een screenshot, een oud prototype of een eerdere beschrijving. Creativiteit verbetert de bestaande gebruikerservaring; zij vervangt geen werkende functies of opslagcontracten. Deze regel geldt voor ieder domein, scherm en ieder bereikbaar onderdeel in Leven én Financiën.

1. **Actuele bron vaststellen.** Lees AGENTS.md op de relevante doelbranch, bepaal de exacte SHA en controleer het eventuele open werkpakket. Inspecteer de daadwerkelijke renderer, CSS-eigenaar, gekoppelde modules, eventhandlers, vervolgroutes, validatie, opslag en relevante tests. Een screenshot is aanvullende gebruikersfeedback, geen volledige functie-inventaris. Meld verschillen tussen actuele code, gepubliceerde versie en gewenste werking.
2. **Volledige functie-inventaris vóór ontwerp.** Inventariseer voor de afgebakende scope iedere bestaande knop, link, tikzone, menuoptie, veeg-/sleepactie, invoerveld, editor, dialog, sheet, vervolgstap en conditionele variant. Volg ook de indirect bereikbare functies zoals taakdetails, herhaling, checklists, planning, notities, timers, gekoppelde bronnen, zoekresultaten, integraties, bevestiging, undo, fout- en lege toestanden. Benoem voor elk de echte handler/route, betekenis, betrokken data, toegangsvoorwaarden en resultaat. Onderscheid bestaande functionaliteit van voorstellen. Geen fictieve werkende knop of niet-bestaande integratie.
3. **Functionele dekking als ontwerpgate.** Maak een compacte traceerbare matrix: bestaande functie/bron → doel → behouden, combineren, verkleinen, verplaatsen of voorgestelde verwijdering → gekozen interactiepatroon → prototype-toestand → acceptatiebewijs. Analyseer duplicatie en onnodige stappen. Verwijder geen bestaande functie, gebruikersmogelijkheid, betekenis of gegevens zonder expliciet besluit. Gelijksoortige handelingen mogen visueel worden gecombineerd zolang onderliggende verschillen (zoals deadline versus uitvoeringstijd, herhaling, lokale versus externe afspraken, beveiliging en validatie) behouden blijven.
4. **Ontwerp de volledige interactieketen.** Beoordeel per knop: is hij nodig, wat opent, welke acties zijn relevant, kan het inline, wat kan compacter of gecombineerd worden, wat gebeurt er na opslaan/annuleren/fout? Ontwerp hoofdscherm én alle wezenlijke geopende, bewerk-, bevestigings- en vervolgtoestanden met dezelfde Signature-kwaliteit. Geen generieke knoppenstapels of standaardformulieren achter een premium overzicht. Gebruik de Motion & Interaction-bibliotheek gericht; reserveer aparte editors voor complexe taken. Behoud duidelijke toegang tot minder gebruikte functies.
   - **End-to-end UX-gate (29 december 2026, expliciet besluit Jari):** volg [DESIGN.md — End-to-End User Experience](../../DESIGN.md#end-to-end-user-experience--binding-refinement-29-december-2026). Beschrijf de echte instap → keuze → tussenhandeling(en) → opslag/uitvoering → zichtbare eindtoestand → natuurlijke vervolgactie/terugkeer. Volg per gewijzigde knop ook de indirecte vertakkingen tot hun resultaat, inclusief annuleren, fout/herstel, heropenen en contextbehoud. Beoordeel de hele keten op aantal onnodige handelingen, consistentie, keyboard, scroll, motion, éénhandigheid en veiligheid. Neem dit op in dezelfde functie-/acceptatiematrix; een goed ontworpen hoofdscherm zonder doorloopbare vervolgstappen is onvolledig. Test en inspecteer de relevante route op Android-formaat, met expliciete grenzen bij simulaties. Alleen geraakte ketens, geen extra parallelle procedure of herontwerp van ongewijzigde goedgekeurde referenties.
5. **Werkende, brongetrouwe prototypes.** Bouw 2–3 interactieve varianten voor wezenlijk verschillende oplossingen waar nodig, binnen één samenhangende referentie. Gebruik dezelfde fictieve fixture, 393 CSS-px, echte bediening en gesimuleerde logica die de bestaande contracten zo nauwkeurig mogelijk weerspiegelt. Ondersteun ook lege/gevulde, herhaalde, geplande/ongeplande en relevante fouttoestanden. Label simulaties, niet-werkende externe integraties en niet-nagebouwde routes expliciet; een placeholder, inert icoon, losse screenshot of alleen eerste scherm is geen volledige functionele dekking. Bied een functie-inventaris/coverage-matrix bij het prototype zodat Jari gericht kan toetsen.
6. **Controle vóór goedkeuring.** Vergelijk de gehele prototypeflow met de actuele broninventaris. Klik alle relevante bedieningselementen door; test echte touch-/draginteracties waar mogelijk en beoordeel ook geopende toestanden visueel. Rapporteer concreet wat gedekt, gesimuleerd, niet getest of nog ontbrekend is. Claim geen volledige dekking zonder bewijs. Laat de gebruiker wezenlijke ontwerpkeuzes goedkeuren; bevries daarna de referentie en map deze bij implementatie op bestaande handlers en gegevensveiligheid. Behoud de gebundelde ontwikkelwerkwijze; ontwerp is geen publicatieopdracht.

**Voorbeeld Mijn dag:** de titel opent taakdetails, het klokje plant een onafhankelijk uitvoeringsslot, het menu biedt notitie (indien aanwezig), bewerken, planning, Slim opvolgen en verwijderen. De volledige editor bevat onder meer herhaling, ruimte/categorie, checklist, schatting en tijdmeting. Afspraken hebben eigen reeks-, tijd-, herinnering- en bronregels. Google-items zijn geen lokaal bewerkbare afspraken. Houd de echte zoekfilters, snelle invoervarianten, trainingsroutes, daggebaren, sorteerfunctie, achterstanden, afrondingsregels en herstelmogelijkheden intact. Gebruik zulke verschillen als ontwerpeisen, niet als reden om generieke formulieren te kopiëren.

#### UI-tekst — zelfverklarende bediening (bindend)

- Memento is een dagelijkse gebruiksapp, geen tutorial. Toon uitsluitend tekst die nodig is om informatie te begrijpen, een actie herkenbaar te maken of een betekenisvolle toestand weer te geven. Vermijd permanente bedieningsinstructies zoals 'tik hier', 'schuif deze slider', 'sleep het handvat', 'kies hieronder', uitleg van vanzelfsprekende iconen, ontwerpcommentaar, overbodige subtitels en herhaling van zichtbare labels.
- Laat compositie, zichtbare waarden, iconografie, affordances en microfeedback de bediening begrijpelijk maken. Behoud duidelijke korte veldlabels, toegankelijke namen (aria-label), eenheden, noodzakelijke onderscheidingen, lege toestanden, validatie, risico-/gevolginformatie, privacy, fouten en echte opslagbevestiging. Bied optionele hulp alleen bij daadwerkelijk complexe of onbekende handelingen.
- Ook interactieve prototypes tonen uitsluitend de beoogde productinterface. Plaats uitleg over varianten, ontwerptechnieken, fictieve fixtures, simulaties, beperkingen en testinstructies buiten de nagebootste app (in gesprek, aparte prototypebediening of functiematrix). Laat een niet-nagebouwde route duidelijk als zodanig herkennen; claim geen echte integratie. Geen ontwikkel-/prototypetekst in de uiteindelijke app.
- Controleer bij elke schermreview expliciet alle zichtbare tekst en verwijder of verkort wat geen beslis-, informatie- of bedieningswaarde heeft. Ontwerp niet om het prototype uit te leggen, maar om het product dagelijks efficiënt te gebruiken.
