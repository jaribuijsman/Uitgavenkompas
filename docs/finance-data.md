# Memento — financieel datacontract

Gewenste financiële semantiek staat in het [Masterplan](product/01_MASTERPLAN.md). Deze grens beschermt bestaande financiële data. Wijzig model, rekeningen, berekeningen, automatische salarislogica of import niet als documentatiecleanup.

## Validatie en herstel

`memento-finance-validation.js` bewaakt transactie, categorie, rekening, transfer, splits, budget, vaste lasten, spaardoel, bon, onderzoek, prullenbak, instellingen en periodearchieven. Valideer vóór compatibiliteitsdefaults, vóór bevestiging/import, restore en export. Onbekende toekomstige schema's weigeren; corrupte bestaande bron byte-identiek bewaren, schrijven blokkeren. Geen stil leegmaken of bedrag/ID/referentie repareren. Historische optionele velden, ontbrekende rekening als persoonlijke legacydefault, startBalance zonder accountOpening, expliciete null voor ongebruikte velden, lege werkelijke saldi en oude subcategorie-/bill-/receipt-referenties compatibel houden. Splittolerantie conform actuele editor/validator (bestaande 0,009 euro), geen ongevraagde afronding.

JSON, oude gecombineerde JSON, herstelkopie en complete ZIP valideren vóór schrijfactie/bijlageherstel. Guarded commit; geheugen/blokkering pas na succes bijwerken; mislukking/annulering verandert geen bron of bestanden. Demo-import geweigerd. Geen schemawijziging zonder toestemming en negatieve fixtures.

## Perioden, saldo en vaste lasten

Historische periodeversies behouden exacte grenzen/rekeningselectie/transacties/netto categorie-/subcategoriebedragen/budgetten; transfers afzonderlijk. Lopend/voorlopig exporteerbaar, uitsluitend afgelopen bevestigde perioden sluitbaar. Exportstatus en waargenomen einddatum benoemen; geen banksaldoclaim. Kalendermaandarchieven blijven leesbaar. Exacte historie bij wijziging nieuwe versie, oude export behouden.

Actuele bron heeft automatische salarisselectie bij precies één geldige persoonlijke Salaris-inkomst in maand, geen reeds bevestigde grens en geen toekomstige datum; automatische afsluit-eligibility vereist bevestigde afgelopen periode, volledige dekking en aantoonbaar aansluitend werkelijk saldo. `applyAutomaticPeriods()` schrijft de bevestigde datum en bron, kan historie afsluiten en `refreshAutomaticPeriod()` roept bij wijzigingen `save()` aan. Dit is feitelijke code, geen nieuwe productgoedkeuring; herstel de afwijking van gewenste handmatige salarisbevestiging in een afzonderlijk financieel werkpakket, zonder verlies van historische broninformatie. Creditcardopslag bestaat als rekening-ID; gewenste betaalwijze/verplichtingssemantiek en geen dubbeltelling blijven beschermd. Geen datamigratie op basis van naam.

Vaste lasten: maandidentiteit voor niet-wekelijkse betaling, week/day-identiteit voor wekelijkse reeks; originele datum en legacy behouden. Dubbele betaling voorkomen, toekomstige betaling niet meetellen als betaald/actueel saldo. Retroactieve koppeling bewaart ID, bedrag, richting en saldo-invariant. Alleen expliciete transactie, geen automatische boeking. Stop/undo/herstel en kwartaal/jaar/grensgevallen behouden.
