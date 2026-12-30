# Memento Signature 2.0

## Identiteit en compositie

Memento is een persoonlijke Android-app voor Leven en Financiën: **Reflect · Refine · Conquer**. Werk op het niveau van een premium ontwerpstudio: artistiek, volwassen, persoonlijk en zorgvuldig afgewerkt. Ontwerp vanuit gebruikersdoel, handeling, informatiehiërarchie, sfeer en natuurlijke interactie, niet vanuit standaardcomponenten.

**SuperDark is het enige thema.** Diepe bosgroene oppervlakken, salie, mos en spaarzaam goud; eigen bosillustraties, branding en Contour-pictogrammen. Geen aparte domeinpaletten, generieke stockiconen of themawisselaar. Bewaar bestaande goedgekeurde merkassets. Gebruik tonaliteit, proportie, licht, typografie en betekenisvolle beweging voor persoonlijkheid; vermijd zware live blur, permanente dure effecten en onnodige CSS-overrides.

- Compact betekent minimale noodzakelijke visuele massa, met volledig bedienbare aanraakgebieden. Eén samenhangende compositie; verwante lijstitems delen een oppervlak met subtiele scheiding. Geen uniforme kaartstapels, kaarten in kaarten, grote lege introducties of permanent geopende formulieren. Grotere oppervlakken alleen voor inhoud die ruimte verdient.
- Gewone rijen circa 48–60 CSS-px, transacties circa 56–60, illustratieve categorie-iconen circa 32–36, compacte binnenruimte en 16px paginamarge. Dit zijn richtwaarden voor inhoudsrijen en illustraties, niet voor zichtbare actieknoppen. Nooit ten koste van leesbaarheid of inhoud. Werk vanuit 393px, pas aan bij andere Android-breedtes en tekstvergroting.
- Overzichten tonen informatie, bewerking pas op verzoek. Behoud bereikbare functies; pas voor de hiërarchie en vorm van acties de onderstaande regels toe.
- Gelasio voor expressieve titels en displaywaarden, PT Sans voor leesbare rijen en bediening, Red Hat Mono voor compacte technische labels. Tabular nums voor bedragen, data en percentages. Geen ongewenste afbreking van meetwaarde, eenheid of bedrag.
- Eén centrale eigenaar voor palette, typografie, spacing, radius, touch en motion: [memento-tokens.css](assets/memento-tokens.css); gebruik de toepasselijke component-/domeineigenaar. Geen parallel stijlsysteem.

### Compacte acties, menu’s en aanraakgebieden

- **Zichtbare vorm ≠ aanraakgebied.** De werkelijke, niet-overlappende hitbox is minstens 44×44 CSS-px, voor nieuwe primaire acties en navigatie bij voorkeur 48×48, conform [Android UX](docs/android-pwa-ux-standaard.md). Gebruik de centrale touch-tokens. Deze afmetingen zijn geen minimum voor het zichtbare icoon, de achtergrond, rand, tekst of vulling van een knop. Gebruik transparante ruimte rond de zichtbare actie, zonder naburige acties te overlappen of scrollen te hinderen.
- Gewone contextacties zijn standaard transparant, zonder permanent individueel knopvlak, rand, schaduw of capsule. Gebruik een compact Contour-actie-icoon (circa 18–22 CSS-px), korte leesbare tekst of beide horizontaal naast elkaar. Een icoon zonder tekst alleen bij een herkenbare handeling en met een toegankelijke naam. Zichtbare checkbox circa 22–24 CSS-px met volwaardig tikvlak; illustratieve categorie-iconen volgen de inhoudsrichtwaarden hierboven. Tijdelijke druk-, focus- en selectiestaten blijven duidelijk zichtbaar.
- Eén duidelijke hoofdactie per context, niet noodzakelijk een gevulde knop. Geef die standaard nadruk met plaatsing, tekstgewicht of accentkleur. Een groter gevuld knopvlak of schermbrede CTA alleen wanneer een wezenlijke bevestiging, primaire taak of veiligheidscontext die nadruk werkelijk nodig heeft. Niet als standaard voor gewone rijacties, navigatie, filters, uitklapkoppen of secundaire bediening. Vermijd tegelrasters van acties met verticaal gestapeld icoon en label, grote gelijkvormige knoppen, overmatige vulling en knoppen in kaarten voor eenvoudige handelingen.
- Plaats frequente acties direct bij de inhoud in een compacte horizontale actierij; laat bij ruimtegebrek leesbare tekst afbreken of verplaats minder frequente acties naar een herkenbaar contextmenu zonder functionaliteit te verbergen. Menu’s, onderliggende panelen en inline uitklappers vormen één gedeelde compositie: compacte tekst-/icoonrijen, subtiele scheiding waar nodig, geen afzonderlijke grote knopvlakken per optie. Toon zeldzame of destructieve acties in een herkenbaar menu; behoud noodzakelijke bevestiging, validatie en herstel. Selecties en invoervelden behouden hun passende zichtbare status en affordance.
- Beoordeel vóór presentatie en implementatie de daadwerkelijke zichtbare massa én de werkelijke hitbox afzonderlijk in de relevante geopende en gesloten toestanden. Vergelijk met actuele Memento-beelden en de toepasselijke goedgekeurde referentie; controleer leesbaarheid, focus, contrast en hit-testing. Een groene functionele test of voldoende hitbox alleen is geen visuele acceptatie. Herstel onnodig grote actieoppervlakken vóór oplevering. Deze regels sturen nieuwe en herziene ontwerpen; wijzig een exact goedgekeurde referentie niet stilzwijgend buiten de geautoriseerde scope.

## Navigatie en domeinkarakter

Index: compact gegroepeerd Meer-menu met één gedeelde lijst per groep, één domeinswitch, rustige actieve selectie, instellingen en sluiten. Contour: originele transparante salielijn-SVG’s met beheerste goudaccenten, contextkleur en behoud van opgeslagen icon-ID's. Landschapsillustraties, logo en launcher zijn geen pictogrammen. Contextuele bovenbalk bij schrijven/lezen, geen overbodige globale chrome. Behoud systeemterug, relevante focus, selectie, scroll en terugkeercontext.

Slaap kalm en chronologisch; welzijn persoonlijk en inzichtelijk; gezondheid helder en betrouwbaar; meditatie immersief en rustig; verzorging natuurlijk en ritmisch; voeding warm en culinair; sport krachtig; dagboek intiem en literair. Startscherm met goedgekeurd bos-/pixelartkarakter, dagdeel, weersinvloeden en betekenisvolle organische beweging. Mijn dag en Agenda tonen planning vroeg; taken en afspraken visueel verwant. Financiën geeft transacties, relevante bedragen, categorieën en grafieken voorrang; budgetten eigen context. Kennis geeft schrijven, zoeken en herkenbare collecties voorrang; behoud coververhoudingen. Boodschappen, Aankopen en Aankoopwensen visueel verwant maar onderscheiden. Fitness toont actieve set, doelrange en vorige prestatie zonder verborgen hoofdactie. Herstel en privacy helder onderscheiden. Exacte specifieke schermkeuzes: [besluitenregister](docs/product/03_BESLUITEN_EN_ROADMAP.md).

## Motion & interactie

Bij ieder inhoudelijk nieuw of herzien ontwerp **pas moderne, bruikbare interacties en betekenisvolle motion daadwerkelijk toe in het interactieve prototype**. Kies technieken die de handeling verbeteren, niet alle tegelijk. Directe manipulatie en inline bewerken waar eenvoud en veiligheid dit toelaten; complexe, financiële of destructieve acties houden passende validatie en bevestiging. Motion verklaart verandering, nooit alleen decoratie.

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

Aanvullend: tijdlijnen en onafhankelijke tijdgrepen, tijdwielen, portie-/gewichtstellers, sliders met live waarde, interactieve illustraties, ritme-animaties en grafieken. Overweeg CSS transitions/keyframes, Web Animations, View Transitions met fallback, SVG, bestaande sortable-hulp, haptiek en predictive back; Lottie/Rive alleen bij aangetoonde meerwaarde. Verifieer concrete Android/WebView-ondersteuning. Gebruik centrale motion-tokens, snelle reactie en rustige deceleratie; langere betekenisvolle rituele beweging mag. Vermijd layout thrashing, onnodige rerenders, geblokkeerde bediening en springende scroll. Respecteer reduced motion, toegankelijkheid en gebruikersvoorkeuren.

Eenvoudige veilige directe waarden: toon live waarde, commit eenmaal bij bewuste afronding of toetsenbordbevestiging, geef pas na geslaagde bewaakte opslag feedback. Annulering/fout bewaart de oude waarde; onbekend blijft onbekend. Bied waar passend herstel/undo. Beweging is nooit de enige informatiedrager.

## Taal

Natuurlijk Nederlands; alleen tekst die informatie, actie, betekenisvolle status of risico verduidelijkt. Geen permanente tutorialtekst, redundante labels, generieke subtitels of prototypecommentaar. Gebruik korte actiewerkwoorden, eenheden, toegankelijke namen, validatie, privacy-/risico-informatie en echte opslagfeedback. Nederlandse geld- en datumnotatie. Uitleg over simulaties, ontwerpkeuzes en testbeperkingen buiten de productinterface.

## Referentie en ontwerpkwaliteit

De actuele exact goedgekeurde referentie bepaalt binnen scope compositie, hiërarchie, maten, interactie, motion en vervolgtoestanden. Creatief vóór akkoord, trouw erna. De broncode bepaalt feitelijke functie; behoud gedrag, data en toegankelijkheid tenzij anders beslist. Ontwerp de hele geraakte journey, inclusief relevante menu-, bewerk-, bevestigings-, lege, fout- en hersteltoestanden en natuurlijke terugkeer. Een geraakte overgang is geen vrijbrief voor een nieuw ontwerp van het bestemmingsscherm: behoud bestaande goedgekeurde compositie, interactie en centrale eigenaar buiten de wijzigingsscope. Volg de scope- en opleveringspoort in [AGENTS.md §4](AGENTS.md#4-ontwerp-functie-intelligentie-en-prototypes) en [Android UX](docs/android-pwa-ux-standaard.md).
