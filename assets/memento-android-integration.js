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
 const C=window.MementoKnowledgeCore,j=C?.findJournal?.(life,date)?.journal;
 if(!j)return {};
 // The native 0–10 widget contract receives only compatible numeric series.
 // Ordinal scores and free text remain available in the private app.
 return Object.fromEntries(['energy','mood','vitality','stress','curiosity','calm','sleepQuality','pain'].map(k=>[k,C.ritualComparable(j,k)]).filter(([,v])=>Number.isFinite(v)));
}
const checkinKeys=['energy','sleepQuality','pain','mood','vitality','stress'];
function widgetMetrics(life,date){
 const C=window.MementoKnowledgeCore,j=C?.findJournal?.(life,date)?.journal;
 if(!j)return {values:{},scales:{}};
 const values={},scales={};
 for(const key of checkinKeys){const r=C.ritualMetric(j,key);if(Number.isInteger(r.value)){values[key]=r.value;scales[key]=r.scale;}}
 return {values,scales};
}
function completedCheckin(life,date){
 const C=window.MementoKnowledgeCore,j=C?.findJournal?.(life,date)?.journal;
 return Object.keys(score(life,date)).length>0||Object.values(j?.ritual?.metrics||{}).some(r=>r.value!==undefined||r.note);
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
   let endAt=null;
   try{endAt=local?(e.endTime?planner.resolveWallTime(d,e.endTime,zone):at+30*MIN):Date.parse(e.end?.dateTime)}catch{}
   appointments.push({id:entry.source+':'+e.id,occurrence:d,title:local?e.title:e.summary||'Afspraak',at,endAt,allDay,done:entry.done,location:e.location||'',url:!local?e.htmlLink:'',leadMinutesList:e.nativeReminderMinutes});
  }
 }
 const recent=Array.from({length:7},(_,i)=>dayAdd(day,-i)).find(d=>Object.keys(widgetMetrics(source.life,d).values).length);
 const widget=recent?widgetMetrics(source.life,recent):{values:{},scales:{}};
 const checkin=recent?widget.values:null;
 const checkins=days.filter(d=>completedCheckin(source.life,d));
 const validUntil=now+Math.min(30*DAY,7*DAY);
 const projection=core.project({now,validUntil,generation:meta.generation,revision:crypto.randomUUID(),day,zone,life:{...source.life,tasks},appointments,checklistDay:source.checklistDay,checkin,checkinScales:widget.scales,finance:window.MementoNativeFinanceBridge?.budget?.(),windows});
 const taskReminders=projection.tasks.map(t=>{
  let at=null;try{if(t.slotDate&&t.time)at=planner.resolveWallTime(t.slotDate,t.time,zone)}catch{}
  return {...t,at,pending:!t.actionable&&!t.done};
 });
 const routines=[];
 for(const w of windows)for(const c of source.life.checklists||[]){
  if(c.deletedAt||!['wake','sleep'].includes(c.moment)||c.repeat==='manual'||c.repeat==='free'&&w.shift!=='V')continue;
  const at=c.moment==='wake'?w.wakeAt+15*MIN:w.sleepAt-30*MIN;
  if(at>validUntil||w.sleepAt<now||!c.steps.length)continue;
  // Match the existing canonical checklist day (local noon boundary), including night shifts.
  const dayDate=new Date(at);if(dayDate.getHours()<12)dayDate.setDate(dayDate.getDate()-1);
  const cycleDay=dayDate.getFullYear()+'-'+String(dayDate.getMonth()+1).padStart(2,'0')+'-'+String(dayDate.getDate()).padStart(2,'0');
  const done=new Set(c.days?.[cycleDay]||[]);
  routines.push({id:c.id,day:w.day,cycleDay,title:c.title,moment:c.moment,occurrence:core.routineOccurrence(c,cycleDay),steps:c.steps.map(s=>({id:s.id,title:String(s.text).slice(0,180),done:done.has(s.id)})),done:c.steps.every(s=>done.has(s.id))});
 }
 let lastExportAt=NaN;try{const verified=JSON.parse(localStorage.getItem('memento_last_verified_backup_v1')||'null');if(verified&&typeof verified.local==='boolean')lastExportAt=Date.parse(verified.at);}catch{}
 const backup={lastExportAt,enabledAt:prefs.enabledAt};
 const categories=prefs.categories||{},policies={...categories,appointments:{...categories.appointments,leadMinutesList:categories.appointments?.leadMinutesList??(categories.appointments?.leadMinutes!==undefined&&categories.appointments.leadMinutes!==30?[categories.appointments.leadMinutes]:[1440,30,5])},backup:{...categories.backup,progressive:true},routines:{repeatOnce:true,...categories.routines},checkin:{weekly:true,...categories.checkin},mindfulness:{enabled:categories.mindfulness?.enabled!==false,...categories.mindfulness}};
 const busyPeriods=[];
 for(const w of windows)for(const period of policies.mindfulness.busyByShift?.[w.shift]||[]){try{let startAt=planner.resolveWallTime(w.day,period.start,zone),endAt=planner.resolveWallTime(w.day,period.end,zone);if(endAt<=startAt)endAt=planner.resolveWallTime(dayAdd(w.day,1),period.end,zone);if(startAt<w.wakeAt&&endAt<w.wakeAt&&w.sleepAt>planner.resolveWallTime(dayAdd(w.day,1),'00:00',zone)){startAt=planner.resolveWallTime(dayAdd(w.day,1),period.start,zone);endAt=planner.resolveWallTime(dayAdd(w.day,period.end<=period.start?2:1),period.end,zone);}busyPeriods.push({startAt,endAt});}catch{}}
 const reminders=prefs.enabled?planner.plan({now,validUntil,windows,tasks:taskReminders,appointments:projection.appointments,routines,checkins,delivered:settings.delivered||[],snoozes:settings.snoozes||{},preferences:policies,backup,busyPeriods}).map(r=>{
  const clock=t=>new Date(t).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
  if(r.category==='appointments')return {...r,summary:clock(r.eventAt)+' · '+(r.leadMinutes===1440?'Morgen':r.leadMinutes===0?'Nu':r.leadMinutes+' min vooraf')+(r.location?' · '+r.location:'')};
  if(r.category==='routines'){const routine=routines.find(x=>x.id===r.targetId&&x.day===r.day);return {...r,cycleDay:routine?.cycleDay,summary:routine?routine.steps.filter(s=>s.done).length+' van '+routine.steps.length+' afgerond':'Een moment voor zelfzorg'};}
  if(r.category==='tasks')return {...r,summary:(r.important?'Belangrijke taak · ':'Tijd voor je taak · ')+clock(r.taskAt)};
  if(r.category==='checkin'&&r.weekly){const recentDays=Array.from({length:7},(_,i)=>score(source.life,dayAdd(r.day,-i))),priorDays=Array.from({length:7},(_,i)=>score(source.life,dayAdd(r.day,-7-i))),mean=(ds,k)=>{const a=ds.map(v=>v[k]).filter(v=>typeof v==='number'&&v>=0&&v<=10);return a.length>=3?a.reduce((s,n)=>s+n,0)/a.length:null};const a=mean(recentDays,'energy'),b=mean(priorDays,'energy');return {...r,summary:a===null?'Bekijk je week en voeg een check-in toe.':'Gem. energie '+a.toFixed(1)+'/10'+(b===null?'':a>b?' · Hoger dan vorige week':a<b?' · Lager dan vorige week':' · Gelijk aan vorige week')};}
  if(r.category!=='daily')return r;
  const tasks=projection.tasks.filter(t=>(t.displayDay||t.slotDate||t.date)===r.day),n=tasks.filter(t=>!t.done).length,a=projection.appointments.filter(t=>!t.done&&t.occurrence===r.day),c=routines.filter(t=>!t.done&&t.day===r.day).length;
  const shift=roster.find(d=>d.day===r.day)?.shift||'?',shiftLabel=({O:'Ochtenddienst',M:'Middagdienst',N:'Nachtdienst',V:'Vrije dag'})[shift]||'';
  const quotes=['Kleine stappen brengen je verder.','Maak ruimte voor wat vandaag telt.','Rust is ook vooruitgang.','Je hoeft niet alles tegelijk te doen.','Aandacht is een cadeau aan jezelf.','Begin waar je bent.','Een nieuwe dag, een nieuwe kans om te kiezen.'];
  const important=tasks.filter(t=>t.priority&&!t.done).slice(0,2).map(t=>t.title),next=a.filter(e=>!e.allDay).sort((a,b)=>a.at-b.at)[0];
  return {...r,summary:r.evening?(tasks.length-n)+'/'+tasks.length+' taken afgerond · '+c+' routines open · '+(checkins.includes(r.day)?'Check-in ingevuld':'Check-in nog open'):[shiftLabel,n+' taken · '+a.length+' afspraken · '+c+' routines',important.length?'Belangrijk: '+important.join(', '):'',next?'Eerstvolgende: '+clock(next.at)+' '+next.title:'',quotes[new Date(r.day+'T12:00:00Z').getUTCDay()]].filter(Boolean).join('\n')};
 }):[];
 const scopes={};for(const scope of ['all','personalBundle','joint']){const f=window.MementoNativeFinanceBridge?.budget?.(scope);if(f&&Number.isFinite(f.spent))scopes[scope]={remaining:f.remaining,total:f.total,spent:f.spent,scope:f.scope,nextSalary:f.nextSalary};}
 return {...projection,financeScopes:scopes,reminders,checkins,busyPeriods,notificationRoutines:routines,duty:roster.find(d=>d.day===day)?.shift||'?',energyTrend:Array.from({length:7},(_,i)=>{const entry=widgetMetrics(source.life,dayAdd(day,i-6));return entry.scales.energy===widget.scales.energy?entry.values.energy??null:null;}),energyTrendScale:widget.scales.energy||'legacy-10'};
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
  await window.MementoMindfulness?.sync?.();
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
 else if(['newtask','newproduct','newnote','newappointment'].includes(name)){if(!window.MementoNativeLifeBridge?.openInput(name.slice(3)))return;}
 else if(name==='newexpense'){if(!window.MementoNativeFinanceBridge?.openExpense())return;}
 else if(name==='finance'){
  if(window.MementoNavigation?.setArea('finance')!==true)return;window.MementoFinanceBridgeV9?.changeView('dashboard');
 }else if(name==='mindfulness'||name==='quickcheckin'){
  if(window.MementoNavigation?.setArea('life')!==true||window.MementoNavigation?.setView('quality')!==true)return;
  if(name==='mindfulness'){if(!window.MementoMindfulness?.open?.())return;}else if(!window.MementoQuality?.openCheckin?.())return;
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