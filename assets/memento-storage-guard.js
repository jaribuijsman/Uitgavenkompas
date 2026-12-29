/* Phase 1: one cooperative writer per origin. No expiring localStorage leases. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MementoStorageGuard = api.create(root);
})(globalThis, () => {
  "use strict";
  const LOCK = "memento-personal-data-writer-v1";
  const JOURNAL = "memento_storage_pending_v1";
  const KEYS = Object.freeze({ finance: "uitgavenkompas_v1", life: "compass_life_preview_v1" });
  const BACKUPS = { finance: "uitgavenkompas_auto_backup_v1", life: "compass_life_preview_v1_vorige" };
  const HISTORY_PREFIX = "memento_recovery_history_";
  const HISTORY_LIMIT = 512 * 1024, HISTORY_DAYS = 7, HISTORY_COUNT = 3;
  const AUX = new Set(["memento_note_draft_v1", "memento_trash_pending_files_v1", "memento_assistant_undo_v1", "UK_DASHBOARD_PERIOD_MODE", "UK_DASHBOARD_SCOPE", "memento_card_theme_v1", "memento_forest_choice_v1", "memento_android_action_state_v1"]);
  function create(host) {
    const storage = host.localStorage, expected = {};
    let owner = false, stopped = false, busy = null, release = null, reason = "Memento controleert het schrijfslot. Probeer zo opnieuw.", pending = null;
    const read = key => storage.getItem(key);
    const put = (key, value) => value === null ? storage.removeItem(key) : storage.setItem(key, value);
    const now = () => host.Date?.now?.() ?? Date.now();
    function history(domain) {
      if (!Object.hasOwn(KEYS, domain)) throw new TypeError("Onbekend opslagdomein");
      const raw = read(HISTORY_PREFIX + domain + "_v1");
      if (raw === null) return [];
      const rows = JSON.parse(raw);
      if (!Array.isArray(rows) || rows.length > HISTORY_COUNT || rows.some(r => !r || typeof r.at !== "string" || !Number.isFinite(Date.parse(r.at)) || typeof r.raw !== "string"))
        throw new Error("Lokale herstelpunten zijn niet leesbaar.");
      const cutoff = now() - HISTORY_DAYS * 86400000;
      return rows.filter(r => Date.parse(r.at) >= cutoff);
    }
    function rememberHistory(domain, raw) {
      const rows = history(domain), at = new Date(now()).toISOString();
      if (rows.some(r => r.at.slice(0, 10) === at.slice(0, 10))) return;
      const next = [{ at, raw }, ...rows].slice(0, HISTORY_COUNT);
      while (next.length && JSON.stringify(next).length > HISTORY_LIMIT) next.pop();
      if (!next.length || next[0].raw !== raw) return;
      storage.setItem(HISTORY_PREFIX + domain + "_v1", JSON.stringify(next));
    }
    // Only the exclusive writer may reconcile a journal. Never guess when
    // stored values differ from both known versions; leave the evidence intact.
    function recoverJournal(raw) {
      const journal = JSON.parse(raw), entries = journal?.entries;
      if (journal?.format !== "memento-pending-write" || journal.version !== 1 || !Array.isArray(entries) || entries.length < 2 || entries.length > 2 + AUX.size)
        throw new Error("Onbekende herstelmarkering.");
      const seen = new Set();
      for (const e of entries) {
        const domain = Object.keys(KEYS).find(d => KEYS[d] === e?.key);
        if (!e || seen.has(e.key) || !(domain || AUX.has(e.key)) || (domain ? e.domain !== domain : e.domain !== undefined) ||
            !["string", "object"].includes(typeof e.before) || !["string", "object"].includes(typeof e.after) ||
            (e.before !== null && typeof e.before !== "string") || (e.after !== null && typeof e.after !== "string"))
          throw new Error("Ongeldige herstelmarkering.");
        seen.add(e.key);
        if (domain) for (const value of [e.before,e.after]) if (value !== null) {
          const parsed = JSON.parse(value);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Ongeldige herstelgegevens.");
        }
        const current = read(e.key);
        if (current !== e.before && current !== e.after) throw new Error("Opslag verschilt van beide bekende versies.");
      }
      const allBefore = entries.every(e => read(e.key) === e.before);
      const allAfter = entries.every(e => read(e.key) === e.after);
      let changed = false;
      if (!allBefore && !allAfter) {
        for (const e of entries) {
          const current = read(e.key);
          if (current !== e.before && current !== e.after) throw new Error("Opslag is tijdens herstel gewijzigd.");
          if (current !== e.before) { put(e.key,e.before); changed = true; }
        }
        if (!entries.every(e => read(e.key) === e.before)) throw new Error("Herstel kon niet worden gecontroleerd.");
      }
      storage.removeItem(JOURNAL);
      return changed;
    }
    function announce(message = reason) {
      const doc = host.document;
      if (!doc?.body) return;
      let panel = doc.getElementById("mementoStorageNotice");
      if (!panel) {
        panel = doc.createElement("aside"); panel.id = "mementoStorageNotice";
        panel.setAttribute("role", "alert");
        panel.style.cssText = "position:fixed;z-index:2147483646;top:8px;left:8px;right:8px;max-width:680px;margin:auto;padding:12px;background:#293c2d;color:#fff;border:2px solid #c6d5b5;border-radius:10px;font:14px/1.4 system-ui;max-height:45dvh;overflow:auto";
        const dismiss = doc.createElement("button"); dismiss.type = "button"; dismiss.dataset.storageDismiss = ""; dismiss.textContent = "Melding sluiten";
        dismiss.style.cssText = "float:right;min-height:44px;margin:0 0 8px 8px";
        dismiss.onclick = () => { panel.hidden = true; }; // Presentation only: never releases or grants a lock.
        panel.appendChild(dismiss);
        const text = doc.createElement("p"); text.dataset.storageMessage = ""; panel.appendChild(text);
        const reload = doc.createElement("button"); reload.type = "button"; reload.textContent = "Actuele gegevens opnieuw laden";
        reload.onclick = () => {
          if (host.confirm("Opnieuw laden haalt de actuele gegevens op. Nog niet opgeslagen formulierinvoer gaat daarbij verloren. Doorgaan?")) host.location.reload();
        };
        panel.appendChild(reload); doc.body.appendChild(panel);
      }
      panel.hidden = false;
      if (pending && !panel.querySelector("[data-storage-recovery]")) {
        const download = doc.createElement("button"); download.type = "button"; download.dataset.storageRecovery = ""; download.textContent = "Herstelset downloaden";
        download.onclick = () => {
          const url = host.URL.createObjectURL(new host.Blob([pending], { type: "application/json" }));
          const a = doc.createElement("a"); a.href = url; a.download = "memento-onderbroken-opslag.json"; a.click();
          host.setTimeout(() => host.URL.revokeObjectURL(url), 30000);
        };
        panel.appendChild(download);
      }
      panel.querySelector("[data-storage-message]").textContent = message;
    }
    function error(message, fatal = false) {
      reason = message;
      if (fatal) stopped = true;
      announce(message);
      const e = new Error(message); e.name = "MementoStorageError"; return e;
    }
    function assertCurrent(token) {
      if (!owner || stopped) throw error(reason);
      if (busy !== null && busy !== token) throw error("Een herstel- of opruimactie is bezig. Je invoer is niet opgeslagen; probeer daarna opnieuw.");
      if (token !== undefined && token !== busy) throw error("Deze opslagactie is niet meer actief. Laad de actuele gegevens opnieuw.");
      for (const [domain, key] of Object.entries(KEYS)) {
        if (read(key) !== expected[domain]) throw error("De opgeslagen gegevens zijn gewijzigd buiten dit tabblad. Je wijziging is niet opgeslagen. Bewaar je invoer en laad de actuele gegevens opnieuw.", true);
      }
      return true;
    }
    function beginOperation() {
      assertCurrent();
      const token = Object.freeze({}); busy = token; return token;
    }
    function endOperation(token) { if (busy === token) busy = null; }
    function commit(changes, { token, extra = {}, backups = true } = {}) {
      assertCurrent(token);
      const entries = [];
      for (const [domain, value] of Object.entries(changes)) {
        if (!Object.hasOwn(KEYS, domain) || (value !== null && typeof value !== "string")) throw new TypeError("Ongeldige opslagwijziging");
        // The lock, operation token and every domain snapshot were checked
        // above, even for an identical save. Only actual changes need I/O,
        // recovery copies, a cross-key journal or a committed event.
        const before = expected[domain];
        if (before !== value) entries.push({ key: KEYS[domain], domain, before, after: value });
      }
      for (const [key, value] of Object.entries(extra)) {
        if (!AUX.has(key) || (value !== null && typeof value !== "string")) throw new TypeError("Ongeldige opslagmetadata");
        const before = read(key); if (before !== value) entries.push({ key, before, after: value });
      }
      if (!entries.length) return true;
      // A cross-key write must retain its exact original values before changing either domain.
      const journalled = entries.length > 1;
      if (journalled) storage.setItem(JOURNAL, JSON.stringify({ format: "memento-pending-write", version: 1, entries }));
      const written = [];
      try {
        assertCurrent(token);
        for (const entry of entries) { put(entry.key, entry.after); written.push(entry); }
      } catch (cause) {
        let restored = true;
        for (const entry of written.reverse()) {
          try {
            if (read(entry.key) !== entry.after) { restored = false; continue; }
            put(entry.key, entry.before);
          } catch (_) { restored = false; }
        }
        if (journalled && restored) { try { storage.removeItem(JOURNAL); } catch (_) { restored = false; } }
        if (!restored) {
          pending = read(JOURNAL);
          throw error("Opslag is onderbroken en kon niet volledig worden teruggezet. Wijzigen is geblokkeerd. Download de herstelset en bewaar je externe back-up.", true);
        }
        throw cause;
      }
      for (const entry of entries) if (entry.domain) expected[entry.domain] = entry.after;
      if (journalled) {
        try { storage.removeItem(JOURNAL); }
        catch (_) {
          pending = read(JOURNAL); stopped = true;
          reason = "De wijziging is opgeslagen, maar de herstelmarkering kon niet worden afgerond. Bewaar de herstelset en laad opnieuw voordat je verdergaat."; announce();
        }
      }
      if (backups) for (const entry of entries) if (entry.domain && entry.before !== null && entry.before !== entry.after) {
        try { storage.setItem(BACKUPS[entry.domain], entry.before); }
        catch (_) { announce("De wijziging is opgeslagen, maar de vorige lokale herstelkopie kon niet worden bijgewerkt. Bewaar een volledige ZIP-back-up."); }
        try { rememberHistory(entry.domain, entry.before); }
        catch (_) { /* Optional, bounded history never blocks the primary write. */ }
      }
      if (host.CustomEvent && host.dispatchEvent) {
        try { host.dispatchEvent(new host.CustomEvent("memento-storage-committed", {detail:{domains:entries.filter(e=>e.domain).map(e=>e.domain)}})); } catch (_) {}
      }
      return true;
    }
    function snapshot(domain) {
      if (!Object.hasOwn(KEYS, domain)) throw new TypeError("Onbekend opslagdomein");
      return expected[domain];
    }
    function close() {
      owner = false; stopped = true;
      reason = "Dit tabblad heeft het schrijfslot vrijgegeven. Laad de actuele gegevens opnieuw om te wijzigen.";
      release?.(); release = null;
    }
    let settle;
    const ready = new Promise(resolve => { settle = resolve; });
    try {
      for (const [domain, key] of Object.entries(KEYS)) expected[domain] = read(key);
      pending = read(JOURNAL);
      if (host.isSecureContext !== true || typeof host.navigator?.locks?.request !== "function") {
        stopped = true; reason = "Deze browser biedt hier geen veilig schrijfslot. Memento is alleen-lezen. Gebruik een actuele browser via HTTPS; je gegevens zijn niet gewijzigd."; settle(false);
      } else {
        Promise.resolve(host.navigator.locks.request(LOCK, { mode: "exclusive", ifAvailable: true }, lock => {
          if (!lock || stopped) {
            reason = "Een ander Memento-tabblad heeft het schrijfslot. Dit tabblad is alleen-lezen. Sluit het andere tabblad en laad hier opnieuw; je invoer is nog niet opgeslagen.";
            settle(false); announce(); return;
          }
          try {
            pending = read(JOURNAL);
            let changed = false;
            if (pending !== null) { changed = recoverJournal(pending); pending = null; }
            // App scripts may already have read the initial snapshot before
            // the asynchronous lock arrived. Never enable writes on stale state.
            if (changed || Object.entries(KEYS).some(([d,k]) => read(k) !== expected[d])) {
              stopped = true; reason = "Opslag gecontroleerd en hersteld. Memento wordt opnieuw geladen.";
              settle(false); announce(); host.location?.reload?.(); return;
            }
          } catch (_) {
            stopped = true; reason = "Automatisch opslagherstel is niet veilig mogelijk. Wijzigen blijft geblokkeerd; bewaar de herstelset en je externe back-up.";
            try { pending = read(JOURNAL); } catch {}
            settle(false); announce(); return;
          }
          owner = true; reason = "";
          // Deliberately keep the native lock for this document's lifetime. Closing/crashing
          // the document also releases it in the browser; there is no persisted lease.
          return new Promise(resolve => { release = resolve; settle(true); });
        })).catch(() => {
          owner = false; stopped = true; reason = "Het veilige schrijfslot kon niet worden verkregen. Memento blijft alleen-lezen. Laad opnieuw in een actuele browser via HTTPS."; settle(false); announce();
        });
      }
    } catch (_) {
      stopped = true; reason = "Browseropslag is niet veilig beschikbaar. Wijzigen is geblokkeerd; de bestaande gegevens zijn niet vervangen."; settle(false);
    }
    ready.then(ok => { if (!ok) announce(); });
    host.document?.addEventListener?.("DOMContentLoaded", () => { if (!owner || stopped) announce(); });
    host.addEventListener?.("pagehide", close);
    host.addEventListener?.("pageshow", event => { if (event.persisted && stopped) announce(); });
    return Object.freeze({ ready, snapshot, history, assertCurrent, beginOperation, endOperation, commit, close, show: announce,
      get writable() { return owner && !stopped && busy === null; }, get message() { return reason; } });
  }
  return { create, LOCK, JOURNAL, KEYS };
});
