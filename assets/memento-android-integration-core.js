/* Versioned, minimal native display projection and command policy.
 * This module does not mutate app records or directly write native storage.
 * Receipts MUST be committed atomically with the domain mutation by the caller.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoAndroidIntegrationCore=api;})(globalThis,()=>{
'use strict';
const DAY=86400000, RETENTION=7*DAY, MAX=256, bounded=(v,max=180)=>String(v??'').slice(0,max);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const token=v=>typeof v==='string'&&v.length>0&&v.length<=512;
const isDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
function taskOccurrence(t){
 // Existing timer-aware tasks have a real occurrence ID. Legacy tasks also
 // bind to their date, slot, prior completion and history length.
 return 'task:'+JSON.stringify([token(t.timing?.occurrenceId)?t.timing.occurrenceId:'',t.date||'',t.daySlot?.date||'',t.daySlot?.time||'',t.lastDone||'',t.history?.length||0]);
}
function routineOccurrence(c,day){
 return 'routine:'+JSON.stringify([day,c.runHistory?.filter(r=>r.day===day).length||0,c.nativeResetRevision||'']);
}
function uniqueRows(list,label,map){
 if(!Array.isArray(list))throw Error('Ongeldige '+label);
 const ids=new Set(),out=[];
 for(const item of list){if(!item||!token(item.id)||ids.has(item.id))throw Error('Ongeldige of dubbele '+label+'-identiteit');ids.add(item.id);const r=map(item);if(r)out.push(r);}
 return out;
}
function project({now,validUntil,generation,revision,day,zone,life,appointments=[],checklistDay,checkin,checkinScales,finance,windows=[]}){
 if(!finite(now)||!finite(validUntil)||validUntil<=now||validUntil-now>30*DAY||!token(generation)||!token(revision)||!isDay(day)||!token(zone)||!life||!Array.isArray(life.tasks))throw Error('Ongeldige native projectie');
 const tasks=uniqueRows(life.tasks,'taak',t=>{
  if(t.deletedAt||t.archived)return null;
  const occurrence=taskOccurrence(t);if(!token(occurrence))throw Error('Ongeldig taakvoorkomen');
  return {id:t.id,title:bounded(t.title),occurrence,date:isDay(t.date)?t.date:null,displayDay:isDay(t.nativeDisplayDay)?t.nativeDisplayDay:null,slotDate:isDay(t.daySlot?.date)?t.daySlot.date:null,time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t.daySlot?.time||'')?t.daySlot.time:null,priority:t.priority===true,done:t.done===true,actionable:!t.timing?.session&&!t.done};
 });
 const routines=uniqueRows(life.checklists||[],'routine',c=>{
  if(c.deletedAt)return null;
  const d=checklistDay?.(c);if(!isDay(d))return null;
  const done=new Set(c.days?.[d]||[]);
  const steps=uniqueRows(c.steps,'stap',s=>({id:s.id,title:bounded(s.text),done:done.has(s.id)}));
  return {id:c.id,title:bounded(c.title),day:d,occurrence:routineOccurrence(c,d),moment:bounded(c.moment,20),repeat:bounded(c.repeat,20),steps};
 });
 const eventIds=new Set(),events=[];
 for(const a of appointments){
  if(!a||!token(a.id)||!token(a.occurrence)||!finite(a.at))continue;
  const key=JSON.stringify([a.id,a.occurrence]);if(eventIds.has(key))continue;eventIds.add(key);
  if(!a.deleted)events.push({id:a.id,occurrence:a.occurrence,title:bounded(a.title),at:a.at,allDay:a.allDay===true,done:a.done===true,...(finite(a.endAt)?{endAt:a.endAt}:{}),location:bounded(a.location,250),...(Array.isArray(a.leadMinutesList)?{leadMinutesList:a.leadMinutesList}:{}),...(typeof a.url==='string'&&/^https:\/\//.test(a.url)?{url:bounded(a.url,1000)}:{})});
 }
 const scores={},scales={};
 for(const k of ['energy','sleepQuality','pain','mood','vitality','lifeLust','stress']){
  const value=checkin?.[k],scale=checkinScales?.[k];
  if(scale==='ritual-ordinal-5'||scale==='legacy-5'){
   if(Number.isInteger(value)&&value>=1&&value<=5){scores[k]=value;scales[k]=scale;}
  }else if(finite(value)&&value>=0&&value<=10){scores[k]=value;if(scale==='intensity-10'||scale==='legacy-10')scales[k]=scale;}
 }
 const budget=finite(finance?.remaining)?{remaining:finance.remaining,scope:bounded(finance.scope,40),nextSalary:isDay(finance.nextSalary)?finance.nextSalary:null,...(finite(finance.total)?{total:finance.total}:{}),...(finite(finance.spent)?{spent:finance.spent}:{})}:null;
 const awake=windows.map(w=>{if(!isDay(w.day)||!finite(w.wakeAt)||!finite(w.sleepAt)||w.sleepAt<=w.wakeAt)throw Error('Ongeldig wakker-venster');return {day:w.day,shift:bounded(w.shift,10),wakeAt:w.wakeAt,sleepAt:w.sleepAt}});
 return {version:1,generation,revision,generatedAt:now,validUntil,day,zone,tasks,routines,appointments:events,checkin:Object.keys(scores).length?scores:null,...(Object.keys(scales).length?{checkinScales:scales}:{}),finance:budget,windows:awake};
}
const signature=a=>JSON.stringify([a.generation,a.kind,a.target,a.occurrence,a.step??null,a.day??null]);
function validAction(a){return !!a&&token(a.id)&&token(a.generation)&&token(a.target)&&token(a.occurrence)&&finite(a.createdAt)&&['taskDone','stepDone'].includes(a.kind)&&(a.kind!=='stepDone'||token(a.step)&&isDay(a.day));}
function assessAction({action:a,life,meta,now,locked=false,writable=true,checklistDay}){
 if(!validAction(a)||!finite(now)||!meta||!Array.isArray(meta.receipts))return {status:'rejected',reason:'invalid'};
 if(locked||!writable)return {status:'deferred',reason:'locked'};
 if(a.generation!==meta.generation||a.createdAt>now+5*60000||a.createdAt<now-RETENTION)return {status:'rejected',reason:'stale'};
 const previous=meta.receipts.find(r=>r.id===a.id);
 if(previous)return previous.signature===signature(a)?{status:'acknowledge',result:previous.status}:{status:'rejected',reason:'identity'};
 if(a.kind==='taskDone'){
  const t=life?.tasks?.find(t=>t.id===a.target);
  if(!t||t.deletedAt||t.archived||t.timing?.session||taskOccurrence(t)!==a.occurrence)return {status:'rejected',reason:'occurrence'};
  return {status:t.done?'alreadyDone':'apply'};
 }
 const c=life?.checklists?.find(c=>c.id===a.target&&!c.deletedAt);
 if(!c||!c.steps?.some(s=>s.id===a.step)||checklistDay?.(c)!==a.day||routineOccurrence(c,a.day)!==a.occurrence)return {status:'rejected',reason:'occurrence'};
 return {status:c.days?.[a.day]?.includes(a.step)?'alreadyDone':'apply'};
}
function withReceipt(meta,a,status,now){
 if(!validAction(a)||!finite(now)||a.generation!==meta?.generation||!['applied','alreadyDone','rejected'].includes(status)||!Array.isArray(meta.receipts))throw Error('Ongeldig ontvangstbewijs');
 const retained=meta.receipts.filter(r=>finite(r.at)&&r.at>=now-RETENTION);
 const prior=retained.find(r=>r.id===a.id);
 if(prior){if(prior.signature!==signature(a)||prior.status!==status)throw Error('Conflicterend ontvangstbewijs');return {...meta,receipts:retained};}
 if(retained.length>=MAX)throw Error('Actiewachtrij vol; synchroniseer eerst');
 return {...meta,receipts:[...retained,{id:a.id,signature:signature(a),status,at:now}]};
}
return Object.freeze({project,taskOccurrence,routineOccurrence,assessAction,withReceipt});
});
