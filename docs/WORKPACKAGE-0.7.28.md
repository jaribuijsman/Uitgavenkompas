# Memento 0.7.28 — Rekeningbeheer v01

Basis `d1177fb930bc0a0e806b829c56c2ede6c2bd88a1` (gepubliceerd 0.7.27). Jari keurde de samenvoeging van Rekeningen en financieel saldobeheer expliciet goed en gaf implementatie- en publicatieakkoord. Exacte HTML-referentie: gesprekbijlage `memento-rekeningbeheer-v01.html`, SHA-256 `097ae5b2d995451ea61f378694b830747450b69aebdb0455f5a8a36740db5d8b`, fictieve data. Geen nieuw ontwerp van Overzicht.

- Eén instellingenscherm Rekeningbeheer; bestaande routealias, geen afzonderlijke kaartpagina. Drie rekeningrijen, contextueel saldo, administratie, gecombineerde positie op verzoek.
- Rekeningdetail: controle, afstemmen, startsaldo, saldomomenten en gefilterde transacties. Gebruik bestaande financiële core, storage guard en modalhandlers. Saldohistorie en kalendermaandafsluiting met eigen maandselectie; geen migratie of fictieve boekingen. Loonperiodebeheer en historie blijven bij bestaande eigenaar.
- Rekeningmutaties in bestaande selectiedetails Transacties, geen dubbel overzicht. Behoud rekening-/periodedefinities, export, negatieve saldi en waarschuwingen voor onvolledige registratie.
- Acceptatie: route vanuit instellingen; geen dubbel accountdashboard; per-account doorloop; controle verandert geen anchors/transacties; negatieve anchor + correctie/gat/bewerk/verwijder en reload; startsaldo + cancel; afsluiten/bijwerken/verwijderen en wijzigingsstatus; 393px/tikvlakken/scroll en transaction drilldown.

Status: implementatie en broncode-syntaxcontrole voltooid; accountregressies naar instellingenroute gemigreerd. Werkelijke browser-/APK-verificatie via reguliere releaseworkflow nog open. Geen hergebruik van de eenmalige 0.7.27 tekstpatchroute.
