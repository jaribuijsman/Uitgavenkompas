# Memento — actuele productbesluiten

Besloten = gewenste expliciete keuze, niet automatisch bewijs van runtime. Concept = te beoordelen voorstel. Open = materiële onopgeloste keuze. Algemene functionaliteit staat in [Masterplan](01_MASTERPLAN.md), technische data in [kenniscontract](../knowledge-contract.md), [financieel contract](../finance-data.md) en [opslagcontract](../data-safety.md). Exacte referenties gelden binnen hun scope; bewaar alleen actuele goedgekeurde bron, privé waar nodig. Hash is geen vervanging voor het daadwerkelijke prototype.

## Besloten — Kenniscentrum

| Onderdeel | Actuele keuze / exacte referentie |
| --- | --- |
| Schrijfblad | v05: `Memento-Schrijfblad-v05.html` SHA-256 `c94f9dc0b6217b94e5b742847d8d621fb44cc58d4173991d72a67bc3a6da9bf9`. Schermvullend schrijfvlak, compacte contextbar, optionele titel, Aa, 21 acties in verticale categorieën, map/type/labels, blokacties incl. dupliceren/undo. Handmatige focus, behoud bijlagen en dictaat; geen oude vier-per-pagina-eis terugzetten. |
| Sjablonen | B · Inklapbaar, `memento-knowledge-sjablonen-v01.html` (variant B) SHA-256 `9e1c8d42f5e702190d906e067a61e89a4a6cb14737e113016ee3eee8b8622171`. Gegroepeerde bibliotheek, inline preview, 24 presets, zoeken, favorieten/recent, eigen sjabloon/mapstandaard. |
| Inbox | Stroom v04: `Memento-Inbox-Stroom-v04.html` SHA-256 `ac8b62b4226a84c3a33adf1bf27d21d7a8f13f1b68f6d5f730607f41a2a10cdd` (privé gesprek, expliciete implementatie/publicatieopdracht 2026-12-30). Tijdlijn, lichte horizontale acties, inline hoofdmap/extra locaties met expliciete bewaakte opslag, zoekbare bestemmingen, verwerken/overslaan/stoppen met voortgang, datumgroep-pinvoorrang, titel/oudste, 30 per pagina, alle notitielijsten incl. archief/herstel. Behoud centrale zoek-, opslag-, AI-, editor-, lezer-, mappen- en prullenbakroutes. |
| AI Hub | v02, SHA-256 `0cee15d92a2eb7cec90a3eeffb9266658f30f181146bb66fb210da2e9ff520a1`. Zes inklapbare categorieën, 17 modi, contextselectie/preview, handmatige overdracht en gecontroleerd lokaal voorstel. Geen directe API. |
| Ritual | `memento-checkins-v02.html` SHA-256 `a3791f40a4b9f07930bb1a765588ac080f0033e90081f5d69d29daec5b8d925a`. Begeleide vragen en compact overzicht, vrij wisselen, optionele toelichting per metric, vrijwillig, duurzame concepten en expliciete afronding. |
| Atlas | Kenniscentrum v02: `Memento-Kenniscentrum-v02.html` SHA-256 `6189fc46f4ae5ef34cf83975e69b5988bb7daff130ba524ece004866494a9e11`. Eén zoekingang voor mappen/notities/taken, contextfilters, Recent sessie-ID's en wijzigingsdatum na koude start, terugkeer met zoek-/openstand. Lokale plus Nieuw met notitie/sjabloon/hoofdkwartier; twee geïllustreerde kolommen, afzonderlijk HQ-/mappenbeheer (v03: zoekbare boom, ingeklapte hiërarchie, staged sorteren met expliciete opslag), bestaande widgets. Eén immersieve lezer, gewone en slimme notities, zonder globale chrome. Behoud bestaande lokale en Notion-koppelingen. |
| Slimme verzamelingen | v03 SHA-256 `3cf56d6d842ade30b759b4fb31f8faa94181625df1d8c88bf1e0b3da48b63f91`. Zes presets, type-eigenschappen, relaties/afgeleide backlinks, views, filters, declaratieve berekeningen en veilig detach. |
| Notion-import | v02 Notion-only SHA-256 `15b787ece03236e118bfc411d6ac92c9d9c6b8eae0bb9880e9247846a0362346`. Lokale Markdown/CSV/ZIP, expliciete preview/mapping, bronidentiteit, conflictcontrole en rollback. Geen externe sync of bronverwijdering. |

Kenniscentrum is zelfstandige persoonlijke werkruimte, geen Notion-kloon. Voorgestelde hoofdkwartiernamen zijn aanpasbare startkeuzes, geen verplichte taxonomie of herindeling. Exacte eerdere goedgekeurde deelreferenties blijven gelden voor ongewijzigde states; bij ontbreken van bytes niet reconstrueren op gevoel.

## Besloten — Financiën en herstel

- Financiën v07 Motion: compacte samenhangende compositie, circa 24px tussen groepen, directe persoonlijk/gezamenlijk-saldokeuze, korte periodecontext en inkomsten/netto-uitgaven; grafieken/details op aanvraag, geen permanente grafiektabs of globale loonperiodebalk. Creditcard is in de gewenste productsemantiek betaalwijze/verplichting, geen derde bankrekening. Exacte privébron `Memento-Financien-v07-goedgekeurde-referentie.zip`; bytes/hash nog niet teruggeverifieerd. Geen reconstructie op gevoel.

- Vaste lasten Register B: exacte HTML SHA-256 `ab75f326dc49f2c3ea8923b30de300d65a0466feace4a1116c64f04397c84d83`, ZIP `8845711cef9c12e38aa8973c5495b5bb912d9979947004050b242b082b3ca75f`. Compact alfabetisch register met statusfilters en inline bediening; bestaande transactie-editor behouden, optionele vaste-lastmarkering en suggesties onder omschrijving.
- Loonperiodes onder bestaande financiële instellingen, geen permanente globale loonperiodebalk. Contextfilters en historie behouden. De oorspronkelijke referentie [periodebeheer](../design-review/salary-period-approved-20261123/index.html) geldt alleen voor niet vervangen scope; bestaande automatische salarislogica en creditcardopslag wijken mogelijk af van gewenste handmatige salarisbevestiging en betaalwijze/verplichtingssemantiek; afzonderlijk toetsen en herstellen, geen stille datawijziging.
- Back-upcentrum: `memento-backupcentrum-0.7.33.html` SHA-256 `ea8a3fa8f3bc99be3f10c8046c52393b8722c153b1ee1c373cf046721a22b39d`. Handmatige export, cloudopt-in, wachtwoord, herstelpunten en status, lokale herstelopties; één bestaande instellingenroute. Geen fictieve cloudstatus.

## Besloten — Levenskwaliteit en Dagboek

### Levenskwaliteit — Personal Compass
Goedgekeurd herontwerp van overzicht: compacte datum/dagcontext, rustige dagbediening, welzijnskaart zonder lege statistiekrij, compacte indicatoren na registratie, drie ankertegels, uitsluitend relevante periodieke aandacht, vier ingangen naar voeding, dagboek, verlangens en ontwikkeling. Vervangt de vier bovenste tabs door detailroutes met terug naar overzicht. Onderste Memento-navigatie blijft.  

### Mijn basis — losse activiteiten
Goedgekeurd: afzonderlijk afvinken per anker en datum, rustige dag beperkt tot basis, werkvoorbereiding alleen op werkdagen, periodieke verzorging bij passend anker. Geen begeleide modus, geen achterstanden of verplichte registratie. Optionele additieve dagvelden; oude ankervelden behouden. Standaardactiviteiten voorlopig vast; beheer van periodieke activiteiten blijft beschikbaar.

### Ontwikkeling — groeikompas
Goedgekeurd: hoofdstuk, persoonlijke richting, maximaal drie nieuwe actieve ontwikkelpunten met motivatie en volgende stap, stapgeschiedenis, afzonderlijke levensgebieden met historische momentopnames, welzijnstrends zonder lege grafiek, weekreflectie, kleine overwinningen en expliciet geselecteerde AI-evaluatie. Oude doelen en reflecties blijven leesbaar, geen automatische verzending. Taken-koppeling nog afzonderlijk te realiseren; bestaande extra doelen niet verwijderen.

### Snelmenu Leven
Op verzoek: Levenskwaliteit vervangt Checklisten als vierde vaste knop. Checklisten blijft bereikbaar via Meer > Dagelijks. Financiën ongewijzigd.

### Dagboek onder Levenskwaliteit
Bestaande editor rechtstreeks gemount bij Levenskwaliteit, Schrijven en Historie, optionele reflectievragen en extra opties, dezelfde bewaakte opslag, bestaande collectie technisch behouden. Oude openJournal-routes en Mijn dag verwijzen naar Levenskwaliteit. 

### Dagboek V4 — rustige schrijfomgeving
Ontwerpbesluit: schrijfcanvas als enige dominante oppervlakte, effen achtergrond, geen dubbele paginakop, compacte weergavekeuze, 7 dagen met 44px minimum en volwaardige weekpijlen, datum en vandaag-link, gereedschapsbalk (transcriptie, reflectie, welzijn, meer). Secundaire panelen uitsluitend na bewuste actie. Bestaande opslag, gezondheidsvelden, versiegeschiedenis en bijlagehandler behouden; geen datamigratie. Visuele acceptatie: actieve tab zichtbaar, geen achtergrondillustratie, geen overloop van de pagina, behoud van automatische opslag en validatie.

## Besloten — Mijn dag, Taken, Agenda en navigatie

- Mijn dag Quiet Task Design V7: compacte verwante taak-/afspraakrijen, gecentreerde inhoud, natuurlijke titelafbreking, 44/flexibel/56+44 raster, notitie-indicator en aparte leesdialoog, afspraakpreview behouden. Tijdactie plant uitvoeringsslot; oorspronkelijke deadline/achterstand, taakdetails, herhaling, sorteren, snelle invoer, zoek/disclosure, Slim opvolgen, undo en Fitness intact. Geen Focus-kaart. Oude afspraken onder Nog open. Houd latere specifieke compacte ontwerpen leidend.
- Taken v02 — Jari kiest op 31 december 2026 het interactieve prototype `Memento-Taken-v02.html` (privé, SHA-256 `74ceff34990024040d43788564ee48b34767e00963e8c1cdecc07ab82cde4bcc`). Voor nu, Lijsten en Afgerond in de stijl van Mijn dag, eigen lantaarnpad. Toon maximaal drie suggesties, bestaande duur als optioneel filter, Rustig, Kies voor mij, lokale roosterkeuze en optioneel energie uit de check-in. Samen onderweg combineert zelf ingevulde plekken zonder GPS. Maak kleiner voegt omkeerbare stappen toe aan een lege checklist. Wachten op en Ooit blijven zichtbaar in Lijsten, zonder wijziging van de plandatum. Automatische duurschatting uitgesteld.
- Taken: standaard gesloten categorieën bij navigatie, open keuzes tijdens interactie behouden; sorteren binnen categorie via bestaande greep, scroll vóór activering annuleert. Geen dubbele snelle invoer. Menu-/editoracties, timer, schatting, stappen en herhaling blijven beschikbaar.
- Agenda: één gouden stip voor echte lokale/geladen Google-afspraken, niet taken/training/backlog; O/M/N en geen V in vrije dagcel. Reeks/voorkomen en hele dag behouden.
- Index + Contour: enige appbrede menustijl/pictogramsysteem, 16 bestaande bestemmingen en opgeslagen icon-ID's behouden. Levenskwaliteit vierde vaste Leven-knop; Checklisten via Meer.
- Memento Plus: Taak, Afspraak, Notitie, Transactie; originele goud/bosgroene knop, bladeren uitsluitend binnen knop bij Startscherm → Mijn dag, maximaal circa 840ms; tik, vasthouden/slepen, loslaten/annuleren, Android-terug en reduced motion. Contextuele aanmaakroutes behouden.
- Startscherm en Mijn dag zijn verschillende contexten. Behoud goedgekeurde bos-/merkassets, actuele uurverwachting en Daglijn; geen dubbele weerkaart. SuperDark enig thema, legacyvoorkeuren normaliseren.
- Voorraad is optionele productlifecycle, geen automatische afvinkboeking of voedselveiligheidsclaim; zie Masterplan.

## Concept / Open

- **Automatische tijdschattingen voor Taken** — uitgesteld op verzoek van Jari. Eigen invoer gaat voor. Onderzoek lokale herkenning, bevestigde actieve tijd per uitvoering, vergelijkbare taken, checklistomvang, robuuste persoonlijke schattingen en onzekerheidsmarges. Wachttijd apart houden, bij onvoldoende bewijs onbekend laten. Geen verplichte timer, geen externe verwerking. Eventuele AI alleen via afzonderlijk goedgekeurde keuze met toestemming. Geen onderdeel van Taken v02.

- **Concept 01 · Memento AI**: gekozen richting OpenAI API appbreed voor Leven en Financiën, nog geen implementatie-, API-verbruik- of uitgavenautorisatie. Eén gedeelde AI-laag, waarde per journey, alternatieven zonder AI, expliciete gegevensselectie/toestemming, preview en gecontroleerd terugschrijven, sleutelbeheer, budget, privacy, fout/herstel. Model, toepassingen, kosten, architectuur en datacontract open.
- **Concept 02 · Memento Connect (MCP)** — alternatief of aanvulling op Concept 01: een persoonlijke ChatGPT-plugin waarmee bestaande AI-assistenten expliciet geselecteerde Memento-gegevens kunnen lezen en gecontroleerd wijzigen, met het bestaande ChatGPT-abonnement in plaats van afzonderlijke OpenAI API-aanroepen voor deze gesprekken. Haalbaarheidsproef 2026-12-31: privé ChatGPT Site `Memento Connect Test`, uitsluitend fictieve gegevens; op het bestaande Plus-account zijn de echte MCP-tools `list_notes`, `create_note` en `update_note` succesvol aangeroepen. Lege lijst → aanmaak revisie 1 → wijziging revisie 2 → onafhankelijke herlezing van dezelfde opgeslagen notitie met gewijzigde titel en inhoud. Geen simulatie, geen wijziging aan de Android-app. Dit bewijst de testkoppeling, niet productiegeschiktheid, opslagduur of blijvend kosteloze hosting. Open: veilige opt-in gegevensverbinding met lokale Android-opslag, minimale scopes, authenticatie/intrekking, expliciete schrijfbevestiging waar nodig, versie-/conflictcontrole, offline gedrag, audit en herstel, privacy/gegevensminimalisatie, hostinglimieten en kosten; begin met notities, breid alleen na beoordeling uit naar taken en andere domeinen. Claude/interoperabiliteit apart verifiëren. Vergelijk met Concept 01; geen vervanging van bestaande AI Hub, geen productie-implementatie of uitgavenautorisatie.
- Open: vergelijkende evaluatie van gewijzigde AI-prompts; rechtstreekse Notion OAuth is aparte technische/privacykeuze.
- Open: `applyAutomaticPeriods()` schrijft in actuele bron salarisdatum/bron en kan eerdere periodes afsluiten; `refreshAutomaticPeriod()` slaat dit op. Afstemmen op de expliciete keuze voor handmatige salarisbevestiging en veilige afsluiting. Creditcardmodel toetsen aan gekozen betaalwijze/verplichtingssemantiek. Bestaande gegevens en dubbeltellingbescherming niet stil aanpassen.
