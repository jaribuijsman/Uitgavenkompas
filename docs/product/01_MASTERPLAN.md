# Memento — Masterplan

Memento is één samenhangende persoonlijke Android-app voor planning, financiën, kennis, dagelijks leven, fitness en welzijn. Local-first, snel, eenvoudig, veilig en zelfstandig bruikbaar. AGENTS bepaalt werkwijze; DESIGN bepaalt vorm; het actuele besluitenregister bepaalt specifieke productkeuzes. Code bewijst feitelijke werking, niet vanzelf gewenste werking.

## Planning, Agenda en Mijn dag

- Gebruik uitsluitend lokaal ingestelde roostercyclus, ankerdatum en diensttijden; lokale kalenderdatums en middernacht correct. Geen privérooster in bron/CI.
- Persoonlijke taken, lokale afspraken en bevoegde Google Agenda-afspraken zijn afzonderlijke typen. Google read-only; afvinken is lokale status. Niet-afgevinkte oude afspraken bereikbaar met oorspronkelijke datum.
- Achterstallige taken behouden oorspronkelijke datum en vertraging, afzonderlijke telling; geen automatische verplaatsing, duplicatie of prioriteit. Gebruiker bepaalt prioriteit, afronden, heropenen, plannen en verwijderen. Uitvoeringsslot is niet deadline.
- Lokale afspraakherhaling none/week/maand/jaar, hele dag, één reeks met uitzonderingen per oorspronkelijk voorkomen; verplaatsen behoudt sleutel. Onbestaande maanddag/29 februari overslaan, geen stille verschuiving. Keuze voorkomen/reeks. Kalenderdagen onafhankelijk van DST; Google-tijdzone en exclusieve einddatum behouden.
- Taken behouden alle velden en stabiele stappen, ook identieke stapteksten. Duurschatting optioneel 1–1440 minuten, onbekend niet ingevuld. Timer één actieve sessie, monotone actieve tijd, checkpoint en controle bij onderbreking; onzekere achtergrondtijd niet meetellen. Bevestigde metingen per taak-/uitvoerings-ID, expliciete keuze voor schatting. Afronden rouleert aanwezige uitvoering alleen na succes; undo herstelt. Duplicaat/sjabloon geen meetgeschiedenis.
- Dagboek direct bereikbaar; geen dubbele weerinformatie bij betrouwbare startweerkaart. Weercache houdt bruikbare uurdata, toont laad-/foutstatus en tijdstip van laatst opgeslagen gegevens.

## Financiën

- Persoonlijk en Gezamenlijk zijn bankrekeningen; Creditcard als betaalwijze/verplichting, geen derde bankrekening in gewenste semantiek. Bestaande creditcardopslag en automatische salarislogica zijn afzonderlijk tegen actuele besluiten te toetsen; geen wijziging tijdens documentatiecleanup.
- Interne transfers tellen voor rekeningmutaties, niet als nieuwe externe inkomsten of consumptie. Creditcardaflossing niet dubbel, retouren verlagen uitgaven. Periode-uitkomst is geen banksaldo.
- Standaard actuele loonperiode, historische perioden via financiële instellingen; geen permanente globale loonperiodebalk. Contextfilters beschikbaar. Toewijzing (persoonlijk/partner/gezamenlijk) staat los van rekening. Categorie, subcategorie, betaalwijze, bedrag en omschrijving bereikbaar. Splits alleen na expliciete keuze.
- Gekocht in Aankopen/Wensen maakt geen automatische transactie. Behoud koppeling naar dossier, budget en historie. Vaste lasten: Register B; bestaande transactie-editor en retroactieve koppeling behouden ID/bedrag; geen automatische boeking. Toekomstige betaling telt niet als betaald of actueel saldo. Actief saldo t/m vandaag; aparte doelen, raming en scenario.
- Loonperiodeafsluiting: exacte grenzen, rekeningselectie, transacties, analyse en budgetten in opeenvolgende versies; oudere kalendermaandarchieven blijven. Lopend/voorlopig exporteerbaar, uitsluitend afgesloten bevestigde perioden afsluitbaar; export toont context/status/einddatum, afzonderlijke transfers en splits. Verificatie van automatische salarisdetectie/afsluitvoorwaarden blijft open.

## Leven

Boodschappen, Aankopen en Aankoopwensen onderscheiden; Slim Kopen/Geldcoach gebruiken expliciete routes. Behoud producten, hoeveelheden, favorieten, historie. Voorraad gebruikt gewone producten, meerdere voorraadregels, locatie, hoeveelheid/eenheid en optionele datums/notities. Expliciete toevoegen/verbruik/verwijderen en terug naar lijst; afvinken boekt geen automatische voorraad; eenmalige recepten buiten voorraad; geen ongefundeerde houdbaarheidsclaim.

Notion-ingrediënten: plak tekst, controleer/selecteer/corrigeer en voeg atomair toe; behoud brontekst, geen verzonnen hoeveelheden, schaal alleen exacte hoeveelheden, handmatige correcties blijven. Eigen IDs/origin/lifecycle, geen matching met gewone catalogus. Afvinken verwijdert uitsluitend eenmalige regel met undo, niet naar favorieten/catalogus; categorie instelbaar, open regels behouden bij herstart/back-up. Annuleren/fout schrijft niets gedeeltelijk.

## Kennis, Dagboek, Welzijn en Fitness

- Local-first Kenniscentrum, stabiele IDs, hoofdmap plus meerdere verwijzingen, drie mapniveaus waar actueel ondersteund, één notitie zonder kopieën; Inbox als opvang. Levenspad, eigen illustraties en covers, bijlagen, zoek- en herstelroutes behouden. Exacte actuele keuzes in het besluitenregister; [kenniscontract](../knowledge-contract.md) voor datagrenzen.
- Snelle notitie via typen/expliciete transcriptie, bewerkbaar vóór opslag. Geen stille externe verzending of betaalde API. Dagboek: schrijven eerst, reflectie optioneel, autosave, versiegeschiedenis, betrouwbare opslagfeedback. Eén dag-ID; slaap op ontwaakdatum. Health Connect read-only waar bevoegd; bronstatus, handmatige correcties en geen verzonnen synchronisatie/diagnose.
- Levenskwaliteit vrijwillig en schaalbewust, routines zonder achterstanden of prestatiedruk. Fitness configureerbare schema’s, behoud actieve sets, eerdere prestaties en historie; zie [Fitnesscontract](../fitness.md).

## Beveiliging en toegang

Startscherm, PIN en beveiligingslogica afzonderlijk. Respecteer lokale gebruikersinstellingen, handmatige vergrendeling en daadwerkelijke beveiliging. Geen stil opnieuw inschakelen/uitschakelen of verzwakken van PIN. Bescherm local-first gegevens, bestaande guards, back-up, herstelformaten en offline werking. Externe koppelingen alleen met echte toestemming en herkenbare bronstatus. Geen onbewezen claim dat PIN alle lokale data versleutelt.
