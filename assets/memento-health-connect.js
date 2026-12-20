/* Health Connect is read-only. The guarded journal remains canonical. */
(() => {
 'use strict';
 const integration = window.MementoAndroidIntegration;
 const plugin = window.Capacitor?.Plugins?.MementoHealth;
 const health = window.MementoHealthCore;
 const sleepPlugin = window.Capacitor?.Plugins?.MementoSleep;
 if (!integration || !plugin || !health) return;

 const bridge = () => window.MementoKnowledgeBridge;
 function generation() {
  try {
   return window.MementoNativeLifeBridge.meta().generation;
  } catch {
   return '';
  }
 }
 const safe = () => !document.hidden && !integration.locked() &&
  window.MementoStorageGuard?.writable && !!bridge() &&
  !window.MementoFitness?.hasPending?.() && !window.MementoKnowledge?.hasPending?.() &&
  !document.querySelector('#lifeDialog[open],#lifeDialog.open,#modalBackdrop.open,.mq-root form :focus');
 const notify = () => window.dispatchEvent(new Event('memento-health-changed'));
 let state = null, error = '', lastSync = 0, pending = null, changing = false, revision = 0;
 let sleepState=null,sleepError='',sleepPending=null,sleepChanging=false;

 function apply(rows, currentGeneration, cached) {
  if (!safe() || currentGeneration !== generation()) return false;
  const core = window.MementoKnowledgeCore;
  const life = bridge().read();
  const today = core.journalDate();
  const changes = [];
  for (const row of rows || []) {
   try {
    const incoming = health.normalize(row);
    if (!incoming || incoming.measuredDate > today) continue;
    const note = core.findJournal(life, incoming.measuredDate);
    if (note?.archived) continue;
    const previous = note?.journal?.health;
    if (cached && previous) {
     const promote=previous.sleepSource==='sleep-api'&&incoming.sleepSource==='health-connect';
     for (const key of health.keys) if (previous[key] !== undefined&&!(promote&&key==='sleepMinutes')) delete incoming[key];
     if(incoming.sleepMinutes===undefined){delete incoming.sleepSource;delete incoming.sleepStartMs;delete incoming.sleepEndMs;}
     if (!health.keys.some(key => incoming[key] !== undefined)) continue;
    }
    const next = health.merge(previous, incoming);
    if (next !== previous) changes.push(next);
   } catch {
    // Invalid native rows must never overwrite existing journal data.
   }
  }
  if (!changes.length) return true;
  return bridge().write(draft => {
   for (const imported of changes) {
    const date = imported.measuredDate;
    const note = core.findJournal(draft, date);
    if (note?.archived) continue;
    if (note) {
     core.updateNote(draft, note.id, {journal: {...note.journal, health: imported}});
    } else {
     core.migrateHierarchy(draft);
     const collection = draft.knowledge.collections.find(item => item.special === 'journal' && !item.archived);
     if (!collection) throw Error('Dagboekverzameling ontbreekt');
     core.saveJournal(draft, {date, collectionId: collection.id, health: imported});
    }
   }
  });
 }

 async function status() {
  if(sleepPlugin&&!sleepChanging){try{sleepState={...sleepState,...await sleepPlugin.getState()};}catch{sleepError='Sleep API niet beschikbaar.';}}
  const request = revision;
  try {
   const current = await plugin.getState();
   if (request === revision && !changing) state = current;
  } catch {
   if (request === revision && !changing) error = 'Health Connect niet beschikbaar.';
  }
  notify();
 }

 async function sync(force = false, days = 3) {
  if(safe()&&!sleepChanging) syncSleep();
  if (!safe() || changing || (!force && Date.now() - lastSync < 5 * 60000)) return false;
  if (pending) {
   if (days <= pending.days) return pending.promise;
   await pending.promise;
   return sync(force, days);
  }
  const currentGeneration = generation();
  if (!currentGeneration) return false;
  const request = revision;
  const promise = (async () => {
   try {
    const current = await plugin.getState();
    if (request !== revision || !safe() || currentGeneration !== generation()) return false;
    state = current;
    if (!state.enabled || !state.available) {
     error = '';
     return false;
    }
    if (!Object.entries(state.permissions || {}).some(([key, value]) => key !== 'background' && value)) {
     error = 'Geef Memento leestoegang in Health Connect.';
     return false;
    }
    const {rows, cached, ...result} = await plugin.read({generation: currentGeneration, days});
    if (request !== revision) return false;
    state = result;
    if (!result.enabled || !result.available) return false;
    const saved = apply(rows, currentGeneration, cached);
    if (saved) {
     if (!cached) lastSync = Date.now();
     error = cached ? 'Achtergrondgegevens geladen.' : '';
    } else if (safe() && currentGeneration === generation()) {
     error = 'Gezondheidsgegevens zijn nog niet opgeslagen. Probeer opnieuw.';
    }
    return saved;
   } catch (failure) {
    if (request === revision) error = failure?.message || 'Synchronisatie mislukt.';
    return false;
   } finally {
    pending = null;
    notify();
   }
  })();
  pending = {promise, days};
  return promise;
 }

 async function setEnabled(enabled) {
  if (!safe() || changing) return false;
  changing = true;
  revision++;
  notify();
  try {
   state = await plugin.setEnabled({enabled, generation: generation()});
   error = '';
   lastSync = 0;
  } catch (failure) {
   error = failure?.message || 'Koppelen lukt niet.';
   return false;
  } finally {
   changing = false;
   notify();
  }
  if (enabled) {
   // A previous read was invalidated when the preference changed.
   if (pending) await pending.promise;
   await sync(true);
  }
  return true;
 }

 async function settings() {
  try {
   await plugin.openSettings();
  } catch (failure) {
   error = failure?.message || 'Open Health Connect in Android.';
   notify();
  }
 }

 async function syncSleep(){
  if(!sleepPlugin||!safe()||sleepChanging)return false;
  if(sleepPending)return sleepPending;
  const g=generation();if(!g)return false;
  sleepPending=(async()=>{try{const {rows,...result}=await sleepPlugin.read({generation:g});if(!safe()||g!==generation()||sleepChanging)return false;sleepState=result;if(!result.enabled||!result.permission||!result.generationMatches)return false;const saved=apply(rows,g,false);sleepError=saved?'':'Slaapgegevens nog niet opgeslagen.';return saved;}catch(e){sleepError=e?.message||'Slaapimport mislukt.';return false;}finally{sleepPending=null;notify();}})();
  return sleepPending;
 }
 async function setSleepEnabled(enabled){
  if(!sleepPlugin||!safe()||sleepChanging)return false;sleepChanging=true;notify();
  try{if(sleepPending)await sleepPending;const g=generation();if(!g)return false;sleepState=await sleepPlugin.setEnabled({enabled,generation:g});sleepError='';}
  catch(e){sleepError=e?.message||'Sleep API koppelen lukt niet.';try{sleepState=await sleepPlugin.getState();}catch{}return false;}
  finally{sleepChanging=false;notify();}
  if(enabled)await syncSleep();return true;
 }
 window.MementoHealthConnect = {sync, status, settings, setEnabled, syncSleep,setSleepEnabled,state: () => ({state, error, changing,sleepState,sleepError,sleepChanging})};
 for (const name of ['memento-native-foreground', 'memento-pin-status']) {
  window.addEventListener(name, () => { if (safe()) sync(true); });
 }
 document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
 setTimeout(() => { if (safe()) sync(true); }, 800);
 setInterval(()=>{if(safe())syncSleep();},5*60000);
})();
