# Memento — opslag, back-up en herstel

Technische gegevensgrenzen voor de bestaande Android-app. Inspecteer de actuele guards en validators bij wijziging. Geen parallelle schrijfroutes.

## Bewaakte opslag

Leven `compass_life_preview_v1`, Financiën `uitgavenkompas_v1` en binaire bijlagen in bestaande IndexedDB. Eén exclusieve Web Lock per document (`memento-personal-data-writer-v1`), geen lease-overname of onbeveiligde fallback. Bij ontbrekend slot of onveilige context alleen lezen. Controleer beide verwachte ruwe bronwaarden vóór commit; externe/stale schrijvers blokkeren. Documentintern operatietoken beschermt asynchrone import, restore, purge en bestanden over await; vrijgave in finally. Geen schijnsucces; behoud concept bij fout.

Cross-key batch: versiegebonden before/after-journal `memento_storage_pending_v1` vóór hoofdwrites; bij quota vooraf geen mutatie. Rollback alleen wanneer bron nog bekende eigen waarde is. Onder exclusief slot mag de actuele guard een volledig bekende, gevalideerde onderbroken batch herstellen: alle before of all after afronden; gemengde bekende waarden terug naar before; onbekende waarden/ongeldig journal blokkeren en bewaren voor expliciet herstel. Geen onzekere automatische replay of overschrijven van nieuwere waarden. Herstelset downloadbaar. Lokale herstelkopieën en voor die kopieën benodigde bijlagen niet stil verwijderen bij purge. Permanente verwijdering is niet forensisch wissen of verwijderen van externe backups.

Actieve writes uitsluitend via domeineigenaars/bridges en guard. Bewaakte bestandstransacties controleren token en actuele bron voor/na asynchrone IDB-open. Commit eerst consistente data; ruim alleen eigen ongerefereerde blobs veilig op. Opslagfout behoudt invoer en meldt werkelijk resultaat. PIN is geen bewijs van encryptie van alle appdata.

## Migratie en validatie

Additief, geversioneerd, read-old/write-new: clone en valideer vooraf, stabiele IDs, referenties, originele herstelbare kopie, idempotentie. Onbekend schema of corrupte data niet stil repareren; geen reset, destructieve downgrade, verwijderen op omschrijving of in-place verlies. Gewone load schrijft geen financiële correcties. Oude JSON/ZIP, exacte originele bedragen, notitieblokken en bestanden blijven compatibel. Test echte oude fictieve fixtures, stale writes, quota, process death, dubbele uitvoering en restore.

## Archieven en encryptie

Volledige `memento-complete` ZIP v2 bevat Leven + Financiën + benodigde bijlagen/extras met manifest en SHA-256; oudere JSON bevat geen binaire bijlagen. Afzonderlijke `memento-knowledge` v1 bevat alleen notes/knowledge en benodigde bestanden; restore raakt geen andere domeinen. Herstel valideert schema, alle hashes en bestandsreferenties vooraf, maakt herstelpunt en vraagt expliciete bevestiging. Externe permissies buiten scope niet terugzetten. Per bijlage 25 MiB, archieflimiet 180 MiB volgens actuele validator.

Optionele enveloppen MFCENC01 (volledig) en MKCENC01 (Knowledge): PBKDF2-HMAC-SHA256 600.000, random salt/IV, AES-256-GCM, geauthenticeerde header, 128-bit tag. Geen wachtwoordherstel of acceptatie van onbekende parameters. Android documentexport bevestigt na werkelijk schrijven en teruglezen grootte/SHA-256; annuleren, fout of onvolledig bestand telt niet als succesvolle volledige back-up. Externe provider-readback bewijst niet serverupload. Geen brede opslagrechten of plaintext staging voor versleutelde export.

## Google Drive en Agenda

Native expliciete minimale afzonderlijke scopes `drive.file` en `calendar.events.readonly`, accountbinding op permissionId, geen embedded secret/bearer in JS/opslag/logs; geen automatische WebView-login op Android. Read-only Agenda, behoud lokale cache bij mislukte/onvolledige fetch. Ontkoppeling en accountwisseling respecteren generatie, toestemming en bestaande data.

Drive: maak consistent versleuteld snapshot vanuit gecommitteerde ontgrendelde foreground-app en bestaande guard. Native WorkManager verstuurt alleen vooraf gestagede ciphertext, netwerkconstraint en begrensde retry/backoff; geen concurrente WebView-databaselezer en geen verse-snapshotclaim als app niet is geopend. Keystore omhult herstelwachtwoord in private noBackup-opslag, gebonden aan account/generatie; op nieuw toestel blijft gebruikerswachtwoord noodzakelijk. Eén immutable pending snapshot; stabiele operation/file/folder-ID's, resumable transfer, geen bestaande kopie overschrijven. Afzonderlijke snapshot/poging/geverifieerde datum. Alleen bevestigde eigenaar/map/operatie/grootte/SHA-256 of gecontroleerde readback telt als remote succes. Headercheck alleen is geen AES-GCM-authenticatie.

Retentie: zeven recente dagpunten en vier oudere weekpunten, behoud laatste geverifieerde kopie en onzekere kopieën. Alleen eigen geïdentificeerde bestanden bij volledige inventaris, na geverifieerde upload en hercontrole; nooit permanente delete. Indien veilige retentieactie niet beschikbaar, uitgeschakeld laten. Restore kiest expliciet remote versie, downloadt/verifieert ciphertext, ontsleutelt en gebruikt bestaande prepareArchive/guard/confirm; geen automatische destructieve restore. Verkeerde wachtwoorden, quota, onderbroken overdracht, revocation en accountwisseling fail-closed. Echte accounttoestemming en toestelverlies/herstel niet afleiden uit emulator/mocks.

## Navigatie en concepten

Gedeelde navigatie geeft expliciete acceptatie/weigering terug. Geweigerde overgang opent geen vervolgdetail, bewaart hoofdopslag, actieve selectie, concept-DOM, focus en scroll. Herselectie behoudt concept. Gerelateerde item-, zoek-, bron-, herstel- en Fitness-routes respecteren resultaat. Expliciet opslaan/wissen maakt normale navigatie weer mogelijk.

## Offline en veiligheidstests

Bij runtimewijziging index/CORE-assetversies en releasecache synchroon; echte workertransitie bij relevante wijziging. Lees uitsluitend eigen cache; oude cache met vergiftigde response mag nieuw offline document niet beïnvloeden. Oude niet-coöperatieve geladen code kan niet op afstand atomair worden uitgesloten. Toepasselijke guard, negatieve restore/upgrade, echte browser en native checks volgens planner. Geen productiegegevens in fixtures.
