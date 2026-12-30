# Memento 0.7.43 — Stroom v04

Autorisatie Jari 2026-12-30: implementeer en publiceer Stroom v04, voorkeur Quick. De machineplanner classificeert de volledige diff als full / worker-transition, fast_allowed=false; uitsluitend Full toegestaan voor deze diff. Referentie privé `Memento-Inbox-Stroom-v04.html`, SHA-256 `ac8b62b4226a84c3a33adf1bf27d21d7a8f13f1b68f6d5f730607f41a2a10cdd`; eerdere prototypebewijs 29 groepen. Baseline `android-v0.7.42` / `500ba5f24055009cf72770d2ec7ef2cec28cbff8`.

Scope: Inbox, notitielijsten, compacte timeline, filters/paginering, inline mapselectie, verwerking en retour/undo. Bestaande data-eigenaren, Schrijfblad/AI/Atlas/mappenbeheer/centrale prullenbak ongewijzigd. Geen migratie. Nieuwe tests vervangen de oude afzonderlijke locatiepaneel-route.

Controle op productbron 0d18a83c979e460f69ff343dc4cadc4208fcc433. De exacte privé-HTML vervangt rowHTML door streamRow en gebruikt data-concept=a. Chromium 393×852 toont 100px minimum, 25px illustratie, 18px titel, twee excerptregels en een onbeperkte open preview. De retrospectieve 60px-beschrijving betreft de overschreven basis. Werkelijke tijdlijn behouden. Zoekbare mapkeuze met aparte beheerroute, footer, lege states, grid-open/dicht, guards en zichtbare foutfeedback hersteld.

Normen: bestaande bewaakte write, locaties en undo, geen wijzigingen aan schema, signing of rechten. Onafhankelijke read-only review reproduceerde fouten in voortgang, acties, mislukte pin/undo en gedeeld concept. Hercontrole inclusief vorige pagina geslaagd. Specificatie: exact HTML en gegenereerde www, fictieve browserfixtures met mapkeuze, annuleren, opslag, retry, undo, archief, herstel, 31/66 notities, metadata en lezerretour. Onbedoelde Notion-markupwijziging verwijderd en normale import opnieuw getest. Geen fysiek toestelbewijs. GitHub controleert de definitieve bouw en publicatie. Engineering 2.0 volgt pas na geverifieerde publicatie.

```quality-gate
{
  "schema": 2,
  "version": "0.7.43",
  "baseline": "500ba5f24055009cf72770d2ec7ef2cec28cbff8",
  "sourceDigest": "c3f8f068121a8c5800acef92f01adc75865ac27750353085874ba16504e5175b",
  "scope": "Stroom v04 Inbox en notitielijsten",
  "authorization": "Jari, 30 december 2026, Stroom v04 implementeren en publiceren en Engineering 2.0 opdracht",
  "blockers": [],
  "review": {
    "kind": "independent",
    "evidence": "Read-only beoordeling 31fc10f en hercontrole op definitieve producttree 7c1d392, zie dit werkpakket."
  },
  "preflight": {
    "status": "pass",
    "evidence": [
      "android-ci-core --compatibility knowledge, 15 plannerfixtures, quality-gates en android-bundle geslaagd",
      "knowledge-workspace-browser 393px op www inclusief nieuwe Stroom-controles en Notion-import, aanvullende metadata- en retourproef"
    ]
  },
  "visual": {
    "status": "pass",
    "evidence": [
      "Privé HTML ac8b62b4 en 393px Chromium www beelden knowledge-3-inbox, -folders, -expanded, -actions, -organize. Tijdlijn en werkelijke maten gecontroleerd.",
      "Aanvullende fictieve 66-notitieproef, 360/393/412/480px, beweging, touch-swipe, opslagfout/retry en gefilterde leegstaat."
    ]
  }
}
```
