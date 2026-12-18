/* Native-only synchronization. Canonical data stays in the guarded web domain. */
(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
const plugin=window.Capacitor.Plugins.MementoIntegration,core=window.MementoAndroidIntegrationCore,planner=window.MementoReminderPlanner,guard=window.MementoStorageGuard;
if(!plugin||!core||!planner||!guard)return;
const DAY=86400000,MIN=60000;
const locked=()=>!!window.MementoAndroidPin?.locked?.()||document.body.classList.contains('pin-locked')&&!document.body.classList.contains('memento-start-open');
const dayAdd=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
let busy=false,dirty=false,timer=null,last=null,error='',lastPublished=0,lastGeneration=null;
const emit=()=>window.dispatchEvent(new CustomEvent('memento-native-notifications-state',{detail:{state:last,error,lastPublished}}));
function schedule(){dirty=true;clearTimeout(timer);timer=setTimeout(refresh,100);}
function score(life,date){
 const j=window.MementoKnowledgeCore?.findJournal?.(life,date)?.journal||{};
 const q=j.quality||{};return q;
}
function makeSnapshot(meta,settings){
 const bridge=window.MementoNativeLifeBridge,source=bridge.snapshotInput(),now=Date.now(),day=source.day,zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const prefs=settings.preferences||{},days=Array.from({length:31},(_,i)=>dayAdd(day,i-1));
 const duty=window.MementoFitnessCore?.duty;
 const roster=days.map(d=>({day:d,shift:duty?.(d)?.code||'?'}));
 const windows=planner.buildWakeWindows({days:roster,profiles:prefs.profiles||{},overrides:prefs.overrides||{},zone});
 const tasks=source.life.tasks.map(t=>({...t,daySlot:source.slot(t),nativeDisplayDay:source.placement(t,day).day||''}));
 const appointments=[];
 for(const d of days){
  for(const entry of source.appointmentItemsForDay(d)){
   if(entry.carried||entry.date!==d)continue;
   const e=entry.x,local=entry.source==='local',allDay=local?!!e.allDay:!!e.start?.date;
   let at;
   try{at=local?planner.resolveWallTime(d,allDay?'00:00':e.time,zone):allDay?planner.resolveWallTime(d,'00:00',zone):Date.parse(e.start?.dateTime);}catch{continue}
   if(!Number.isFinite(at))continue;
   appointments.push({id:entry.source+':'+e.id,occurrence:d,title:local?e.title:e.summary||'Afspraak',at,allDay,done:entry.done});
  }
 }
 const recent=Array.from({length:7},(_,i)=>dayAdd(day,-i)).find(d=>Object.values(score(source.life,d)).some(v=>typeof v==='number'&&Number.isFinite(v)));
 const checkin=recent?score(source.life,recent):null;
 const checkins=days.filter(d=>Object.values(score(source.life,d)).some(v=>typeof v==='number'&&Number.isFinite(v)));
 const validUntil=now+Math.min(30*DAY,7*DAY);
 const projection=core.project({now,validUntil,generation:meta.generation,revision:crypto.randomUUID(),day,zone,life:{...source.life,tasks},appointments,checklistDay:source.checklistDay,checkin,finance:window.MementoNativeFinanceBridge?.budget?.(),windows});
 const taskReminders=projection.tasks.map(t=>{
  let at=null;try{if(t.slotDate&&t.time)at=planner.resolveWallTime(t.slotDate,t.time,zone)}catch{}
  return {...t,at,pending:!t.actionable&&!t.done};
 });
 const routines=[];
 for(const w of windows)for(const c of source.life.checklists||[]){
  if(c.deletedAt||!['wake','sleep'].includes(c.moment)||c.repeat==='manual'||c.repeat==='free'&&w.shift!=='V')continue;
  const done=new Set(c.days?.[w.day]||[]);
  routines.push({id:c.id,day:w.day,title:c.title,moment:c.moment,done:c.steps.length>0&&c.steps.every(s=>done.has(s.id))});
 }
 const raw=localStorage.getItem('memento_last_backup_v1'),lastExportAt=raw?Date.parse(raw):NaN;
 const backup={lastExportAt,enabledAt:prefs.enabledAt};
 const reminders=prefs.enabled?planner.plan({now,validUntil,windows,tasks:taskReminders,appointments:projection.appointments,routines,checkins,delivered:settings.delivered||[],snoozes:settings.snoozes||{},preferences:prefs.categories||{},backup}).map(r=>{
  if(r.category!=='daily')return r;
  const n=projection.tasks.filter(t=>!t.done&&(t.slotDate||t.date)===r.day).length,a=projection.appointments.filter(t=>!t.done&&t.occurrence===r.day).length,c=routines.filter(t=>!t.done&&t.day===r.day).length;
  return {...r,summary:n+' taken · '+a+' afspraken · '+c+' routines'};
 }):[];
 const scopes={};for(const scope of ['all','personalBundle','joint']){const f=window.MementoNativeFinanceBridge?.budget?.(scope);if(f&&Number.isFinite(f.remaining))scopes[scope]={remaining:f.remaining,total:f.total,spent:f.spent,scope:f.scope,nextSalary:f.nextSalary};}
 return {...projection,financeScopes:scopes,reminders,checkins,duty:roster.find(d=>d.day===day)?.shift||'?',energyTrend:Array.from({length:7},(_,i)=>score(source.life,dayAdd(day,i-6)).energy).map(v=>typeof v==='number'&&v>=0&&v<=10?v:null)};
}
async function refresh(){
 if(busy||document.hidden||locked()||!guard.writable)return;
 busy=true;dirty=false;
 try{
  last=await plugin.getNotificationState();emit();
  const bridge=window.MementoNativeLifeBridge;
  if(!bridge||locked()||document.hidden||!guard.writable)return;
  for(const action of (await plugin.listPendingActions()).actions||[]){
   if(locked()||document.hidden||!guard.writable)break;
   const result=bridge.apply(action);
   if(result?.status==='deferred')continue;
   if(['applied','alreadyDone','rejected'].includes(result?.status))await plugin.acknowledgeAction({id:action.id,status:result.status});
  }
  if(!guard.writable||locked()||document.hidden)return;
  // Open the pending route before replacing the native plan (e.g. snooze).
  await route();
  const meta=bridge.meta(),snapshot=makeSnapshot(meta,last);
  const accepted=await plugin.publishSnapshot({snapshot});
  if(accepted.acceptedRevision!==snapshot.revision)throw Error('Native projectie niet bevestigd');
  lastPublished=Date.now();lastGeneration=meta.generation;error='';
  last=await plugin.getNotificationState();emit();
 }catch(e){error=e.message||'Native synchronisatie niet beschikbaar';emit();}
 finally{busy=false;if(dirty&&!document.hidden&&!locked())schedule();}
}
async function route(){
 if(locked()||document.hidden||document.querySelector('dialog[open],#lifeDialog[open]'))return;
 const r=await plugin.peekRoute();if(!r?.route)return;
 const name=r.route;
 if(document.body.classList.contains('memento-start-open')){if(window.MementoStart?.isLocked?.())return;window.MementoStart?.leave?.();}
 if(name==='notifications'||name==='snooze'){window.MementoNotificationCenter?.open(name==='snooze'?r.key:null);}
 else if(['newtask','newproduct','newnote'].includes(name)){if(!window.MementoNativeLifeBridge?.openInput(name.slice(3)))return;}
 else if(name==='newexpense'){if(!window.MementoNativeFinanceBridge?.openExpense())return;}
 else if(name==='finance'){
  if(window.MementoNavigation?.setArea('finance')!==true)return;window.MementoFinanceBridgeV9?.changeView('dashboard');
 }else if(['today','tasks','agenda','checklists','quality','backup','updates'].includes(name)){
  if(window.MementoNavigation?.setArea('life')!==true)return;
  if(name==='tasks'&&r.target&&window.MementoGlobalSearchLifeOpen?.('tasks',r.target)){}
  else if(name==='agenda'&&r.target&&window.MementoNativeLifeBridge?.openAppointment?.(r.target)){}
  else if(window.MementoNavigation?.setView(name==='updates'?'backup':name)!==true)return;
  if(name==='updates')requestAnimationFrame(()=>document.querySelector('[data-memento-update] button')?.focus());
 }else{await plugin.acknowledgeRoute();return;}
 if(r.key&&!r.key.startsWith('test:')&&name!=='snooze')await plugin.markRead({key:r.key}).catch(()=>{});
 await plugin.acknowledgeRoute();
}
window.MementoAndroidIntegration={plugin,schedule,refresh,state:()=>({state:last,error,lastPublished}),locked};
window.addEventListener('memento-storage-committed',()=>{
 try{const meta=JSON.parse(localStorage.getItem('memento_android_action_state_v1')||'null');if(meta?.generation&&lastGeneration!==meta.generation)plugin.invalidateProjection({generation:meta.generation}).catch(()=>{});}catch{}
 schedule();
});
for(const name of ['memento-native-foreground','memento-native-integration','memento-pin-status','memento-backup-exported'])window.addEventListener(name,schedule);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
let previousLock=document.body.classList.contains('pin-locked');new MutationObserver(()=>{const next=document.body.classList.contains('pin-locked');if(previousLock!==next){previousLock=next;if(!next)schedule();}}).observe(document.body,{attributes:true,attributeFilter:['class']});
guard.ready.then(ok=>{if(ok)schedule()});
})();