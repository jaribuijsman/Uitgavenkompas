/* Pure reminder planner. No storage, Android APIs or side effects.
 * Concrete occurrences and explicit wake intervals come from Memento's domain layer.
 * All timestamps are epoch milliseconds. Workday IDs remain stable across midnight.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoReminderPlanner=api;})(globalThis,()=>{
'use strict';
const MIN=60000, DAY=86400000;
const dayRE=/^\d{4}-\d{2}-\d{2}$/, timeRE=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
function validDay(d){return typeof d==='string'&&dayRE.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
function shiftDay(day,n){if(!validDay(day))throw Error('Ongeldige roosterdag');return new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);}
function resolveWallTime(day,time,zone){
 if(!validDay(day)||!timeRE.test(time)||typeof zone!=='string')throw Error('Ongeldige lokale tijd');
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const wall=at=>{const p=Object.fromEntries(formatter.formatToParts(at).map(x=>[x.type,x.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);};
 const target=Date.parse(day+'T'+time+':00Z'), offsets=new Set();
 for(const delta of [-DAY,0,DAY]){const sample=target+delta;offsets.add(wall(sample)-sample);}
 const exact=[...offsets].map(o=>target-o).filter(t=>wall(t)===target).sort((a,b)=>a-b);
 if(exact.length)return exact[0];
 // DST spring gap: first real wall-clock minute at or after requested time.
 const guesses=[...offsets].map(o=>target-o);
 let best=null,bestWall=Infinity;
 for(let t=Math.min(...guesses)-3*60*MIN;t<=Math.max(...guesses)+3*60*MIN;t+=MIN){
  const w=wall(t);if(w>=target&&w<bestWall){best=t;bestWall=w;}
 }
 if(best===null)throw Error('Lokale tijd niet beschikbaar');return best;
}
function buildWakeWindows({days=[],profiles={},overrides={},zone}){
 const result=[],seen=new Set();
 for(const d of days){
  if(!validDay(d.day)||seen.has(d.day))throw Error('Ongeldige of dubbele roosterdag');seen.add(d.day);
  const p=overrides[d.day]??profiles[d.shift];if(!p)continue;
  if(!timeRE.test(p.wake)||!timeRE.test(p.sleep))throw Error('Ongeldig slaapvenster');
  const wakeOffset=p.wakeOffset??0,sleepOffset=p.sleepOffset??(p.sleep<=p.wake?1:0);
  if(![-1,0,1].includes(wakeOffset)||![-1,0,1,2].includes(sleepOffset))throw Error('Ongeldige dagverschuiving');
  const wakeAt=resolveWallTime(shiftDay(d.day,wakeOffset),p.wake,zone),sleepAt=resolveWallTime(shiftDay(d.day,sleepOffset),p.sleep,zone);
  if(sleepAt<=wakeAt||sleepAt-wakeAt>26*60*MIN)throw Error('Ongeldig wakker-venster');
  result.push({day:d.day,shift:d.shift,wakeAt,sleepAt});
 }
 return result.sort((a,b)=>a.wakeAt-b.wakeAt);
}
const component=v=>{if(typeof v!=='string'||!v||v.length>300)throw Error('Ongeldige herinneringsidentiteit');return encodeURIComponent(v);};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function plan(input){
 const {now,validUntil,windows=[],tasks=[],appointments=[],routines=[],checkins=[],delivered=[],snoozes={},preferences={},backup}=input;
 if(!finite(now)||!finite(validUntil)||validUntil<=now)return [];
 const end=Math.min(validUntil,now+30*DAY), ws=[...windows].sort((a,b)=>a.wakeAt-b.wakeAt), seenDays=new Set();
 for(const w of ws){if(!validDay(w.day)||seenDays.has(w.day)||!finite(w.wakeAt)||!finite(w.sleepAt)||w.sleepAt<=w.wakeAt||w.sleepAt-w.wakeAt>26*60*MIN)throw Error('Ongeldig wakker-venster');seenDays.add(w.day);}
 const output=new Map(), already=new Set(delivered), checked=new Set(checkins);
 const enabled=c=>preferences[c]?.enabled!==false;
 const nextAwake=(at,offset=0)=>{for(const w of ws){const candidate=Math.max(at,w.wakeAt+offset);if(candidate<w.sleepAt)return {at:candidate,day:w.day};}return null;};
 function add(item,latest=Infinity,allowLate=false){
  if(!enabled(item.category))return;
  const snooze=snoozes[item.key], hasSnooze=finite(snooze)&&snooze>item.at;
  if(already.has(item.key)&&!hasSnooze)return;
  let at=hasSnooze?snooze:item.at;
  if(at<now){if(!allowLate||hasSnooze)return;at=now;}
  if(at>=latest||at>end||!finite(at))return;
  if(!output.has(item.key))output.set(item.key,{...item,at,snoozed:hasSnooze,...(finite(latest)?{expiresAt:latest}:{})});
 }
 for(const w of ws){
  const wake=w.wakeAt+15*MIN,check=w.sleepAt-120*MIN;
  if(wake<w.sleepAt)add({key:'daily:'+w.day,category:'daily',day:w.day,at:wake,title:'Jouw dagoverzicht'},w.sleepAt);
  if(!checked.has(w.day)&&check>=w.wakeAt)add({key:'checkin:'+w.day,category:'checkin',day:w.day,at:check,title:'Dagelijkse check-in'},w.sleepAt);
 }
 const missed=[];
 for(const t of tasks){
  if(t.done||t.deleted||t.archived||t.pending||!finite(t.at))continue;
  const key='task:'+component(t.id)+':'+component(t.occurrence);
  if(t.at<now&&!(finite(snoozes[key])&&snoozes[key]>=now)){
   if(!already.has(key))missed.push(key);continue;
  }
  const at=t.respectSleep?nextAwake(t.at)?.at:t.at;
  if(finite(at))add({key,category:'tasks',targetId:t.id,occurrence:t.occurrence,title:String(t.title||'Geplande taak').slice(0,180),at});
 }
 if(missed.length&&enabled('tasks')){
  const w=nextAwake(now,15*MIN);
  if(w)add({key:'missed:'+w.day,category:'missed',day:w.day,at:w.at,title:'Openstaande geplande taken',count:new Set(missed).size},Infinity,true);
 }
 for(const a of appointments){
  if(a.done||a.deleted||a.allDay||!finite(a.at)||a.at<=now)continue;
  const offset=preferences.appointments?.leadMinutes??30;
  if(!Number.isInteger(offset)||offset<0||offset>7*1440)throw Error('Ongeldige afspraakherinnering');
  add({key:'appointment:'+component(a.id)+':'+component(a.occurrence),category:'appointments',targetId:a.id,occurrence:a.occurrence,title:String(a.title||'Afspraak').slice(0,180),at:a.at-offset*MIN},a.at+1,true);
 }
 for(const r of routines){
  if(r.done||r.deleted||r.pending||!['wake','sleep'].includes(r.moment))continue;
  const w=ws.find(w=>w.day===r.day);if(!w)continue;
  const at=r.moment==='wake'?w.wakeAt+15*MIN:Math.max(w.wakeAt,w.sleepAt-30*MIN);
  add({key:'routine:'+component(r.id)+':'+w.day,category:'routines',targetId:r.id,day:w.day,title:String(r.title||'Zelfzorg').slice(0,180),at},w.sleepAt);
 }
 if(backup){
  const reference=finite(backup.lastExportAt)?backup.lastExportAt:backup.enabledAt;
  if(finite(reference)&&reference<=now){
   const due=reference+7*DAY,w=nextAwake(Math.max(now,due),15*MIN);
   if(w)add({key:'backup:'+reference,category:'backup',at:w.at,title:'Tijd voor een back-up'},Infinity,true);
  }
 }
 return [...output.values()].sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));
}
return Object.freeze({plan,resolveWallTime,buildWakeWindows});
});
