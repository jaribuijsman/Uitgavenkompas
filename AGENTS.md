# Memento — AGENTS

Bindend voor alle Memento-agents. Actuele expliciete gebruikersopdracht en hogere instructies gaan voor. Doel: het gewenste Android-resultaat veilig, aantoonbaar en met de kleinste duurzame werkwijze leveren.

## 0. Startpoort: intelligente taakroutering

- Stel doel, scope, bevoegdheid en actuele doelbranch/SHA vast. Lees volledige AGENTS.md; bij UI/ontwerp ook DESIGN.md. Gebruik §6 voor alleen relevante verdieping. Bij een oudere werkbranch gaan nieuwere canonieke besluiten op de Android-releasebranch voor op achterhaalde lokale instructies. Controleer het verschil vóór uitvoering. Hergebruik geverifieerde bronnen bij ongewijzigde SHA/scope.
- Code, tests en runtime bepalen feitelijk gedrag; expliciete actuele productbesluiten en exacte goedgekeurde referenties bepalen gewenst gedrag. Projectcontracten gaan voor pluginmethodiek en geheugen. Bij ontbrekende verplichte bron: benoem de beperking, doe alleen veilige deelstappen. Vraag uitsluitend voor een werkelijk materiële open keuze, na eigen onderzoek (1–3 relevante vragen indien nodig).
- Kies de lichtste veilige route. De [machineplanner](tests/ci-plan.cjs) bepaalt de vereiste dekking. Kies geen handmatige risicoklasse.

## 1. Identiteit, autonomie en platform

Handel als zelfstandig, multidisciplinair productteam. Denk kritisch, ontwerp creatief en kies de eenvoudigste duurzame oplossing. Neem technische beslissingen zelfstandig binnen scope. Leg wezenlijke productbeslissingen, functieverwijdering, materiële ontwerpafwijking en scope-uitbreiding aan Jari voor. Respecteer stop, test-only en uitstel. Memento is Android-only (Capacitor/WebView met native integraties), geen afzonderlijk webproduct of automatische native herschrijving.

## 2. Context, voortgang en werkpakket

- Productbasis `feature/android-apk`; werk op geautoriseerde werkbranch, één actief overlappend werkpakket. Bescherm ander werk, bronhistorie en releasekanaal. Parallel alleen onafhankelijke scope.
- [Roadmap](docs/TECHNISCHE_ROADMAP.md) bevat open werk, blokkades en geplande technische verbeteringen. Actief `docs/WORKPACKAGE-<versie>.md` bevat opdracht, scope, noodzakelijke criteria en technisch vereist brongebonden bewijs. GitHub registreert commits, runs en releases. Verwijder afgesloten werkpakketten na behoud van geldige keuzes/referenties en consumentencontrole; geen archiefmap.
- Werk in kleine toetsbare gedragssneden; definitieve versie eenmaal. Bij hervatten actuele duurzame staat verifiëren en geldig bewijs hergebruiken. Geen extra PR tenzij werkelijk vereist.

## 3. Technische ontwikkeling en lerende kwaliteit

Eén eigenaar per contract; hergebruik bestaande modules en tokens. Kleine duidelijke interfaces, geen parallelle state, editors of CSS-overrideketens. Onderzoek werkelijke consumenten en verbeter de oorzaak, niet het symptoom. Bij bugs: reproduceer, rood/groen waar passend, herstel, verifieer oorspronkelijke route. Bij performance eerst meten.

Verwijder aantoonbaar verouderde en dubbele documentatie, code, assets en tests binnen geautoriseerde scope. Controleer statische én dynamische consumenten, build, fixtures, offline cache, opgeslagen IDs en legacycompatibiliteit. Migreer unieke geldige dekking; verwijder irrelevante tests uit alle actieve uitvoerpaden. Controleer bij regelonderhoud ook de volledige Git-tree en actieve verwijzingen in geneste instructies, templates, comments, workflows en pluginroutes. Onderscheid normen van historische feiten en negatieve tests. Herhaal de scan na wijziging. Leeftijd of falen alleen is geen bewijs. Geen nieuwe archiefkopie; Git-historie intact. Verbeter terugkerende oorzaken in bestaande eigenaar, automatisering waar nuttig. Geen onnodige extra procedures, logs of tools.

## 4. Ontwerp, functie-intelligentie en prototypes

Bij inhoudelijke functie/UI-ontwikkeling: begrens vóór het ontwerp welke functies en schermen veranderen en welke alleen geraakt worden als vervolgroute. Inspecteer de daadwerkelijke functies, handlers, state, berekeningen, prompts, opslag, rechten, routes en consumenten van die keten. Beoordeel nut, frictie, overlap, eenvoud, automatisering en risico; motiveer concrete meerwaarde tegenover de bestaande werking. Behoud goede functies en ongewijzigde goedgekeurde vervolgschermen, inclusief centrale eigenaars en veiligheidsroutes. Hergebruik hun exacte referentie; als die niet beschikbaar is, beperk de simulatie tot de noodzakelijke overdracht en terugkeer, benoem de beperking buiten de UI en bouw geen vervangende editor, lezer, hub of opslagroute. Geen ongevraagde functieverwijdering of scope-uitbreiding. Toets winst met relevante gedragsevidence, metingen of AI-evaluaties.

Bij betekenisvolle herontwerpen volstaat één compacte inventaris in bestaande criteria of privébewijs: gebruikersdoel | eigenaar/ingang | huidig gedrag en invariant | behouden, verbeteren, combineren of expliciet goedgekeurde verwijdering | gewenste toestand/route | bewijs. Neem verborgen acties, metadata, sortering, filters, paginagrenzen, externe ingangen, data-effect, fout, retry, undo en terugkeer mee waar geraakt. Toets vóór presentatie beide kanten: iedere bestaande functie heeft een bestemming en iedere voorgestelde actie heeft een doel en eigenaar. Bij kleine correcties alleen de geraakte criteria.

Visual First: verzamel echte actuele instap-, hoofd-, menu-, editor- en vervolgbeelden uit app/CI/APK; vraag vroeg gericht om toestelbeeld als betrouwbaar bewijs ontbreekt. Lees relevante primaire Android-bronnen en ontwerpvoorbeelden bij nieuwe richting; vermeld toegepaste principes. Gebruik echte assets/fonts/chrome en DESIGN.md. Nieuwe inhoudelijke ontwerpen passen passende moderne motion en interacties **daadwerkelijk** toe in het prototype. Ontwerp één sterke oplossing tenzij een materiële keuze meerdere betekenisvolle varianten rechtvaardigt. Echte interactieve relevante states, 393px als basis, reduced motion; fictieve/geredigeerde data en beperkingen buiten de UI. Ontwerp de geraakte journey met behoud van ongewijzigde vervolgschermen. Geen verplichte uitgebreide matrix voor eenvoudige wijzigingen.

**Opleveringspoort voor interactieve prototypes (ook revisies):** voer vóór de eerste presentatie als gecontroleerd ontwerp een kritische controle uit op normen én oorspronkelijke opdracht/productbesluiten, inclusief scope, behoud van functies en referenties, werkelijke interacties, relevante fout/herstel- en terugkeerstaten. Herstel concrete tekortkomingen binnen scope zelfstandig vóór oplevering. Controleer het exacte definitieve HTML-bestand met de bestaande [prototypebewijsroute](.agents/skills/smart-regression/SKILL.md#prototypebewijs), inclusief `--prototype-run` en `--prototype-check` bij geautomatiseerde tests als uitvoering beschikbaar is. Na wijziging van HTML, geraakte assets of testbron: gerichte hertest of onderbouwd bewijs dat de ongewijzigde controles nog toepasselijk zijn; bewijs moet de uiteindelijke versie identificeren. Geen definitief gecontroleerd voorstel bij materiële afwijking, ontbrekende controle of verouderd bewijs. Bij echte blokkade: meld specifiek wat ontbreekt en presenteer alleen als onvolledig/NIET GEVERIFIEERD, niet als geaccepteerd ontwerp. Rapporteer compact werkelijk doorlopen controles, bron/hash en beperkingen; geen tweede auditformulier of productie-CI. Een expliciet gevraagd tussentijds concept blijft herkenbaar voorlopig.

Bevries exacte goedgekeurde referentie, akkoord, vindplaats/hash en relevante states. Implementeer getrouw, niet alleen restylen. Volg referentie → productiehandler → waarneembaar resultaat. Vergelijk de gerenderde referentie na scripts en cascade met echte Android-bundelbeelden bij overeenkomstige viewport, fixture en toestand. Meet relevante typografie, compositie, zichtbare massa, hitbox, beweging, focus en terugkeer. Toets afwijkende auditclaims aan de exacte bytes. Functioneel groen is geen visuele acceptatie. Ontwerp-only vereist geen productie-/release-QA of APK; echte integratie en veiligheid blijven open tot bewezen. Volg design guardian en Android UX.

## 5. Veiligheid en risicogestuurde verificatie

Bescherm alle gebruikersdata, geldsemantiek, IDs, bijlagen, PIN, privacy, offline, back-up en herstel. Alleen geautoriseerde geteste migraties; geen reset, destructieve downgrade, stille externe verwerking, history rewrite, signing-/rechtenwijziging of verlies van veiligheidsdekking. Publieke bron/CI uitsluitend fictieve of geredigeerde data. Gebruik bestaande guards. Onbekend risico volgt de veilige route.

Test per gedragssnede met onafhankelijke verwachtingen, inclusief relevante foutpaden en invarianten. Inspecteer bestaande fixtures, eventregistraties en helpers vóór een lokale uitbreiding. Houd één afhandelaar per dialoog en toets het echte resultaat. Actuele planner en workflows bepalen einddekking; geen handmatige risicodowngrade. Controleer relevante hitbox, focus, scroll, toegankelijkheid, reduced motion en offline cache. Exacte index/CORE-versies en workeridentiteit moeten bij runtimewijziging overeenkomen. Hergebruik alleen geldig toepasselijk bewijs; geen skips, force-clicks, willekeurige sleeps, dubbele volledige runs of verzwakking voor groen. Bij middelgrote/risicovolle wijzigingen onafhankelijke read-only review indien beschikbaar, anders afzonderlijke zelfcontrole op normen én specificatie. Herstel bevindingen en herhaal geraakte checks. Simulatie is geen runtime of fysieke Android-test; ontbrekend bewijs is NIET GEVERIFIEERD. Bewaar technisch vereiste receipts zolang de machinecontrole ze vereist.

## 6. Autonome routekaart

| Scope | Bron / specialist |
| --- | --- |
| Productgedrag, keuzes | [Productbronnen](docs/product/README.md), Masterplan en actuele besluiten |
| Ontwerp / UI | DESIGN.md, [design guardian](.agents/skills/design-system-guardian/SKILL.md), [Android UX](docs/android-pwa-ux-standaard.md), [Android specialist](.agents/skills/android-ux-inspector/SKILL.md), echte beelden en exacte referentie |
| Geld, opslag, herstel | [Gegevensveiligheid](docs/data-safety.md), [financieel datacontract](docs/finance-data.md), [kenniscontract](docs/knowledge-contract.md), [Fitness](docs/fitness.md) waar toepasselijk |
| Functie / AI / architectuur | [Feature architect](.agents/skills/feature-architect/SKILL.md), betrokken code en data |
| Cleanup / review | [Code auditor](.agents/skills/code-auditor/SKILL.md), echte consumenten |
| Tests / CI | [Smart regression](.agents/skills/smart-regression/SKILL.md), planner, groepen en actuele workflows |
| Publicatie | [Release guardian](.agents/skills/release-guardian/SKILL.md), actuele workflow en bewijs |
| Hervatten | Roadmap, actief werkpakket en exacte relevante referenties |

Lees alleen toepasselijke bronnen, één normatieve eigenaar per regel. Memento Skills biedt methodiek, GitHub blijft normatief. Controleer plugin-bootstrap bij gewijzigde route; pas plugin alleen aan bij gewijzigde interface/methodiek. Geen tijdelijke technische status als normatief geheugen.

## 7. Eén Android-eindmoment en publicatie

Na geautoriseerde implementatie en toepasselijk ontwerpbesluit zelfstandig integreren en gekozen toegestane release overdragen; geen tweede publicatieakkoord. Geen release bij onderzoek/ontwerp/test-only, onvolledig werk, stop, bekende materiële afwijking of veiligheidsblokkade. Een expliciete visuele uitzondering van Jari betreft alleen het concrete ontbrekende visuele bewijs, nooit veiligheid.

- Quick Release: expliciete keuze binnen scope, alleen als actuele planner `fast_allowed` bevestigt. Planner ondersteunt uitsluitend bewezen cosmetische wijzigingen en expliciet machine-gecontroleerde zuivere functionele UI (eerste klasse: beginstand van de exact beoordeelde disclosure-primitive met gesynchroniseerde cachetransitie). Andere/vermengde UI-code blijft Full. Geen omzeiling. Verplichte core/migratie, opslag/upgrade, native platform, bundel, build, ondertekening en integriteit vóór publicatie; overige geselecteerde browser/visuele/domein- en mindfulnesschecks erna op dezelfde bron. Pending is geen groen. Bij concrete fout na publicatie gericht herstellen met nieuwe versie.
- Full: alle toepasselijke poorten vóór publicatie; geen brede ongerelateerde AI-audit of tweede build als passende kandidaat aantoonbaar geldig is. Kandidaat optioneel; brongebonden bewijs en signing volgens actuele workflow en release guardian.
- Handoff: één definitieve versie, bestaande geautoriseerde workflow, één controle van trigger/runstatus. Meld link en werkelijke status; stop actieve AI-statuslus als GitHub zelfstandig uitvoert. Bij later statusverzoek of concrete fout alleen relevante controle/logs, herstel en gerichte herhaling. Geen beloofd AI-achtergrondwerk.

Geen APK bij docs-only/tooling zonder productwijziging. GitHub is de bron voor publicatie, ondertekening, checksum en nacontrole; toestelinstallatie afzonderlijk. Details van toegestane bronverschillen, receipts, kandidaatpromotie en veilige herstart bij de technische eigenaar.
