
(()=>{
'use strict';
const storageGuard=window.MementoStorageGuard;
const groceryImport=window.MementoGroceryImport;
const oneOff=g=>groceryImport?.isOneOff(g)===true;
const presentation=window.MementoLifePresentation;
if(!presentation)throw Error('Taakpresentatie ontbreekt. Vernieuw Memento.');
const KEY='compass_life_preview_v1',RECOVERY=KEY+'_vorige',FINANCE_KEY='uitgavenkompas_v1';
const seed=JSON.parse(document.getElementById('compassLifeSeed').textContent);
const clone=x=>JSON.parse(JSON.stringify(x));
const root=document.getElementById('lifeApp'),content=document.getElementById('lifeContent'),dialog=document.getElementById('lifeDialog');
const $=id=>document.getElementById(id);
let daglijnPicker=null,daglijnInlinePicker=null;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const parseDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const validDate=s=>!s||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&formatISO(parseDate(s))===s);
const formatISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const calendarDays=(from,to)=>{const [fy,fm,fd]=from.split('-').map(Number),[ty,tm,td]=to.split('-').map(Number);return Math.round((Date.UTC(ty,tm-1,td)-Date.UTC(fy,fm-1,fd))/86400000)};
const lateLabel=t=>{const n=t.date&&!t.done&&!t.archived&&!t.deletedAt?calendarDays(t.date,today()):0;return n>0?n+' '+(n===1?'dag':'dagen')+' te laat':''};
const fmt=s=>s?new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',year:'numeric'}).format(parseDate(s)):'Nog niet ingesteld';
const uid=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():'life-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const safeLink=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const repeats={none:'Niet herhalen',daily:'Dagelijks',weekly:'Wekelijks',monthly:'Maandelijks',quarterly:'Iedere 3 maanden',yearly:'Jaarlijks',custom:'Zelf aantal dagen kiezen'};
const categories=['Huishouden','Huis & klussen','Administratie','Persoonlijk','Samen','Gezondheid','Werk'];
const rooms=['Keuken','Badkamer & toilet','Slaapkamer','Wasruimte','Hele huis'];
const views=[['today','☀','Mijn dag'],['tasks','☑','Taken'],['checklists','✓','Checklisten'],['groceries','🛒','Boodschappen'],['wishes','✦','Slim Kopen'],['notes','▤','Kennis'],['agenda','◷','Agenda'],['fitness','↗','Fitness'],['quality','✦','Levenskwaliteit'],['backup','⚙','Back-up & instellingen']];
let daySlide=0,daySearchOpen=false,daySortOpen=false,dayDetailId='';
const viewContexts={};
const taskFilterSnapshot=()=>({search,taskScope,categoryFilter,roomFilter,repeatFilter,taskSort,taskTab});
function restoreTaskFilter(f){search=String(f.search||'');taskScope=['all','household','recurring','oneoff'].includes(f.taskScope)?f.taskScope:'all';categoryFilter=['all',...categories].includes(f.categoryFilter)?f.categoryFilter:'all';roomFilter=['all',...rooms].includes(f.roomFilter)?f.roomFilter:'all';repeatFilter=['all',...Object.keys(repeats)].includes(f.repeatFilter)?f.repeatFilter:'all';taskSort=['priority','date','title','manual'].includes(f.taskSort)?f.taskSort:'priority';taskTab=['open','done','archived','saved','trash'].includes(f.taskTab)?f.taskTab:'open';}

let kompasOpenId='',kompasScroll=0,kompasSort='manual',kompasSearchOpen=false,kompasFilterOpen=false,kompasReorderOpen=false,kompasSections=new Set(['gegevens']),kompasResearchContext=null;
let stockFilter='all';
let groceryList='groceries',groceryDraft='',groceryGrouped=false,groceryBoughtOpen=false,groceryMode='compact',grocerySortOpen=false,groceryCategoryChoice='';
const tripSelected=new Set(),tripUnselected=new Set();let tripStore='',tripScroll=0;
let recipeImportDraft=null;
const expandedTaskCategories=new Set();
let blocked=false,state,view='today',area='life',taskTab='open',groceryTab='list',noteTab='active',noteOpenId='',noteCategoryFilter='all',templateTab='active',wishTab='active',wishFilter='all',taskSort='manual',search='',taskScope='all',roomFilter='all',repeatFilter='all',categoryFilter='all',undo=null,messageTimer=null,previousFocus=null,modal=null;
function repeatLabel(t){return t.repeat==='custom'?'Iedere '+t.repeatDays+' '+(t.repeatDays===1?'dag':'dagen'):(repeats[t.repeat]||'Niet herhalen')}
function templateOf(t){return {...reusablePlanning(t),id:uid(),title:t.title,kind:t.kind,category:t.category,room:t.room||'Hele huis',repeat:t.repeat,repeatDays:t.repeatDays||4,priority:Boolean(t.priority),notes:t.notes||'',steps:(t.steps||[]).map(s=>({text:s.text,done:false})),sourceUrl:t.sourceUrl||'',sourceTaskId:t.id||'',deletedAt:''}}
function storeTemplate(t){const copy=templateOf(t),existing=state.templates.find(x=>!x.deletedAt&&x.sourceTaskId&&x.sourceTaskId===t.id);if(existing){copy.id=existing.id;state.templates[state.templates.indexOf(existing)]=copy}else state.templates.push(copy)}
// Optional task metadata stays in the existing Life document and guarded writes.
function validateTaskPlanning(t,template=false){
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const identifier=x=>typeof x==='string'&&x.length>0&&x.length<=200;
 const seconds=x=>Number.isFinite(x)&&x>=0&&x<=86400;
 if(t.planning!==undefined){const p=t.planning;if(!object(p)||p.schemaVersion!==1||(p.estimateMinutes!=null&&(!Number.isInteger(p.estimateMinutes)||p.estimateMinutes<1||p.estimateMinutes>1440)))throw Error('Ongeldige geschatte taakduur.');}
 if(t.timing===undefined)return;
 const v=t.timing;if(template||!object(v)||v.schemaVersion!==1||!identifier(v.occurrenceId)||!Array.isArray(v.measurements))throw Error('Ongeldige taakmetingen.');
 const ids=new Set();
 for(const m of v.measurements){if(!object(m)||!identifier(m.id)||ids.has(m.id)||m.taskId!==t.id||!identifier(m.occurrenceId)||m.source!=='timer'||!seconds(m.activeSeconds)||typeof m.confirmedAt!=='string'||!Number.isFinite(Date.parse(m.confirmedAt))||m.needsReview!==false)throw Error('Ongeldige bevestigde tijdmeting.');ids.add(m.id);}
 if(v.session!=null){const s=v.session;if(!object(s)||!identifier(s.id)||ids.has(s.id)||s.occurrenceId!==v.occurrenceId||!['running','paused','needsReview','stopped'].includes(s.status)||!seconds(s.activeSeconds))throw Error('Ongeldige lopende tijdmeting.');}
}
function reusablePlanning(t){return t.planning?{planning:clone(t.planning)}:{}}
let taskClock=null,taskClockTick=null;
function watchTaskClock(){
 clearTimeout(taskClockTick);if(!taskClock)return;
 taskClockTick=setTimeout(()=>{const c=taskClock;if(!c)return;const elapsed=(performance.now()-c.started)/1000,wall=(Date.now()-c.wall)/1000;
  if(elapsed<0||elapsed>5||Math.abs(wall-elapsed)>2){timerCheckpoint('needsReview');return}
  c.base=Math.min(86400,c.base+elapsed);c.started=performance.now();c.wall=Date.now();
  const label=$('lifeTaskTimer')?.querySelector('[data-dl-elapsed]');if(label)label.textContent=presentation.timerElapsed(c.base);
  watchTaskClock();
 },1000);
}
function timerTask(){return state.tasks.find(t=>t.timing?.session)}
function timerCommit(fn){const before=clone(state);try{fn();for(const t of state.tasks)validateTaskPlanning(t);if(!save()){state=before;return false}undo=null;return true}catch(e){state=before;status(e.message,false,true);return false}}
function timerCheckpoint(nextStatus){
 const t=timerTask();if(!t)return true;
 const s=t.timing.session,c=taskClock;
 let active=s.activeSeconds,review=false;
 if(s.status==='running'){
  if(c?.id===s.id){active=c.base;const elapsed=(performance.now()-c.started)/1000,wall=(Date.now()-c.wall)/1000;review=elapsed<0||elapsed>5||Math.abs(wall-elapsed)>2;if(!review)active=Math.min(86400,c.base+elapsed);}
  else review=true;
 }
 const ok=timerCommit(()=>{s.activeSeconds=active;s.status=review?'needsReview':nextStatus});
 // Never resume a clock after a failed lifecycle write. The stored running
 // checkpoint remains recoverable, and requires review on the next interaction.
 taskClock=null;
 if(ok)paintTaskTimer();return ok;
}

function paintTaskTimer(){
 const host=$('lifeTaskTimer');if(!host||modal?.mode!=='task')return;
 const t=state.tasks.find(t=>t.id===modal.id);if(t)host.innerHTML=presentation.timerControls(t,taskClock?.id);
}
function taskTimerAction(action){
 if(modal?.mode!=='task')return;
 const t=state.tasks.find(t=>t.id===modal.id&&!t.deletedAt&&!t.archived&&!t.done);
 if(!t){status('Open een actieve, opgeslagen taak om tijd te meten.',false,true);return}
 const s=t.timing?.session;
 if(action==='start'){
  if(timerTask()){status('Er is al een meting. Open die taak en bevestig of verwerp de meting.',false,true);return}
  if(timerCommit(()=>{t.timing||={schemaVersion:1,occurrenceId:uid(),measurements:[]};t.timing.session={id:uid(),occurrenceId:t.timing.occurrenceId,status:'running',activeSeconds:0}}))taskClock={id:t.timing.session.id,base:0,started:performance.now(),wall:Date.now()};
 }else if(!s)return;
 else if(action==='pause'||action==='stop'){timerCheckpoint(action==='pause'?'paused':'stopped');return}
 else if(action==='resume'){
  if(s.status!=='paused')return;
  if(timerCommit(()=>{s.status='running'}))taskClock={id:s.id,base:s.activeSeconds,started:performance.now(),wall:Date.now()};
 }else if(action==='discard'){
  if(timerCommit(()=>{delete t.timing.session}))taskClock=null;
 }else if(action==='confirm'){
  if(s.status==='running'&&taskClock)return;
  const minutes=Number($('lifeMeasuredMinutes')?.value);
  if(!$('lifeMeasuredMinutes')?.value||!Number.isFinite(minutes)||minutes<0||minutes>1440){status('Controleer de actieve minuten (0–1440).',false,true);return}
  const useEstimate=$('lifeUseMeasuredEstimate').checked;
  if(timerCommit(()=>{t.timing.measurements.push({id:s.id,taskId:t.id,occurrenceId:s.occurrenceId,source:'timer',activeSeconds:Math.round(minutes*60),confirmedAt:new Date().toISOString(),needsReview:false});delete t.timing.session})){
   taskClock=null;
   const estimate=Math.max(1,Math.ceil(minutes));
   if(useEstimate){$('lifeTaskEstimate').value=estimate;syncDaglijnDuration($('lifeTaskEstimate'));modal.estimateSource='measurement';$('lifeEstimateSource').textContent='Gebaseerd op één meting';}
  }else return; // Keep the corrected minutes and editor draft after a failed save.
 }
 watchTaskClock();paintTaskTimer();
}
function reviewTaskTimer(){const t=timerTask();if(t?.timing.session.status==='running')timerCheckpoint('needsReview')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)reviewTaskTimer()});
document.addEventListener('freeze',reviewTaskTimer);
window.addEventListener('pagehide',reviewTaskTimer);
// Wait for the existing viewport helper to resize the scroll body before
// exposing a focused task field above the fixed editor actions.
function revealTaskEditorField(){
 const field=document.activeElement;if(!field?.closest?.('#lifeTaskForm,#mementoAppointmentForm,#drPlanForm,#recipeImportForm'))return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const body=field.closest('.life-dialog-body');if(!body||!field.isConnected)return;
  const input=field.getBoundingClientRect(),bounds=body.getBoundingClientRect();
  if(input.bottom>bounds.bottom-12)body.scrollTop+=input.bottom-bounds.bottom+12;
  else if(input.top<bounds.top+12)body.scrollTop+=input.top-bounds.top-12;
 }));
}
dialog.addEventListener('focusin',revealTaskEditorField);
window.addEventListener('resize',revealTaskEditorField);
window.visualViewport?.addEventListener('resize',revealTaskEditorField);

function paintTaskSteps(){
 const host=$('lifeTaskStepOrder');if(!host||!modal?.steps)return;
 const draft=modal,sortable=window.MementoSortableUI;
 host.innerHTML=presentation.taskSteps(modal.steps);
 $('lifeTaskStepCount').textContent=modal.steps.length+(modal.steps.length===1?' stap':' stappen');
 sortable?.mountAll(host,[{element:host,handleSelector:'.dl-step-menu > summary',injectHandle:false,onOrder:order=>{
  if(modal!==draft)return false;
  const active=document.activeElement,wasHandle=active?.matches('.dl-step-menu > summary')&&host.contains(active);
  const focusIndex=wasHandle?order.indexOf(active.closest('[data-order-id]').dataset.orderId):-1;
  draft.steps=order.map(index=>draft.steps[Number(index)]);
  queueMicrotask(()=>{
   if(modal!==draft)return;
   paintTaskSteps();if(focusIndex>=0)host.children[focusIndex]?.querySelector('summary')?.focus({preventScroll:true});
  });
  return true;
 }}]);
}

const stockLocations={pantry:'Voorraadkast',fridge:'Koelkast',freezer:'Vriezer'};
const stockUnits=['stuks','verpakkingen','pakken','potten','gram','kg','ml','liter'];
function validateStock(g){
 if(g.stock===undefined)return;
 if(g.list!=='groceries'||oneOff(g)||!Array.isArray(g.stock))throw Error('Ongeldige productvoorraad.');
 const ids=new Set();
 for(const row of g.stock){
  if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||!Object.hasOwn(stockLocations,row.location)||
   typeof row.amount!=='number'||!Number.isFinite(row.amount)||row.amount<=0||row.amount>1000000||Math.abs(Math.round(row.amount*100)-row.amount*100)>1e-6||
   !stockUnits.includes(row.unit)||typeof row.notes!=='string'||row.notes.length>500||
   ['openedAt','frozenAt','expiresAt'].some(k=>typeof row[k]!=='string'||!validDate(row[k])))throw Error('Ongeldige voorraadregel.');
  ids.add(row.id);
 }
}
function validate(s){
 if(s?.quality!==undefined){if(!window.MementoQuality)throw Error('Levenskwaliteitcontrole ontbreekt');window.MementoQuality.validate(s.quality);}
 if(s.checklists!==undefined&&!Array.isArray(s.checklists))throw Error('Ongeldige checklists.');
 const checklistIds=new Set();
 for(const c of s.checklists||[]){
  if(!c||typeof c.id!=='string'||checklistIds.has(c.id)||typeof c.title!=='string'||!c.title.trim()||c.title.length>180||!['any','morning','afternoon','evening','wake','night','sleep'].includes(c.moment)||!['daily','free','manual'].includes(c.repeat)||typeof c.pinned!=='boolean'||typeof c.deletedAt!=='string'||!Array.isArray(c.steps)||!c.steps.every(x=>x&&typeof x.id==='string'&&typeof x.text==='string'&&x.text.trim()&&x.text.length<=300)||new Set(c.steps.map(x=>x.id)).size!==c.steps.length||!c.days||typeof c.days!=='object'||Array.isArray(c.days))throw Error('Ongeldige checklistgegevens.');
  for(const [day,ids] of Object.entries(c.days))if(!validDate(day)||!day||!Array.isArray(ids)||ids.some(x=>typeof x!=='string'))throw Error('Ongeldige checklistgeschiedenis.');
  if(c.runHistory!==undefined&&(!Array.isArray(c.runHistory)||c.runHistory.some(r=>!r||typeof r.id!=='string'||!r.id||!validDate(r.day)||!r.day||typeof r.completedAt!=='string'||!Number.isFinite(Date.parse(r.completedAt))||!Array.isArray(r.stepIds)||r.stepIds.some(id=>typeof id!=='string'))))throw Error('Ongeldige checklistuitvoeringen.');
  checklistIds.add(c.id);
 }
 if(s?.uiPreferences!==undefined)window.MementoReviewCore.validFilters(s.uiPreferences);
 if(s&&window.MementoFitnessCore){if(s.fitness===undefined)s.fitness=window.MementoFitnessCore.empty();window.MementoFitnessCore.validate(s.fitness);}
 if(!s||s.version!==1||!Array.isArray(s.tasks)||!Array.isArray(s.groceries)||!Array.isArray(s.wishes)||!Array.isArray(s.notes))throw Error('Dit is geen geldige Leven-back-up.');
 if(s.templates===undefined)s.templates=[];if(!Array.isArray(s.templates))throw Error('Ongeldige takenbibliotheek.');
 for(const key of ['tasks','groceries','wishes','notes','templates']){
  const ids=new Set();for(const x of s[key]){if(!x||typeof x.id!=='string'||ids.has(x.id)||typeof x.title!=='string'||!x.title.trim())throw Error('De back-up bevat een ongeldig of dubbel item.');ids.add(x.id)}
 }
 for(const g of s.groceries){if(g.list===undefined)g.list='groceries';if(g.favorite===undefined)g.favorite=false;if(!['groceries','purchases'].includes(g.list)||typeof g.favorite!=='boolean')throw Error('Ongeldige boodschappenlijst of favorietstatus.');validateStock(g);if(g.origin==='notion-recipe'||g.lifecycle==='one-off'){if(!groceryImport)throw Error('Receptimportcontrole ontbreekt.');groceryImport.validateItem(g);}}
 if(s.appointments===undefined)s.appointments=[];if(s.googleAppointments===undefined)s.googleAppointments=[];if(s.appointmentChecks===undefined)s.appointmentChecks={};if(!Array.isArray(s.googleAppointments)||!s.appointmentChecks||typeof s.appointmentChecks!=='object'||Array.isArray(s.appointmentChecks))throw Error('Ongeldige afspraakstatussen.');for(const e of s.googleAppointments){if(!e||typeof e.id!=='string'||!e.start||typeof e.start!=='object'||!(e.start.date||e.start.dateTime))throw Error('Ongeldige bewaarde Google-afspraak.')}for(const r of Object.values(s.appointmentChecks)){if(!r||typeof r.done!=='boolean'||typeof r.completedAt!=='string')throw Error('Ongeldige afvinkstatus.');}
 if(!Array.isArray(s.appointments))throw Error('Ongeldige afsprakenlijst.');
 const appointmentIds=new Set();
 for(const a of s.appointments){
  if(!a||typeof a.id!=='string'||appointmentIds.has(a.id)||typeof a.title!=='string'||!a.title.trim()||!validDate(a.date||'')||!/^\d{2}:\d{2}$/.test(a.time||'00:00'))throw Error('De opgeslagen afspraken zijn ongeldig.');
  window.MementoAppointmentRecurrence.validate(a);
  if(a.done===undefined)a.done=false;if(a.completedAt===undefined)a.completedAt='';if(typeof a.done!=='boolean'||typeof a.completedAt!=='string')throw Error('Ongeldige afspraakstatus.');appointmentIds.add(a.id);
 }
 for(const t of [...s.tasks,...s.templates]){if(t.repeatDays===undefined)t.repeatDays=4;if(!Number.isInteger(t.repeatDays)||t.repeatDays<1||t.repeatDays>3650)throw Error('Het herhaalinterval moet een heel getal van 1 tot en met 3650 dagen zijn.');}
 for(const t of [...s.tasks,...s.templates])validateTaskPlanning(t,s.templates.includes(t));
 for(const t of s.tasks)if(t.daySlot!==undefined){const p=t.daySlot;if(!p||!validDate(p.date)||!p.date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)||!Number.isInteger(p.minutes)||p.minutes<1||p.minutes>1440)throw Error('Ongeldige taakplanning.');}
 if(s.tasks.filter(t=>t.timing?.session).length>1)throw Error('Er mag maar één onbevestigde tijdmeting zijn.');
 for(const t of s.templates){if(!['task','routine'].includes(t.kind)||!Object.hasOwn(repeats,t.repeat)||!Array.isArray(t.steps)||t.steps.some(x=>!x||typeof x.text!=='string'))throw Error('Ongeldig taaksjabloon.');if(t.deletedAt===undefined)t.deletedAt='';if(typeof t.deletedAt!=='string')throw Error('Ongeldige prullenbakstatus.');}
 for(const n of s.notes){if(n.deletedAt===undefined)n.deletedAt='';if(typeof n.deletedAt!=='string')throw Error('Ongeldige notitiestatus.');}
 for(const t of s.tasks){
  if(t.park!==undefined&&!['','Ooit','Wachten op'].includes(t.park)||t.quiet!==undefined&&typeof t.quiet!=='boolean'||t.place!==undefined&&(typeof t.place!=='string'||t.place.length>60))throw Error('Ongeldige taakvoorkeur.');
  if(t.deletedAt===undefined)t.deletedAt='';if(typeof t.deletedAt!=='string')throw Error('Ongeldige prullenbakstatus van een taak.');if(!['task','routine'].includes(t.kind)||!Object.hasOwn(repeats,t.repeat)||!validDate(t.date||'')||!validDate(t.focusDate||'')||!validDate(t.lastDone||'')||!Array.isArray(t.steps)||!Array.isArray(t.history))throw Error('Controleer de taakdatums en herhalingen in deze back-up.');if(t.steps.some(x=>!x||typeof x.text!=='string'))throw Error('Ongeldige subtaken in de back-up.');if(t.history.some(h=>!h||typeof h.date!=='string'||!h.date||!validDate(h.date)))throw Error('Ongeldige uitvoeringsgeschiedenis in de back-up.')}
 validateKompas(s);
 if(s.knowledge?.workspace){if(!window.MementoKnowledgeWorkspace)throw Error('Werkruimtecontrole ontbreekt');window.MementoKnowledgeWorkspace.validate(s);}
 return s;
}
try{const raw=localStorage.getItem(KEY);state=raw?validate(JSON.parse(raw)):clone(seed)}catch(e){state=clone(seed);blocked=true}
if(window.MementoFitnessCore&&state.fitness===undefined)state.fitness=window.MementoFitnessCore.empty();
if(!Array.isArray(state.appointments))state.appointments=[];if(!Array.isArray(state.googleAppointments))state.googleAppointments=[];if(!state.appointmentChecks)state.appointmentChecks={};
function status(text,canUndo=false,error=false){clearTimeout(messageTimer);window.MementoNoticeLayout?.();const kompas=area==='life'&&view==='wishes';if(kompas)$('toastWrap')?.querySelectorAll('.toast:not(.error)').forEach(e=>e.remove());$('lifeMessage').innerHTML='<span>'+esc(text)+'</span>'+(canUndo?'<button type="button" data-life-action="undo">Ongedaan maken</button>':'')+(kompas?'<button type="button" class="kompas-notice-close" data-life-action="dismiss-notice" aria-label="Melding sluiten">×</button>':'');$('lifeMessage').setAttribute('role',error?'alert':'status');messageTimer=setTimeout(()=>{$('lifeMessage').textContent=''},3000)}
function savedStatus(){$('lifeSaveStatus').textContent='';$('lifeSaveStatus').hidden=true;$('lifeSaveStatus').dataset.error='false'}
function save(token,extra={}){
 if(blocked){status('De opgeslagen gegevens konden niet worden gelezen. Herstel eerst een back-up; de bestaande opslag is behouden.',false,true);return false}
 try{
  if(!storageGuard)throw Error('Veilige opslag is niet geladen. Vernieuw Memento.');
  validateKompas(state);
  for(const g of state.groceries)validateStock(g);
  for(const g of state.groceries)if(g.origin==='notion-recipe'||g.lifecycle==='one-off'){if(!groceryImport)throw Error('Receptimportcontrole ontbreekt.');groceryImport.validateItem(g);}
  for(const t of [...state.tasks,...state.templates])validateTaskPlanning(t,state.templates.includes(t));
  storageGuard.commit({life:JSON.stringify(state)},{token,extra});savedStatus();window.MementoNativeExperience?.saved?.();return true;
 }catch(e){
  $('lifeSaveStatus').hidden=false;$('lifeSaveStatus').textContent='Opslaan mislukt';$('lifeSaveStatus').dataset.error='true';
  status(e.message||'Opslaan is niet gelukt. Bewaar je invoer en probeer opnieuw.',false,true);return false;
 }
}
function mutate(fn,text='',allowUndo=false){const before=clone(state);fn();if(!save()){state=before;return false}undo=allowUndo?before:null;render();window.MementoStart?.refreshDay?.();if(text)status(text,allowUndo);return true}
function nextDate(base,repeat,days=4){if(repeat==='none')return '';const d=parseDate(base),day=d.getDate();if(['daily','weekly','custom'].includes(repeat)){d.setDate(day+(repeat==='daily'?1:repeat==='weekly'?7:days));return formatISO(d)}const n={monthly:1,quarterly:3,yearly:12}[repeat];d.setDate(1);d.setMonth(d.getMonth()+n);const end=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,end));return formatISO(d)}
// A prior release could leave the last completed occurrence in the timeline.
// Resolve that stale slot for display and conflict checks without rewriting stored data.
function taskTimelineSlot(t){
 const slot=t.daySlot;
 if(slot&&t.kind==='routine'&&t.repeat!=='none'&&t.lastDone&&t.date>t.lastDone&&slot.date<=t.lastDone)return {...slot,date:t.date};
 return slot;
}
function sourceLink(t){const u=safeLink(t.sourceUrl||'');return u?'<a class="life-source" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Bron openen ↗</a>':''}
// Navigation returns true only when the requested destination is accepted.
// Re-selecting a pending editor must keep its current DOM and draft.
function setArea(next){
 if(!['life','finance'].includes(next))return false;
 if(next!==area&&view==='quality'&&window.MementoKnowledge?.detachQualityJournal?.()===false)return false;
 const fitnessPending=window.MementoFitness?.hasPending?.(),notePending=window.MementoKnowledge?.hasPending?.();
 if(next===area&&(fitnessPending||notePending))return true;
 if(fitnessPending){status('Je fitnessinvoer is nog niet opgeslagen. Open Fitness en probeer opnieuw.',false,true);return false}
 if(notePending){status('Sla eerst je conceptnotitie op in het Notities.',false,true);return false}
 if(next!==area&&kompasResearchContext){if(!leaveKompasResearch())return false;render();}
 if(next!=='life'&&groceryMode==='shop'){groceryMode='compact';tripStore='';document.body.classList.remove('memento-shopping-mode');delete root.dataset.shoppingMode;renderShopping();}
 area=next;document.body.dataset.compassArea=area;document.querySelectorAll('[data-compass-area]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.compassArea===area))});closeDialog();try{sessionStorage.setItem('compass_preview_area',area)}catch{}window.MementoSyncNav?.();window.scrollTo(0,0);return true;
}
function setView(next){
 const old=next;if(next==='library'||next==='household')next='tasks';
 if(!views.some(v=>v[0]===next))return false;
 if(view==='quality'&&window.MementoKnowledge?.detachQualityJournal?.()===false)return false;
 const fitnessPending=window.MementoFitness?.hasPending?.(),notePending=window.MementoKnowledge?.hasPending?.();
 if(fitnessPending&&next!=='fitness'){status('Sla eerst je fitnessinvoer opnieuw op.',false,true);return false}
 if(notePending&&next!=='notes'){status('Sla eerst je conceptnotitie op.',false,true);return false}
 if(next===view&&(fitnessPending||notePending))return true;
 if(kompasResearchContext&&!leaveKompasResearch())return false;
 if(view==='groceries'&&next!=='groceries'){groceryMode='compact';tripStore='';document.body.classList.remove('memento-shopping-mode');delete root.dataset.shoppingMode;}
 if(view==='today'&&next!=='today'){daySearchOpen=false;daySortOpen=false;dayDetailId='';}
 if(view==='tasks')viewContexts.tasks={filters:taskFilterSnapshot(),taskView:taskNow.view,scroll:window.scrollY};
 if(view==='tasks'&&next!=='tasks')dayDetailId='';
 if(next==='tasks'){
  expandedTaskCategories.clear();
  taskView(old==='library'?'Bewaard':old==='household'?'Lijsten':viewContexts.tasks?.taskView||'Voor nu');
 }
 if(next!==view||next==='wishes'){kompasOpenId='';kompasSections=new Set(['gegevens']);}
 view=next;search='';roomFilter='all';repeatFilter='all';categoryFilter='all';
 taskScope=old==='household'?'household':'all';taskTab=old==='library'?'saved':'open';
 if(next==='tasks'&&old==='tasks'&&viewContexts.tasks)restoreTaskFilter(viewContexts.tasks.filters);
 closeDialog();render();window.scrollTo(0,0);return true;
}
function openLifeView(next){return setArea('life')&&setView(next)}
window.MementoNavigation={setArea,setView};

function renderNav(){
 const now=today(),activeToday=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&!t.done&&(t.focusDate===now||t.date&&t.date<=now)).length;
 const nav=$('lifeNavigation'),mobile=$('lifeMobileView');
 // These destinations are static. Only the active state and live count change.
 // Rebuilding them on every data render discards focus and regenerates SVGs.
 if(nav.dataset.destinations!=='1'||nav.children.length!==views.length){
  nav.innerHTML=views.map(([id,icon,label])=>'<button type="button" data-life-view="'+id+'"'+(id==='checklists'?' hidden':'')+'><span class="life-nav-icon" aria-hidden="true">'+(window.MementoIllustratedIcons?.svg(id)||icon)+'</span><span>'+label+'</span></button>').join('');
  nav.dataset.destinations='1';
 }
 for(const button of nav.children){
  if(button.dataset.lifeView===view){if(button.getAttribute('aria-current')!=='page')button.setAttribute('aria-current','page')}
  else if(button.hasAttribute('aria-current'))button.removeAttribute('aria-current');
 }
 const todayButton=nav.querySelector('[data-life-view="today"]');
 let count=todayButton.querySelector('.life-nav-count');
 if(activeToday){
  if(!count){count=document.createElement('span');count.className='life-nav-count';todayButton.append(count)}
  if(count.textContent!==String(activeToday))count.textContent=String(activeToday);
 }else count?.remove();
 const includeChecklist=view==='checklists',options=views.filter(([id])=>id!=='checklists'||includeChecklist);
 const optionKey=String(includeChecklist);
 if(mobile.dataset.destinations!==optionKey||mobile.options.length!==options.length){
  mobile.innerHTML=options.map(([id,icon,label])=>'<option value="'+id+'">'+label+'</option>').join('');
  mobile.dataset.destinations=optionKey;
 }
 if(mobile.value!==view)mobile.value=view;
 window.MementoSyncNav?.();
}
function option(values,current){return values.map(([v,l])=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(l)+'</option>').join('')}
function toolbar(){
 const activeFilters=[taskScope,categoryFilter,roomFilter,repeatFilter].filter(v=>v!=='all').length;
 return '<div class="life-toolbar memento-task-toolbar"><label>Zoeken<input id="lifeSearch" type="search" placeholder="Zoek in je taken…" value="'+esc(search)+'"></label>'+
 '<details class="memento-filter-drawer"><summary>Filters'+(activeFilters?' · '+activeFilters+' actief':'')+'</summary><div class="memento-filter-fields">'+
 '<label>Toon<select id="lifeTaskScopeFilter">'+option([['all','Alle taken'],['household','Huishouden'],['recurring','Herhalend'],['oneoff','Eenmalig']],taskScope)+'</select></label>'+
 '<label>Categorie<select id="lifeCategoryFilter">'+option([['all','Alle categorieën'],...categories.map(x=>[x,x])],categoryFilter)+'</select></label>'+
 '<label>Ruimte<select id="lifeRoomFilter">'+option([['all','Alle ruimtes'],...rooms.map(x=>[x,x])],roomFilter)+'</select></label>'+
 '<label>Herhaling<select id="lifeRepeatFilter">'+option([['all','Alle herhalingen'],...Object.entries(repeats)],repeatFilter)+'</select></label>'+
 '<label class="memento-task-sort">Sorteren<select id="lifeTaskSort">'+option([['priority','Prioriteit en datum'],['date','Plandatum'],['title','Naam'],['manual','Handmatig verslepen']],taskSort)+'</select><small>Kies Handmatig verslepen en sleep ⠿ binnen een categorie. Verslepen werkt zonder actieve zoekfilters.</small></label><div id="mgTaskFilterPresets" class="mg-filter-chips" role="group" aria-label="Bewaarde taakselecties"></div></div></details></div>';
}
function segments(entries,current,attr){return '<div class="life-segments" role="group" aria-label="Weergave">'+entries.map(([id,title])=>'<button type="button" '+attr+'="'+id+'" aria-pressed="'+(current===id)+'">'+title+'</button>').join('')+'</div>'}
/* Memento unified appointments: local Life storage, never modify Google calendars. */
const localAppointments=()=>Array.isArray(state.appointments)?state.appointments:[];
const localAppointmentsForDay=iso=>window.MementoAppointmentRecurrence.forDay(localAppointments(),iso);
const resolveAppointment=id=>window.MementoAppointmentRecurrence.resolve(localAppointments(),id);
const isTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
// Completion belongs to Memento; Google calendars remain read-only.
function appointmentDate(e,source='local'){
 if(source==='local')return e.date||'';
 const raw=e.start?.date||e.start?.dateTime||'';
 if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
 const d=new Date(raw);return Number.isNaN(d.valueOf())?'':formatISO(d);
}
function googleAppointmentLastDay(e){
 if(e.end?.date){const d=parseDate(e.end.date);d.setDate(d.getDate()-1);return formatISO(d)}
 if(e.end?.dateTime){const d=new Date(new Date(e.end.dateTime).getTime()-1);if(!Number.isNaN(d.valueOf()))return formatISO(d)}
 return appointmentDate(e,'google');
}
function appointmentCompletion(e,source='local'){
 const record=source==='local'?e:(state.appointmentChecks||{})['google:'+e.id];
 return {done:Boolean(record?.done),completedAt:typeof record?.completedAt==='string'?record.completedAt:''};
}
function completionDay(value){const d=new Date(value||'');return Number.isNaN(d.valueOf())?'':formatISO(d)}
function knownGoogleAppointments(){return Array.isArray(state.googleAppointments)?state.googleAppointments:[]}
function googleAppointmentSnapshot(e){return {id:e.id,summary:String(e.summary||'Afspraak'),location:String(e.location||''),start:{...(e.start||{})},end:{...(e.end||{})},htmlLink:String(e.htmlLink||''),updated:String(e.updated||'')}}
function googleRefreshStart(){return knownGoogleAppointments().filter(e=>!appointmentCompletion(e,'google').done).map(e=>appointmentDate(e,'google')).filter(Boolean).reduce((min,date)=>date<min?date:min,today())}
function rememberGoogleAppointments(fresh,from,to){
 if(!Array.isArray(fresh)||blocked)return false;
 fresh=fresh.filter(e=>e&&e.status!=='cancelled');
 const before=knownGoogleAppointments(),byId=new Map(before.map(e=>[e.id,e])),present=new Set(fresh.map(e=>e.id));
 // Reconcile only the successfully fetched date range; no speculative deletions on an error.
 if(from&&to)for(const e of before){const first=appointmentDate(e,'google'),last=googleAppointmentLastDay(e);if(first<to&&last>=from&&!present.has(e.id))byId.delete(e.id)}
 for(const e of fresh){
  if(!e||typeof e.id!=='string'||!appointmentDate(e,'google'))continue;
  const last=googleAppointmentLastDay(e);
  // Do not turn the user's entire past calendar into a new backlog.
  if(last<today()&&!byId.has(e.id))continue;
  byId.set(e.id,googleAppointmentSnapshot(e));
 }
 const next=[...byId.values()].sort((a,b)=>a.id.localeCompare(b.id));
 if(JSON.stringify(before)===JSON.stringify(next))return true;
 state.googleAppointments=next;if(!save()){state.googleAppointments=before;return false}return true;
}
function appointmentItemsForDay(iso,remote=[]){
 const now=today(),isToday=iso===now;
 const google=new Map(knownGoogleAppointments().map(e=>[e.id,e]));
 for(const e of remote)if(e?.id)google.set(e.id,e);
 const rows=[];
 for(const [source,events]of [['local',[...localAppointmentsForDay(iso),...localAppointments().filter(e=>(!e.recurrence||e.recurrence==='none')&&e.date!==iso)]],['google',[...google.values()]]])for(const e of events){
  const date=appointmentDate(e,source),last=source==='local'?date:googleAppointmentLastDay(e),completion=appointmentCompletion(e,source);
  const onDay=source==='local'?date===iso:googleEventDay(e,iso);
  const overdue=Boolean(date&&last<now);
  const carry=isToday&&overdue&&(!completion.done||completionDay(completion.completedAt)===now);
  if(onDay||carry)rows.push({x:e,source,date,done:completion.done,carried:carry,sort:date+' '+(source==='local'?(e.allDay?'00:00':e.time||'00:00'):(e.start?.date?'00:00':String(e.start?.dateTime||'')))});
 }
 return rows.sort((a,b)=>a.sort.localeCompare(b.sort)||String(a.x.id).localeCompare(String(b.x.id)));
}
function toggleAppointmentCompletion(source,id){
 if(!['local','google'].includes(source))return false;
 const resolved=source==='local'?resolveAppointment(id):null;
 const e=(source==='local'?resolved?.event:knownGoogleAppointments().find(x=>x.id===id))||(source==='google'?window.MementoGoogleCalendar?.getEventById?.(id):null);
 if(!e)return false;
 const done=!appointmentCompletion(e,source).done;
 return mutate(()=>{
  if(source==='google'&&!knownGoogleAppointments().some(x=>x.id===id)){state.googleAppointments=knownGoogleAppointments().concat(googleAppointmentSnapshot(e))}
  const record=source==='local'?(resolved.key?((resolved.series.exceptions||={})[resolved.key]||={}):resolved.series):((state.appointmentChecks=state.appointmentChecks||{})['google:'+id]||= {});
  record.done=done;record.completedAt=done?new Date().toISOString():'';
 },done?'Afspraak afgevinkt.':'Afspraak weer opengezet.',true);
}


/* Slim opvolgen: keep original records and save source + follow-up atomically. */
function followupSource(kind,id){
 if(kind==='task')return state.tasks.find(x=>x.id===id&&!x.deletedAt);
 if(kind==='note')return state.notes.find(x=>x.id===id&&!x.deletedAt);
 if(kind==='appointment')return resolveAppointment(id)?.event;
 if(kind==='google')return knownGoogleAppointments().find(x=>x.id===id)||window.MementoGoogleCalendar?.getEventById?.(id);
 return null;
}
function followupTitle(x){return String(x.title||x.summary||'Afspraak');}
function followupChildren(kind,id){
 return [['note',state.notes],['task',state.tasks],['appointment',localAppointments()]].flatMap(([type,items])=>items.filter(x=>!x.deletedAt&&x.mementoFlow?.origin?.kind===kind&&x.mementoFlow.origin.id===id).map(x=>({kind:type,id:x.id,title:x.title})));
}
function followupContext(kind,x){
 const lines=[],date=kind==='google'?appointmentDate(x,'google'):x.date;
 if(date)lines.push('Datum: '+date);
 if(kind==='appointment'&&x.time&&!x.allDay)lines.push('Tijd: '+x.time+(x.endTime?'–'+x.endTime:''));
 if(kind==='google'&&x.start?.dateTime)lines.push('Start: '+x.start.dateTime);
 if(x.location)lines.push('Locatie: '+x.location);
 if(kind==='task'){if(x.category)lines.push('Categorie: '+x.category);if(x.priority)lines.push('Belangrijk');if(x.repeat&&x.repeat!=='none')lines.push('Herhaling: '+repeatLabel(x));}
 const contents=kind==='note'?x.body:x.notes;
 if(contents)lines.push(String(contents));
 if(kind==='task'&&x.steps?.length)lines.push('Stappen:\n'+x.steps.map(s=>(s.done?'[x] ':'[ ] ')+s.text).join('\n'));
 return lines.join('\n\n');
}
function followupHistory(kind,id,x){
 const parent=x.mementoFlow?.origin,children=followupChildren(kind,id);
 if(!parent&&!children.length)return '';
 const link=(k,i,label)=>'<button type="button" class="life-btn" data-followup-open="'+esc(k)+'" data-followup-id="'+esc(i)+'">'+esc(label)+'</button>';
 return '<div class="life-detail-summary"><strong>Opvolging</strong><div class="life-card-actions">'+
 (parent?link(parent.kind,parent.id,'Bron: '+parent.title):'')+children.map(y=>link(y.kind,y.id,'Vervolg: '+y.title)).join('')+'</div></div>';
}
function startFollowup(kind,id){
 const original=followupSource(kind,id);
 if(!original){status('Oorspronkelijk item ontbreekt.',false,true);return false;}
 if(kind==='task'&&original.timing?.session){status('Rond eerst de lopende tijdmeting af.',false,true);return false;}
 if(kind==='note'&&window.MementoKnowledge?.hasPending?.()){status('Sla je notitieconcept eerst op.',false,true);return false;}
 modal={mode:'followup',sourceKind:kind,sourceId:id};
 const folders=[['inbox','Inbox'],...(state.knowledge?.collections||[]).filter(c=>!c.archived).map(c=>[c.id,c.name])];
 const preferred=kind==='note'&&folders.some(x=>x[0]===original.collectionId)?original.collectionId:'inbox';
 const body='<form id="mementoFollowupForm"><div class="life-form-grid">'+
 '<p class="life-followup-help wide">De oorspronkelijke informatie blijft behouden. Er wordt alleen een gekoppeld vervolg gemaakt.</p>'+
 '<div class="life-form-field wide"><label for="followupTitle">Titel</label><input id="followupTitle" maxlength="180" required value="'+esc(followupTitle(original))+'"></div>'+
 '<div class="life-form-field wide" id="followupDateRow" hidden><label for="followupDate">Datum vervolgafspraak</label><input id="followupDate" type="date" value="'+today()+'"></div>'+
 '<details class="life-followup-options wide"><summary id="followupOptionsSummary">Soort vervolg en meer opties</summary><div class="life-followup-options-fields">'+
 '<p class="life-footnote">Vanuit: '+esc(followupTitle(original))+'</p>'+
 '<div class="life-form-field"><label for="followupIntent">Wat wil je doen?</label><select id="followupIntent"><option value="followup">Gekoppeld vervolg maken</option>'+
 (kind==='google'?'':'<option value="convert">Omzetten (origineel afronden of archiveren)</option>')+'</select></div>'+
 '<div class="life-form-field"><label for="followupTarget">Soort vervolg</label><select id="followupTarget">'+option([['project','Projectnotitie'],['note','Notitie'],['task','Taak'],['appointment','Afspraak']],'project')+'</select></div>'+
 '<div class="life-form-field" id="followupFolderRow"><label for="followupFolder">Map</label><select id="followupFolder">'+option(folders,preferred)+'</select></div>'+
 '<div class="life-form-field wide" id="followupTimeRow" hidden><label for="followupTime">Begintijd</label><input id="followupTime" type="time" value="'+esc(kind==='appointment'&&original.time?original.time:'09:00')+'"></div>'+
 '<div class="life-form-field"><label for="followupExtra">Antwoord, bevindingen of volgende stap</label><textarea id="followupExtra" rows="5" maxlength="8000" placeholder="Wat is er besproken of moet je later oppakken?"></textarea></div>'+
 '</div></details></div></form>';
 showDialog('Nieuw vervolg','',body,'<button type="submit" form="mementoFollowupForm" class="life-btn life-btn-primary">Vervolg toevoegen</button>');
 updateFollowupPresentation();
 return true;
}
function updateFollowupPresentation(){
 const target=$('followupTarget')?.value;if(!target)return;
 const names={project:'projectnotitie',note:'notitie',task:'taak',appointment:'afspraak'};
 $('lifeDialogTitle').textContent='Nieuwe '+names[target];
 $('followupOptionsSummary').textContent='Meer opties · '+names[target]+(target==='appointment'?' · begintijd '+$('followupTime').value:'');
 $('followupFolderRow').hidden=!['note','project'].includes(target);
 $('followupDateRow').hidden=target!=='appointment';
 $('followupTimeRow').hidden=target!=='appointment';
}
function saveFollowup(){
 if(modal?.mode!=='followup')return;
 const kind=modal.sourceKind,id=modal.sourceId,x=followupSource(kind,id);
 const target=$('followupTarget').value,intent=$('followupIntent').value,title=$('followupTitle').value.trim(),extra=$('followupExtra').value.trim();
 if(!x||!title||!['note','project','task','appointment'].includes(target)||!['followup','convert'].includes(intent)||(kind==='google'&&intent==='convert')){status('Controleer de vervolgkeuze.',false,true);return;}
 const type=target==='project'?'note':target;
 if(followupChildren(kind,id).some(y=>y.kind===type)&&!confirm('Er bestaat al een vervolg van dit type. Nog een maken?'))return;
 const context=followupContext(kind,x),body=[context,extra?'Antwoord / vervolg:\n'+extra:''].filter(Boolean).join('\n\n');
 if((target==='task'&&body.length>5000)||(target==='appointment'&&body.length>8000)||(['note','project'].includes(target)&&body.length>19500)){status('Te veel tekst voor dit type. Kort de inhoud in of kies een notitie.',false,true);return;}
 const folder=$('followupFolder').value;
 if(type==='note'&&folder!=='inbox'&&!state.knowledge?.collections?.some(c=>c.id===folder&&!c.archived)){status('De gekozen map is niet beschikbaar.',false,true);return;}
 const date=$('followupDate').value,time=$('followupTime').value;
 if(target==='appointment'&&(!validDate(date)||!isTime(time))){status('Controleer datum en tijd.',false,true);return;}
 const C=window.MementoKnowledgeCore,W=window.MementoKnowledgeWorkspace;
 if(type==='note'&&!C||target==='project'&&!W){status('Het Kenniscentrum is niet volledig geladen.',false,true);return;}
 const origin={kind,id,title:followupTitle(x).slice(0,180),date:kind==='google'?appointmentDate(x,'google'):String(x.date||''),time:kind==='google'?String(x.start?.dateTime||''):String(x.time||''),location:String(x.location||'').slice(0,250)};
 const prev=clone(state);let created;
 try{
  const ok=mutate(()=>{
   if(target==='task'){
    created={id:uid(),title,kind:'task',category:categories.includes(x.category)?x.category:'Persoonlijk',room:x.room||'Hele huis',repeat:'none',repeatDays:4,date:'',notes:body,steps:kind==='task'?clone(x.steps||[]):[],priority:Boolean(x.priority),done:false,archived:false,deletedAt:'',lastDone:'',history:[],focusDate:'',sourceUrl:'',sourceLabel:'Slim opvolgen'};
    state.tasks.push(created);
   }else if(target==='appointment'){
    created={id:uid(),title,date,time,allDay:false,endTime:'',location:String(x.location||'').slice(0,250),notes:body,done:false,completedAt:'',createdAt:new Date().toISOString()};
    state.appointments.push(created);
   }else{
    if(target==='project'&&!state.knowledge?.workspace)W.migrate(state);
    created=C.makeNote({title,body,collectionId:folder},state);
    if(target==='project'){
     created.document=W.document([{type:'heading',text:'Aanleiding'},{type:'text',text:context},{type:'heading',text:'Antwoord en bevindingen'},{type:'text',text:extra},{type:'heading',text:'Volgende stap'},{type:'check',text:''}]);
     created.body=C.documentText(created.document);
     if(created.body.length>20000)throw Error('Projectnotitie te lang.');
    }
    state.notes.push(created);
   }
   created.mementoFlow={version:1,origin,intent,createdAt:new Date().toISOString()};
   if(intent==='convert'){
    if(kind==='task'||kind==='note')x.archived=true;
    else if(kind==='appointment'){const r=resolveAppointment(id),target=r?.key?((r.series.exceptions||={})[r.key]||={}):r?.series;if(target){target.done=true;target.completedAt=target.completedAt||new Date().toISOString();}}
   }
  },'Vervolg opgeslagen.');
  if(!ok)return;
 }catch(e){state=prev;status(e.message||'Vervolg opslaan mislukt.',false,true);return;}
 closeDialog();
 if(type==='note'){if(setView('notes'))window.MementoKnowledge?.showNote?.(created.id);}
 else if(type==='task'){if(setView('tasks'))editTask(created.id);}
 else if(type==='appointment'){if(setView('agenda'))editAppointment(created.id);}
}
function followupOpen(kind,id){
 if(kind==='google'){status('De oorspronkelijke Google-afspraak blijft in Google Agenda.',false,true);return;}
 window.MementoKnowledgeBridge?.openRelated?.(kind,id);
}
window.MementoLifeFlow={start:startFollowup,openRelated:followupOpen};

function daglijnFieldValue(kind,value,format){
 if(!value)return kind==='date'?'Geen datum':'Kies tijd';
 if(kind==='time')return value;
 const options=format==='long'?{weekday:'long',day:'numeric',month:'long'}:{day:'numeric',month:'short',year:'numeric'};
 return new Intl.DateTimeFormat('nl-NL',options).format(parseDate(value));
}
function daglijnField(id,label,kind,value,{required=false,disabled=false,format=''}={}){
 return '<div class="life-form-field dl-field"><label for="'+id+'">'+label+'</label><div class="dl-field-control">'+
  '<output aria-hidden="true">'+esc(daglijnFieldValue(kind,value,format))+'</output>'+dayIcon(kind==='date'?'calendar':'clock')+
  '<input id="'+id+'" type="'+kind+'" data-dl-picker="'+kind+'" data-dl-label="'+label+'" data-dl-format="'+format+'" aria-haspopup="dialog" value="'+esc(value)+'"'+(required?(kind==='date'?' required':' data-dl-required'):'')+(disabled?' disabled':'')+'></div></div>';
}
function daglijnEditorTitle(id,label,value,placeholder,source=''){
 const heading='<label for="'+id+'">'+label+'</label>';
 return '<div class="dl-editor-identity">'+(source?'<div class="dl-identity-labels">'+heading+'<span class="dl-appointment-source">'+esc(source)+'</span></div>':heading)+'<div class="memento-appt-inline"><input id="'+id+'" required maxlength="180" placeholder="'+placeholder+'" value="'+esc(value)+'">'+(window.MementoDictation?.button?.(id)||'')+'</div></div>';
}
function daglijnChoice(id,label,choices,value,disabled=false){
 const selected=choices.find(([key])=>key===value);
 if(value&&!selected)choices=[[value,value],...choices];
 return '<div class="dl-choice-row"><label for="'+id+'">'+label+'</label><output aria-hidden="true">'+esc(selected?.[1]||choices[0][1])+' <span>›</span></output>'+
  '<select id="'+id+'" data-dl-picker="choice" data-dl-label="'+label+'" aria-haspopup="dialog" aria-expanded="false"'+(disabled?' disabled':'')+'>'+option(choices,value)+'</select></div>';
}
function daglijnSegments(id,label,choices,value,disabled=false){
 const legendIcon=id==='mementoEventRecurrence'?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9h15l-4-4M21 15H6l4 4"/></svg>':id==='mementoEventReminderMode'?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>':'';
 return '<fieldset class="dl-segments" data-dl-segments="'+id+'"><legend>'+legendIcon+label+'</legend><select id="'+id+'" hidden'+(disabled?' disabled':'')+'>'+option(choices,value)+'</select><div>'+
  choices.map(([key,title])=>'<button type="button" data-dl-segment="'+key+'" aria-pressed="'+(key===value)+'"'+(disabled?' disabled':'')+'>'+title+'</button>').join('')+'</div></fieldset>';
}
const appointmentReminderPresets=[[0,'Op tijdstip'],[5,'5 min'],[15,'15 min'],[30,'30 min'],[60,'1 uur'],[1440,'1 dag'],[10080,'1 week']];
function daglijnReminderRow(minutes){
 return '<div class="dl-reminder"><input type="number" min="0" max="10080" step="1" inputmode="numeric" data-dl-reminder value="'+esc(minutes)+'" aria-label="Minuten vooraf"><span>min vooraf</span><button type="button" data-dl-remove-reminder aria-label="Herinnering verwijderen">×</button></div>';
}
function daglijnReminderFields(minutes){
 const mode=minutes===undefined?'default':minutes.length?'custom':'off';
 const values=mode==='custom'?minutes:[30];
 return daglijnSegments('mementoEventReminderMode','Herinneringen',[['default','Standaard'],['custom','Eigen tijden'],['off','Uit']],mode)+
  '<fieldset id="mementoEventReminders"'+(mode==='custom'?'':' hidden disabled')+'><p id="mementoEventReminderSummary"></p><div class="dl-reminder-presets">'+
  appointmentReminderPresets.map(([value,label])=>'<button type="button" data-dl-reminder-preset="'+value+'" aria-pressed="'+values.includes(value)+'">'+label+'</button>').join('')+
  '</div><details><summary>Exacte tijden</summary><div id="mementoEventReminderRows">'+values.map(daglijnReminderRow).join('')+'</div><button type="button" class="life-btn" data-dl-add-reminder>＋ Herinnering</button></details></fieldset>';
}
function paintDaglijnReminderSummary(){
 const section=$('mementoEventReminders');if(!section)return;
 const values=[...section.querySelectorAll('[data-dl-reminder]')].map(input=>input.valueAsNumber);
 const limit=values.length>=8;
 section.querySelectorAll('[data-dl-reminder-preset]').forEach(button=>{
  const active=values.includes(Number(button.dataset.dlReminderPreset));
  button.setAttribute('aria-pressed',String(active));button.disabled=limit&&!active;
 });
 section.querySelector('[data-dl-add-reminder]').disabled=limit;
 $('mementoEventReminderSummary').textContent=values.filter(Number.isFinite).map(value=>appointmentReminderPresets.find(([n])=>n===value)?.[1]||value+' min').join(' · ');
}
function paintDaglijnRecurrenceSummary(){
 const recurrence=$('mementoEventRecurrence'),mode=$('mementoEventReminderMode');
 const reminders=mode?(mode.value==='custom'?$('mementoEventReminderSummary').textContent:mode.selectedOptions[0].textContent):'';
 $('mementoEventRecurrenceSummary').textContent=[recurrence.selectedOptions[0]?.textContent,reminders].filter(Boolean).join(' · ');
}
function daglijnTextSummary(id,label,value,body){
 const task=id==='lifeTaskNotes';
 const appointment=id==='mementoEventLocation'||id==='mementoEventNotes';
 const fallback=id==='mementoEventLocation'?'Locatie toevoegen':'Notitie toevoegen';
 const summary=task?taskEditorSummary(label,'note','<small>'+esc(value||'Geen notitie')+'</small>'):appointment?appointmentEditorSummary(label,id==='mementoEventLocation'?'location':'note','<small>'+esc(value||fallback)+'</small>'):'<span>'+label+'</span><small>'+esc(value)+'</small>';
 return '<details class="dl-text-field'+(task?' dl-task-fold':'')+'" data-dl-text-summary="'+id+'"><summary>'+summary+'</summary><div class="dl-fold-body">'+body+'</div></details>';
}
function daglijnNotes(id,value,maxLength){
 const body='<div class="life-form-field memento-appt-note" id="'+id+'Field"><div class="memento-appt-note-head"><label for="'+id+'">Notitie</label><div class="memento-appt-note-tools">'+
  '<button type="button" class="memento-appt-expand" data-memento-expand-notes="'+id+'" aria-expanded="false" aria-controls="'+id+'" aria-label="Notitie vergroten">⤢</button>'+(window.MementoDictation?.button?.(id)||'')+'</div></div>'+
  '<textarea id="'+id+'" rows="4" maxlength="'+maxLength+'">'+esc(value)+'</textarea></div>';
 return daglijnTextSummary(id,'Notitie',value,body);
}
function daglijnDeleteControl(kind,id){
 const name=kind==='task'?'Taak':'Afspraak';
 const action=kind==='task'?'data-life-task-delete':'data-memento-delete-event';
 const question=kind==='task'?'Taak naar de prullenbak verplaatsen?':'Deze afspraak verwijderen?';
 return '<details class="dl-manage-delete"><summary>'+name+' verwijderen</summary><p>'+question+'</p><div>'+
  '<button type="button" class="life-btn" data-dl-cancel-delete>Annuleren</button><button type="button" class="life-btn life-btn-danger" '+action+'="'+esc(id)+'" data-dl-confirmed-delete>Verwijderen</button></div></details>';
}
function daglijnAppointmentDuration(){
 const allDay=$('mementoEventAllDay').checked;
 const start=$('mementoEventTime').value,end=$('mementoEventEnd').value;
 $('mementoEventTime').disabled=allDay;$('mementoEventEnd').disabled=allDay;
 $('mementoEventTimes').hidden=allDay;
 const output=$('mementoEventDuration');$('mementoEventEnd').closest('.dl-field-control').classList.toggle('dl-empty-time',!end);
 const minutes=start&&end&&end>start?slotMinutes(end)-slotMinutes(start):0;
 const hours=Math.floor(minutes/60),rest=minutes%60;
 output.textContent=minutes?(hours?hours+' u'+(rest?' '+rest+' min':''):rest+' min'):start&&!end?'Geen eindtijd · 30 min':'';
 output.hidden=allDay||!output.textContent;output.parentElement.hidden=output.hidden;
}
function appointmentEditorSummary(label,icon,preview=''){
 const paths={bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',location:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6',manage:'M12 5h.1M12 12h.1M12 19h.1',done:'M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1 9 3 3 5-6'};
 if(!paths[icon])return taskEditorSummary(label,icon,preview);
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[icon]+'"/></svg><span class="dl-task-summary-label">'+esc(label)+'</span>'+preview;
}
function editAppointment(id=null,date=today(),prefillTitle='',prefillNotes='',scope='occurrence'){
 const resolved=id?resolveAppointment(id):null;
 const event=(resolved?(scope==='series'?resolved.series:resolved.event):null)||{title:prefillTitle,date,allDay:false,time:'09:00',endTime:'',location:'',notes:prefillNotes};
 modal={mode:'memento-appointment',id,scope};
 showDialog(id?'Afspraak bewerken':'Afspraak toevoegen','',
 '<form id="mementoAppointmentForm" class="memento-appointment-v2 dl-editor dl-appointment-editor">'+
 daglijnEditorTitle('mementoEventTitle','Afspraak',event.title||'','Wat staat er gepland?','Alleen in Memento')+
 (resolved?.key?daglijnChoice('mementoEventScope','Wijzigen of verwijderen',[['occurrence','Alleen dit voorkomen'],['series','Hele reeks']],scope):'')+
 '<section class="dl-editor-planning dl-appointment-planning"><div class="dl-section-head"><h3>Wanneer</h3><label class="dl-all-day"><span>Hele dag</span><input id="mementoEventAllDay" type="checkbox" '+(event.allDay?'checked':'')+'></label></div>'+
 daglijnField('mementoEventDate','Datum','date',event.date||today(),{required:true,format:'long'})+
 '<div class="memento-appt-times" id="mementoEventTimes">'+daglijnField('mementoEventTime','Begintijd','time',event.time||'09:00',{required:true})+'<span class="dl-appointment-arrow" aria-hidden="true">→</span>'+daglijnField('mementoEventEnd','Eindtijd','time',event.endTime||'')+'</div>'+
 '<div class="dl-appointment-duration-line"><output id="mementoEventDuration" class="dl-event-duration"></output>'+dayIcon('clock')+'</div></section>'+
 '<details class="dl-editor-fold dl-appointment-recurrence"><summary>'+appointmentEditorSummary('Herhaling & herinneringen','bell','<small id="mementoEventRecurrenceSummary"></small>')+'</summary><div class="dl-fold-body">'+
 daglijnSegments('mementoEventRecurrence','Herhalen',[['none','Niet herhalen'],['weekly','Wekelijks'],['monthly','Maandelijks'],['yearly','Jaarlijks']],event.recurrence||'none',Boolean(resolved?.key&&scope!=='series'))+
 (nativeAndroid()?daglijnReminderFields(event.nativeReminderMinutes):'')+
 '</div></details><div class="dl-editor-details">'+
 daglijnTextSummary('mementoEventLocation','Locatie',event.location||'','<div class="life-form-field"><label for="mementoEventLocation">Locatie</label><input id="mementoEventLocation" maxlength="250" value="'+esc(event.location||'')+'"></div>')+
 daglijnNotes('mementoEventNotes',event.notes||'',8000)+
 '</div>'+
 '<label class="memento-appt-check wide">'+appointmentEditorSummary('Afgerond','done')+'<input id="mementoEventDone" type="checkbox" '+(event.done?'checked':'')+'></label>'+
 (id?'<details class="memento-appt-manage wide"><summary>'+appointmentEditorSummary('Beheer','manage','<small>Opvolgen · verwijderen</small>')+'</summary><button type="button" class="life-btn" data-followup-start="appointment" data-followup-id="'+esc(id)+'">Slim opvolgen</button>'+daglijnDeleteControl('appointment',id)+'</details>':'')+
 '<p id="mementoAppointmentError" class="memento-appt-error wide" role="alert" hidden></p></form>'+(id?followupHistory('appointment',id,event):''),
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-primary" form="mementoAppointmentForm"'+(id?'':' data-dl-create')+'>'+(id?'Opslaan':'Afspraak toevoegen')+'</button>','editor');
 daglijnAppointmentDuration();
 paintDaglijnReminderSummary();paintDaglijnRecurrenceSummary();
}
function saveAppointment(id){
 const title=$('mementoEventTitle').value.trim(),date=$('mementoEventDate').value,
 allDay=$('mementoEventAllDay').checked,time=allDay?'':$('mementoEventTime').value,
 endTime=allDay?'':$('mementoEventEnd').value;
 if(!title||!date||!validDate(date)||(!allDay&&!isTime(time))||(endTime&&!isTime(endTime))||(endTime&&endTime<=time)){
  const message='Controleer de titel, datum en begintijd. Eindtijd moet na begintijd liggen.';
  const error=$('mementoAppointmentError');if(error){error.textContent=message;error.hidden=false;error.scrollIntoView({block:'nearest'});}
  status(message,false,true);return;
 }
 const reminderMode=nativeAndroid()?$('mementoEventReminderMode')?.value:undefined;
 let nativeReminderMinutes=reminderMode==='off'?[]:undefined;
 if(reminderMode==='custom'){
  nativeReminderMinutes=[...$('mementoEventReminderRows').querySelectorAll('[data-dl-reminder]')].map(input=>input.valueAsNumber);
  if(!nativeReminderMinutes.length||nativeReminderMinutes.length>8||nativeReminderMinutes.some(n=>!Number.isInteger(n)||n<0||n>10080)){
   const error=$('mementoAppointmentError');error.textContent='Kies 1 tot 8 herinneringen, elk van 0 tot 10080 minuten.';error.hidden=false;error.scrollIntoView({block:'nearest'});
   status(error.textContent,false,true);return;
  }
 }
 const resolved=id?resolveAppointment(id):null,old=resolved?.series,scope=$('mementoEventScope')?.value||'series',done=Boolean($('mementoEventDone').checked),recurrence=$('mementoEventRecurrence').value;
 if(!window.MementoAppointmentRecurrence.rules.includes(recurrence))return;
 const item={...(old||{id:uid(),createdAt:new Date().toISOString()}),title,date,allDay,time,endTime,done,completedAt:done?((scope==='occurrence'?resolved?.event:old)?.completedAt||new Date().toISOString()):'',
 location:$('mementoEventLocation').value.trim(),notes:$('mementoEventNotes').value.trim(),recurrence};
 if(reminderMode!==undefined){if(nativeReminderMinutes===undefined)delete item.nativeReminderMinutes;else item.nativeReminderMinutes=nativeReminderMinutes;}
 const exceptionReminders=reminderMode===undefined?old?.exceptions?.[resolved?.key]?.nativeReminderMinutes:nativeReminderMinutes;
 if(mutate(()=>{if(resolved?.key&&scope==='occurrence'){const {title,date,allDay,time,endTime,done,completedAt,location,notes}=item;(old.exceptions||={})[resolved.key]={title,date,allDay,time,endTime,done,completedAt,location,notes,...(exceptionReminders!==undefined?{nativeReminderMinutes:exceptionReminders}:{})};}
 else if(old)state.appointments[state.appointments.findIndex(x=>x.id===old.id)]=item;else {state.appointments.push(item);trackConversion(item,'appointment')}},'Afspraak opgeslagen.')){
  closeDialog();window.MementoGoogleCalendar?.refreshAgenda?.();
 }else{const error=$('mementoAppointmentError');if(error){error.textContent='Opslaan is niet gelukt. Je invoer staat nog in dit formulier. Probeer opnieuw.';error.hidden=false;error.scrollIntoView({block:'nearest'});}}
}
function deleteAppointment(id,scope='series',confirmed=false){
 const r=resolveAppointment(id);if(!r)return;
 const only=r.key&&scope==='occurrence';
 if(!confirmed&&!confirm((only?'Alleen dit voorkomen van ':'')+'Afspraak ‘'+r.event.title+'’'+(!only&&r.series.recurrence&&r.series.recurrence!=='none'?' (hele reeks)':'')+' verwijderen uit Memento?'))return;
 if(mutate(()=>{if(only)(r.series.exceptions||={})[r.key]={cancelled:true};else state.appointments=localAppointments().filter(x=>x.id!==r.series.id)},'Lokale afspraak verwijderd.',true)){closeDialog();window.MementoGoogleCalendar?.refreshAgenda?.()}
}
function trackConversion(item,kind){const n=state.notes.find(x=>x.id===modal?.sourceNoteId);if(n){item.sourceNoteId=n.id;n.conversions=n.conversions||[];n.conversions.push({kind,id:item.id,at:new Date().toISOString()})}}
function convertNote(id,kind,passage=""){
 const n=state.notes.find(x=>x.id===id&&!x.deletedAt);if(!n)return;if((n.conversions||[]).some(x=>x.kind===kind)&&!confirm('Deze notitie is al eerder verwerkt als '+kind+'. Nogmaals verwerken?'))return;
 if(kind==='appointment'){editAppointment(null,today(),n.title,n.body);modal.sourceNoteId=id;return}
 if(kind==='task'){
  if(passage.length>5000){status('Selecteer een passage van maximaal 5000 tekens.',false,true);return}
  if(!passage.trim()||!n.body.includes(passage)){status('Selecteer eerst een passage in de notitie.',false,true);return}editTask();$('lifeTaskTitle').value=passage.slice(0,180);$('lifeTaskNotes').value=passage.length>180?passage:'';$('lifeTaskNotes').dispatchEvent(new Event('input',{bubbles:true}));modal.sourceNoteId=id;$('lifeDialogTitle').textContent='Taakvoorstel uit notitie';dialog.querySelector('.life-dialog-description').textContent='Alleen de geselecteerde passage. Na Opslaan is dit een open taak met een teruglink.';
  return;
 }
 if(kind==='wish'){
  editWish();$('lifeWishTitle').value=n.title;$('lifeWishNotes').value=n.body||'';$('lifeWishNotes').dispatchEvent(new Event('input',{bubbles:true}));modal.sourceNoteId=id;
 }
}
function openMementoNoteAI(id){
 const hub=window.MementoAIHub;
 if(!hub){status('AI Hub is niet geladen. Vernieuw Memento.',false,true);return}
 modal={mode:'ai-hub',id};
 hub.open(id,{read:()=>state,write:fn=>window.MementoKnowledgeBridge.write(fn),dialog,show:showDialog,close:closeDialog,edit:noteId=>{if(setView('notes'))window.MementoKnowledge?.editNote?.(noteId)},showNote:noteId=>{if(setView('notes'))window.MementoKnowledge?.showNote?.(noteId)}});
}
function saveSharedNote(raw){
 const body=String(raw||'').trim();if(!body)return false;
 const core=window.MementoKnowledgeCore;
 const title=body.split(/[\r\n]/)[0].trim().slice(0,84);
 noteTab='active';noteCategoryFilter='all';
 return mutate(()=>state.notes.unshift(core?.makeNote?core.makeNote({body,collectionId:'inbox'},state):{
  id:uid(),title,body,category:'Inbox',createdAt:new Date().toISOString(),deletedAt:'',sourceUrl:''
 }), 'Notitie opgeslagen in Inbox.');
}
function googleEventDay(e,iso){
 const start=e.start?.date||e.start?.dateTime;if(!start)return false;
 const toDay=t=>{if(!t)return '';if(/^\d{4}-\d{2}-\d{2}$/.test(t))return t;const d=new Date(t);return Number.isNaN(d.valueOf())?'':formatISO(d)};
 const sd=toDay(start);const end=e.end?.date||e.end?.dateTime;
 if(!end)return sd===iso;
 const until=e.end?.date?toDay(end):toDay(new Date(new Date(end).getTime()-1).toISOString());
 return iso>=sd&&iso<=(e.end?.date?formatISO(new Date(parseDate(until).getTime()-86400000)):until);
}

function dayNoteControl(e,title){
 const linked=state.notes.find(n=>n.id===e.sourceNoteId&&!n.deletedAt);
 const body=String(e.notes||linked?.body||'').trim();
 if(!body&&!linked)return '';
 return '<details class="memento-day-note"><summary aria-label="'+esc('Notitie bekijken: '+title)+'" title="Notitie"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></summary><div class="memento-day-note-content"><strong>Notitie</strong>'+(body?'<p>'+esc(body)+'</p>':'')+(linked?'<button type="button" data-life-source-note="'+esc(linked.id)+'">Open gekoppelde notitie</button>':'')+'</div></details>';
}
function renderUnifiedAppointmentItem(e,source,options={}){
 const local=source==='local',date=appointmentDate(e,source),done=appointmentCompletion(e,source).done;
 const raw=local?'':e.start?.dateTime,parsed=raw?new Date(raw):null;
 const time=local?(e.allDay?'Hele dag':e.time||''):e.start?.date?'Hele dag':parsed&&!Number.isNaN(parsed.valueOf())?new Intl.DateTimeFormat('nl-NL',{hour:'2-digit',minute:'2-digit'}).format(parsed):'';
 const title=String(e.title||e.summary||'Afspraak');
 const carried=Boolean(options.carried&&date<today());
 const googleLink=!local&&/^https:\/\/(calendar\.google\.com|www\.google\.com)\//.test(e.htmlLink||'');
 const label=local?'':'Google';

 if(options.dayCard){
  const titleControl=local?'<button type="button" class="memento-v3-title" data-memento-edit-event="'+esc(e.id)+'">'+esc(title)+'</button>':'<strong>'+esc(title)+'</strong>';
  const meta=[carried?'Oorspr. '+fmt(date):'',local?'Afspraak':'Google',e.location||(!local?'Google Agenda':''),done?'Afgerond':''].filter(Boolean);
  const menu='<details class="life-task-menu memento-v3-menu"><summary title="Opties" aria-label="'+esc('Opties voor '+title)+'">⋮</summary><div class="life-task-actions">'+
   (local?'<button type="button" data-memento-edit-event="'+esc(e.id)+'">Bewerken</button>':'')+'<button type="button" data-followup-start="'+(local?'appointment':'google')+'" data-followup-id="'+esc(e.id)+'">Slim opvolgen</button>'+
   (local?'<button type="button" class="life-task-delete" data-memento-delete-day-event="'+esc(e.id)+'">Verwijderen</button>':googleLink?'<a href="'+esc(e.htmlLink)+'" target="_blank" rel="noopener noreferrer">Open in Google Agenda</a>':'')+
   '</div></details>';
  return '<article class="memento-unified-event memento-v3-card memento-appointment-card d5-card'+(options.timeline?' dl-timed-row':'')+(done?' memento-event-done':'')+(carried?' memento-event-carried':'')+'">'+
   (options.timeline?'<span class="dl-time-rail">'+esc(time)+'</span>':'')+
   '<button type="button" role="checkbox" aria-checked="'+done+'" class="memento-event-complete" data-memento-complete-event="'+esc(e.id)+'" data-memento-event-source="'+source+'" aria-label="'+esc((done?'Heropen afspraak: ':'Afvinken: ')+title)+'">'+(done?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>':'')+'</button>'+
   '<div class="memento-unified-info">'+titleControl+
   '<div class="memento-v3-bottom">'+(time||meta.length?'<small class="d5-meta">'+(time&&!options.timeline?'<span class="memento-unified-time d5-date-label">'+esc(time)+'</span>':'')+
   meta.map(v=>'<span class="d5-meta-part'+(carried?' memento-event-original':'')+'">'+esc(v)+'</span>').join('')+'</small>':'')+(local?dayNoteControl(e,title):'')+'</div></div>'+
   '<div class="memento-event-actions">'+menu+'</div></article>';
 }
 return '<div class="memento-unified-event'+(done?' memento-event-done':'')+(carried?' memento-event-carried':'')+'">'+
 '<button type="button" role="checkbox" aria-checked="'+done+'" class="memento-event-complete" data-memento-complete-event="'+esc(e.id)+'" data-memento-event-source="'+source+'" aria-label="'+esc((done?'Heropen afspraak: ':'Afvinken: ')+title)+'">'+(done?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>':'')+'</button>'+
 '<span class="memento-unified-time">'+esc(time||'—')+'</span><div class="memento-unified-info"><strong>'+esc(title)+'</strong>'+(carried?'<small class="memento-event-original">'+(done?'Oorspronkelijk ':'Nog open · oorspronkelijk ')+esc(fmt(date))+'</small>':'')+(e.location?'<small>'+esc(e.location)+'</small>':'')+(label||done?'<small>'+esc([label,done?'Afgerond':''].filter(Boolean).join(' · '))+'</small>':'')+'</div>'+
 '<div class="memento-event-actions">'+(local?'<button class="memento-edit-event" type="button" data-memento-edit-event="'+esc(e.id)+'" aria-label="'+esc('Afspraak bewerken: '+title)+'">Bewerk</button>':googleLink?'<a class="memento-edit-event" href="'+esc(e.htmlLink)+'" target="_blank" rel="noopener noreferrer">Google ↗</a>':'')+'</div></div>';
}
function paintTodayAppointments(){
 if(view!=='today')return;
 for(const host of root.querySelectorAll('[data-memento-completed-appointments]')){
  const day=host.dataset.mementoCompletedAppointments;
  const remote=window.MementoGoogleCalendar?.getUpcomingForDay?.(day)||[];
  const done=appointmentItemsForDay(day,remote).filter(item=>item.done);
  host.innerHTML=done.length?'<div class="memento-unified-list">'+done.map(item=>renderUnifiedAppointmentItem(item.x,item.source,{carried:item.carried,dayCard:true})).join('')+'</div>':'';
  const group=host.closest('details'),count=Number(group.dataset.completedTasks||0)+done.length;
  group.hidden=!count;group.querySelector('[data-memento-done-count]').textContent=count;
 }
 paintDayTimeline();
}

window.MementoFitnessBridge={read:()=>state.fitness||window.MementoFitnessCore.empty(),checkin:date=>{const j=window.MementoKnowledgeCore?.findJournal?.(state,date)?.journal||{};const core=window.MementoKnowledgeCore,energy=core.ritualMetric(j,'energy'),sleep=core.ritualMetric(j,'sleepQuality');return {energy:energy.scale==='legacy-10'?energy.value??null:null,energyLevel:energy.scale==='ritual-ordinal-5'?energy.value??null:null,sleepQuality:sleep.scale==='legacy-10'?sleep.value??null:null,sleepLevel:sleep.scale==='ritual-ordinal-5'?sleep.value??null:null,pain:core.ritualComparable(j,'pain')??null,sleepMinutes:core.ritualMetric(j,'sleepMinutes').value??null};},replace:fitness=>{if(blocked)return false;const before=state.fitness;state.fitness=fitness;if(!save()){state.fitness=before;return false}return true},open:()=>openLifeView('fitness'),bookingsForDay:d=>state.fitness?.bookings.filter(b=>b.status==='planned'&&b.date===d)||[],dayHTML:(d,carry=false)=>window.MementoFitness?.dayHTML(state.fitness,d,carry)||''};
window.MementoKnowledgeBridge={
 openJournalInQuality:date=>{if(!openLifeView('quality'))return false;return window.MementoQuality?.openJournal?.(date);},
 read:()=>state,
 addRecipeIngredients:(rows)=>{if(!Array.isArray(rows)||!rows.length)return false;return mutate(()=>{for(const row of rows){if(!row.name?.trim())continue;const title=row.name.trim().slice(0,180),quantity=[row.amount,row.unit].filter(Boolean).join(' ').slice(0,180);const existing=state.groceries.find(g=>!oneOff(g)&&!g.deletedAt&&g.list==='groceries'&&g.title.toLowerCase()===title.toLowerCase()&&String(g.quantity||'')===quantity);if(existing){existing.needed=true;existing.bought=false}else state.groceries.push({id:uid(),title,quantity,category:'Overig',notes:'',list:'groceries',needed:true,bought:false,favorite:false,deletedAt:''});}},'Ingrediënten op je boodschappenlijst gezet.',true);},
 write:(fn,token)=>{
  if(blocked)return false;
  const before=clone(state);
  try{fn(state)}catch(e){state=before;status(e.message||'Deze notitie kan niet worden opgeslagen.',false,true);return false}
  if(!save(token)){state=before;return false}
  return true;
 },
 convert:(id,kind,passage)=>convertNote(id,kind,passage),
 openAI:id=>openMementoNoteAI(id),
 openRelated:(kind,id)=>{
  const destination={note:'notes',task:'tasks',wish:'wishes',appointment:'agenda'}[kind];
  const records={note:state.notes,task:state.tasks,wish:state.wishes,appointment:state.appointments}[kind];
  if(!destination||!records.some(x=>x.id===id)||!openLifeView(destination))return false;
  if(kind==='note'){window.MementoKnowledge?.showNote?.(id);return true}
  if(kind==='task'){detail(id);return true}
  if(kind==='wish'){return openKompasWish(id)}
  if(kind==='appointment'){editAppointment(id);return true}
 }
};
window.MementoLife={
 trashEntries:()=>{const labels={tasks:'Taak',notes:'Notitie',groceries:'Boodschap',wishes:'Aankoopwens',templates:'Bewaarde taak',checklists:'Checklist',fitness:'Training'},entries=[];for(const kind of Object.keys(labels)){const items=kind==='fitness'?state.fitness?.sessions:state[kind];for(const item of items||[])if(item.deletedAt)entries.push({domain:'life',kind,id:item.id,title:item.title||item.name||labels[kind],label:labels[kind],date:item.deletedAt});}const finance=window.MementoFinanceTrashBridge?.read();const fLabels={transactions:'Transactie',bills:'Vaste last',goals:'Spaardoel',receipts:'Bon',research:'Onderzoeksdossier'};for(const [kind,items] of Object.entries(finance?.trash||{}))for(const entry of items||[]){const item=entry.item;entries.push({domain:'finance',kind,id:entry.id,title:item.description||item.name||item.product||item.store||fLabels[kind]||'Item',label:fLabels[kind]||kind,date:entry.deletedAt});}return entries.sort((a,b)=>String(b.date).localeCompare(String(a.date)));},
 restoreTrash:(domain,kind,id)=>{if(domain==='finance')return window.MementoFinancePeriodBridge?.restoreTrash(kind,id)===true;if(domain!=='life'||blocked||!['tasks','notes','groceries','wishes','templates','checklists','fitness'].includes(kind))return false;const records=kind==='fitness'?state.fitness?.sessions:state[kind],item=records?.find(x=>x.id===id&&x.deletedAt);if(!item)return false;try{const candidate=clone(state),items=kind==='fitness'?candidate.fitness.sessions:candidate[kind];items.find(x=>x.id===id).deletedAt='';validate(candidate);window.MementoKnowledgeCore?.validate(candidate);window.MementoKnowledgeWorkspace?.validate(candidate);return mutate(()=>{state=candidate},'Item hersteld.',true);}catch(e){status(e.message||'Herstellen mislukt.',false,true);return false;}},
 saveSharedText:({kind,text,title,url}={})=>{
  if(!window.Capacitor?.isNativePlatform?.()||document.body.classList.contains('pin-locked')||window.MementoAndroidPin?.locked?.()||blocked||modal||window.MementoFitness?.hasPending?.()||window.MementoKnowledge?.hasPending?.())return false;
  const body=String(text||'').trim();if(!body||body.length>20000)return false;
  if(kind==='note')return saveSharedNote(body);
  if(kind==='wish'){
   const name=String(title||'').trim().slice(0,180),link=safeLink(String(url||''));
   if(!name||!link)return false;
   return mutate(()=>state.wishes.push({id:uid(),title:name,url:link,notes:body.slice(0,5000),budget:0,status:'idea',sourceUrl:''}),'Aankoopwens opgeslagen.',true);
  }
  return false;
 },
 openWish:id=>{
  const w=state.wishes.find(x=>x.id===id);
  if(!w){status('De oorspronkelijke aankoopwens ontbreekt; het dossier blijft bewaard.',false,true);return false}
  if(w.deletedAt&&!confirm('Deze aankoopwens staat in de prullenbak. Herstellen en openen?'))return false;
  if(!openLifeView('wishes'))return false;
  if(w.deletedAt&&!mutate(()=>{w.deletedAt=''},'Aankoopwens hersteld.'))return false;
  return openKompasWish(id);
 },openKompas:()=>openLifeView('wishes'),notifyKompas:(message,error=false)=>{if(area!=='life'||view!=='wishes')return false;status(message,false,error);return true},openResearchWish:openKompasResearchWish,openResearchDossier:openKompasResearchDossier,openPurchaseResearch:openKompasPurchaseResearch,hasPendingResearch:()=>Boolean(kompasResearchContext&&window.MementoResearch?.dirty?.()),shoppingBack:()=>view==='groceries'&&area==='life'&&exitShoppingMode(),kompasBack:()=>{if(area!=='life'||view!=='wishes'||!kompasOpenId&&!kompasResearchContext)return false;closeKompasWish();return true},wishContext:id=>{const w=state.wishes.find(x=>x.id===id);return w?{id:w.id,title:w.title,budget:w.budget||'',notes:w.notes||'',url:w.url||'',revision:w.kompasRevision||0,researchId:w.researchId||'',deleted:Boolean(w.deletedAt)}:null},researchDeleted:()=>{kompasResearchContext=null;render();},openTrash:()=>{if(!openLifeView('backup'))return false;openPermanentTrashDialog();return true;},purchaseContext:id=>{const g=state.groceries.find(x=>x.id===id);return g?{id:g.id,deleted:Boolean(g.deletedAt),list:shoppingListOf(g)}:null},linkPurchaseResearch:(id,researchId,result)=>{const g=state.groceries.find(x=>x.id===id&&!x.deletedAt);return g?mutate(()=>{g.researchId=researchId;g.researchSummary=String(result||'').slice(0,30000)}):false},getLocalAppointments:()=>localAppointments(),getLocalAppointmentsForDay:localAppointmentsForDay,getGoogleRefreshStart:googleRefreshStart,rememberGoogleAppointments,appointmentItemsForDay,appointmentCompletion,renderAppointmentItem:renderUnifiedAppointmentItem,paintTodayAppointments,exportBackup,captureCloudArchive,restoreCloudArchive:async file=>{if(!cloudCaptureAllowed()||!await window.MementoCompleteBackup.isEncrypted(file))throw Error('Versleutelde back-up niet beschikbaar.');return importCompleteBackup(file,{cloud:true});},refreshBackupStatus,openBackup:()=>openLifeView('backup'),linkResearch:(id,researchId,result)=>{const w=state.wishes.find(x=>x.id===id&&!x.deletedAt);if(!w)return false;return mutate(()=>{w.researchId=researchId;w.researchSummary=String(result||'').slice(0,30000);if(w.status!=='bought')w.status='research';const g=state.groceries.find(g=>g.id===w.kompasPurchaseId&&!g.deletedAt&&g.sourceWishId===w.id);if(g){g.researchId=researchId;g.researchSummary=w.researchSummary;}})}};

/* Search routes to existing editors without writing or changing storage. */
window.MementoGlobalSearchLifeOpen=(kind,id,date)=>{
 const destination={groceries:'groceries',templates:'tasks',fitness:'fitness','appointments-google':'agenda',tasks:'tasks'}[kind];
 if(!destination)return false;
 const records={groceries:state.groceries,templates:state.templates,tasks:state.tasks}[kind];
 if(records&&!records.some(x=>x.id===id&&!x.deletedAt)||!openLifeView(destination))return false;
 if(kind==='groceries')editGrocery(id);
 if(kind==='templates'){taskView('Bewaard');taskTab='saved';render();editTask(id,null,true);}
 if(kind==='tasks')detail(id);
 return true;
};
const MEMENTO_ASSISTANT_UNDO='memento_assistant_undo_v1';
window.MementoAssistantBridge={
 read:()=>state,
 undoInfo:()=>{
  try{const data=JSON.parse(localStorage.getItem(MEMENTO_ASSISTANT_UNDO)||'null');return data?.format==='memento-life-assistant-undo'&&data.version===1&&Array.isArray(data.changes)&&data.changes.length?data:null;}catch{return null}
 },
 apply:(proposal,selected)=>{
  if(blocked||!storageGuard)throw Error('Leven-opslag is niet schrijfbaar. Bewaar je gegevens en herlaad de app.');
  const C=window.MementoAssistantCore;if(!C)throw Error('Assistentmodule ontbreekt. Vernieuw Memento.');
  const token=storageGuard.beginOperation();
  try{
   const plan=C.prepare(state,proposal,selected);
   if(!plan.changes.length)throw Error('Geen wijzigingen geselecteerd.');
   const next=validate(plan.next);window.MementoKnowledgeCore?.validate(next);window.MementoKnowledgeWorkspace?.validate(next);
   const history={format:'memento-life-assistant-undo',version:1,appliedAt:new Date().toISOString(),changes:plan.changes};
   storageGuard.commit({life:JSON.stringify(next)},{token,extra:{[MEMENTO_ASSISTANT_UNDO]:JSON.stringify(history)}});
   state=next;undo=null;render();status(plan.changes.length+' wijzigingen verwerkt. Aanpassen kan per item.');
   return plan.changes.length;
  }finally{storageGuard.endOperation(token)}
 },
 undo:()=>{
  if(blocked||!storageGuard)throw Error('Leven-opslag is niet schrijfbaar.');
  const data=window.MementoAssistantBridge.undoInfo();if(!data)throw Error('Geen herstelbare bulkbewerking gevonden.');
  const C=window.MementoAssistantCore;
  const token=storageGuard.beginOperation();
  try{
   const next=validate(C.reverse(state,data));window.MementoKnowledgeCore?.validate(next);window.MementoKnowledgeWorkspace?.validate(next);
   storageGuard.commit({life:JSON.stringify(next)},{token,extra:nativeResetExtra({[MEMENTO_ASSISTANT_UNDO]:null})});
   state=next;undo=null;render();status(data.changes.length+' wijzigingen hersteld.');
   return data.changes.length;
  }finally{storageGuard.endOperation(token)}
 }
};

function submitFastTask(){
 const input=$('lifeFastTaskTitle'),title=input?.value.trim();if(!title||title.length>180)return false;
 const choice=$('lifeFastTaskDate').value;let date='';if(choice==='today'||choice==='tomorrow'){const d=parseDate(today());if(choice==='tomorrow')d.setDate(d.getDate()+1);date=formatISO(d)}
 const category=categories.includes(categoryFilter)?categoryFilter:'Persoonlijk';
 const ok=mutate(()=>state.tasks.unshift({id:uid(),title,notes:'',kind:'task',category,room:'Hele huis',repeat:'none',repeatDays:4,date,focusDate:'',priority:false,done:false,archived:false,deletedAt:'',lastDone:'',steps:[],history:[],sourceUrl:''}),'Taak toegevoegd.',true);
 if(ok)$('lifeFastTaskTitle')?.focus();return ok;
}
function dayTaskPlacement(t,now=today()){
 const slot=taskTimelineSlot(t);
 if(slot&&slot.date>=now)return {day:slot.date,kind:'time'};
 if(t.date&&t.date<now||slot&&slot.date<now&&(!t.date||t.date<=now))return {day:now,kind:'late'};
 return {day:t.focusDate===now?now:t.date,kind:'free'};
}
function dayIcon(name){const paths={search:'M21 21l-5-5M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15',plus:'M12 5v14M5 12h14',clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3-2v4m8-4v4M3 11h18',sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4'};return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';}
function daglijnTaskFocus(task){
 const id=esc(task.id),steps=task.steps||[],done=steps.filter(step=>step.done).length;
 const date=task.date===today()?'Vandaag':task.date?fmt(task.date):'Geen datum';
 const time=taskTimelineSlot(task)?.time;
 return '<section class="dl-task-focus" aria-label="'+esc(task.title)+'"><small>'+esc(task.category||'Persoonlijk')+'</small>'+
  '<header><h3>Checklist</h3>'+(steps.length?'<span>'+done+' / '+steps.length+' stappen</span>':'')+'</header>'+
  (steps.length?'<progress max="'+steps.length+'" value="'+done+'" aria-label="Checklistvoortgang"></progress>':'')+
  steps.map((step,index)=>'<label class="dl-focus-step"><input type="checkbox" data-dl-check-step="'+index+'" data-task-id="'+id+'"'+(step.done?' checked':'')+'><span>'+esc(step.text)+'</span></label>').join('')+
  '<form class="dl-focus-add" data-dl-add-focus-step="'+id+'"><input name="step" placeholder="Stap toevoegen" aria-label="Checkliststap toevoegen" maxlength="300" required><button type="submit" aria-label="Stap toevoegen">＋</button></form>'+
  '<button type="button" class="dl-focus-timer" data-dl-open-timer="'+id+'">'+dayIcon('clock')+'<span>Tijdmeting'+(task.planning?.estimateMinutes?'<small>'+task.planning.estimateMinutes+' min geschat</small>':'')+'</span><span aria-hidden="true">›</span></button>'+
  '<div class="dl-focus-schedule"><label class="dl-focus-date">'+dayIcon('calendar')+'<span>Plandatum<strong>'+esc(date)+'</strong></span><input type="date" aria-label="Plandatum" data-dl-picker="date" data-dl-label="Plandatum" data-dl-task-deadline="'+id+'" aria-haspopup="dialog" value="'+esc(task.date||'')+'"></label>'+
  (!task.done?'<button type="button" data-dr-plan="'+id+'">'+dayIcon('clock')+'<span>Uitvoeringstijd<strong>'+esc(time||'Kies tijd')+'</strong></span></button>':'')+'</div>'+
  (task.notes?'<div class="dl-focus-note"><small>Notitie</small><p>'+esc(task.notes)+'</p></div>':'')+
  sourceLink(task)+(task.sourceNoteId?'<button type="button" data-life-source-note="'+esc(task.sourceNoteId)+'">Bronnotitie ↗</button>':'')+
  '<div class="dl-focus-actions"><button type="button" data-life-edit-task="'+id+'">Bewerken</button><button type="button" data-followup-start="task" data-followup-id="'+id+'">Opvolgen</button><button type="button" class="life-btn life-btn-primary" data-life-complete="'+id+'">'+(task.done?'Weer openen':'Afronden')+'</button></div></section>';
}
function addDaglijnFocusStep(form){
 const field=form.elements.step,text=field.value.trim(),task=state.tasks.find(t=>t.id===form.dataset.dlAddFocusStep&&!t.deletedAt);
 if(!task||!text)return;
 field.value='';
 if(mutate(()=>task.steps.push({text,done:false}),'Checklist bijgewerkt.'))root.querySelector('.dl-focus-add input')?.focus({preventScroll:true});
 else field.value=text;
}
function taskRow(t){
 const late=lateLabel(t),finished=t.done,focus=t.focusDate===today(),inDay=view==='today'||(view==='tasks'&&taskTab==='open');
 const meta=[esc(t.category||'Persoonlijk')];
 if(t.room&&t.room!=='Hele huis')meta.push(esc(t.room));
 if(t.kind==='routine'&&t.repeat!=='none')meta.push('↻ '+esc(repeatLabel(t)));
 if(late&&t.date&&!inDay)meta.push(esc(fmt(t.date)));
 if(late)meta.push('<span class="life-late-text">'+esc(late)+'</span>');
 else if(t.date&&!inDay)meta.push(fmt(t.date));
 if(!inDay&&t.planning?.estimateMinutes)meta.push(t.planning.estimateMinutes+' min geschat');
 if(t.steps?.length)meta.push(t.steps.filter(x=>x.done).length+' van '+t.steps.length+' stappen');
 if(t.priority)meta.push('<span class="life-priority-label">★ Belangrijk</span>');
 const actions=t.deletedAt?'<button type="button" class="life-focus" data-life-task-restore="'+esc(t.id)+'">Terugzetten</button>':t.archived?'<button type="button" class="life-focus" data-life-restore="'+esc(t.id)+'">Terugzetten</button>':!finished?'<button type="button" data-life-focus="'+esc(t.id)+'">'+(focus?'Uit Vandaag halen':'＋ Vandaag')+'</button><button type="button" data-life-star="'+esc(t.id)+'">'+(t.priority?'Minder belangrijk':'★ Belangrijk')+'</button>':'';

 if(inDay){
  const placement=dayTaskPlacement(t),slot=taskTimelineSlot(t),timed=!finished&&placement.kind==='time';
  const dateLabel=!timed&&late&&t.date?new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short'}).format(parseDate(t.date)):finished?slot?.time:'';
  // Mijn dag is an execution view: organizational metadata stays in task details.
  const dayMetaHTML=view==='tasks'?taskSuggestionMeta(t,late):(dateLabel?'<span class="d5-date-label">'+esc(late?'Oorspr. '+dateLabel:dateLabel)+'</span>':'')+(timed&&late&&t.date?'<span class="d5-meta-part d5-deadline">Deadline '+esc(fmt(t.date))+'</span>':'')+(late?'<span class="life-late-text d5-meta-part">'+esc(late)+'</span>':'')+
   (!late&&t.steps?.length?'<span>Checklist</span>':'')+(!late&&t.planning?.estimateMinutes?'<span>'+t.planning.estimateMinutes+' min</span>':'');
  const note=Boolean(dayNoteControl(t,t.title));
  const menu='<details class="life-task-menu memento-v3-menu'+(note?' d7-note-available':'')+'"><summary title="'+(note?'Opties · notitie beschikbaar':'Opties')+'" aria-label="'+esc('Opties voor '+t.title+(note?' · notitie beschikbaar':''))+'">⋮</summary><div class="life-task-actions"><strong class="dl-menu-title">'+esc(t.title)+'</strong>'+
   (view==='tasks'?actions+'<button type="button" data-life-duplicate="'+esc(t.id)+'">Dupliceren</button>':'')+
   (note?'<button type="button" data-d7-task-note="'+esc(t.id)+'">Notitie bekijken</button>':'')+
   '<button type="button" data-life-edit-task="'+esc(t.id)+'">Bewerken</button>'+
   (!finished?'<button type="button" data-dr-plan="'+esc(t.id)+'">'+(timed?'Tijd wijzigen · '+slot.time:'Tijd inplannen')+'</button>':'')+
   '<button type="button" data-followup-start="task" data-followup-id="'+esc(t.id)+'">Slim opvolgen</button>'+
   '<button type="button" class="life-task-delete" data-life-task-delete="'+esc(t.id)+'">Verwijderen</button></div></details>';
  const expanded=dayDetailId===t.id;
  const planningButton=!finished?'<button type="button" class="d4-plan d5-time-action'+(timed?' dl-time-rail':'')+'" data-dr-plan="'+esc(t.id)+'" aria-label="'+esc((timed?'Tijd wijzigen: ':'Inplannen: ')+t.title+(timed?', '+slot.time:''))+'" title="'+(timed?'Tijd wijzigen':'Tijd inplannen')+'">'+(timed?esc(slot.time):dayIcon('clock'))+'</button>':'';
  return '<article data-order-id="'+esc(t.id)+'" class="life-task memento-unified-event memento-unified-task memento-v3-card d5-card d7-task'+(note?' d7-has-note':'')+(timed?' d5-timed dl-timed-row':'')+(finished?' life-completed':'')+(late?' life-task-late':'')+'">'+
   (timed?planningButton:'')+
   '<button type="button" class="life-complete" data-life-complete="'+esc(t.id)+'"'+(t.deletedAt||t.archived?' disabled':'')+' aria-pressed="'+Boolean(finished)+'" aria-label="'+esc((finished?'Heropen: ':'Afronden: ')+t.title)+'">'+(finished?'✓':'')+'</button>'+
   '<div class="life-task-body memento-unified-info"><button type="button" class="life-task-title" data-life-detail="'+esc(t.id)+'" aria-expanded="'+expanded+'"><span>'+esc(t.title)+(t.priority?'<i class="dl-priority-dot" aria-label="Belangrijk"> ·</i>':'')+'</span>'+(dayMetaHTML?'<span class="life-task-meta d5-meta">'+dayMetaHTML+'</span>':'')+'</button></div>'+
   '<div class="memento-event-actions">'+(timed?'':planningButton)+menu+'</div>'+(expanded?daglijnTaskFocus(t)+(view==='tasks'?taskTools(t):''):'')+'</article>';
 }
 return '<article data-order-id="'+esc(t.id)+'" class="life-task'+(finished?' life-completed':'')+(late?' life-task-late':'')+'">'+
 '<button type="button" class="life-complete" data-life-complete="'+esc(t.id)+'"'+(t.deletedAt||t.archived?' disabled':'')+' aria-pressed="'+Boolean(finished)+'" aria-label="'+esc((finished?'Heropen: ':'Afronden: ')+t.title)+'">'+(finished?'✓':'')+'</button>'+
 '<div class="life-task-body"><button type="button" class="life-task-title" data-life-detail="'+esc(t.id)+'">'+esc(t.title)+'</button><div class="life-task-meta">'+meta.map(x=>'<span>'+x+'</span>').join('')+'</div></div>'+
 '<details class="life-task-menu"><summary aria-label="'+esc('Opties voor '+t.title)+'">⋮</summary><div class="life-task-actions">'+actions+
 (!t.deletedAt?'<button type="button" data-life-edit-task="'+esc(t.id)+'">Bewerken</button><button type="button" data-followup-start="task" data-followup-id="'+esc(t.id)+'">Slim opvolgen</button><button type="button" data-life-duplicate="'+esc(t.id)+'">Dupliceren</button><button type="button" class="life-task-delete" data-life-task-delete="'+esc(t.id)+'">Verwijderen</button>':'')+
 '</div></details></article>';
}
function empty(title,text,button=''){return '<div class="life-empty"><b>'+esc(title)+'</b>'+esc(text)+(button?'<br>'+button:'')+'</div>'}
function isHouseholdTask(t){return t.category==='Huishouden'||(t.kind==='routine'&&t.room&&t.room!=='Hele huis')}
function taskMatches(t){
 return (!search||[t.title,t.notes,t.category,t.room].join(' ').toLowerCase().includes(search.toLowerCase()))
 &&(taskScope==='all'||(taskScope==='household'&&isHouseholdTask(t))||(taskScope==='recurring'&&t.repeat!=='none')||(taskScope==='oneoff'&&t.repeat==='none'))
 &&(roomFilter==='all'||t.room===roomFilter)&&(repeatFilter==='all'||t.repeat===repeatFilter)&&(categoryFilter==='all'||t.category===categoryFilter);
}
function paintTaskFilterChips(){
 let el=$('mgTaskFilterChips');if(!el){el=document.createElement('div');el.id='mgTaskFilterChips';el.className='mg-filter-chips';$('lifeTaskResults')?.before(el);}
 const filters=[['search',search,search],['taskScope',taskScope,$('lifeTaskScopeFilter')?.selectedOptions[0]?.textContent],['categoryFilter',categoryFilter,categoryFilter],['roomFilter',roomFilter,roomFilter],['repeatFilter',repeatFilter,repeats[repeatFilter]]].filter(([k,v])=>v&&v!=='all');
 el.innerHTML=filters.map(([k,v,label])=>'<button type="button" data-mg-clear-task="'+k+'" aria-label="Filter '+esc(label||v)+' wissen">'+esc(label||v)+'</button>').join('');
 // Preset management belongs to the native filter disclosure; active chips stay by the results.
 const presets=$('mgTaskFilterPresets');if(presets)presets.innerHTML='<button type="button" data-mg-save-task-filter>Bewaar selectie</button>'+(state.uiPreferences?.taskFilters||[]).map(f=>'<button type="button" data-mg-load-task-filter="'+esc(f.id)+'">'+esc(f.name)+'</button><button type="button" data-mg-remove-task-filter="'+esc(f.id)+'" aria-label="Bewaarde selectie '+esc(f.name)+' verwijderen">×</button>').join('');
}
function compareManual(a,b,legacy){
 const x=Number.isInteger(a.manualOrder)&&a.manualOrder>0?a.manualOrder:null,y=Number.isInteger(b.manualOrder)&&b.manualOrder>0?b.manualOrder:null;
 return x!==null||y!==null?(x??Number.MAX_SAFE_INTEGER)-(y??Number.MAX_SAFE_INTEGER)||legacy(a,b):legacy(a,b);
}
function activateLifeSortables(){
 const api=window.MementoSortableUI;if(!api)return;
 const specs=[],add=(element,itemSelector,onOrder)=>{if(element)specs.push({element,itemSelector,onOrder});};
 const rank=(records,ids)=>mutate(()=>api.rankByIds(records,ids),'Volgorde opgeslagen.',true);
 if(view==='today'&&daySortOpen)root.querySelectorAll('.life-day-column .life-list').forEach(list=>{
  if(list.closest('.memento-day-completed'))return;
  const ids=[...list.children].filter(el=>el.matches('.life-task[data-order-id]')).map(el=>el.dataset.orderId);
  const records=state.tasks.filter(t=>ids.includes(t.id));
  add(list,'.life-task[data-order-id]',order=>rank(records,order));
 });
 if(view==='tasks'){
  if(taskTab==='open'&&taskSort==='manual'&&!search&&[taskScope,categoryFilter,roomFilter,repeatFilter].every(v=>v==='all')){
   root.querySelectorAll('#lifeTaskResults .life-list[data-task-category]').forEach(list=>{
    const ids=[...list.children].filter(el=>el.matches('.life-task[data-order-id]')).map(el=>el.dataset.orderId);
    const records=state.tasks.filter(t=>ids.includes(t.id));
    add(list,'.life-task[data-order-id]',order=>rank(records,order));
   });
  }
  if(taskTab==='saved'&&!search&&[taskScope,categoryFilter,roomFilter,repeatFilter].every(v=>v==='all')){
   const records=state.templates.filter(t=>!t.deletedAt);
   add(root.querySelector('#lifeTemplateResults>.life-grid'),'.life-panel[data-order-id]',ids=>rank(records,ids));
  }
 }
 if(view==='groceries'&&grocerySortOpen&&groceryTab!=='trash'&&!(groceryTab==='list'&&groceryMode==='shop')&&!groceryDraft){
  const visibleIds=[...root.querySelectorAll('#lifeGroceryResults .shopping-row[data-order-id]')].filter(el=>!el.closest('.shopping-bought')).map(el=>el.dataset.orderId);
  const records=state.groceries.filter(g=>visibleIds.includes(g.id));
  root.querySelectorAll('#lifeGroceryResults .shopping-rows').forEach(list=>{
   if(list.closest('.shopping-bought'))return;
   add(list,'.shopping-row[data-order-id]',()=>{
    const ids=[...root.querySelectorAll('#lifeGroceryResults .shopping-row[data-order-id]')].filter(el=>!el.closest('.shopping-bought')).map(el=>el.dataset.orderId);
    return rank(records,ids);
   });
  });
 }
 if(view==='wishes'&&kompasReorderOpen&&!kompasOpenId&&wishTab!=='trash'&&wishFilter==='all'&&!search&&kompasSort==='manual'){
  root.querySelectorAll('#lifeWishResults .kompas-group-list').forEach(list=>{const ids=[...list.querySelectorAll(':scope>[data-order-id]')].map(e=>e.dataset.orderId);const records=state.wishes.filter(w=>ids.includes(w.id));if(records.length>1)add(list,'[data-order-id]',order=>rank(records,order));});
 }
 api.mountAll(content,specs);
}
// The existing taskTab owns stored views. These controls are session-only.
const taskNow={view:'Voor nu',panel:'',minutes:0,quiet:false,shift:false,energy:false,solo:false,index:0,fold:'',editingPlace:''};
function taskControl(key,label,pressed){
 return '<button type="button" class="tk" data-tk="'+esc(key)+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+esc(label)+'</button>';
}
function taskView(name){
 Object.assign(taskNow,{view:name,panel:'',solo:false,index:0,fold:'',editingPlace:''});
 dayDetailId='';
}
function taskHeading(){
 const n=state.tasks.filter(t=>!t.done&&!t.archived&&!t.deletedAt).length;
 const duty=window.MementoFitnessCore.duty(today()),mode=taskNow.view;
 return '<header class="dl-day-hero"><div class="d4-head"><div class="memento-day-v3-bar"><h1>Taken</h1><span id="mementoDaySelectedDate">'+n+' open · '+esc(duty.label)+'</span></div>'+
 '<button type="button" class="d4-search" aria-label="Zoeken en filteren" aria-expanded="'+(taskNow.panel==='Zoeken')+'" data-tk="Zoeken">'+dayIcon('search')+'</button></div>'+
 '<div class="d4-day-controls"><nav class="life-day-tabs" aria-label="Takenoverzicht">'+['Voor nu','Lijsten','Afgerond'].map(k=>'<button type="button" class="life-day-tab" data-tk="'+k+'" aria-pressed="'+(mode===k)+'">'+k+'</button>').join('')+
 '</nav><button type="button" class="d4-sort" data-tk="Meer" aria-expanded="'+(taskNow.panel==='Meer')+'" aria-label="Meer overzichten">⋮</button></div></header>'+
 (taskNow.panel==='Meer'?'<div class="tk-extra">'+['Wachten op','Ooit','Archief','Bewaard','Prullenbak'].map(k=>taskControl(k,k,mode===k)).join('')+((state.checklists||[]).length?'<button type="button" data-life-view="checklists">Oude checklists</button>':'')+'</div>':'')+
 '<div '+(taskNow.panel==='Zoeken'?'':'hidden')+'>'+toolbar()+'</div><div id="taskTrack"><section class="life-day-column"><div id="lifeTaskResults"></div></section></div>';
}
function taskCheckin(){
 const {energy,energyLevel}=window.MementoFitnessBridge.checkin(today());
 return energyLevel!=null?energyLevel<=2:energy!=null?energy<=4:null;
}
function taskMinuteLimit(){
 if(taskNow.minutes||!taskNow.shift)return taskNow.minutes;
 const duty=window.MementoFitnessCore.duty(today());
 return duty.carryUntil||duty.code==='N'?5:duty.code==='V'?30:15;
}
function taskSuggestionMeta(t,late){
 return [late|| (t.date===today()?'Vandaag':t.date===nextDate(today(),'daily')?'Morgen':t.date?fmt(t.date):''),t.planning?.estimateMinutes?t.planning.estimateMinutes+' min':'',t.park,t.repeat!=='none'?repeatLabel(t):''].filter(Boolean).map(esc).join(' · ');
}
function taskSuggestions(list){
 const {panel,solo,shift,energy}=taskNow,max=taskMinuteLimit(),low=taskNow.quiet||(energy&&taskCheckin()===true);
 const now=today(),tomorrow=nextDate(now,'daily');
 const all=list.filter(t=>!t.park&&!(t.lastDone===now&&t.date>now)&&!(t.daySlot?.date>now));
 const weight=t=>(t.date&&t.date<=now?16:0)+(t.focusDate===now?8:0)+(t.priority?4:0)+(t.date===tomorrow?2:0);
 const duration=t=>t.planning?.estimateMinutes;
 const places=new Map();
 for(const t of all)if(t.place){if(!places.has(t.place))places.set(t.place,[]);places.get(t.place).push(t)}
 const visibleTask=t=>!t.place||taskNow.fold!=='place:'+t.place||!places.has(t.place)||places.get(t.place).length<2;
 const pool=all.filter(t=>visibleTask(t)&&(!max||duration(t)&&duration(t)<=max)&&(!low||t.quiet))
  .sort((a,b)=>weight(b)-weight(a)||(duration(a)||Infinity)-(duration(b)||Infinity));
 const shown=solo&&pool.length?[pool[taskNow.index%pool.length]]:pool.slice(0,3),one=shown[0];
 const due=list.filter(t=>visibleTask(t)&&t.date&&t.date<=now&&!shown.includes(t));
 const dueSet=new Set(due),rest=pool.slice(3).filter(t=>!dueSet.has(t));
 function fold(key,title,rows,description=''){
  const opened=taskNow.fold===key;
  return '<div class="tk-fold">'+taskControl(key,title,opened)+(opened?description+rows.map(taskRow).join(''):'')+'</div>';
 }
 const groups=[...places].filter(([,rows])=>rows.length>1).map(([name,rows])=>fold('place:'+name,name+' · '+rows.length+' taken'+(rows.every(duration)?' · '+rows.reduce((n,t)=>n+duration(t),0)+' min':''),rows,'<p>Alle taken op deze plek, exclusief reistijd.</p>')).join('');
 const line=(heading,action='')=>'<div class="tk-line"><h2>'+esc(heading)+'</h2>'+action+'</div>';
 return line('Wat past er nu?',taskControl('stem','Afstemmen',panel==='stem'||shift||energy))+
 (panel==='stem'?'<div class="tk-settings">'+taskControl('shift','Rooster · '+window.MementoFitnessCore.duty(now).label,shift)+taskControl('energy','Check-in gebruiken',energy)+
 '<p>Je eigen tijdkeuze gaat voor. Bij weinig energie toont Memento rustige taken.</p>'+(energy?'<p>'+({true:'Weinig energie',false:'Voldoende energie',null:'Vandaag geen energie ingevuld.'}[taskCheckin()])+'</p>':'')+'</div>':'')+
 '<div class="tk-rail">'+[5,15,30].map(m=>taskControl(String(m),m+' min',max===m)).join('')+taskControl('rust','Rustig',low)+'</div>'+
 line(solo?'Eén taak':'Voor jou',pool.length?taskControl('solo',solo?'Toon selectie':'Kies voor mij'):'')+
 (shown.length?'<div class="life-list">'+shown.map(taskRow).join('')+'</div>':'<p>'+(list.length?'Geen passende taken.':'Geen open taken in deze selectie.')+'</p>'+(max||low?taskControl('reset','Wis voorkeuren'):''))+
 (solo&&one?'<div class="tk-line"><span>'+[one.priority?'Belangrijk':'',one.quiet?'Rustig':'',esc(one.category)].filter(Boolean).join(' · ')+'</span>'+(pool.length>1?taskControl('next','Andere taak'):'')+'</div>':'')+
 (due.length?fold('due','Ook vandaag of eerder · '+due.length,due):'')+
 (!solo&&rest.length?fold('rest','Nog '+rest.length+' passende taken',rest):'')+
 (groups?line('Samen onderweg')+groups:'')+
 '<div class="tk-line">'+['Wachten op','Ooit'].map(k=>taskControl(k,k+' · '+list.filter(t=>t.park===k).length)).join('')+'</div>';
}
function taskTools(t){
 const place=taskNow.editingPlace===t.id?'<form data-task-place="'+esc(t.id)+'"><label>Plek<input maxlength="60" name="place" placeholder="Bijv. Centrum" value="'+esc(t.place||'')+'"></label><button class="tk">Opslaan</button>'+taskControl('cancelPlace','Annuleren')+'</form>':taskControl('plek',t.place||'Plek kiezen',!!t.place);
 return '<div class="tk-extra">'+(!t.steps.length?taskControl('klein','Maak kleiner'):'')+taskControl('stil','Rustig',!!t.quiet)+place+(t.park?taskControl('terug','Terug naar actief'):taskControl('Wachten op','Wachten op')+taskControl('Ooit','Ooit'))+'</div>';
}
function taskFirstSteps(t){
 const name=t.title.toLowerCase().trim();
 if(name==='pakket terugsturen')return ['Zoek de retourcode','Pak het pakket in','Lever het pakket in'];
 if(name==='was ophangen')return ['Zet het droogrek klaar','Haal de was uit de machine','Hang de was op'];
 if(name==='meterstanden doorgeven')return ['Fotografeer de meter','Vul de standen in','Controleer de bevestiging'];
 return ['Leg klaar wat je nodig hebt','Begin met vijf minuten aan '+t.title,'Controleer wat nog openstaat'];
}
function taskToolAction(b){
 const key=b.dataset.tk,t=state.tasks.find(t=>t.id===b.closest('article')?.dataset.orderId);
 if(t){
  if(key==='plek'||key==='cancelPlace'){
   taskNow.editingPlace=key==='plek'?t.id:'';renderTasks();root.querySelector('[data-task-place] input')?.focus();return;
  }
  mutate(()=>{
   if(key==='klein'&&!t.steps.length)t.steps=taskFirstSteps(t).map(text=>({id:uid(),text,done:false}));
   if(key==='stil')t.quiet=!t.quiet;
   if(['Wachten op','Ooit','terug'].includes(key))t.park=key==='terug'?'':key;
  },'Taak bijgewerkt.',true);return;
 }
 if(['Meer','Zoeken','stem'].includes(key)){
  if(key==='Zoeken'&&taskNow.view==='Voor nu')taskView('Lijsten');
  taskNow.panel=taskNow.panel===key?'':key;
 }else if(key==='rest'||key==='due'||key.startsWith('place:')){
  taskNow.fold=taskNow.fold===key?'':key;dayDetailId='';
 }else if(key==='next'){taskNow.index++;dayDetailId=''}
 else if(key==='solo'){taskNow.solo=!taskNow.solo;taskNow.index=0;taskNow.fold='';dayDetailId=''}
 else if(key==='rust'){taskNow.quiet=!(taskNow.quiet||taskNow.energy&&taskCheckin());taskNow.energy=false}
 else if(key==='shift'){taskNow.shift=!taskNow.shift;if(taskNow.shift)taskNow.minutes=0}
 else if(key==='energy'){taskNow.energy=!taskNow.energy;if(taskNow.energy)taskNow.quiet=false}
 else if(key==='reset')Object.assign(taskNow,{minutes:0,energy:false,quiet:false,shift:false,solo:false});
 else if(+key){const same=taskMinuteLimit()===+key;taskNow.minutes=same?0:+key;if(same)taskNow.shift=false;taskNow.index=0}
 else{taskView(key);taskTab=({Afgerond:'done',Archief:'archived',Bewaard:'saved',Prullenbak:'trash'})[key]||'open'}
 render();
 if(key==='Zoeken'&&taskNow.panel==='Zoeken')$('lifeSearch')?.focus();
 else content.querySelector('[data-tk="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
}
window.MementoNavigation.closeTaskLayer=()=>{
 if(view!=='tasks')return false;
 if(taskNow.editingPlace)taskNow.editingPlace='';
 else if(dayDetailId)dayDetailId='';
 else if(taskNow.fold)taskNow.fold='';
 else if(taskNow.panel)taskNow.panel='';
 else if(taskNow.solo)taskNow.solo=false;
 else if(!['Voor nu','Lijsten','Afgerond'].includes(taskNow.view)){taskView('Lijsten');taskTab='open'}
 else return false;
 render();return true;
};

function renderTasks(){
 const host=$('lifeTaskResults');if(!host)return;
 paintTaskFilterChips();const filterSummary=root.querySelector('.memento-filter-drawer>summary');if(filterSummary){const n=[taskScope,categoryFilter,roomFilter,repeatFilter].filter(v=>v!=='all').length;filterSummary.textContent=n?'Filters · '+n+' actief':'Filters';}
 templateTab=taskTab==='trash'?'trash':'active';
 if(taskTab==='saved'){
  host.innerHTML='<div class="tk-line"><h2>Bewaard</h2></div>'+'<div class="memento-saved-intro">Hier staan je eerder bewaarde taken. Voor andere taken gebruik je <strong>Dupliceren</strong> in het taakmenu.</div><div id="lifeTemplateResults"></div>';
  renderLibrary();return;
 }
 let list=state.tasks.filter(taskMatches).filter(t=>taskTab==='trash'?t.deletedAt:!t.deletedAt&&(taskTab==='archived'?t.archived:!t.archived&&(taskTab==='done'?t.done||t.lastDone:t.done!==true)));
 list.sort((a,b)=>taskSort==='manual'?compareManual(a,b,(x,y)=>Number(y.priority)-Number(x.priority)||(x.date||'9999').localeCompare(y.date||'9999')||x.title.localeCompare(y.title,'nl')):taskSort==='title'?a.title.localeCompare(b.title,'nl'):taskSort==='date'?(a.date||'9999').localeCompare(b.date||'9999')||Number(b.priority)-Number(a.priority):Number(b.priority)-Number(a.priority)||(a.date||'9999').localeCompare(b.date||'9999')||a.title.localeCompare(b.title,'nl'));
 if(taskTab==='open'){
  if(taskNow.view==='Voor nu'){host.innerHTML=taskSuggestions(list);return}
  if(['Wachten op','Ooit'].includes(taskNow.view)){
   const parked=list.filter(t=>t.park===taskNow.view);
   host.innerHTML='<div class="tk-line"><h2>'+esc(taskNow.view)+'</h2>'+taskControl('Lijsten','Alle lijsten')+'</div>'+(parked.map(taskRow).join('')||'<p>Geen taken.</p>');return;
  }
 }
 const head='<div class="life-list-head"><span>'+({open:'Open',done:'Afgerond',archived:'Archief',trash:'Prullenbak'}[taskTab])+'</span><small>'+list.length+' '+(list.length===1?'taak':'taken')+'</small></div>';
 // Virtual priority section: no data migration and no duplicate task cards.
 const priorityTasks=taskTab==='open'?list.filter(t=>Boolean(t.priority)):[];
 const remaining=list.filter(t=>taskTab!=='open'||!t.priority);
 const groupNames=[...categories,...new Set(remaining.map(t=>t.category||'Persoonlijk').filter(c=>!categories.includes(c)))];
 const groups=[...(priorityTasks.length?[['__important__','Belangrijk',priorityTasks]]:[]),
  ...groupNames.map(category=>[category,category,remaining.filter(t=>(t.category||'Persoonlijk')===category)])].filter(g=>g[2].length);
 const body=list.length?groups.map(([id,label,tasks])=>
  '<details class="memento-task-category'+(id==='__important__'?' memento-task-category-priority':'')+'" data-task-group="'+esc(id)+'"'+((search||expandedTaskCategories.has(id))?' open':'')+'>'+
  '<summary><span>'+(id==='__important__'?'★ ':'')+esc(label)+'</span><small>'+tasks.length+'</small><span class="memento-task-category-caret" aria-hidden="true">⌄</span></summary>'+
  '<div class="life-list" data-task-category="'+esc(id)+'">'+tasks.map(taskRow).join('')+'</div></details>'
 ).join(''):'<div class="life-list">'+empty(taskTab==='trash'?'Geen verwijderde taken':'Geen taken in deze selectie',taskTab==='trash'?'Verwijderde taken blijven hier herstelbaar.':'Pas de filters aan of voeg een taak toe.')+'</div>';
 const legacy=taskTab==='trash'?'<details class="memento-disclosure memento-saved-trash"><summary>Verwijderde bewaarde taken ('+state.templates.filter(t=>t.deletedAt).length+')</summary><div id="lifeTemplateResults"></div></details>':'';
 host.innerHTML=head+body+legacy;
 if(taskTab==='trash')renderLibrary();
 activateLifeSortables();
}
let dayTrackObserver=null;
function syncDayHeight(){
 const track=$('lifeDayTrack'),panel=root.querySelectorAll('.life-day-column')[daySlide];
 // Measure layout pixels, not transformed screen coordinates. A hidden panel
 // must not overwrite the current carousel height during a route transition.
 if(!track?.clientWidth||!panel?.offsetHeight)return;
 const height=panel.offsetHeight+'px';
 if(track.style.height!==height)track.style.height=height;
}
function syncDayCarousel(restorePosition=false){
 const track=$('lifeDayTrack');if(!track)return;
 daySlide=Math.max(0,Math.min(2,daySlide));
 root.querySelectorAll('[data-life-day-slide]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.lifeDaySlide)===daySlide)));
 const selected=root.querySelectorAll('.life-day-column')[daySlide]?.dataset.lifeDay;
 syncDayHeight();
 if(selected&&$('mementoDaySelectedDate'))$('mementoDaySelectedDate').textContent=dayContext(selected);
 if(restorePosition){
  track.scrollLeft=daySlide*track.clientWidth;
  window.requestAnimationFrame?.(()=>{if(track.isConnected)track.scrollLeft=daySlide*track.clientWidth});
 }
}
function showDaySlide(index){
 closeLifePopovers();
 daySlide=Math.max(0,Math.min(2,index));
 const track=$('lifeDayTrack');if(!track)return;
 syncDayCarousel();
 track.scrollTo({left:daySlide*track.clientWidth,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
const checklistMoments=[['any','Elk moment'],['morning','Ochtend'],['afternoon','Middag'],['evening','Avond'],['wake','Na het opstaan'],['night','Tijdens je nacht'],['sleep','Voor het slapen']];
const momentName=id=>checklistMoments.find(x=>x[0]===id)?.[1]||'Elk moment';
const checklistCycleDay=c=>{const d=new Date();if(['wake','night','sleep'].includes(c.moment)&&d.getHours()<12)d.setDate(d.getDate()-1);return formatISO(d)};
const checklistDone=(c,day)=>c.days[day]||[];
const activeChecklists=()=>(state.checklists||[]).filter(c=>!c.deletedAt);
const checklistStats=c=>{
 const day=checklistCycleDay(c),done=checklistDone(c,day),total=c.steps.length,checked=c.steps.filter(step=>done.includes(step.id)).length;
 return {day,total,checked,finishedToday:(c.runHistory||[]).some(run=>run.day===day&&run.stepIds.length===total&&c.steps.every(step=>run.stepIds.includes(step.id))),percent:total?Math.round(100*checked/total):0};
};
const checklistRepeatName={daily:'Dagelijks',free:'Vrije dag',manual:'Handmatig'};
let checklistOpenId='',checklistTrash=false;
function checklistCard(c){
 const p=checklistStats(c),meta=momentName(c.moment)+' · '+(checklistRepeatName[c.repeat]||'Handmatig');
 const progress=c.repeat==='daily'&&p.finishedToday&&p.checked===p.total?'Vandaag afgerond':p.checked+' van '+p.total+' stappen';
 return '<article class="dr-list-card" data-dr-card="'+esc(c.id)+'"><div class="dr-list-info"><strong>'+esc(c.title)+'</strong><div class="dr-list-meta">'+esc(meta)+'</div><small>'+esc(progress)+'</small></div>'+
 '<button type="button" class="dr-list-open" data-dr-open="'+esc(c.id)+'" aria-label="Open '+esc(c.title)+'">Open</button>'+
 '<div class="dr-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p.percent+'" aria-label="Voortgang '+esc(c.title)+'"><span style="width:'+p.percent+'%"></span></div></article>';
}
function checklistFocus(c){
 const p=checklistStats(c),done=new Set(checklistDone(c,p.day));
 const completed=c.steps.filter(step=>done.has(step.id)),waiting=c.steps.filter(step=>!done.has(step.id));
 const row=step=>'<label class="dr-focus-step"><input type="checkbox" data-dr-check="'+esc(c.id)+'" data-dr-step="'+esc(step.id)+'"'+(done.has(step.id)?' checked':'')+'><span>'+esc(step.text)+'</span></label>';
 const history=(c.runHistory||[]).slice(-20).reverse();
 const finished=c.repeat==='daily'&&p.finishedToday&&p.checked===p.total&&p.total>0;
 return '<div class="dr-focus"><div class="dr-focus-top"><button type="button" class="dr-back" data-dr-back aria-label="Terug naar checklists">←</button><div><small>CHECKLIST UITVOEREN</small><h2>'+esc(c.title)+'</h2><span>'+esc(momentName(c.moment))+' · '+esc(checklistRepeatName[c.repeat]||'Handmatig')+'</span></div></div>'+
 '<div class="dr-focus-progress"><div><strong>'+p.checked+' van '+p.total+' stappen</strong><span>'+p.percent+'%</span></div><div class="dr-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p.percent+'" aria-label="Voortgang"><span style="width:'+p.percent+'%"></span></div></div>'+
 (finished?'<p class="dr-finished" role="status">Deze checklist is vandaag afgerond.</p>':'')+
 '<section class="dr-focus-steps" aria-label="Nog te doen">'+waiting.map(row).join('')+(waiting.length?'':'<p class="dr-empty-small">Alle stappen afgevinkt.</p>')+'</section>'+
 (completed.length?'<details class="dr-done-steps"><summary>Afgevinkte stappen ('+completed.length+')</summary><div>'+completed.map(row).join('')+'</div></details>':'')+
 '<div class="dr-focus-actions"><button type="button" class="life-btn life-btn-primary" data-dr-complete="'+esc(c.id)+'"'+(p.total&&p.checked===p.total&&!finished?'':' disabled')+'>Uitvoering afronden</button><button type="button" class="life-btn" data-dr-reset="'+esc(c.id)+'">Nieuwe ronde</button></div>'+
 '<div class="dr-focus-manage"><button type="button" class="life-btn" data-dr-edit="'+esc(c.id)+'">Bewerken</button><button type="button" class="life-btn" data-dr-duplicate="'+esc(c.id)+'">Kopiëren</button><button type="button" class="life-btn dr-danger" data-dr-delete="'+esc(c.id)+'">Prullenbak</button></div>'+
 (history.length?'<details class="dr-history"><summary>Eerdere uitvoeringen ('+history.length+(c.runHistory.length>20?'+':'')+')</summary><ul>'+history.map(run=>'<li>'+esc(fmt(run.day))+' · '+esc(new Date(run.completedAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'}))+'</li>').join('')+'</ul></details>':'')+
 '</div>';
}
const slotMinutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
function appointmentInterval(row){
 const e=row.x;
 if(row.carried||e.allDay||e.start?.date)return null;
 if(row.source==='local'){
  if(!e.time)return null;
  const begin=slotMinutes(e.time),end=e.endTime?slotMinutes(e.endTime):begin+30;
  return {begin,end:end>begin?end:e.endTime?end+1440:begin+30};
 }
 const start=new Date(e.start?.dateTime||''),end=new Date(e.end?.dateTime||'');
 if(Number.isNaN(start.valueOf()))return null;
 const local=d=>slotMinutes(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d));
 const begin=local(start),duration=Number.isNaN(end.valueOf())?30:Math.max(1,Math.min(1440,Math.round((end-start)/60000)));
 return {begin,end:begin+duration};
}
function taskSlotOverlaps(id,date,time,minutes){
 const begin=slotMinutes(time),end=begin+minutes,prior=parseDate(date);prior.setDate(prior.getDate()-1);
 const previous=formatISO(prior),following=parseDate(date);following.setDate(following.getDate()+1);const next=formatISO(following);
 const events=appointmentItemsForDay(date,window.MementoGoogleCalendar?.getUpcomingForDay?.(date)||[]).map(appointmentInterval).filter(Boolean);
 const previousEvents=appointmentItemsForDay(previous,window.MementoGoogleCalendar?.getUpcomingForDay?.(previous)||[]).map(appointmentInterval).filter(x=>x&&x.end>1440).map(x=>({begin:x.begin-1440,end:x.end-1440}));
 const nextEvents=appointmentItemsForDay(next,window.MementoGoogleCalendar?.getUpcomingForDay?.(next)||[]).map(appointmentInterval).filter(Boolean).map(x=>({begin:x.begin+1440,end:x.end+1440}));
 const occupied=[...events,...previousEvents,...nextEvents,...state.tasks.filter(x=>x.id!==id&&!x.done&&!x.archived&&!x.deletedAt).map(taskTimelineSlot).filter(s=>s&&Math.abs(calendarDays(date,s.date))<=1).map(s=>{const offset=calendarDays(date,s.date)*1440,b=offset+slotMinutes(s.time);return {begin:b,end:b+s.minutes}})];
 return occupied.some(x=>begin<x.end&&end>x.begin);
}
function taskSlotFromForm(old,date,time,estimatedMinutes=30){
 if(!time)return null;
 const previous=old&&taskTimelineSlot(old);
 const independent=previous&&previous.date!==(old.date||'');
 const slotDate=previous&&(independent||date===(old.date||'')||!date)?previous.date:date;
 return {date:slotDate,time,minutes:previous?.minutes||estimatedMinutes||30};
}
function taskSlotChanged(old,slot){return JSON.stringify(old?.daySlot||null)!==JSON.stringify(slot||null)}
function paintDayTimeline(){
 for(const host of root.querySelectorAll('[data-memento-date]')){
  const day=host.dataset.mementoDate,remote=window.MementoGoogleCalendar?.getUpcomingForDay?.(day)||[];
  const events=appointmentItemsForDay(day,remote).filter(x=>!x.done);
  const tasks=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&!t.done&&dayTaskPlacement(t).kind==='time'&&dayTaskPlacement(t).day===day);
  const entries=[...events.filter(e=>!e.carried).map(e=>{const interval=appointmentInterval(e);return {interval,html:renderUnifiedAppointmentItem(e.x,e.source,{dayCard:true,timeline:Boolean(interval)})};}),
   ...tasks.map(t=>{const s=taskTimelineSlot(t);return {interval:{begin:slotMinutes(s.time),end:slotMinutes(s.time)+s.minutes},html:taskRow(t)};})];
  const fitness=state.fitness;
  if(fitness&&window.MementoFitness?.dayHTML){
   for(const booking of fitness.bookings||[]){
    if(booking.status!=='planned'||booking.date!==day||!isTime(booking.time))continue;
    const training=window.MementoFitness.dayHTML({...fitness,active:null,bookings:[booking]},day,false,{showTime:false});
    entries.push({interval:{begin:slotMinutes(booking.time)},html:'<div class="dl-timed-training"><span class="dl-time-rail">'+esc(booking.time)+'</span>'+training+'</div>'});
   }
  }
  const timed=entries.filter(x=>x.interval).sort((a,b)=>a.interval.begin-b.interval.begin),other=entries.filter(x=>!x.interval);
  const calendarStatus=window.MementoGoogleCalendar?.todayState?.()||{},connectLabel=calendarStatus.connected||calendarStatus.previous?'Google-agenda opnieuw verbinden':'Google-agenda verbinden';
  host.innerHTML='<div class="memento-day-caption"><h2>Tijdlijn</h2>'+(day===today()?'<button class="memento-calendar-connect" type="button" data-memento-gcal-connect="true" aria-label="'+connectLabel+'" title="'+connectLabel+'">G</button>':'')+'</div>'+
   (other.length?'<div class="dr-other-events">'+other.map(x=>x.html).join('')+'</div>':'')+'<div class="dr-timeline">'+timed.map(x=>x.html).join('')+'</div>'+
   (!entries.length?'<p class="life-day-empty">Geen geplande items</p>':'')+(calendarStatus.loading?'<small role="status">Google-agenda laden…</small>':'');
  const pending=root.querySelector('[data-d4-carried="'+day+'"]');if(pending){const carried=events.filter(x=>x.carried);pending.innerHTML=carried.map(e=>renderUnifiedAppointmentItem(e.x,e.source,{dayCard:true,carried:true})).join('');const group=pending.closest('.d4-past');if(group){const count=Number(group.dataset.tasks||0)+carried.length;group.hidden=!count;group.querySelector('.memento-overdue-count').textContent=count;}}
  const fitHost=root.querySelector('[data-d4-fitness="'+day+'"]');if(fitHost&&fitness&&window.MementoFitness?.dayHTML){fitHost.innerHTML=window.MementoFitness.dayHTML({...fitness,bookings:(fitness.bookings||[]).filter(b=>!(b.date===day&&isTime(b.time)))},day,day===today());}
 }
 syncDayHeight();
}
function dayPlanSuggestions(t,date,minutes){
 const now=today(),clock=new Date(),earliest=date===now?Math.ceil((clock.getHours()*60+clock.getMinutes())/30)*30:7*60;
 const result=[];for(let m=Math.max(7*60,earliest);m+minutes<=22*60&&result.length<6;m+=30){const time=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');if(!taskSlotOverlaps(t.id,date,time,minutes))result.push(time);}
 return result;
}
function syncDaglijnDuration(input){
 const host=input?.closest('[data-dl-duration]');if(!host||host.dataset.dlDuration!==input.id)return;
 const range=host.querySelector('[data-dl-range]'),n=Number(input.value),known=input.value!==''&&Number.isInteger(n)&&n>=1&&n<=1440;
 if(!known&&input.value!=='')return;
 range.max=String(Math.max(180,known?n:1,Number(range.max)||180));range.value=String(known?n:1);
 range.style.setProperty('--dl-duration-progress',((Number(range.value)-1)/(Number(range.max)-1)*100)+'%');
 host.querySelector('[data-dl-max]').textContent=range.max+' min';
 const clear=host.querySelector('[data-dl-clear]');if(clear)clear.disabled=!known;
}
function changeDaglijnDuration(host,value){
 const input=$(host.dataset.dlDuration);if(!input||!host.contains(input))return;
 input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
}
function refreshDayPlanSuggestions(){
 if(modal?.mode!=='day-plan')return;
 const t=state.tasks.find(x=>x.id===$('drPlanTask')?.value),date=$('drPlanDate')?.value,minutes=Number($('drPlanMinutes')?.value),target=$('d4PlanSuggestions');if(!target)return;
 if(!t||!validDate(date)||!date||!Number.isInteger(minutes)||minutes<1||minutes>1440){target.innerHTML='';return;}
 const options=dayPlanSuggestions(t,date,minutes);
 const hint=target.previousElementSibling?.querySelector('small');if(hint)hint.textContent='Op basis van bekende afspraken en taken · '+minutes+' min';
 target.innerHTML=options.length?options.map(time=>'<button type="button" class="d4-slot" data-d4-slot="'+time+'" aria-pressed="'+(time===$('drPlanTime').value)+'">'+time+'</button>').join(''):'<p class="life-footnote">Geen suggesties meer voor deze dag. Kies zelf een tijd of een andere dag.</p>';
}
function planTask(id,day=dayKeysForPlan(),suggested='',end=''){
 const choices=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&!t.done);
 const selected=id?choices.find(t=>t.id===id):choices[0];
 if(!selected){status('Deze taak kan niet worden ingepland.',false,true);return}
 const defaults=taskTimelineSlot(selected),minutes=defaults?.minutes||selected.planning?.estimateMinutes||30,date=defaults?.date>=today()?defaults.date:day;
 modal={mode:'day-plan',id:selected.id,day};
 showDialog('Tijd inplannen',selected.title,
 '<form id="drPlanForm" class="d4-plan-form"><input id="drPlanTask" type="hidden" value="'+esc(selected.id)+'"><div class="dl-plan-top">'+
 daglijnField('drPlanDate','Uitvoeringsdag','date',date,{required:true})+daglijnField('drPlanTime','Begintijd','time',suggested||defaults?.time||'',{required:true})+'</div>'+
 presentation.durationField('drPlanMinutes',minutes)+'<div class="d4-plan-caption"><strong>Beschikbare tijdvakken</strong><small class="dl-plan-sr">Op basis van bekende afspraken en taken · '+minutes+' min</small></div><div id="d4PlanSuggestions" class="d4-slot-grid"></div><p class="life-footnote">Deadline: '+esc(selected.date===today()?'Vandaag':selected.date?fmt(selected.date):'Geen datum')+'</p><p id="drPlanError" role="alert"></p></form>',
 '<button type="button" class="life-btn" data-life-close>Annuleren</button>'+(defaults?'<button type="button" class="life-btn" data-dr-unplan="'+esc(selected.id)+'">Tijd weghalen</button>':'')+'<button type="submit" form="drPlanForm" class="life-btn life-btn-primary">Inplannen</button>','planning');
 refreshDayPlanSuggestions();
}
function dayKeysForPlan(){const column=root.querySelectorAll('.life-day-column')[daySlide];return column?.dataset.lifeDay||today()}
function saveTaskSlot(){
 const t=state.tasks.find(x=>x.id===$('drPlanTask').value),date=$('drPlanDate').value,time=$('drPlanTime').value,minutes=Number($('drPlanMinutes').value),error=$('drPlanError');
 if(!t||t.deletedAt||t.archived||t.done||!validDate(date)||!date||date<today()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isInteger(minutes)||minutes<1||minutes>1440){error.textContent='Controleer dag, tijd en duur.';return}
 if(taskSlotOverlaps(t.id,date,time,minutes)){error.textContent='Dit tijdvak overlapt een afspraak of geplande taak. Kies een ander tijdstip.';refreshDayPlanSuggestions();return}
 if(mutate(()=>{t.daySlot={date,time,minutes}},'Taak ingepland.',true))closeDialog();
}
function renderChecklists(){
 const deleted=(state.checklists||[]).filter(c=>c.deletedAt),active=activeChecklists();
 const current=active.find(c=>c.id===checklistOpenId);
 if(current&&!checklistTrash){content.innerHTML=checklistFocus(current);return}
 if(checklistOpenId&&!current)checklistOpenId='';
 const ongoing=active.filter(c=>{const p=checklistStats(c);return p.checked>0&&p.checked<p.total});
 const other=active.filter(c=>!ongoing.includes(c));
 content.innerHTML='<div class="dr-manager"><div class="dr-manager-head"><button type="button" class="life-btn" data-life-view="tasks">‹ Taken</button><button type="button" class="life-btn" data-dr-trash>'+(checklistTrash?'Terug naar lijsten':'Prullenbak ('+deleted.length+')')+'</button></div>'+
 (checklistTrash?'<section class="dr-group"><h2>Prullenbak</h2>'+(deleted.length?deleted.map(c=>'<article class="dr-list-card"><strong>'+esc(c.title)+'</strong><div class="dr-actions"><button type="button" data-dr-restore="'+esc(c.id)+'">Herstellen</button><button type="button" class="dr-delete" data-dr-purge="'+esc(c.id)+'">Definitief verwijderen</button></div></article>').join(''):'<p>De prullenbak is leeg.</p>')+'</section>':
 '<p class="dr-intro">Bestaande checklists en hun geschiedenis. Nieuwe checklists maak je voortaan binnen een taak.</p>'+
 (ongoing.length?'<section class="dr-group"><h2>Verdergaan <small>'+ongoing.length+'</small></h2>'+ongoing.map(checklistCard).join('')+'</section>':'')+
 '<section class="dr-group"><h2>Mijn checklists <small>'+other.length+'</small></h2>'+(other.length?other.map(checklistCard).join(''):'<p class="dr-empty-small">Nog geen checklists. Maak je eerste lijst.</p>')+'</section>')+'</div>';
}
function renderChecklistEditorSteps(){
 const host=$('drStepEditor');if(!host||modal?.mode!=='checklist')return;
 host.innerHTML=modal.checklistSteps.map((step,i)=>'<div class="dr-edit-step"><input type="text" maxlength="300" data-dr-step-text="'+esc(step.id)+'" aria-label="Stap '+(i+1)+'" placeholder="Beschrijf een stap" value="'+esc(step.text)+'"><div class="dr-edit-controls"><button type="button" data-dr-step-move="'+esc(step.id)+'" data-direction="-1" aria-label="Stap '+(i+1)+' omhoog"'+(i===0?' disabled':'')+'>↑</button><button type="button" data-dr-step-move="'+esc(step.id)+'" data-direction="1" aria-label="Stap '+(i+1)+' omlaag"'+(i===modal.checklistSteps.length-1?' disabled':'')+'>↓</button><button type="button" data-dr-step-remove="'+esc(step.id)+'" aria-label="Stap '+(i+1)+' verwijderen">×</button></div></div>').join('');
}
function syncChecklistEditorSteps(){
 if(modal?.mode!=='checklist')return;
 for(const input of $('drStepEditor')?.querySelectorAll('[data-dr-step-text]')||[]){
  const step=modal.checklistSteps.find(step=>step.id===input.dataset.drStepText);if(step)step.text=input.value;
 }
}
function editChecklist(id){
 const c=(state.checklists||[]).find(x=>x.id===id&&!x.deletedAt);
 modal={mode:'checklist',id:id||'',checklistSteps:c?clone(c.steps):[{id:uid(),text:''}]};
 showDialog(c?'Checklist bewerken':'Nieuwe checklist','Maak een lijst die je opnieuw kunt gebruiken.',
 '<form id="drChecklistForm"><label class="life-form-field">Naam<input id="drTitle" required maxlength="180" value="'+esc(c?.title||'')+'"></label>'+
 '<label class="life-form-field">Dagmoment<select id="drMoment">'+option(checklistMoments,c?.moment||'any')+'</select></label>'+
 '<label class="life-form-field">Herhaling<select id="drRepeat">'+option([['manual','Handmatig'],['daily','Dagelijks'],['free','Vrije dag']],c?.repeat||'manual')+'</select></label>'+
 '<div class="dr-edit-heading"><strong>Stappen</strong><button type="button" class="life-btn" data-dr-step-add>＋ Stap toevoegen</button></div><div id="drStepEditor"></div><p class="life-footnote">Gebruik de pijlen om stappen te verplaatsen. Eerdere uitvoeringen blijven bewaard.</p></form>',
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" form="drChecklistForm" class="life-btn life-btn-primary">Opslaan</button>');
 renderChecklistEditorSteps();
}
function saveChecklist(id){
 syncChecklistEditorSteps();
 const title=$('drTitle').value.trim(),steps=modal.checklistSteps.map(s=>({id:s.id,text:s.text.trim()})).filter(s=>s.text);
 if(!title||!steps.length||steps.length>60||steps.some(s=>s.text.length>300)){status('Vul een naam en 1 tot 60 stappen in (maximaal 300 tekens per stap).',false,true);return}
 const old=(state.checklists||[]).find(x=>x.id===id);
 const value={...(old||{id:uid(),deletedAt:'',days:{},runHistory:[],pinned:false}),title,moment:$('drMoment').value,repeat:$('drRepeat').value,steps,nativeResetRevision:uid()};
 if(mutate(()=>{state.checklists||=[];if(old)state.checklists[state.checklists.indexOf(old)]=value;else state.checklists.push(value)},'Checklist opgeslagen.'))closeDialog();
}
function completeChecklist(id){
 const c=activeChecklists().find(c=>c.id===id);if(!c)return;
 const p=checklistStats(c),completed=p.finishedToday;
 if(!p.total||p.checked!==p.total||(completed&&c.repeat==='daily'))return;
 const at=new Date().toISOString(),snapshot=c.steps.map(step=>step.id),previousOpen=checklistOpenId;
 checklistOpenId='';
 if(!mutate(()=>{c.runHistory||=[];c.runHistory.push({id:uid(),day:p.day,completedAt:at,stepIds:snapshot});if(c.repeat!=='daily')c.days[p.day]=[]},'Checklist afgerond. Uitvoering bewaard.'))checklistOpenId=previousOpen;
}
function resetChecklist(id){
 const c=activeChecklists().find(c=>c.id===id);if(!c)return;
 const p=checklistStats(c);
 if(p.checked&&!confirm('Nieuwe ronde starten? De huidige afvinkstatus wordt gewist; eerdere afgeronde uitvoeringen blijven bewaard.'))return;
 mutate(()=>{c.days[p.day]=[];c.nativeResetRevision=uid()},'Nieuwe ronde gestart.',true);
}
window.MementoDayRhythm={
 start:()=>activeChecklists().filter(c=>c.pinned),
 day:checklistCycleDay,
 toggle:(id,step)=>{const c=(state.checklists||[]).find(x=>x.id===id&&!x.deletedAt);if(!c||!c.steps.some(s=>s.id===step))return false;return mutate(()=>{const day=checklistCycleDay(c),done=new Set(checklistDone(c,day));if(done.has(step))done.delete(step);else done.add(step);c.days[day]=[...done]},'Checklist bijgewerkt.');},
 open:()=>openLifeView('checklists'),
 refresh:()=>window.MementoStart?.refreshDay?.()
};
function dayContext(iso){const d=window.MementoFitnessCore?.duty?.(iso);return new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long'}).format(parseDate(iso))+(d?' · '+d.label+(d.code==='V'?'':' · '+d.time):'')}
function renderToday(){
 const now=today(),open=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&!t.done);
 const pendingStep=root.querySelector('.dl-focus-add');
 const pendingText=pendingStep?.dataset.dlAddFocusStep===dayDetailId?pendingStep.elements.step.value:'';
 const dayKeys=[0,1,2].map(n=>{const d=parseDate(now);d.setDate(d.getDate()+n);return formatISO(d)}),labels=['Vandaag','Morgen','Overmorgen'];
 const placements=new Map(open.map(t=>[t,dayTaskPlacement(t,now)]));
 const overdue=open.filter(t=>placements.get(t).kind==='late').sort((a,b)=>compareManual(a,b,(x,y)=>(x.date||x.daySlot?.date||'').localeCompare(y.date||y.daySlot?.date||'')));
 const sortButton='<button type="button" class="d4-sort" data-d4-sort aria-pressed="'+daySortOpen+'" title="Volgorde wijzigen" aria-label="Volgorde wijzigen">'+dayIcon('sort')+'</button>';
 const days=dayKeys.map((key,i)=>{
  const unscheduled=open.filter(t=>{const p=placements.get(t);return p.day===key&&p.kind==='free';}).sort((a,b)=>compareManual(a,b,(x,y)=>Number(y.priority)-Number(x.priority)||x.title.localeCompare(y.title,'nl')));
  const completedTasks=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&t.done&&(t.lastDone===key||(!t.lastDone&&t.date===key)));
  return '<section class="life-day-column" data-life-day="'+key+'" role="group" aria-label="'+labels[i]+' '+fmt(key)+'">'+
   '<div class="memento-day-appointments" data-memento-date="'+key+'"></div>'+
   '<div class="memento-day-caption memento-day-task-label"><h2>Zonder tijd</h2></div>'+
   (unscheduled.length?'<div class="life-list">'+unscheduled.map(taskRow).join('')+'</div>':'<p class="life-day-empty">Geen taken zonder tijd</p>')+
   '<div data-d4-fitness="'+key+'"></div>'+
   (i===0?'<details open class="memento-future-day life-overdue-group d4-past" data-tasks="'+overdue.length+'"'+(overdue.length?'':' hidden')+'><summary><span class="memento-overdue-title">Nog open</span><span class="memento-overdue-count">'+overdue.length+'</span><span class="d5-disclosure" aria-hidden="true">⌄</span></summary><div data-d4-carried="'+key+'"></div><div class="life-list life-overdue">'+overdue.map(taskRow).join('')+'</div></details>':'')+
   '<details class="memento-day-completed" data-completed-tasks="'+completedTasks.length+'"'+(completedTasks.length?'':' hidden')+'><summary>Afgerond <span data-memento-done-count>'+completedTasks.length+'</span></summary><div data-memento-completed-appointments="'+key+'"></div>'+(completedTasks.length?'<div class="life-list">'+completedTasks.map(taskRow).join('')+'</div>':'')+'</details></section>';
 }).join('');
 const tabDate=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short'});
 const tabs=labels.map((label,i)=>'<button type="button" class="life-day-tab" data-life-day-slide="'+i+'" aria-label="'+label+'" aria-pressed="'+(daySlide===i)+'" aria-controls="lifeDayTrack">'+label+'<small>'+esc(tabDate.format(parseDate(dayKeys[i])))+'</small></button>').join('');
 content.innerHTML='<header class="dl-day-hero">'+
 '<div class="d4-head"><div class="memento-day-v3-bar"><h1>Mijn dag</h1><span id="mementoDaySelectedDate">'+esc(dayContext(dayKeys[daySlide]))+'</span></div><button type="button" class="d4-search" data-d4-search aria-controls="d4SearchPanel" aria-expanded="'+daySearchOpen+'" aria-label="Zoeken in Memento">'+dayIcon('search')+'</button></div>'+
 '<div class="d4-day-controls"><nav class="life-day-tabs" aria-label="Kies dag">'+tabs+'</nav>'+sortButton+'</div></header>'+
 '<div id="d4SearchPanel" class="ml-panel"'+(daySearchOpen?'':' hidden')+'><div id="mementoUniversalSearchHost"></div></div>'+
 '<div class="life-day-carousel"><div class="life-day-track" id="lifeDayTrack" role="region" aria-roledescription="carrousel" aria-label="Planning voor vandaag, morgen en overmorgen" tabindex="0">'+days+'</div></div>';
 window.CompassFlow.mount();paintTodayAppointments();window.MementoGoogleCalendar?.ensureUpcoming?.();syncDayCarousel(true);activateLifeSortables();
 const stepInput=root.querySelector('.dl-focus-add input');if(stepInput&&pendingText)stepInput.value=pendingText;
 if(typeof ResizeObserver==='function'){dayTrackObserver=new ResizeObserver(syncDayHeight);root.querySelectorAll('.life-day-column').forEach(p=>dayTrackObserver.observe(p));}
}

const shoppingListOf=g=>g.list==='purchases'?'purchases':'groceries';
const shoppingName=list=>list==='purchases'?'Aankopen':'Boodschappen';
const shoppingKey=title=>String(title||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('nl-NL');
const shoppingItems=()=>state.groceries.filter(g=>shoppingListOf(g)===groceryList&&(!oneOff(g)||groceryTab==='list'));
const shoppingMatches=g=>!groceryDraft||[g.title,g.quantity,g.category,g.notes,g.store].join(' ').toLocaleLowerCase('nl-NL').includes(groceryDraft.toLocaleLowerCase('nl-NL'));
// Display-only supermarket route: a product's stored category is never changed.
const shoppingAisles=[
 ['Groente & fruit',/groente|fruit|aardappel|tomaat|komkommer|paprika|wortel|uien?\b|knoflook|sla\b|banaan|appel|peer\b|citroen|limoen|champignon|spinazie|courgette/],
 ['Brood & bakkerij',/brood|bakkerij|bolletj|croissant|stokbrood|gebak|bagel/],
 ['Vlees, vis & vega',/vlees|kip(filet)?|gehakt|vis\b|zalm|tonijn|garnal|vegetar|vegan|tofu|tempeh|worst|spek/],
 ['Zuivel & eieren',/zuivel|melk\b|yoghurt|kwark|kaas\b|parmeza|boursin|feta|eieren|ei\b|room\b|boter|skyr/],
 ['Ontbijt & beleg',/ontbijt|cruesli|muesli|havermout|cornflake|cracker|beschuit|pindakaas|jam\b|hagelslag|beleg/],
 ['Pasta, rijst & wereldkeuken',/pasta|spaghetti|macaroni|lasagne|rijst\b|noedel|couscous|quinoa|tortilla|wrap|mie\b|wereldkeuken|maaltijd/],
 ['Conserven & houdbaar',/conserven|bonen|linzen|blik\b|tomatenpuree|passata|bloem\b|meel\b|suiker|houdbaar|soep\b/],
 ['Kruiden, sauzen & olie',/kruiden|specerij|peper\b|zout\b|saus|ketchup|mosterd|mayonaise|olijfolie|olie\b|balsamico|azijn|dressing|bouillon/],
 ['Snacks & zoet',/snack|chips|noot|noten|chocolade|koek|snoep|drop\b|popcorn/],
 ['Dranken',/drank|water\b|frisdrank|cola\b|sap\b|koffie|thee\b|limonade/],
 ['Huishouden & schoonmaak',/huishoud|schoonmaak|wasmiddel|wasverzachter|afwas|vaatwas|toiletpapier|keukenrol|vuilniszak|reiniger|spons/],
 ['Verzorging & drogisterij',/verzorg|drogist|shampoo|tandpasta|deodorant|zeep\b|douchegel|scheermes|vitamine/],
 ['Huisdieren',/huisdier|katten|kattenbak|kattengrit|kattenbrok|honden|dierenvoer|brokjes/],
 ['Overig',/$^/],
 ['Diepvries',/diepvries|bevroren|diepgevroren|ijs\b|friet\b|pizza diepvries/]
];
const shoppingNormal=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('nl-NL');
function shoppingAisleOf(g){
 const category=String(g.category||'').trim(),cat=shoppingNormal(category),name=shoppingNormal(g.title);
 if(oneOff(g)&&category)return category; // Import aisle choices, including Overig, are authoritative.
 // Explicit existing aisle names take priority, except the historic default Overig.
 if(category!=='Overig'&&shoppingAisles.some(([label])=>label===category))return category;
 if(cat&&!/^(overig|hoofdingredient|ingredient(en)?|additieven|algemeen)$/.test(cat)){
  const match=shoppingAisles.find(([label,rx])=>label!=='Overig'&&rx.test(cat));
  return match?match[0]:category; // Preserve custom categories verbatim.
 }
 if(/saus|ketchup|mosterd|mayonaise|dressing/.test(name))return 'Kruiden, sauzen & olie';
 const match=shoppingAisles.find(([label,rx])=>label!=='Overig'&&rx.test(name));
 return match?match[0]:'Overig';
}
function shoppingCategoryChoices(){
 const standard=shoppingAisles.map(([label])=>label);
 const custom=state.groceries.filter(g=>!g.deletedAt).map(g=>String(g.category||'').trim()).filter(x=>x&&!standard.includes(x));
 return [...new Set([...standard,...custom])].map(x=>[x,x]).concat([['__new__','Nieuwe categorie…']]);
}
function paintShoppingCategoryPicker(){
 const box=$('shoppingNewCategory'),select=$('shoppingCategoryChoice');if(!box||!select||!select.options)return;
 const title=groceryDraft.trim(),duplicate=shoppingItems().some(g=>!oneOff(g)&&!g.deletedAt&&shoppingKey(g.title)===shoppingKey(title));
 box.hidden=groceryList!=='groceries'||!title||duplicate||groceryTab==='trash';
 const chosen=groceryCategoryChoice||shoppingAisleOf({title,category:''});
 select.value=[...select.options].some(x=>x.value===chosen)?chosen:'Overig';
 $('shoppingCustomCategory').hidden=select.value!=='__new__';
}
const shoppingIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7L12 3Z"/><path d="m20 2 .6 1.4L22 4l-1.4.6L20 6l-.6-1.4L18 4l1.4-.6L20 2Z"/></svg>';
function shoppingItemRow(g,mode='list'){
 const trash=mode==='trash',active=Boolean(g.needed&&!g.bought),bought=mode==='bought'||mode==='trip-bought';
 const title=esc(g.title),id=esc(g.id),target=shoppingListOf(g)==='purchases'?'groceries':'purchases',showNotes=mode==='shop'||mode==='trip-bought'||mode==='list'||shoppingListOf(g)==='purchases';
 const action=trash?'<button type="button" class="shopping-icon-button" data-life-grocery-restore="'+id+'" aria-label="'+esc('Terugzetten: '+g.title)+'" title="Terugzetten">↶</button>':mode==='list'||mode==='shop'||bought?'<label class="shopping-check" title="'+(bought?'Weer nodig':'Gekocht')+'"><input type="checkbox" data-life-bought="'+id+'" aria-label="'+esc((bought?'Weer nodig: ':'Gekocht: ')+g.title)+'"'+(bought?' checked':'')+'><span aria-hidden="true"></span></label>':'<button type="button" class="shopping-icon-button" data-shopping-add="'+id+'" aria-label="'+esc((active?'Staat op je lijst: ':'Op mijn lijst: ')+g.title)+'"'+(active?' disabled':'')+'>'+(active?'✓':'+')+'</button>';
 const menu=mode==='shop'||mode==='trip-bought'?'':oneOff(g)?'<details class="life-task-menu shopping-item-menu"><summary aria-label="'+esc('Opties voor '+g.title)+'">⋮</summary><div class="life-task-actions"><button type="button" data-life-grocery-edit="'+id+'">Bewerken</button><button type="button" class="life-task-delete" data-life-grocery-delete="'+id+'">Verwijderen</button></div></details>':trash?'':'<details class="life-task-menu shopping-item-menu"><summary aria-label="'+esc('Opties voor '+g.title)+'">⋮</summary><div class="life-task-actions"><button type="button" data-life-grocery-edit="'+id+'">Bewerken</button><button type="button" data-shopping-favorite="'+id+'">'+(g.favorite?'Uit favorieten halen':'Favoriet maken')+'</button>'+(shoppingListOf(g)==='groceries'?'<button type="button" data-stock-add="'+id+'">In voorraad zetten</button>':'<button type="button" data-stock-from-purchase="'+id+'">In voorraad zetten</button>')+(g.needed?'<button type="button" data-life-needed="'+id+'">Van deze lijst halen</button>':'')+'<button type="button" data-shopping-move="'+id+'">Naar '+shoppingName(target)+'</button><button type="button" class="life-task-delete" data-life-grocery-delete="'+id+'">Verwijderen</button></div></details>';
 return '<article data-order-id="'+id+'" class="shopping-row'+(bought?' shopping-row-bought':'')+'">'+(mode==='catalog'?'<button type="button" class="shopping-icon-button shopping-favorite" data-shopping-favorite="'+id+'" aria-label="'+esc((g.favorite?'Uit favorieten: ':'Favoriet maken: ')+g.title)+'" aria-pressed="'+Boolean(g.favorite)+'">'+(g.favorite?'★':'☆')+'</button>':action)+'<div class="shopping-row-body">'+(trash?'<span class="shopping-row-title">'+title+'</span>':'<button type="button" class="shopping-row-title" data-life-grocery-edit="'+id+'">'+title+'</button>')+(oneOff(g)?'<small class="shopping-recipe-origin">Recept'+(g.recipeImport.title?' · '+esc(g.recipeImport.title):'')+'</small>':'')+(g.quantity?'<small class="shopping-row-quantity">'+esc(g.quantity)+'</small>':'')+(shoppingListOf(g)==='purchases'&&g.budget?'<small class="ml-purchase-budget">Budget € '+esc(g.budget)+'</small>':'')+(shoppingListOf(g)==='purchases'?'<small class="shopping-row-note">'+(g.researchSummary?'Uitkomst bewaard':g.researchId?'Onderzoeksdossier':'Nog geen onderzoek')+'</small>':'')+(showNotes&&g.notes&&!shoppingNormal(g.notes).startsWith('bewaard product uit notion')?'<small class="shopping-row-note">'+esc(g.notes)+'</small>':'')+'</div>'+(!trash&&mode==='list'&&shoppingListOf(g)==='groceries'&&g.store?'<span class="shopping-store-tag">'+esc(g.store)+'</span>':'')+(mode==='catalog'?action:'')+(!trash&&shoppingListOf(g)==='purchases'?'<button type="button" class="shopping-icon-button shopping-ai" data-shopping-research="'+id+'" aria-label="'+esc('Onderzoek '+g.title+' met Slim Kopen')+'" title="Slim Kopen">'+shoppingIcon+'</button>':'')+menu+'</article>';
}
function shoppingRows(items,mode){
 if(mode==='shop'){
  const standard=shoppingAisles.map(([label])=>label);
  const custom=[...new Set(items.map(shoppingAisleOf))].filter(label=>!standard.includes(label)).sort((a,b)=>a.localeCompare(b,'nl-NL'));
  const names=[...standard.filter(x=>x!=='Overig'&&x!=='Diepvries'),...custom,'Overig','Diepvries'];
  const groups=names.map(label=>({label,items:items.filter(g=>shoppingAisleOf(g)===label)})).filter(x=>x.items.length);
  return groups.map(group=>'<section class="shopping-category shopping-aisle"><h4>'+esc(group.label)+'</h4><div class="shopping-rows">'+group.items.map(g=>shoppingItemRow(g,mode)).join('')+'</div></section>').join('');
 }
 if(!groceryGrouped||mode==='bought'||mode==='trip-bought'||mode==='trash'||mode==='list')return '<div class="shopping-rows">'+items.map(g=>shoppingItemRow(g,mode)).join('')+'</div>';
 const groups=[...new Set(items.map(g=>g.category||'Overig'))];
 return groups.map(group=>'<section class="shopping-category"><h3>'+esc(group)+'</h3><div class="shopping-rows">'+items.filter(g=>(g.category||'Overig')===group).map(g=>shoppingItemRow(g,mode)).join('')+'</div></section>').join('');
}
function paintShoppingSuggestions(){
 const query=groceryDraft.trim(),items=shoppingItems().filter(g=>!oneOff(g)&&!g.deletedAt),suggestions=items.filter(g=>shoppingMatches(g)).sort((a,b)=>Number(Boolean(b.favorite))-Number(Boolean(a.favorite))||a.title.localeCompare(b.title,'nl')).slice(0,5);
 const el=$('shoppingSuggestions');if(!el)return;
 el.innerHTML=query&&suggestions.length?'<div class="shopping-suggestions" aria-label="Bewaarde producten">'+suggestions.map(g=>{const active=g.needed&&!g.bought;return '<button type="button" data-shopping-add="'+esc(g.id)+'"'+(active?' disabled':'')+'><span>'+esc(g.title)+(g.quantity?'<small>'+esc(g.quantity)+'</small>':'')+'</span><span>'+ (active?'Op je lijst':'+')+'</span></button>'}).join('')+'</div>':'';
}

function stockProducts(){return state.groceries.filter(g=>g.list==='groceries'&&!g.deletedAt&&!oneOff(g))}
function stockRows(){
 const query=shoppingKey(groceryDraft);
 return stockProducts().flatMap(g=>(g.stock||[]).filter(row=>(stockFilter==='all'||row.location===stockFilter)&&
  (!query||shoppingKey([g.title,row.notes,stockLocations[row.location]].join(' ')).includes(query))).map(row=>({product:g,row})));
}
function stockDateHint(row){
 if(!row.expiresAt)return '';
 const days=calendarDays(today(),row.expiresAt);
 return days<0?'Houdbaarheidsdatum verstreken':days<=2?'Controleer houdbaarheid':'';
}
function renderStock(){
 const host=$('lifeGroceryResults');if(!host)return;
 const rows=stockRows(),grouped=new Map();
 for(const item of rows){if(!grouped.has(item.product.id))grouped.set(item.product.id,{product:item.product,rows:[]});grouped.get(item.product.id).rows.push(item.row);}
 host.innerHTML='<div class="shopping-section-head"><h2>Mijn voorraad</h2><span>'+rows.length+' '+(rows.length===1?'voorraadregel':'voorraadregels')+'</span></div>'+
 (rows.length?'<div class="shopping-stock-products">'+[...grouped.values()].map(({product,rows})=>{
  const id=esc(product.id);
  return '<section class="shopping-stock-product"><div class="shopping-stock-product-head"><h3>'+esc(product.title)+'</h3><div class="shopping-stock-product-actions"><button type="button" class="shopping-stock-add" data-stock-to-list="'+id+'" aria-label="'+esc('Op boodschappenlijst zetten: '+product.title)+'">＋ Lijst</button><button type="button" class="shopping-stock-add" data-stock-add="'+id+'" aria-label="'+esc('Meer voorraad voor '+product.title)+'">＋ Voorraad</button></div></div>'+
  rows.map(row=>{
   const rid=esc(row.id),hint=stockDateHint(row),simple=row.unit==='stuks'&&Number.isInteger(row.amount),details=[stockLocations[row.location],row.openedAt?'Geopend: '+fmt(row.openedAt):'',row.frozenAt?'Ingevroren: '+fmt(row.frozenAt):'',row.expiresAt?'Houdbaarheid: '+fmt(row.expiresAt):''].filter(Boolean);
   return '<div class="shopping-stock-row" data-stock-id="'+rid+'"><div class="shopping-stock-details"><strong>'+esc(new Intl.NumberFormat('nl-NL',{maximumFractionDigits:2}).format(row.amount)+' '+row.unit)+'</strong><small>'+esc(details.join(' · '))+'</small>'+(hint?'<small class="shopping-stock-warning">'+esc(hint)+'</small>':'')+(row.notes?'<small class="shopping-stock-note">'+esc(row.notes)+'</small>':'')+'</div>'+
   (simple?'<div class="shopping-stock-stepper"><button type="button" data-stock-delta="-1" data-stock-product="'+id+'" data-stock-id="'+rid+'" aria-label="'+esc('Een minder: '+product.title)+'">−</button><button type="button" data-stock-delta="1" data-stock-product="'+id+'" data-stock-id="'+rid+'" aria-label="'+esc('Een meer: '+product.title)+'"'+(row.amount>=1000000?' disabled':'')+'>＋</button></div>':'')+'<details class="life-task-menu shopping-item-menu"><summary aria-label="'+esc('Opties voor '+product.title+', '+stockLocations[row.location])+'">⋮</summary><div class="life-task-actions"><button type="button" data-stock-use="'+id+'" data-stock-id="'+rid+'">Verbruiken</button><button type="button" data-stock-edit="'+id+'" data-stock-id="'+rid+'">Bewerken</button><button type="button" class="life-task-delete" data-stock-delete="'+id+'" data-stock-id="'+rid+'">Verwijderen</button></div></details></div>';
  }).join('')+'</section>';
 }).join('')+'</div>':empty(groceryDraft||stockFilter!=='all'?'Geen voorraad gevonden':'Je voorraad is nog leeg',groceryDraft||stockFilter!=='all'?'Pas de zoekterm of bewaarlocatie aan.':'Voeg een product toe om bij te houden wat je in huis hebt.'));
}
function stepStock(productId,stockId,delta){
 const g=stockProducts().find(p=>p.id===productId),row=g?.stock?.find(r=>r.id===stockId);
 if(!row||row.unit!=='stuks'||!Number.isInteger(row.amount)||![-1,1].includes(delta)||row.amount+delta>1000000)return false;
 if(row.amount===1&&delta===-1){modal={mode:'stock-last',productId,stockId};showDialog('Laatste gebruikt?',g.title,'<p>Wil je dit product weer op je lijst zetten?</p><p id="shoppingStockLastError" role="alert"></p>','<button type="button" class="life-btn" data-life-close>Terugzetten</button><button type="button" class="life-btn" data-stock-last="consume">Alleen verbruiken</button><button type="button" class="life-btn life-btn-primary" data-stock-last="list">Weer op mijn lijst</button>');return true;}
 return mutate(()=>{row.amount+=delta;},'Voorraad bijgewerkt.',true);
}
function finishLastStock(add){
 const g=stockProducts().find(p=>p.id===modal?.productId),row=g?.stock?.find(r=>r.id===modal?.stockId);
 if(!row||row.unit!=='stuks'||row.amount!==1)return false;
 const ok=mutate(()=>{g.stock=g.stock.filter(r=>r.id!==row.id);if(add){g.needed=true;g.bought=false;}},'Voorraad bijgewerkt.',true);
 if(ok){if(add){tripSelected.delete(g.id);tripUnselected.delete(g.id)}closeDialog();renderShopping()}else $('shoppingStockLastError').textContent='Opslaan is mislukt.';return ok;
}
function editStock(productId='',stockId='',prefillTitle=''){
 const g=stockProducts().find(p=>p.id===productId),row=g?.stock?.find(r=>r.id===stockId);
 if(stockId&&!row)return;
 modal={mode:'stock',productId:g?.id||'',stockId:row?.id||''};
 const title=g?.title||prefillTitle,locations=Object.entries(stockLocations);
 const choices=stockProducts().map(p=>'<option value="'+esc(p.title)+'"></option>').join('');
 showDialog(row?'Voorraad bewerken':'Voorraad toevoegen','','<form id="lifeStockForm"><div class="life-form-grid">'+
 '<div class="life-form-field wide"><label for="lifeStockTitle">Product *</label><input id="lifeStockTitle" list="lifeStockProducts" required maxlength="180" value="'+esc(title)+'"'+(g?' readonly':'')+'><datalist id="lifeStockProducts">'+choices+'</datalist></div>'+
 '<div class="life-form-field"><label for="lifeStockLocation">Bewaarlocatie</label><select id="lifeStockLocation">'+option(locations,row?.location||'pantry')+'</select></div>'+
 '<div class="life-form-field"><label for="lifeStockAmount">Hoeveelheid *</label><input type="number" id="lifeStockAmount" inputmode="decimal" required min="0.01" max="1000000" step="0.01" value="'+esc(row?.amount??1)+'"></div>'+
 '<div class="life-form-field"><label for="lifeStockUnit">Eenheid</label><select id="lifeStockUnit">'+option(stockUnits.map(u=>[u,u]),row?.unit||'stuks')+'</select></div>'+
 '<div class="life-form-field"><label for="lifeStockOpened">Geopend op (optioneel)</label><input id="lifeStockOpened" type="date" value="'+esc(row?.openedAt||'')+'"></div>'+
 '<div class="life-form-field"><label for="lifeStockFrozen">Ingevroren op (optioneel)</label><input id="lifeStockFrozen" type="date" value="'+esc(row?.frozenAt||'')+'"></div>'+
 '<div class="life-form-field"><label for="lifeStockExpiry">Houdbaarheidsdatum (optioneel)</label><input id="lifeStockExpiry" type="date" value="'+esc(row?.expiresAt||'')+'"></div>'+
 '<div class="life-form-field wide"><label for="lifeStockNotes">Notitie (optioneel)</label><textarea id="lifeStockNotes" maxlength="500" rows="2" placeholder="Bijv. halfvol, achterste plank">'+esc(row?.notes||'')+'</textarea></div>'+
 '</div><p class="life-footnote">Datums zijn geheugensteuntjes. Controleer bij openen de bewaarinstructies op de verpakking.</p></form>',
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" form="lifeStockForm" class="life-btn life-btn-primary">Opslaan</button>');
}
function saveStock(productId,stockId){
 const title=$('lifeStockTitle').value.trim(),amount=Number($('lifeStockAmount').value),unit=$('lifeStockUnit').value,location=$('lifeStockLocation').value;
 const openedAt=$('lifeStockOpened').value,frozenAt=$('lifeStockFrozen').value,expiresAt=$('lifeStockExpiry').value,notes=$('lifeStockNotes').value.trim();
 if(!title||title.length>180||!$('lifeStockAmount').value||!Number.isFinite(amount)||amount<=0||amount>1000000||Math.abs(Math.round(amount*100)-amount*100)>1e-6||!stockUnits.includes(unit)||!Object.hasOwn(stockLocations,location)||[openedAt,frozenAt,expiresAt].some(d=>!validDate(d))){
  status('Controleer de productnaam, hoeveelheid en datums.',false,true);return false;
 }
 const old=stockProducts().find(p=>p.id===productId),existing=old?.stock?.find(r=>r.id===stockId);
 if(stockId&&!existing)return false;
 const row={id:existing?.id||uid(),location,amount:Math.round(amount*100)/100,unit,openedAt,frozenAt,expiresAt,notes};
 const ok=mutate(()=>{
  let g=old||stockProducts().find(p=>shoppingKey(p.title)===shoppingKey(title));
  if(!g){g={id:uid(),title,quantity:'',category:shoppingAisleOf({title,category:''}),notes:'',list:'groceries',favorite:false,needed:false,bought:false,deletedAt:'',sourceUrl:''};state.groceries.push(g);}
  g.stock||=[];if(existing)g.stock[g.stock.findIndex(r=>r.id===stockId)]=row;else g.stock.push(row);
 },'Voorraad opgeslagen.',true);
 if(ok){groceryList='groceries';groceryTab='stock';groceryDraft='';stockFilter='all';closeDialog();render();}
 return ok;
}
function useStock(productId,stockId){
 const g=stockProducts().find(p=>p.id===productId),row=g?.stock?.find(r=>r.id===stockId);if(!row)return;
 modal={mode:'stock-use',productId,stockId};
 showDialog('Voorraad verbruiken',g.title+' · '+stockLocations[row.location],
  '<form id="lifeStockUseForm"><div class="life-form-field"><label for="lifeStockUsed">Verbruikte hoeveelheid ('+esc(row.unit)+')</label><input id="lifeStockUsed" type="number" min="0.01" max="'+row.amount+'" step="0.01" inputmode="decimal" required value="'+esc(row.amount)+'"></div><p class="life-footnote">Bij volledig verbruik verdwijnt deze voorraadregel. Je kunt dit direct ongedaan maken.</p></form>',
  '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" form="lifeStockUseForm" class="life-btn life-btn-primary">Verbruiken</button>');
}
function saveStockUse(productId,stockId){
 const amount=Number($('lifeStockUsed').value),g=stockProducts().find(p=>p.id===productId),row=g?.stock?.find(r=>r.id===stockId);
 if(!row||!$('lifeStockUsed').value||!Number.isFinite(amount)||amount<=0||amount>row.amount||Math.abs(Math.round(amount*100)-amount*100)>1e-6){status('Vul een geldige verbruikte hoeveelheid in.',false,true);return false;}
 const remaining=Math.round((row.amount-amount)*100)/100;
 if(mutate(()=>{if(remaining===0)g.stock=g.stock.filter(r=>r.id!==stockId);else row.amount=remaining;},'Voorraad bijgewerkt.',true)){closeDialog();return true;}return false;
}
function deleteStock(productId,stockId){
 const g=stockProducts().find(p=>p.id===productId);if(!g?.stock?.some(r=>r.id===stockId))return;
 if(!confirm('Deze voorraadregel verwijderen?'))return;
 mutate(()=>{g.stock=g.stock.filter(r=>r.id!==stockId)},'Voorraadregel verwijderd.',true);
}

function tripItems(){const rows=state.groceries.filter(g=>shoppingListOf(g)==='groceries'&&!g.deletedAt&&g.needed);const ids=new Set(rows.map(g=>g.id));for(const set of [tripSelected,tripUnselected])for(const id of set)if(!ids.has(id))set.delete(id);return rows.sort((a,b)=>compareManual(a,b,()=>0));}
function tripChecked(g){return tripSelected.has(g.id)||(Boolean(g.bought)&&!tripUnselected.has(g.id));}
function tripDone(){return tripItems().filter(tripChecked);}
function shoppingIconFor(name){return window.MementoIllustratedIcons?.svg?.(name,{quiet:true})||'';}
function enterShoppingMode(){
 if(view!=='groceries'||groceryList!=='groceries'||groceryTab!=='list')return false;
 tripScroll=window.scrollY;tripStore='';groceryMode='shop';grocerySortOpen=false;
 window.MementoQuickAdd?.close();renderShopping();window.scrollTo(0,0);$('shoppingClose')?.focus({preventScroll:true});return true;
}
function exitShoppingMode(){
 if(groceryMode!=='shop')return false;
 groceryMode='compact';tripStore='';renderShopping();window.scrollTo(0,tripScroll);root.querySelector('[data-shopping-mode=shop]')?.focus({preventScroll:true});return true;
}
function toggleTripItem(id,checked){
 if(!tripItems().some(g=>g.id===id))return false;
 if(checked){tripSelected.add(id);tripUnselected.delete(id)}else{tripSelected.delete(id);tripUnselected.add(id)}
 const scroll=window.scrollY;groceryMode==='shop'?renderShopping():renderGroceries();window.scrollTo(0,scroll);
 root.querySelector('[data-life-bought="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});return true;
}
function renderShop(){
 const all=tripItems(),done=all.filter(tripChecked),left=all.filter(g=>!tripChecked(g));
 const store=g=>typeof g.store==='string'&&g.store.trim()||'Overig',stores=[...new Set(all.map(store))];
 if(tripStore&&!stores.includes(tripStore))tripStore='';
 const groups=stores.filter(x=>!tripStore||tripStore===x).map(x=>{const rows=left.filter(g=>store(g)===x);return rows.length?'<h3>'+esc(x)+'</h3>'+shoppingRows(rows,'shop'):''}).join('');
 content.innerHTML='<section class="shopping-app shopping-trip" aria-label="Winkelmodus"><div class="shopping-trip-head"><h1>'+left.length+' nog te halen</h1><button type="button" id="shoppingClose" data-shopping-mode="compact">Sluiten</button></div><progress aria-label="Voortgang boodschappen" value="'+done.length+'" max="'+(all.length||1)+'"></progress><div class="shopping-store-filters" role="group" aria-label="Winkel filteren"><button type="button" data-trip-store="" aria-pressed="'+(!tripStore)+'">Alles</button>'+stores.map(x=>'<button type="button" data-trip-store="'+esc(x)+'" aria-pressed="'+(x===tripStore)+'">'+esc(x)+'</button>').join('')+'</div><div id="lifeGroceryResults">'+(groups||'<h2>'+(!left.length?'Alles in de mand':'Geen producten in deze winkel')+'</h2>')+(done.length?'<h3>In de mand · '+done.length+'</h3>'+shoppingRows(done,'trip-bought'):'')+'</div><div class="shopping-trip-footer"><button type="button" data-shopping-mode="compact">← Mijn lijst</button><button type="button" data-trip-finish>Afronden · '+done.length+'</button></div></section>';
}
function openTripFinish(){
 const rows=tripDone();if(!rows.length){status('Vink eerst een product af.');return;}
 modal={mode:'shopping-trip-finish',ids:rows.map(g=>g.id)};
 showDialog('Boodschappen afronden','','<form id="shoppingTripFinishForm"><p>De afgevinkte producten gaan van je lijst. Wat wil je ook bij je voorraad tellen?</p>'+rows.map(g=>oneOff(g)?'<p>'+esc(g.title)+' · eenmalig ingrediënt</p>':'<label class="shopping-trip-stock-choice"><input type="checkbox" name="stock" value="'+esc(g.id)+'">'+esc(g.title)+' (+1)</label>').join('')+'<p id="shoppingTripError" role="alert"></p></form>','<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" form="shoppingTripFinishForm" class="life-btn life-btn-primary">Afronden</button>','shopping-trip');
}
function saveTripFinish(){
 const ids=modal?.ids||[],rows=tripDone(),chosen=new Set([...$('shoppingTripFinishForm').querySelectorAll('input[name=stock]:checked')].map(e=>e.value));
 if(ids.length!==rows.length||ids.some(id=>!rows.some(g=>g.id===id))||[...chosen].some(id=>!rows.some(g=>g.id===id&&!oneOff(g)))){$('shoppingTripError').textContent='De lijst is veranderd. Sluit en controleer je selectie.';return false;}
 const ok=mutate(()=>{for(const g of rows){
  if(oneOff(g)){state.groceries=state.groceries.filter(x=>x.id!==g.id);continue;}
  if(chosen.has(g.id)){g.stock||=[];const simple=g.stock.find(r=>r.unit==='stuks'&&!r.openedAt&&!r.frozenAt&&!r.expiresAt&&!r.notes&&r.amount<=999999);if(simple)simple.amount=Math.round((simple.amount+1)*100)/100;else g.stock.push({id:uid(),location:'pantry',amount:1,unit:'stuks',openedAt:'',frozenAt:'',expiresAt:'',notes:''});}
  g.needed=false;g.bought=false;
 }},'Lijst bijgewerkt.',true);
 if(!ok){$('shoppingTripError').textContent='Opslaan is mislukt. Je selectie is behouden.';return false;}
 for(const id of ids){tripSelected.delete(id);tripUnselected.delete(id)}closeDialog();if(!exitShoppingMode())renderShopping();return true;
}
function renderGroceries(){
 if(groceryTab==='stock'){renderStock();return;}
 if(groceryMode==='shop'){renderShop();return;}
 const all=shoppingItems(),visible=all.filter(g=>groceryTab==='trash'?g.deletedAt:!g.deletedAt).filter(shoppingMatches).sort((a,b)=>compareManual(a,b,()=>0));
 if(groceryList==='groceries')tripItems();
 const list=visible.filter(g=>g.needed&&(groceryList==='groceries'?!tripChecked(g):!g.bought)),bought=visible.filter(g=>g.needed&&(groceryList==='groceries'?tripChecked(g):g.bought));
 const favorites=all.filter(g=>!g.deletedAt&&g.favorite&&!g.needed).slice(0,4);
 const counter=$('shoppingCount');if(counter)counter.textContent=(groceryList==='groceries'?tripItems().filter(g=>!tripChecked(g)).length:all.filter(g=>!g.deletedAt&&g.needed&&!g.bought).length)+(groceryList==='groceries'?' nog nodig':' op het oog');
 const shortcut=$('shoppingFavorites');if(shortcut)shortcut.innerHTML=groceryTab==='list'&&!groceryDraft&&groceryList==='groceries'&&favorites.length?'<h3>Vaak nodig</h3><div class="shopping-quick-favorites" aria-label="Snel toevoegen uit favorieten">'+favorites.map(g=>'<button type="button" data-shopping-add="'+esc(g.id)+'">＋ '+esc(g.title)+'</button>').join('')+'</div>':'';
 const guide=$('shoppingSortGuide');if(guide)guide.hidden=!grocerySortOpen||Boolean(groceryDraft)||groceryTab==='trash';
 const results=$('lifeGroceryResults');if(!results)return;
 if(groceryTab==='list'){
  const groceries=groceryList==='groceries';results.innerHTML=(list.length?shoppingRows(list,'list'):'<p class="shopping-empty">'+(groceryDraft?'Geen producten gevonden':bought.length?'Alles afgevinkt':'Je lijst is leeg')+'</p>')+(groceries&&!groceryDraft?'<button type="button" class="shopping-bulk-action" data-shopping-bulk>＋ Meerdere producten</button>':'')+(bought.length?'<h3>'+(groceries?'In de mand':'Gekocht')+' · '+bought.length+'</h3>'+shoppingRows(bought,groceries?'trip-bought':'bought')+(groceries?'<button type="button" class="shopping-clean" data-trip-finish>Afronden · '+tripDone().length+'</button>':'<button type="button" class="shopping-clean" id="lifeClearBought">Gekochte producten opruimen</button>'):'');
 }else{
  const items=groceryTab==='favorites'?visible.filter(g=>g.favorite):visible;
  results.innerHTML='<h3>'+({favorites:'Producten',saved:groceryList==='groceries'?'Producten':'Bewaarde aankopen',trash:'Prullenbak'}[groceryTab])+'</h3>'+(items.length?shoppingRows(items,groceryList==='groceries'&&groceryTab!=='trash'?'catalog':groceryTab):'<p class="shopping-empty">Geen producten gevonden</p>');
 }
 paintShoppingSuggestions();paintShoppingCategoryPicker();activateLifeSortables();
}
function renderShopping(){
 const immersive=view==='groceries'&&area==='life'&&groceryMode==='shop'&&groceryList==='groceries'&&groceryTab==='list';
 document.body.classList.toggle('memento-shopping-mode',immersive);root.dataset.shoppingMode=immersive?'shop':'compact';
 if(immersive){renderShop();return;}
 $('lifeTitle').textContent=shoppingName(groceryList);
 const section=groceryList==='purchases'?'purchases':groceryTab==='list'?'list':groceryTab==='stock'?'stock':'saved';
 const isList=groceryList==='groceries'&&groceryTab==='list',isStock=groceryList==='groceries'&&groceryTab==='stock',isLibrary=groceryList==='groceries'&&['saved','favorites'].includes(groceryTab),isPurchase=groceryList==='purchases'&&groceryTab==='list';
 const nav=(value,label)=>'<button type="button" data-shopping-section="'+value+'" aria-pressed="'+(section===value)+'">'+label+'</button>';
 const menu='<details class="life-task-menu shopping-list-menu"><summary aria-label="Boodschappenopties">⋮</summary><div class="life-task-actions">'+(isList?'<button type="button" data-shopping-new="true">Product toevoegen</button><button type="button" data-shopping-bulk>Meerdere producten</button><button type="button" data-shopping-mode="shop">Winkelmodus</button><button type="button" data-shopping-import>Ingrediënten uit Notion</button>':isStock?'<button type="button" data-stock-new>Voorraad toevoegen</button>':'<button type="button" data-shopping-new="true">Product toevoegen</button>')+(groceryList==='purchases'?'<button type="button" data-life-grocery-tab="saved">Bewaarde aankopen</button>':'')+'<button type="button" data-life-grocery-tab="trash">Prullenbak</button>'+(!isList&&!isStock&&groceryTab!=='trash'?'<button type="button" data-shopping-group="true">'+(groceryGrouped?'Zonder categorieën':'Groeperen op categorie')+'</button>':'')+(!isStock&&groceryTab!=='trash'?'<button type="button" data-shopping-sort="true" aria-pressed="'+grocerySortOpen+'">'+(grocerySortOpen?'Sorteren stoppen':'Handmatig sorteren')+'</button>':'')+'</div></details>';
 const search='<form id="lifeShoppingForm" class="shopping-add"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><input id="'+(isStock?'lifeStockSearch':'lifeShoppingInput')+'" type="text" maxlength="180" autocomplete="off" enterkeyhint="done" aria-label="Zoek of voeg een product toe" placeholder="Zoek of voeg toe…" value="'+esc(groceryDraft)+'"><button type="'+(isStock?'button':'submit')+'" '+(isStock?'data-stock-new':'')+' aria-label="Product toevoegen">＋</button></form>';
 content.innerHTML='<section class="shopping-app" aria-label="'+shoppingName(groceryList)+'"><div class="shopping-title"><h1>'+shoppingName(groceryList)+'</h1>'+menu+'</div><div class="shopping-primary-nav" role="group" aria-label="Boodschappenonderdelen">'+nav('list','Mijn lijst')+nav('stock','Voorraad')+nav('saved','Producten')+nav('purchases','Aankopen')+'</div>'+search+
 (isStock?'<div class="shopping-stock-filters" role="group" aria-label="Bewaarlocatie filteren">'+[['all','Alles'],['pantry','Kast'],['fridge','Koelkast'],['freezer','Vriezer']].map(([value,label])=>'<button type="button" data-stock-filter="'+value+'" aria-pressed="'+(stockFilter===value)+'">'+label+'</button>').join('')+'</div>':'<div id="shoppingNewCategory" class="shopping-category-picker" hidden><label for="shoppingCategoryChoice">Categorie nieuw product</label><select id="shoppingCategoryChoice">'+option(shoppingCategoryChoices(),'Overig')+'</select><input id="shoppingCustomCategory" maxlength="80" placeholder="Naam eigen categorie" aria-label="Eigen categorie" hidden></div><div id="shoppingSuggestions" aria-live="polite"></div>')+
 (isLibrary?'<div class="shopping-library-filters" role="group" aria-label="Producten filteren"><button type="button" data-life-grocery-tab="saved" aria-pressed="'+(groceryTab==='saved')+'">Alles</button><button type="button" data-life-grocery-tab="favorites" aria-pressed="'+(groceryTab==='favorites')+'">Favorieten</button></div>':'')+
 (isList||isPurchase?'<div class="shopping-modebar"><p id="shoppingCount" class="shopping-count" aria-live="polite"></p>'+(isList?'<button type="button" data-shopping-mode="shop">'+shoppingIconFor('groceries')+' Winkelmodus</button>':'<button type="button" data-shopping-new="true">＋ Aankoop</button>')+'</div>':'')+
 '<p class="memento-sort-guide" id="shoppingSortGuide" hidden>Houd ⠿ vast om te sorteren; binnen categorieën blijft de volgorde gescheiden.</p><div id="lifeGroceryResults"></div><div id="shoppingFavorites"></div></section>';
 renderGroceries();
}
function openRecipeImport(){
 if(!groceryImport){status('Receptimport is niet geladen. Vernieuw Memento.',false,true);return}
 recipeImportDraft||={id:uid(),text:'',title:'',sourceUrl:'',factor:1,rows:[],stage:'input',busy:false};
 renderRecipeImport();
}
function recipeImportError(message){const el=$('recipeImportError');if(el){el.textContent=message;el.hidden=false;el.scrollIntoView({block:'nearest'});}}
dialog.addEventListener('input',e=>{
 if(modal?.mode!=='recipe-import'||!recipeImportDraft)return;
 const el=e.target,draft=recipeImportDraft;
 if(el.id==='recipeImportText')draft.text=el.value;
 if(el.id==='recipeImportTitle')draft.title=el.value;
 if(el.id==='recipeImportSource')draft.sourceUrl=el.value;
 const index=el.dataset.importRow,field=el.dataset.importField;
 if(index!==undefined&&draft.rows[Number(index)]&&['title','quantity','category','selected'].includes(field)){
  const row=draft.rows[Number(index)];row[field]=field==='selected'?el.checked:el.value;
  if(field==='quantity')row.quantityEdited=true;
  updateRecipeImportCount();
 }
});
dialog.addEventListener('change',e=>{
 if(e.target.id!=='recipeImportFactor'||!recipeImportDraft)return;
 const draft=recipeImportDraft;draft.factor=Number(e.target.value);
 for(const row of draft.rows)if(!row.quantityEdited)row.quantity=groceryImport.scaledQuantity(row,draft.factor);
 renderRecipeImport();
});
function renderRecipeImport(){
 const draft=recipeImportDraft;if(!draft)return;modal={mode:'recipe-import'};
 const input=draft.stage==='input';
 const body='<form id="recipeImportForm" novalidate><p id="recipeImportError" class="shopping-import-error" role="alert" hidden></p>'+(input?
  '<div class="life-form-grid"><div class="life-form-field wide"><label for="recipeImportText">Ingrediënten</label><textarea id="recipeImportText" rows="8" placeholder="Plak hier de ingrediëntenregels uit Notion">'+esc(draft.text)+'</textarea></div><div class="life-form-field wide"><label for="recipeImportTitle">Receptnaam (optioneel)</label><input id="recipeImportTitle" value="'+esc(draft.title)+'" maxlength="180"></div><div class="life-form-field wide"><label for="recipeImportSource">Bronlink (optioneel)</label><input id="recipeImportSource" type="url" value="'+esc(draft.sourceUrl)+'" placeholder="https://…"></div></div>':
  '<div class="shopping-import-tools"><label for="recipeImportFactor">Hoeveelheid<select id="recipeImportFactor">'+option([['1','Origineel · ×1'],['0.5','Half · ×0,5'],['2','Dubbel · ×2'],['3','Drievoudig · ×3']],String(draft.factor))+'</select></label><p id="recipeImportCount" role="status"></p></div><div class="shopping-import-rows">'+draft.rows.map((r,i)=>
   '<section class="shopping-import-row" aria-label="Ingrediënt '+(i+1)+'"><label class="shopping-import-select"><input type="checkbox" data-import-row="'+i+'" data-import-field="selected"'+(r.selected?' checked':'')+'><span>Ingrediënt '+(i+1)+(r.group?' · '+esc(r.group):'')+'</span></label><div class="life-form-field"><label for="recipeName'+i+'">Product</label><input id="recipeName'+i+'" data-import-row="'+i+'" data-import-field="title" value="'+esc(r.title)+'" maxlength="180"></div><div class="life-form-field"><label for="recipeAmount'+i+'">Hoeveelheid</label><input id="recipeAmount'+i+'" data-import-row="'+i+'" data-import-field="quantity" value="'+esc(r.quantity)+'" maxlength="180" placeholder="Niet vermeld"></div><div class="life-form-field"><label for="recipeCategory'+i+'">Winkelcategorie</label><select id="recipeCategory'+i+'" data-import-row="'+i+'" data-import-field="category">'+option(shoppingCategoryChoices().filter(([k])=>k!=='__new__'),r.category)+'</select></div>'+
   (r.warnings.length||draft.factor!==1&&r.amount===null||r.quantityEdited?'<p class="shopping-import-warning">'+esc([...r.warnings,...(draft.factor!==1&&r.amount===null?['Niet meegeschaald; controleer deze regel.']:[]),...(r.quantityEdited?['Handmatig aangepaste hoeveelheid blijft behouden bij schalen.']:[])].join(' '))+'</p>':'')+
   '<details class="shopping-import-source"><summary>Oorspronkelijke regel</summary><p>'+esc(r.rawText)+'</p></details></section>').join('')+'</div>')+'</form>';
 showDialog(input?'Ingrediënten uit Notion':'Ingrediënten controleren','Eenmalige boodschappen: verdwijnen na afvinken.',body,
  (input?'<button type="button" class="life-btn" data-life-close>Annuleren</button>':'<button type="button" class="life-btn" data-recipe-import-back>Terug</button>')+'<button type="submit" form="recipeImportForm" id="recipeImportConfirm" class="life-btn life-btn-primary">'+(input?'Controleren':'Toevoegen')+'</button>');
 updateRecipeImportCount();
}
function updateRecipeImportCount(){
 if(!recipeImportDraft||recipeImportDraft.stage!=='review')return;
 const n=recipeImportDraft.rows.filter(r=>r.selected).length;$('recipeImportCount').textContent=n+' geselecteerd';$('recipeImportConfirm').textContent='Voeg '+n+' toe';$('recipeImportConfirm').disabled=!n||recipeImportDraft.busy;
}
function submitRecipeImport(){
 const draft=recipeImportDraft;if(!draft||draft.busy)return;
 if(draft.stage==='input'){
  draft.text=$('recipeImportText').value;draft.title=$('recipeImportTitle').value;draft.sourceUrl=$('recipeImportSource').value;
  try{if(draft.parsedText!==draft.text||!draft.rows.length){draft.rows=groceryImport.parse(draft.text).map(r=>({...r,category:shoppingAisleOf({title:r.title,category:''})}));draft.factor=1;draft.parsedText=draft.text;}draft.stage='review';renderRecipeImport();}catch(e){recipeImportError(e.message)}
  return;
 }
 try{
  const items=groceryImport.makeItems(draft,uid);draft.busy=true;updateRecipeImportCount();
  const ok=mutate(()=>{state.groceries.push(...items)},items.length+' eenmalige ingrediënten toegevoegd.',true);
  if(ok){recipeImportDraft=null;groceryList='groceries';groceryTab='list';groceryDraft='';closeDialog();render();}
  else{draft.busy=false;updateRecipeImportCount();recipeImportError('Niet opgeslagen. Je selectie blijft klaarstaan. Probeer opnieuw.');}
 }catch(e){draft.busy=false;updateRecipeImportCount();recipeImportError(e.message)}
}
function openShoppingBulk(){
 if(groceryList!=='groceries'||groceryTab!=='list')return;
 modal={mode:'shopping-bulk'};
 showDialog('Meerdere producten toevoegen','Plak of typ één product per regel. Bestaande producten worden hergebruikt, zonder hun details te wijzigen.',
 '<form id="shoppingBulkForm"><div class="life-form-field"><label for="shoppingBulkText">Producten</label><textarea id="shoppingBulkText" rows="8" maxlength="9050" required placeholder="Melk&#10;Eieren&#10;Havermout"></textarea><small>Maximaal 50 regels en 180 tekens per product.</small></div><p id="shoppingBulkError" role="alert"></p></form>',
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" form="shoppingBulkForm" class="life-btn life-btn-primary">Toevoegen aan lijst</button>');
}
function saveShoppingBulk(){
 if(groceryList!=='groceries'||groceryTab!=='list')return;
 const rows=$('shoppingBulkText').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),error=$('shoppingBulkError');
 if(!rows.length||rows.length>50||rows.some(x=>x.length>180)){error.textContent='Vul 1 tot 50 producten in, maximaal 180 tekens per regel.';return}
 const unique=[...new Map(rows.map(title=>[shoppingKey(title),title])).values()];
 const pending=unique.map(title=>({title,existing:state.groceries.find(g=>!g.deletedAt&&!oneOff(g)&&shoppingListOf(g)==='groceries'&&shoppingKey(g.title)===shoppingKey(title))})).filter(x=>!x.existing?.needed||x.existing?.bought);
 if(!pending.length){error.textContent='Deze producten staan al op je lijst.';return}
 if(mutate(()=>{for(const {title,existing} of pending){if(existing){existing.needed=true;existing.bought=false}else state.groceries.push({id:uid(),title,quantity:'',category:shoppingAisleOf({title,category:''}),notes:'',list:'groceries',favorite:false,needed:true,bought:false,deletedAt:'',sourceUrl:''})}},pending.length+' producten toegevoegd aan je lijst.',true))closeDialog();
}
function addShoppingItem(id=null){
 const raw=groceryDraft.trim();if(!id&&!raw)return false;
 const existing=id?state.groceries.find(g=>g.id===id&&!g.deletedAt&&shoppingListOf(g)===groceryList):shoppingItems().find(g=>!oneOff(g)&&!g.deletedAt&&shoppingKey(g.title)===shoppingKey(raw));
 if(id&&!existing)return false;
 if(existing?.needed&&!existing.bought){status('Staat al op je lijst.');return false}
 const chosen=$('shoppingCategoryChoice')?.value||groceryCategoryChoice;
 const category=chosen==='__new__'?$('shoppingCustomCategory')?.value.trim():chosen||shoppingAisleOf({title:raw,category:''});
 if(!existing&&chosen==='__new__'&&!category){status('Vul een naam voor de categorie in.',false,true);return false}
 const draft=groceryDraft,tab=groceryTab,addToList=Boolean(id||existing||groceryTab==='list'||groceryList==='purchases');groceryDraft='';groceryTab=id&&['stock','saved','favorites'].includes(tab)?tab:addToList?'list':'saved';
 const ok=mutate(()=>{if(existing){existing.needed=true;existing.bought=false}
  else state.groceries.push({id:uid(),title:raw.slice(0,180),quantity:'',category:groceryList==='groceries'?category:'Overig',notes:'',list:groceryList,favorite:false,needed:addToList,bought:false,deletedAt:'',sourceUrl:''});
 },addToList?'Op je lijst gezet.':'Product bewaard.',true);
 if(!ok){groceryDraft=draft;groceryTab=tab;renderShopping()}else groceryCategoryChoice='';
 $('lifeShoppingInput')?.focus();return ok;
}
function changeShoppingItem(id,action,value){
 const g=state.groceries.find(x=>x.id===id&&!x.deletedAt);if(!g||!['bought','favorite','move','needed'].includes(action))return false;
 if(action==='bought'&&shoppingListOf(g)==='groceries')return toggleTripItem(id,Boolean(value));
 if(oneOff(g))return false;
 if(action==='bought'&&!g.needed)return false;
 if(action==='move'&&g.stock?.length){status('Verbruik of verwijder eerst je voorraad voordat je dit product naar Aankopen verplaatst.',false,true);return false;}
 return mutate(()=>{if(action==='bought'){g.bought=Boolean(value)}else if(action==='favorite')g.favorite=!g.favorite;else if(action==='move'){if(Array.isArray(g.stock)&&!g.stock.length)delete g.stock;g.list=shoppingListOf(g)==='purchases'?'groceries':'purchases';}else if(action==='needed'){g.needed=!g.needed;g.bought=false}},action==='move'?'Verplaatst naar '+shoppingName(shoppingListOf(g)==='purchases'?'groceries':'purchases')+'.':'',true);
}
function clearShoppingBought(){
 return mutate(()=>shoppingItems().filter(shoppingMatches).forEach(g=>{if(!g.deletedAt&&g.needed&&g.bought){g.needed=false;g.bought=false}}),'Gekochte producten opgeruimd.',true);
}
function openShoppingResearch(id){
 const g=state.groceries.find(x=>x.id===id&&!x.deletedAt&&shoppingListOf(x)==='purchases');if(!g)return false;
 if(g.sourceWishId&&state.wishes.some(w=>w.id===g.sourceWishId))return openKompasResearchWish(g.sourceWishId);
 return openKompasPurchaseResearch(g.id,{product:g.title,budget:g.budget||'',preferences:[g.notes,g.quantity?'Hoeveelheid: '+g.quantity:''].filter(Boolean).join('\n')});
}
function saveShoppingProduct(id){
 const title=$('lifeProductTitle').value.trim(),list=$('lifeProductList').value,existing=state.groceries.find(x=>x.id===id),budgetText=list==='purchases'?$('lifeProductBudget').value:(existing?.budget??'');
 if(!title||!['groceries','purchases'].includes(list)){status('Controleer de productnaam en de lijst.',false,true);return false}
 const budget=budgetText===''?'':Number(budgetText);if(budget!==''&&(!Number.isFinite(budget)||budget<0)){status('Vul een geldig budget in.',false,true);return false}
 const old=existing;if(id&&!old||old?.deletedAt)return false;
 if(oneOff(old)&&list!=='groceries'){status('Een receptingrediënt blijft een eenmalige boodschap.',false,true);return false}
 if(old?.stock?.length&&list!=='groceries'){status('Dit product heeft nog voorraad. Verbruik of verwijder die eerst.',false,true);return false}
 const selected=$('lifeProductCategory').value,category=selected==='__new__'?$('lifeProductCustomCategory').value.trim():selected;
 if(!category){status('Kies of benoem een categorie.',false,true);return false}
 const obj={...(old||{id:uid(),bought:false,deletedAt:'',sourceUrl:''}),title,quantity:$('lifeProductQuantity').value.trim(),category,notes:$('lifeProductNotes').value.trim(),list,favorite:$('lifeProductFavorite').checked,needed:$('lifeProductNeeded').value==='yes',budget};
 const store=$('lifeProductStore').value.trim();if(store||typeof old?.store==='string')obj.store=store;
 if(oneOff(old)){obj.favorite=false;obj.needed=true;obj.bought=false;}
 if(list==='purchases'&&Array.isArray(obj.stock)&&obj.stock.length===0)delete obj.stock;
 if(!obj.needed)obj.bought=false;
 if(mutate(()=>{if(old)state.groceries[state.groceries.indexOf(old)]=obj;else state.groceries.push(obj)},'Product opgeslagen.')){groceryList=list;if(groceryMode==='shop'&&list==='groceries'&&obj.needed){groceryTab='list';}else{groceryMode='compact';groceryTab=obj.needed?'list':'saved';}groceryDraft='';render();closeDialog();return true}return false;
}

function kompasResearchRows(){return window.MementoResearch?.summaries?.()||[];}
function kompasPreferredResearch(w,records){return records.find(r=>!r.deleted&&r.wishId===w.id&&r.id===w.researchId)||records.find(r=>!r.deleted&&r.wishId===w.id)}
function kompasWishResearch(w,records=kompasResearchRows()){const r=kompasPreferredResearch(w,records);return r?{...r,stale:(r.wishRevision||0)!==(w.kompasRevision||0)}:null}
function kompasPlanFor(w){return state.tasks.find(t=>t.id===w.kompasTaskId&&!t.deletedAt&&!t.archived)||null}
function kompasGroupKey(w,r,plan){
 if(w.deletedAt)return 'trash';
 if(w.status==='bought')return 'bought';
 if(w.kompasLater)return 'later';
 if(plan&&!plan.done&&plan.date)return 'planned';
 return r||w.status==='research'?'research':'idea';
}
function kompasListData(wishes,research,tasks,tab,filter,query,sort){
 const q=String(query||'').trim().toLocaleLowerCase('nl');
 const linked=new Set(),rows=[];
 for(const w of wishes){
  const found=kompasPreferredResearch(w,research),r=found?{...found,stale:(found.wishRevision||0)!==(w.kompasRevision||0)}:null;if(r)linked.add(r.id);
  const plan=tasks.find(t=>t.id===w.kompasTaskId&&!t.deletedAt&&!t.archived)||null;
  const group=kompasGroupKey(w,r,plan);
  rows.push({kind:'wish',id:w.id,title:w.title,budget:Number(w.budget)||0,group,status:w.status||'idea',order:w.manualOrder,plan,later:w.kompasLater||'',research:r,search:[w.title,w.notes,w.url,r?.result].join(' ')});
 }
 for(const r of research){
  if(linked.has(r.id))continue;
  // Do not hide standalone, purchase-linked or legacy additional dossiers.
  // A deleted dossier remains recoverable through the central finance trash.
  rows.push({kind:'research',id:r.id,title:r.product||'Onderzoeksdossier',budget:0,group:r.deleted?'trash':'research',status:'research',research:r,search:[r.product,r.result].join(' ')});
 }
 const counts={active:0,later:0,bought:0,trash:0};
 for(const row of rows)counts[['planned','research','idea'].includes(row.group)?'active':row.group]++;
 let visible=rows.filter(row=>(tab==='active'?['planned','research','idea'].includes(row.group):row.group===tab)&&(filter==='all'||row.status===filter)&&(!q||row.search.toLocaleLowerCase('nl').includes(q)));
 if(sort==='name')visible.sort((a,b)=>a.title.localeCompare(b.title,'nl'));
 else if(sort==='budget')visible.sort((a,b)=>b.budget-a.budget);
 else visible.sort((a,b)=>(Number.isInteger(a.order)&&a.order>0?a.order:Number.MAX_SAFE_INTEGER)-(Number.isInteger(b.order)&&b.order>0?b.order:Number.MAX_SAFE_INTEGER));
 return {counts,visible};
}
function kompasIcon(name){return window.MementoIllustratedIcons?.svg(name,{quiet:true})||dayIcon(name)}
function kompasButton(action,label,icon,value='',extra=''){return '<button type="button" class="kompas-action '+extra+'" data-kompas-action="'+action+'"'+(value?' data-kompas-id="'+esc(value)+'"':'')+' aria-label="'+esc(label)+'">'+(icon?kompasIcon(icon):'')+'<span>'+esc(label)+'</span></button>'}
function kompasMoney(amount){return Number(amount).toLocaleString('nl-NL',{style:'currency',currency:'EUR'})}
function kompasSubtitle(row){
 if(row.group==='trash')return 'Verwijderd';
 if(row.group==='bought')return 'Gekocht';
 if(row.group==='later')return 'Bedenktijd tot '+fmt(row.later);
 if(row.group==='planned')return fmt(row.plan.date)+' · '+(row.plan.kompasAction||'Uitzoeken');
 if(row.research?.stale)return 'Eisen opnieuw beoordelen';
 if(row.research)return row.research.result?'Uitkomst bewaard':row.research.approved?'Eisenprofiel goedgekeurd':'Eisenprofiel voorbereiden';
 return row.status==='research'?'Uitzoeken':'Idee';
}
function wishCards(){
 const host=$('lifeWishResults');if(!host)return;
 const data=kompasListData(state.wishes,kompasResearchRows(),state.tasks,wishTab,wishFilter,search,kompasSort);
 const labels={planned:'Gepland',research:'In onderzoek',idea:'Wensen',later:'Later bekijken',bought:'Aankoophistorie',trash:'Prullenbak'};
 const groups=wishTab==='active'?['planned','research','idea']:[wishTab];
 host.innerHTML=groups.map(key=>{
  const rows=data.visible.filter(row=>row.group===key);if(!rows.length)return '';
  return '<section class="kompas-group"><div class="kompas-group-head"><h2>'+labels[key]+'</h2><span>'+rows.length+'</span></div><div class="kompas-group-list">'+rows.map(row=>{
   const icon=row.group==='planned'?'agenda':row.kind==='research'||row.group==='research'?'smartbuy':'wishes';
   const action=row.kind==='wish'?'open':row.research.deleted?'restore-research':'research-id';
   return '<article class="kompas-row"'+(row.kind==='wish'?' data-order-id="'+esc(row.id)+'"':'')+'><button type="button" class="kompas-row-button" data-kompas-action="'+action+'" data-kompas-id="'+esc(row.id)+'"><span class="kompas-row-icon'+(row.group==='planned'?' planned':'')+'">'+kompasIcon(icon)+'</span><span class="kompas-row-body"><strong>'+esc(row.title)+'</strong><small>'+esc(kompasSubtitle(row))+(row.kind==='research'&&row.research.purchaseId?' · Aankopen':'')+'</small></span>'+(row.budget>0?'<span class="kompas-money">'+esc(kompasMoney(row.budget))+'</span>':'')+'<span class="kompas-chevron" aria-hidden="true">›</span></button></article>';
  }).join('')+'</div></section>';
 }).join('')||'<div class="kompas-empty">'+empty(wishTab==='trash'?'Prullenbak is leeg':'Geen aankoopwensen',search||wishFilter!=='all'?'Pas je filters aan.':wishTab==='active'?'Bewaar iets dat je wilt overwegen.':'')+(wishTab==='active'&&!search&&wishFilter==='all'?kompasButton('new','Aankoopwens toevoegen','plus'):'')+'</div>';
 for(const b of content.querySelectorAll('[data-kompas-tab-count]'))b.textContent=String(data.counts[b.dataset.kompasTabCount]||0);
 activateLifeSortables();
}
function renderKompas(){
 if(kompasResearchContext&&kompasResearchContext.kind!=='wish'){content.innerHTML='<div class="kompas-top kompas-detail-nav">'+kompasButton('back','Terug naar Slim Kopen','arrow-left','','icon')+'<span>Slim Kopen</span></div><div class="kompas-detail-head"><small>Onderzoeksdossier</small><h1>'+esc(kompasResearchContext.title)+'</h1></div><div class="kompas-research-host" id="kompasResearchHost"></div>';return;}
 if(kompasOpenId){const w=state.wishes.find(x=>x.id===kompasOpenId);if(w){renderKompasDetail(w);return}kompasOpenId='';}
 content.innerHTML='<div class="kompas-top"><h1>Slim Kopen</h1>'+kompasButton('search','Zoeken','search','','icon')+kompasButton('filter','Filters en sortering','filter','','icon')+kompasButton('menu','Meer opties','menu','','icon')+kompasButton('new','Nieuwe aankoopwens','plus','','icon gold')+'</div><nav class="kompas-tabs" aria-label="Aankoopwensen">'+[['active','Openstaand'],['later','Later'],['bought','Gekocht'],...(wishTab==='trash'?[['trash','Prullenbak']]:[])].map(([key,label])=>'<button type="button" data-life-wish-tab="'+key+'" aria-pressed="'+(wishTab===key)+'">'+label+' <small data-kompas-tab-count="'+key+'"></small></button>').join('')+'</nav>'+
 '<div class="kompas-toolbar"'+(kompasSearchOpen?'':' hidden')+'><input id="lifeSearch" type="search" aria-label="Zoeken" placeholder="Zoek aankoopwensen…" value="'+esc(search)+'">'+kompasButton('search','Zoeken sluiten','close','','icon')+'</div>'+
 '<div class="kompas-toolbar"'+(kompasFilterOpen?'':' hidden')+'><select id="lifeWishFilter" aria-label="Status">'+option([['all','Alle statussen'],['idea','Idee'],['research','Uitzoeken'],['bought','Gekocht']],wishFilter)+'</select><select id="lifeKompasSort" aria-label="Sortering">'+option([['manual','Eigen volgorde'],['name','Naam A–Z'],['budget','Budget hoog–laag']],kompasSort)+'</select></div>'+(kompasReorderOpen?'<div class="kompas-sort-note">'+kompasButton('reorder','Klaar','check')+'<span>Versleep wensen binnen een groep.</span></div>':'')+'<div id="lifeWishResults"></div>';
 wishCards();
}
function openKompasWish(id){
 const w=state.wishes.find(x=>x.id===id);if(!w||!leaveKompasResearch())return false;
 if(!kompasOpenId)kompasScroll=window.scrollY;
 kompasOpenId=id;kompasSections=new Set(['gegevens']);render();window.scrollTo(0,0);return true;
}
function leaveKompasResearch(){if(!kompasResearchContext)return true;if(window.MementoResearch?.dirty?.()&&!confirm('Niet-opgeslagen onderzoeksinvoer verwerpen? Kies Annuleren om verder te werken of het dossier te bewaren.'))return false;window.MementoResearch?.detach?.();kompasResearchContext=null;return true}
function closeKompasWish(){const id=kompasOpenId||kompasResearchContext?.id;if(!leaveKompasResearch())return false;kompasOpenId='';render();window.scrollTo(0,kompasScroll);[...content.querySelectorAll('[data-kompas-action="open"],[data-kompas-action="research-id"]')].find(x=>x.dataset.kompasId===id)?.focus({preventScroll:true});return true;}
function openKompasResearchWish(id,dossierId=''){
 const w=state.wishes.find(x=>x.id===id);if(!w)return false;
 if(w.deletedAt){if(!window.MementoLife.openWish(id))return false;}
 if(kompasResearchContext?.kind==='wish'&&kompasResearchContext.id===id&&(!dossierId||kompasResearchContext.dossierId===dossierId)){$('kompasResearchHost')?.scrollIntoView({block:'start'});return true;}
 if(!leaveKompasResearch())return false;
 if(area!=='life'||view!=='wishes'){if(!openLifeView('wishes'))return false;}
 if(kompasOpenId!==id&&!openKompasWish(id))return false;
 const context=window.MementoLife.wishContext(id);if(!window.MementoResearch?.prepareWish?.(id,context,dossierId)){status('Dossier kan niet veilig worden geopend.',false,true);return false;}
 kompasResearchContext={kind:'wish',id,dossierId};kompasSections.add('onderzoek');render();$('kompasResearchHost')?.scrollIntoView({block:'start'});return true;
}
function openKompasResearchDossier(id,wishId){
 const w=state.wishes.find(x=>x.id===wishId);if(w)return openKompasResearchWish(wishId,id);
 if(!leaveKompasResearch())return false;
 if(!openLifeView('wishes'))return false;
 const r=kompasResearchRows().find(x=>!x.deleted&&x.id===id);if(!r||!window.MementoResearch?.prepareById?.(id))return false;
 kompasScroll=window.scrollY;kompasResearchContext={kind:'research',id,title:r.product};render();window.scrollTo(0,0);return true;
}
function openKompasPurchaseResearch(id,data){
 if(!leaveKompasResearch()||!openLifeView('wishes'))return false;
 if(!window.MementoResearch?.preparePurchase?.(id,data))return false;
 kompasResearchContext={kind:'purchase',id,title:data.product};render();window.scrollTo(0,0);return true;
}
function kompasSection(key,label,body,summary=''){
 return '<details class="kompas-section" data-kompas-section="'+key+'"'+(kompasSections.has(key)?' open':'')+'><summary><i aria-hidden="true">'+kompasIcon(({gegevens:'wishes',onderzoek:'smartbuy',alternatieven:'link',planning:'agenda',aankoop:'groceries'})[key]||'document')+'</i><span>'+esc(label)+'</span>'+(summary?'<small>'+esc(summary)+'</small>':'')+'<span aria-hidden="true">⌄</span></summary><div class="kompas-section-body">'+body+'</div></details>';
}
function kompasMeta(label,value){return '<div class="kompas-meta"><span>'+esc(label)+'</span><span>'+value+'</span></div>'}
function renderKompasDetail(w){
 const r=kompasWishResearch(w),t=kompasPlanFor(w),trashed=Boolean(w.deletedAt),id=w.id;
 const action=(a,l,i)=>kompasButton(a,l,i,id);
 const link=safeLink(w.url)?'<a href="'+esc(safeLink(w.url))+'" target="_blank" rel="noopener noreferrer">'+esc(w.url)+' ↗</a>':'Niet toegevoegd';
 const props=kompasMeta('Budget',w.budget>0?esc(kompasMoney(w.budget)):'Niet opgegeven')+kompasMeta('Productlink',link)+kompasMeta('Notitie',esc(w.notes||'Geen notitie'))+(trashed?'':action('edit','Gegevens aanpassen','edit'));
 const research=kompasResearchContext?.kind==='wish'&&kompasResearchContext.id===id?'<div class="kompas-research-host" id="kompasResearchHost"></div>':(r?'<p>'+esc(r.stale?'Aankoopgegevens gewijzigd. Beoordeel het eisenprofiel opnieuw.':r.result|| (r.approved?'Eisenprofiel goedgekeurd':'Eisenprofiel voorbereiden'))+'</p>':'')+(!trashed?action('research',r?'Onderzoek openen':'Onderzoek starten','smartbuy'):'');
 const planning=(t?kompasMeta(t.kompasAction||'Uitzoeken',esc(fmt(t.date))+' · '+(t.done?'Afgerond':'Gepland'))+'<div class="kompas-actions">'+action('day','Mijn dag','agenda')+action('plan','Wijzigen','edit')+action('plan-done',t.done?'Heropenen':'Afronden','check')+action('unplan','Planning wissen','trash')+'</div>':action('plan','In Mijn dag plannen','agenda'))+(w.kompasLater?kompasMeta('Bedenktijd',esc(fmt(w.kompasLater)))+action('unlater','Nu bekijken','restore'):action('later','Later bekijken','clock'));
 const alternatives=(w.kompasAlternatives||[]).map(a=>'<div class="kompas-candidate"><strong>'+esc(a.title)+'</strong>'+(a.price!==null?'<span class="kompas-money">'+esc(kompasMoney(a.price))+'</span>':'')+(a.notes?'<p>'+esc(a.notes)+'</p>':'')+'<div class="kompas-actions">'+(safeLink(a.url)?'<a href="'+esc(safeLink(a.url))+'" target="_blank" rel="noopener noreferrer">Productlink ↗</a>':'')+kompasButton('alt-edit','Aanpassen','edit',a.id)+kompasButton('alt-delete','Verwijderen','trash',a.id)+'</div></div>').join('')+action('alt-new','Alternatief toevoegen','plus');
 const product=state.groceries.find(g=>g.id===w.kompasPurchaseId&&!g.deletedAt&&shoppingListOf(g)==='purchases');
 const tx=window.MementoResearch?.expenseSummary?.(w.kompasTransactionId);
 const purchase=(product?kompasMeta('Op aankopenlijst',esc(product.title))+action('purchase-open','Naar Aankopen','groceries'):action('purchase','Naar Aankopen zetten','groceries'))+action(w.status==='bought'?'reopen':'bought',w.status==='bought'?'Aankoop heropenen':'Markeer als gekocht',w.status==='bought'?'restore':'check')+kompasMeta('Transactie',tx?esc(tx.description+' · '+kompasMoney(tx.amount)):w.kompasTransactionId?'Gekoppelde transactie niet beschikbaar':'Niet gekoppeld')+'<div class="kompas-actions">'+action('tx-link','Bestaande transactie koppelen','link')+action('tx-new','Uitgave registreren','receipts')+(w.kompasTransactionId?action('tx-unlink','Koppeling verwijderen','close'):'')+'</div><p class="kompas-muted">Een koopbeslissing boekt geen uitgave.</p>';
 content.innerHTML='<div class="kompas-top kompas-detail-nav">'+kompasButton('back','Terug naar Slim Kopen','arrow-left','','icon')+'<span>Slim Kopen</span>'+kompasButton('item-menu','Meer opties','menu',id,'icon')+'</div><div class="kompas-detail-head"><small>'+esc(trashed?'Prullenbak':w.status==='bought'?'Gekocht':r||w.status==='research'?'In onderzoek':'Idee')+'</small><h1>'+esc(w.title)+'</h1><div class="kompas-detail-meta"><span>Aankoopwens</span>'+(w.budget>0?'<span class="kompas-money">'+esc(kompasMoney(w.budget))+'</span>':'')+'</div></div>'+
 (trashed?action('restore','Terugzetten','restore')+kompasSection('gegevens','Gegevens',props)+(r?kompasSection('onderzoek','Onderzoeksuitkomst','<p>'+esc(r.result||'Nog geen uitkomst.')+'</p>'):''):
 '<div class="kompas-actions kompas-main-actions">'+action(w.status==='bought'?'reopen':'research',w.status==='bought'?'Heropenen':r?'Onderzoek openen':'Onderzoek starten','smartbuy')+action('plan','Plannen','agenda')+action('edit','Bewerken','edit')+'</div>'+kompasSection('gegevens','Aankoopgegevens',props)+kompasSection('onderzoek','Slim onderzoek',research,r?(r.stale?'Herbeoordelen':r.result?'Uitkomst bewaard':r.approved?'Eisenprofiel goedgekeurd':'Fase 1'):'Niet gestart')+kompasSection('alternatieven','Alternatieven',alternatives,String((w.kompasAlternatives||[]).length||''))+kompasSection('planning','Planning en bedenktijd',planning,t&&!t.done?fmt(t.date):w.kompasLater?fmt(w.kompasLater):'')+kompasSection('aankoop','Koopbeslissing',purchase,w.status==='bought'?'Gekocht':product?'Op aankopenlijst':''));
 content.querySelectorAll('[data-kompas-section]').forEach(el=>el.addEventListener('toggle',()=>{if(!el.isConnected)return;if(el.open)kompasSections.add(el.dataset.kompasSection);else kompasSections.delete(el.dataset.kompasSection)}));
}
function kompasDialog(mode,id,title,body,submit='Bewaren',extra={}){
 modal={mode,id,...extra};showDialog(title,'','<form id="kompasForm">'+body+'</form>','<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-primary" form="kompasForm">'+esc(submit)+'</button>');
}
function kompasDateDialog(w,later){
 const t=kompasPlanFor(w);kompasDialog(later?'kompas-later':'kompas-plan',w.id,later?'Bedenktijd':'Plannen in Mijn dag','<label class="life-form-field">Datum<input type="date" id="kompasDate" required value="'+esc(later?w.kompasLater||today():t?.date||today())+'"></label>'+(later?'':'<label class="life-form-field">Actie<select id="kompasPlanAction">'+option([['Uitzoeken','Uitzoeken'],['Beoordelen','Opnieuw beoordelen'],['Kopen','Kopen']],t?.kompasAction||'Uitzoeken')+'</select></label>'),later?'Uitstellen':'Inplannen');
}
function kompasAlternativeDialog(w,altId){
 const a=(w.kompasAlternatives||[]).find(x=>x.id===altId)||{};kompasDialog('kompas-alt',w.id,altId?'Alternatief aanpassen':'Alternatief toevoegen','<label class="life-form-field">Product *<input id="kompasAltTitle" maxlength="180" required value="'+esc(a.title)+'"></label><label class="life-form-field">Prijs (€)<input id="kompasAltPrice" type="number" min="0" step="0.01" value="'+esc(a.price??'')+'"></label><label class="life-form-field">Productlink<input id="kompasAltUrl" type="url" value="'+esc(a.url)+'"></label><label class="life-form-field">Aandachtspunten<textarea id="kompasAltNotes" maxlength="5000">'+esc(a.notes)+'</textarea></label>','Bewaren',{altId});
}
function kompasSavePlan(w,date,action){
 if(!date||!validDate(date)||!['Uitzoeken','Beoordelen','Kopen'].includes(action))return false;
 const linked=state.tasks.find(t=>t.id===w.kompasTaskId)||state.tasks.find(t=>t.sourceWishId===w.id&&!t.archived&&!t.deletedAt);if(linked?.deletedAt||linked?.archived){status('De eerdere taak is verwijderd of gearchiveerd. Beheer die via Taken.',false,true);return false}const existing=linked||null;if(existing&&(existing.timing?.session||existing.repeat!=='none'||existing.sourceWishId!==w.id)){status('Pas deze taak aan via de bestaande taakeditor.',false,true);return false}
 if(existing?.daySlot&&existing.daySlot.date!==date&&taskSlotOverlaps(existing.id,date,existing.daySlot.time,existing.daySlot.minutes)){status('Dit tijdstip overlapt een afspraak of taak.',false,true);return false}
 const task=existing||{id:uid(),kind:'task',category:'Persoonlijk',room:'Hele huis',repeat:'none',repeatDays:4,done:false,archived:false,deletedAt:'',lastDone:'',history:[],focusDate:'',sourceUrl:'',sourceLabel:'Slim Kopen',notes:'',steps:[],priority:false,sourceWishId:w.id};
 const title=(w.title+' '+(action==='Beoordelen'?'opnieuw beoordelen':action.toLowerCase())).slice(0,180);
 return mutate(()=>{task.title=title;task.date=date;task.kompasAction=action;if(task.daySlot)task.daySlot={...task.daySlot,date};task.done=false;if(!existing)state.tasks.push(task);w.kompasTaskId=task.id;delete w.kompasLater},'In Mijn dag gepland.',true);
}
function kompasAddPurchase(w){
 const r=kompasWishResearch(w);
 const existing=state.groceries.find(g=>g.id===w.kompasPurchaseId)||state.groceries.find(g=>g.sourceWishId===w.id);
 if(existing){if(existing.sourceWishId!==w.id){status('De eerdere koppeling hoort bij een ander product.',false,true);return false}if(shoppingListOf(existing)!=='purchases'){status('Dit product is verplaatst naar Boodschappen. Beheer het daar.',false,true);return false}if(existing.deletedAt&&!confirm('Het gekoppelde product staat in de prullenbak. Terugzetten?'))return false;if(!existing.deletedAt&&existing.needed&&w.kompasPurchaseId===existing.id)return true;return mutate(()=>{existing.deletedAt='';existing.needed=true;w.kompasPurchaseId=existing.id},'Bestaand product gekoppeld.',true);}
 return mutate(()=>{const g={id:uid(),title:w.title,quantity:'',category:'Overig',notes:String(w.notes||'').slice(0,2000),list:'purchases',favorite:false,needed:true,bought:false,deletedAt:'',sourceUrl:w.url||'',budget:w.budget||'',sourceWishId:w.id};if(r){g.researchId=r.id;g.researchSummary=String(r.result||'').slice(0,30000)}state.groceries.push(g);w.kompasPurchaseId=g.id;},'Op aankopenlijst gezet.',true);
}
function handleKompas(action,id){
 const w=state.wishes.find(x=>x.id===kompasOpenId),t=w&&kompasPlanFor(w);
 if(action==='new'||action==='new-research'){if(!leaveKompasResearch())return;closeDialog();editWish();if(action==='new-research'){modal.startResearch=true;$('lifeWishStatus').value='research';$('lifeWishStatus').dispatchEvent(new Event('change',{bubbles:true}));}return}
 if(action==='open'){if(!leaveKompasResearch())return;openKompasWish(id);return}
 if(action==='back'){closeKompasWish();return}
 if(kompasResearchContext&&action!=='research'){if(!leaveKompasResearch())return;render();}
 if(action==='search'){kompasSearchOpen=!kompasSearchOpen;if(!kompasSearchOpen)search='';render();if(kompasSearchOpen)$('lifeSearch')?.focus();return}
 if(action==='filter'){kompasFilterOpen=!kompasFilterOpen;render();return}
 if(action==='menu'){modal={mode:'kompas-menu'};showDialog('Slim Kopen','','<div class="kompas-menu">'+kompasButton('new-research','Nieuw onderzoek','smartbuy')+kompasButton('reorder',kompasReorderOpen?'Volgorde bewaren':'Volgorde wijzigen','filter')+kompasButton('trash','Prullenbak','trash')+kompasButton('purchases','Aankopen','groceries')+'</div>','<button class="life-btn" type="button" data-life-close>Sluiten</button>');return}
 if(action==='reorder'){closeDialog();kompasReorderOpen=!kompasReorderOpen;if(kompasReorderOpen){kompasSort='manual';wishFilter='all';search='';if(wishTab==='trash')wishTab='active'}render();return}
 if(action==='trash'){closeDialog();wishTab='trash';kompasOpenId='';wishFilter='all';search='';render();return}
 if(action==='purchases'){closeDialog();if(openLifeView('groceries')){groceryList='purchases';groceryTab='list';render();}return}
 if(action==='research-id'){window.MementoResearch?.openById?.(id);return}
 if(action==='restore-research'){if(window.MementoResearch?.restoreById?.(id))render();return}
 if(!w)return;
 if(action==='item-menu'){modal={mode:'kompas-menu'};showDialog(w.title,'','<div class="kompas-menu">'+(w.deletedAt?kompasButton('restore','Terugzetten','restore',w.id):kompasButton('edit','Bewerken','edit',w.id)+kompasButton('delete','Verwijderen','trash',w.id))+'</div>','<button type="button" class="life-btn" data-life-close>Sluiten</button>');return}
 if(action==='restore'){closeDialog();if(mutate(()=>{w.deletedAt=''},'Aankoopwens hersteld.',true)){wishTab=w.status==='bought'?'bought':w.kompasLater?'later':'active';closeKompasWish()}return}
 if(w.deletedAt)return;
 if(action==='edit'){closeDialog();editWish(w.id);return}
 if(action==='delete'){if(confirm('Aankoopwens naar de prullenbak? Het onderzoek blijft bewaard.')){closeDialog();if(mutate(()=>{w.deletedAt=new Date().toISOString()},'Naar prullenbak verplaatst.',true))closeKompasWish()}return}
 if(action==='research'){openKompasResearchWish(w.id);return}
 if(action==='plan'||action==='later'){kompasDateDialog(w,action==='later');return}
 if(action==='unlater'){mutate(()=>delete w.kompasLater,'Wens weer openstaand.',true);return}
 if(action==='plan-done'&&t){completeTask(t.id);return}
 if(action==='unplan'&&t){if(t.sourceWishId!==w.id||t.timing?.session){status('Beheer deze taak via Taken.',false,true);return}if(confirm('De gekoppelde aankooptaak naar de prullenbak verplaatsen?'))mutate(()=>{t.deletedAt=new Date().toISOString();delete w.kompasTaskId},'Planning verwijderd.',true);return}
 if(action==='day'&&t){if(openLifeView('today'))detail(t.id);return}
 if(action==='alt-new'||action==='alt-edit'){kompasAlternativeDialog(w,action==='alt-edit'?id:undefined);return}
 if(action==='alt-delete'){mutate(()=>{w.kompasAlternatives=(w.kompasAlternatives||[]).filter(a=>a.id!==id)},'Alternatief verwijderd.',true);return}
 if(action==='purchase'){if(confirm('Op Aankopen zetten? Er wordt geen uitgave geboekt.'))kompasAddPurchase(w);return}
 if(action==='purchase-open'){if(openLifeView('groceries')){groceryList='purchases';groceryTab='list';render();}return}
 if(action==='bought'){if(confirm('Markeren als gekocht? Er wordt geen uitgave geboekt.'))mutate(()=>{w.status='bought';delete w.kompasLater},'Wens gemarkeerd als gekocht.',true);return}
 if(action==='reopen'){mutate(()=>{w.status=kompasWishResearch(w)?'research':'idea'},'Wens heropend.',true);return}
 if(action==='tx-unlink'){mutate(()=>delete w.kompasTransactionId,'Koppeling verwijderd.',true);return}
 if(action==='tx-new'){window.MementoResearch?.openExpenseForWish?.(w.title);return}
 if(action==='tx-link'){const list=window.MementoResearch?.expenseSummaries?.()||[];kompasDialog('kompas-tx',w.id,'Transactie koppelen','<label class="life-form-field">Bestaande transactie<select id="kompasTx" required><option value="">Selecteer</option>'+option(list.map(x=>[x.id,x.date+' · '+x.description+' · '+kompasMoney(x.amount)]),w.kompasTransactionId||'')+'</select></label><p>De transactie en het bedrag worden niet aangepast.</p>','Koppelen');return}
}
function saveKompasDialog(){
 const w=state.wishes.find(x=>x.id===modal.id&&!x.deletedAt);if(!w)return false;
 const mode=modal.mode;
 if(mode==='kompas-later'){const date=$('kompasDate').value;if(!date||!validDate(date))return false;if(!mutate(()=>{w.kompasLater=date},'Bedenktijd ingesteld.',true))return false}
 else if(mode==='kompas-plan'){if(!kompasSavePlan(w,$('kompasDate').value,$('kompasPlanAction').value))return false}
 else if(mode==='kompas-alt'){const title=$('kompasAltTitle').value.trim(),field=$('kompasAltPrice'),price=field.value===''?null:Number(field.value),url=$('kompasAltUrl').value.trim(),notes=$('kompasAltNotes').value.trim(),altId=modal.altId;if(!title||title.length>180||!field.validity.valid||price!==null&&(!Number.isFinite(price)||price<0)||url&&!safeLink(url)){status('Controleer naam, prijs en link.',false,true);return false}if(altId&&!(w.kompasAlternatives||[]).some(a=>a.id===altId))return false;const a={id:altId||uid(),title,price,url,notes};if(!mutate(()=>{w.kompasAlternatives=w.kompasAlternatives||[];if(altId)w.kompasAlternatives[w.kompasAlternatives.findIndex(x=>x.id===altId)]=a;else w.kompasAlternatives.push(a)},'Alternatief bewaard.',true))return false}
 else if(mode==='kompas-tx'){const id=$('kompasTx').value;if(!id||!window.MementoResearch?.expenseSummary?.(id))return false;if(!mutate(()=>{w.kompasTransactionId=id},'Transactie gekoppeld.',true))return false}
 else return false;
 closeDialog();return true;
}
function validateKompas(s){
 for(const w of s.wishes||[]){
  for(const key of ['kompasTaskId','kompasPurchaseId','kompasTransactionId'])if(w[key]!==undefined&&(typeof w[key]!=='string'||!w[key]||w[key].length>200))throw Error('Ongeldige aankoopkoppeling.');
  if(w.kompasRevision!==undefined&&(!Number.isSafeInteger(w.kompasRevision)||w.kompasRevision<0))throw Error('Ongeldige aankooprevisie.');
  if(w.kompasLater!==undefined&&(typeof w.kompasLater!=='string'||!w.kompasLater||!validDate(w.kompasLater)))throw Error('Ongeldige bedenktijd.');
  if(w.kompasAlternatives!==undefined){const ids=new Set();if(!Array.isArray(w.kompasAlternatives))throw Error('Ongeldige alternatieven.');for(const a of w.kompasAlternatives){if(!a||typeof a.id!=='string'||!a.id||ids.has(a.id)||typeof a.title!=='string'||!a.title.trim()||a.title.length>180||a.price!==null&&(typeof a.price!=='number'||!Number.isFinite(a.price)||a.price<0||Math.abs(a.price*100-Math.round(a.price*100))>1e-6)||typeof a.url!=='string'||a.url&&!safeLink(a.url)||typeof a.notes!=='string'||a.notes.length>5000)throw Error('Ongeldig aankoopalternatief.');ids.add(a.id);}}
 }
 for(const item of [...(s.tasks||[]),...(s.groceries||[])])if(item.sourceWishId!==undefined&&(typeof item.sourceWishId!=='string'||!item.sourceWishId||item.sourceWishId.length>200))throw Error('Ongeldige aankoopbron.');
}
function noteCards(){
 const host=$('lifeNoteResults');if(!host)return;
 const available=state.notes.filter(n=>noteTab==='trash'?Boolean(n.deletedAt):!n.deletedAt);
 const filtered=available.filter(n=>
  (noteTab!=='inbox'||(n.category||'').trim().toLowerCase()==='inbox')&&
  (noteTab!=='pinned'||Boolean(n.pinned))&&
  (noteCategoryFilter==='all'||(n.category||'Notitie')===noteCategoryFilter)&&
  (!search||[n.title,n.body,n.category].join(' ').toLowerCase().includes(search.toLowerCase()))
 );
 const indexed=filtered.map((note,index)=>({note,index}));
 indexed.sort((a,b)=>Number(Boolean(b.note.pinned))-Number(Boolean(a.note.pinned))||
  String(b.note.updatedAt||b.note.createdAt||'').localeCompare(String(a.note.updatedAt||a.note.createdAt||''))||
  a.index-b.index);
 const pinIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-3 1-3 5v3l-1 1-4-4-5 7-1-1 7-10-4-4 1-1h3l5-3z"/></svg>';
 const chevron='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
 const cards=indexed.map(({note:n})=>{
  const open=noteOpenId===n.id;
  const checklist=Boolean(n.isChecklist),lines=String(n.body||'').split(/\r?\n/);
  const checked=checklist?lines.reduce((count,line,i)=>count+(line.trim()&&(n.checkedLines||[]).includes(i)?1:0),0):0;
  const total=checklist?lines.filter(line=>line.trim()).length:0;
  const excerpt=(String(n.body||'').trim()||'Geen verdere inhoud').slice(0,220);
  const count=checklist?'<span class="memento-note-progress">'+checked+'/'+total+' afgevinkt</span>':'';
  const badge='<span class="memento-note-category">'+esc(n.category||'Notitie')+'</span>';
  const pin=n.pinned?'<span class="memento-note-pin" aria-label="Vastgezet" title="Vastgezet">'+pinIcon+'</span>':'';
  const metadata='<div class="memento-note-meta">'+badge+count+pin+'</div>';
  const content=checklist?
   lines.map((line,i)=>line.trim()?'<label class="memento-note-check"><input type="checkbox" data-life-note-check="'+esc(n.id)+'" data-line="'+i+'" '+((n.checkedLines||[]).includes(i)?'checked':'')+(n.deletedAt?' disabled':'')+'><span>'+esc(line)+'</span></label>':'').join(''):
   '<div class="memento-note-long-text">'+esc(n.body||'Geen verdere inhoud')+'</div>';
  const conversions=(n.conversions||[]).length?
   '<p class="memento-note-conversions">Verwerkt als: '+esc(n.conversions.map(x=>({task:'taak',wish:'wens',appointment:'afspraak'}[x.kind]||x.kind)).join(', '))+'</p>':'';
  const controls=noteTab==='trash'?
   '<button type="button" class="memento-note-action primary" data-life-note-restore="'+esc(n.id)+'">Terugzetten</button>':
   '<button type="button" class="memento-note-action memento-note-ai" data-memento-note-ai="'+esc(n.id)+'" aria-label="Onderzoek deze notitie met AI">'+
   '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>'+
   'Onderzoek met AI</button>'+
   '<button type="button" class="memento-note-action" data-life-note-edit="'+esc(n.id)+'">Bewerken</button>'+
   '<details class="memento-note-manage"><summary aria-label="Meer notitieacties">⋯ <span>Meer</span></summary><div>'+
   '<button type="button" class="memento-note-action" data-memento-note-pin="'+esc(n.id)+'">'+(n.pinned?'Losmaken':'Vastzetten')+'</button>'+
   '<details class="memento-convert-note"><summary>Verwerken als…</summary><div>'+
   '<button type="button" data-followup-start="note" data-followup-id="'+esc(n.id)+'">Slim opvolgen</button>'+'<button type="button" data-memento-convert="task" data-memento-note-id="'+esc(n.id)+'">Taak</button>'+
   '<button type="button" data-memento-convert="appointment" data-memento-note-id="'+esc(n.id)+'">Afspraak</button>'+
   '<button type="button" data-memento-convert="wish" data-memento-note-id="'+esc(n.id)+'">Wens</button>'+
   '</div></details>'+
   '<button type="button" class="memento-note-action danger" data-life-note-delete="'+esc(n.id)+'">Verwijderen</button>'+
   '</div></details>';
  return '<article class="memento-note-card'+(open?' is-open':'')+(n.pinned?' is-pinned':'')+'">'+
   '<button type="button" class="memento-note-toggle" data-memento-note-toggle="'+esc(n.id)+'" aria-expanded="'+(open?'true':'false')+'">'+
   '<span class="memento-note-head"><span class="memento-note-title">'+esc(n.title)+'</span><span class="memento-note-chevron">'+chevron+'</span></span>'+
   metadata+
   (!open?'<span class="memento-note-excerpt">'+esc(excerpt)+'</span>':'')+
   '</button>'+
   (open?'<div class="memento-note-detail"><div class="memento-note-body">'+content+'</div>'+conversions+
      '<div class="memento-note-controls">'+controls+'</div></div>':'')+
   '</article>';
 }).join('');
 const labels={active:'Er zijn nog geen notities',inbox:'Je Inbox is leeg',pinned:'Nog niets vastgezet',trash:'De prullenbak is leeg'};
 const emptyCopy=noteTab==='trash'?'Verwijderde notities kun je hier herstellen.':
  noteTab==='inbox'?'Spreek iets in of bewaar een snelle notitie onder Inbox.':
  noteTab==='pinned'?'Open een notitie en kies Vastzetten.':
  'Voeg een notitie toe, of pas de zoekopdracht of categorie aan.';
 host.innerHTML=cards?'<div class="memento-note-grid">'+cards+'</div>':
  '<div class="memento-note-empty"><strong>'+esc(search||noteCategoryFilter!=='all'?'Geen resultaten':labels[noteTab]||labels.active)+'</strong><p>'+esc(search||noteCategoryFilter!=='all'?'Pas je zoekopdracht of filter aan.':emptyCopy)+'</p></div>';
}
function renderLibrary(){
 const host=$('lifeTemplateResults');if(!host)return;
 const arr=state.templates.filter(t=>templateTab==='trash'?t.deletedAt:!t.deletedAt).filter(taskMatches).sort((a,b)=>compareManual(a,b,(x,y)=>x.title.localeCompare(y.title,'nl')));
 host.innerHTML=arr.length?'<div class="life-grid">'+arr.map(t=>'<article data-order-id="'+esc(t.id)+'" class="life-panel"><div class="life-card-head"><h2>'+esc(t.title)+'</h2><span class="life-pill later">'+esc(repeatLabel(t))+'</span></div>'+
 (t.notes?'<p>'+esc(t.notes)+'</p>':'')+(t.steps.length?'<div class="life-footnote">'+t.steps.length+' bewaarde stappen</div>':'')+
 '<div class="life-card-actions">'+(templateTab==='trash'?'<button type="button" class="life-btn life-btn-small" data-life-template-restore="'+esc(t.id)+'">Terugzetten</button>':
 '<button type="button" class="life-btn life-btn-primary" data-life-template-use="'+esc(t.id)+'">Als taak gebruiken</button><button type="button" class="life-btn life-btn-small" data-life-template-edit="'+esc(t.id)+'">Bewerken</button><button type="button" class="life-btn life-btn-small life-btn-danger" data-life-template-delete="'+esc(t.id)+'">Verwijderen</button>')+
 '</div></article>').join('')+'</div>':
 '<div class="life-list">'+empty(templateTab==='trash'?'Geen verwijderde bewaarde taken':'Geen bewaarde taken',templateTab==='trash'?'Verwijderde bewaarde taken blijven herstelbaar.':'Oude bewaarde taken verschijnen hier. Nieuwe vergelijkbare taken maak je via Dupliceren.')+'</div>';
 activateLifeSortables();
}

let mementoAgendaOffset=0;
function dutyDetail(iso){const d=window.MementoFitnessCore?.duty?.(iso);return d?fmt(iso)+' · '+d.code+' · '+d.label+' · '+d.time+(d.code==='N'?' (tot de volgende dag)':'')+(d.carryUntil?' · nachtdienst van gisteren eindigt om 06:00':''):'';}
function renderAgenda(){
 const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+mementoAgendaOffset);
 const year=base.getFullYear(),month=base.getMonth(),label=new Intl.DateTimeFormat('nl-NL',{month:'long',year:'numeric'}).format(base);
 const first=(new Date(year,month,1).getDay()+6)%7,total=new Date(year,month+1,0).getDate(),now=today();
 const names=['ma','di','wo','do','vr','za','zo'],cells=[];
 const dayFormatter=new Intl.DateTimeFormat('nl-NL',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 for(let i=0;i<Math.ceil((first+total)/7)*7;i++){
  const dayNo=i-first+1;
  if(dayNo<1||dayNo>total){cells.push('<span class="memento-cal-day muted" aria-hidden="true"></span>');continue}
  const iso=year+'-'+String(month+1).padStart(2,'0')+'-'+String(dayNo).padStart(2,'0');
  const dayLabel=dayFormatter.format(new Date(year,month,dayNo));
  cells.push('<button type="button" data-gcal-day="'+iso+'" class="memento-cal-day'+(iso===now?' is-today':'')+'" aria-label="'+esc(dayLabel)+'" aria-pressed="false"><span>'+dayNo+'</span><span class="memento-cal-dots" aria-hidden="true"></span></button>');
 }
 content.innerHTML='<div class="memento-cal-heading"><h2>Agenda</h2><div class="memento-cal-heading-actions"><div id="memento-gcal-tools" class="memento-gcal-tools"></div><button type="button" class="memento-agenda-add" data-memento-new-event="">＋ Afspraak</button></div></div>'+
  '<section class="life-panel memento-calendar-panel memento-agenda-month-layout" data-gcal-year="'+year+'" data-gcal-month="'+month+'">'+
  '<div class="memento-cal-toolbar"><button type="button" data-memento-agenda-shift="-1" aria-label="Vorige maand">‹</button><h3>'+esc(label)+'</h3><button type="button" data-memento-agenda-shift="1" aria-label="Volgende maand">›</button><button type="button" class="memento-cal-today" data-memento-agenda-shift="0">Vandaag</button></div>'+
  '<div class="memento-cal-grid" aria-label="Maandkalender">'+names.map(n=>'<span class="memento-cal-weekday">'+n+'</span>').join('')+cells.join('')+'</div>'+
  '</section><section class="life-panel memento-gcal-day-section" aria-label="Afspraken voor de gekozen dag"><div class="memento-gcal-day-head"><h3 id="memento-gcal-selected-label">Afspraken</h3><span id="memento-gcal-count"></span></div><div id="memento-gcal-events" aria-live="polite"></div></section>';
 window.MementoGoogleCalendar?.render(year,month);
}

const TRASH_PENDING_KEY='memento_trash_pending_files_v1';
function pendingTrashFileIds(){
 const raw=localStorage.getItem(TRASH_PENDING_KEY);
 if(!raw)return [];
 const value=JSON.parse(raw);
 if(!Array.isArray(value)||value.some(id=>typeof id!=='string'||!/^[a-z0-9-]{8,120}$/i.test(id)))throw Error('De lijst met nog op te ruimen bestanden is beschadigd.');
 return [...new Set(value)];
}
function openPermanentTrashDialog(){
 try{
  if(blocked)throw Error('Leven-opslag is niet leesbaar. Herstel eerst een back-up.');
  const c=window.MementoTrashCore,fb=window.MementoFinanceTrashBridge;
  if(!c||!fb)throw Error('De opruimmodule is niet beschikbaar. Vernieuw de app.');
  const report=c.summary(state,fb.read()),pending=pendingTrashFileIds();
  if(!report.total&&!pending.length){status('De prullenbakken zijn al leeg. Lokale herstelkopieën blijven behouden.');return}
  const rows=Object.entries(report.counts).filter(([,n])=>n>0).map(([label,n])=>'<div class="setting-row"><span>'+esc(label)+'</span><strong>'+n+'</strong></div>').join('');
  modal={mode:'permanent-purge'};
  showDialog('Definitief verwijderen','Dit kan niet ongedaan worden gemaakt.',
   '<div class="life-detail-summary"><strong>'+report.total+' verwijderde items</strong>'+(rows||'<p>Geen items in de prullenbak; alleen niet-gebruikte bestandsresten worden opgeruimd.</p>')+'</div>'+
   '<p>Ook '+(report.attachmentIds.length+pending.length)+' bijlageverwijzingen kunnen definitief uit de lokale bestandsopslag verdwijnen, mits geen actieve notitie ze gebruikt.</p>'+
   '<p>De bestaande actieve gegevens blijven behouden. Sluit andere Memento-tabbladen voordat je verdergaat. Lokale herstelkopieën en de bijlagen die ze nodig hebben blijven behouden. Eerder gedownloade ZIP- of JSON-bestanden worden niet aangepast.</p>'+
   '<form id="lifePurgeTrashForm"><div class="life-form-field wide"><label for="lifePurgeWord">Typ VERWIJDEREN om te bevestigen</label><input id="lifePurgeWord" required autocomplete="off" autocapitalize="characters" pattern="VERWIJDEREN" placeholder="VERWIJDEREN"></div><p id="lifePurgeFeedback" role="alert"></p></form>',
   '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-danger" id="lifePurgeExecute" form="lifePurgeTrashForm">Definitief leegmaken</button>');
 }catch(e){status(e.message||'Prullenbak kan niet veilig worden gecontroleerd.',false,true)}
}
async function performPermanentTrashPurge(){
 const field=$('lifePurgeWord'),feedback=$('lifePurgeFeedback'),button=$('lifePurgeExecute');
 if(!field||field.value.trim()!=='VERWIJDEREN'){if(feedback)feedback.textContent='Typ precies VERWIJDEREN.';return false}
 if(button.disabled)return false;
 button.disabled=true;if(feedback)feedback.textContent='Prullenbak wordt gecontroleerd…';
 let committed=false,token;
 try{
  if(!storageGuard)throw Error('Veilige opslag ontbreekt. Vernieuw Memento.');
  token=storageGuard.beginOperation();
  const c=window.MementoTrashCore,fb=window.MementoFinanceTrashBridge,files=window.MementoKnowledgeStore;
  if(!c||!fb||blocked)throw Error('De gegevens zijn niet beschikbaar voor definitief verwijderen.');
  fb.assertWritable(token);
  const plan=c.purge(clone(state),fb.read()),pending=pendingTrashFileIds();
  const fileIds=[...new Set([...pending,...plan.overview.attachmentIds])];
  if(fileIds.length&&!files)throw Error('Bestandsopslag is niet beschikbaar: er is niets gewist.');
  validate(clone(plan.life));window.MementoKnowledgeCore?.validate(plan.life);window.MementoKnowledgeWorkspace?.validate(plan.life);
  storageGuard.commit({finance:JSON.stringify(plan.finance),life:JSON.stringify(plan.life)},
   {token,backups:false,extra:fileIds.length?{[TRASH_PENDING_KEY]:JSON.stringify(fileIds)}:{}});
  state=plan.life;fb.acceptCommitted(token);committed=true;undo=null;
  const warnings=[],referenced=new Set(window.MementoKnowledgeWorkspace?[...window.MementoKnowledgeWorkspace.fileReferences(state).keys()]:state.notes.flatMap(n=>(n.attachments||[]).map(a=>a.id)));
  // Existing recovery copies are not erased as a side effect. Keep their files usable too.
  let unreadableRecovery=false;
  try{
   const raws=[localStorage.getItem(RECOVERY),...storageGuard.history('life').map(r=>r.raw)].filter(Boolean);
   for(const raw of raws){const old=JSON.parse(raw);if(!Array.isArray(old.notes)||!window.MementoKnowledgeWorkspace)throw Error();for(const id of window.MementoKnowledgeWorkspace.fileReferences(old).keys())referenced.add(id);}
  }
  catch(e){unreadableRecovery=true;warnings.push('De oude Leven-herstelkopie is niet leesbaar; bijlagen blijven voor de zekerheid behouden.');}
  const failed=[];
  for(const id of fileIds){
   if(referenced.has(id))continue;
   if(unreadableRecovery){failed.push(id);continue}
   try{storageGuard.assertCurrent(token);await files.remove(id,token)}catch(e){failed.push(id)}
  }
  try{storageGuard.commit({}, {token,backups:false,extra:{[TRASH_PENDING_KEY]:failed.length?JSON.stringify(failed):null}})}
  catch(e){warnings.push('Resterende bestanden blijven gemarkeerd voor latere opruiming. '+e.message)}
  fb.refresh();closeDialog();render();
  if(failed.length)warnings.push(failed.length+' bijlage(n) zijn nog niet definitief gewist.');
  if(warnings.length)status('Items verwijderd, maar niet alles is opgeruimd: '+warnings.join(' '),false,true);
  else status(plan.overview.total+' verwijderde items uit de actieve opslag gewist. Lokale en externe herstelkopieën blijven behouden.');
  return true;
 }catch(e){
  const message=(committed?'De gegevens zijn deels verwijderd. ':'Geen items definitief verwijderd. ')+(e.message||'Definitief leegmaken is mislukt.');
  if(feedback&&feedback.isConnected)feedback.textContent=message;else status(message,false,true);
  return false;
 }finally{if(token)storageGuard.endOperation(token);if(button.isConnected)button.disabled=false}
}
function backupStatusText(){try{const verified=JSON.parse(localStorage.getItem('memento_last_verified_backup_v1')||'null');if(verified&&typeof verified.local==='boolean'&&Number.isFinite(Date.parse(verified.at)))return new Date(verified.at).toLocaleString('nl-NL')+' · '+(verified.local?'bestand opgeslagen en gecontroleerd.':'bestand gecontroleerd bij opslagprovider; cloudsync niet bevestigd.');const raw=localStorage.getItem('memento_last_backup_v1');if(!raw)return 'Nog geen volledige export geregistreerd.';const d=new Date(raw);if(!Number.isFinite(d.getTime()))return 'De vorige exportdatum is niet leesbaar. Controleer je bewaarde bestanden.';return d.toLocaleString('nl-NL')+' · export klaargezet, opslag elders niet bevestigd.';}catch{return 'Exportdatum niet beschikbaar. Controleer je bewaarde bestanden.';}}
function refreshBackupStatus(){const el=$('lifeBackupStatus');if(el)el.textContent=backupStatusText();}
function rememberExport(result=null){let ok=true;try{const at=new Date().toISOString();if(result?.state==='verified')localStorage.setItem('memento_last_verified_backup_v1',JSON.stringify({at,local:result.local}));localStorage.setItem('memento_last_backup_v1',at);}catch{ok=false;}refreshBackupStatus();if(ok)window.dispatchEvent(new Event('memento-backup-exported'));return ok;}
function recoveryCenter(){
 let rows='',info='';
 try{
  for(const domain of ['life','finance']){
   const points=storageGuard.history(domain);
   rows+=points.map(p=>'<button type="button" class="life-btn" data-life-recovery-domain="'+domain+'" data-life-recovery-at="'+esc(p.at)+'"'+(domain==='finance'?' hidden':'')+'>Herstelpunt · '+esc(new Date(p.at).toLocaleString('nl-NL'))+'</button>').join('');
  }
  info=storageGuard.writable?'Opslag beschikbaar':'Opslag alleen-lezen of bezig';
 }catch(e){info='Herstelpunten niet leesbaar';}
 return '<div class="ms-backup-detail" data-ms-recovery><div class="ms-segments" role="group" aria-label="Herstelpunten per onderdeel"><button type="button" data-ms-recovery-domain="life" aria-pressed="true">Leven</button><button type="button" data-ms-recovery-domain="finance" aria-pressed="false">Financiën</button></div><p role="status">'+esc(info)+'</p><p class="life-footnote">Maximaal 3 dagelijkse herstelpunten per domein, tot 7 dagen. Bewaar ook een externe back-up.</p>'+rows+'<p class="ms-empty" data-ms-recovery-empty'+(rows.includes('data-life-recovery-domain="life"')?' hidden':'')+'>Nog geen herstelpunten</p></div>';
}
// Direct Settings composition; existing delegated root handlers own data actions.
function renderBackupView(){
 return '<div class="ms-backup-view" data-ms-backup-view>'+
 '<section class="ms-backup-hero"><div class="ms-backup-summary"><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3L59 14V35Q59 55 32 69Q5 55 5 35V14Z" fill="#365b42" stroke="#cfb87e" stroke-width="1.5"/><path d="M20 35l8 8 17-17" stroke="#e9d5a5" stroke-width="4" fill="none" stroke-linecap="round"/></svg><div><small>Laatste volledige back-up</small><div data-backup-status-host><p id="lifeBackupStatus" class="memento-backup-status" role="status">'+esc(backupStatusText())+'</p></div><small>Leven &amp; Financiën</small></div></div><button type="button" class="life-btn life-btn-primary ms-primary" id="lifeExportEncryptedBackup">Back-up maken</button><small class="ms-backup-encrypted">Versleuteld · handmatig</small></section>'+
 (nativeAndroid()?'<section class="ms-drive-panel" data-ms-drive aria-label="Google Drive" hidden></section><div class="ms-drive-local-label" data-ms-local-backup-label hidden>LOKALE BACK-UPS</div>':'')+
 '<section class="ms-content-panel ms-backup-actions">'+
 '<details class="ms-disclosure"><summary>Back-up herstellen</summary><div class="ms-backup-detail"><button type="button" class="ms-file-button" data-ms-file="lifeImportFile">Back-up kiezen</button><input type="file" id="lifeImportFile" accept=".memento,.zip,.json,application/octet-stream,application/zip,application/json" aria-label="Memento-back-up kiezen" hidden><p class="life-footnote">Een volledige back-up herstelt Leven én Financiën na bevestiging. Oude JSON bevat geen bijlagen.</p><details class="ms-disclosure"><summary>Oude JSON-opties</summary><label class="life-checkbox-label"><input type="checkbox" id="lifeRestoreFinance">Bij oude JSON ook Financiën herstellen</label></details></div></details>'+
 '<details class="ms-disclosure"><summary>Back-up controleren</summary><div class="ms-backup-detail"><button type="button" class="ms-file-button" data-ms-file="lifeVerifyFile">Bestand controleren</button><input id="lifeVerifyFile" type="file" accept=".memento,.zip,application/octet-stream,application/zip" aria-label="Back-up controleren zonder herstellen" hidden><p id="lifeVerifyStatus" role="status" aria-live="polite"></p></div></details>'+
 '<details class="ms-disclosure"><summary>Lokale herstelpunten</summary>'+recoveryCenter()+'</details></section>'+
 '<details class="ms-disclosure ms-muted-disclosure"><summary>Geavanceerde opties</summary><div class="ms-advanced"><button type="button" class="life-btn life-btn-primary" id="lifeExportBackup">Onversleutelde ZIP</button><button type="button" class="life-btn" id="lifeExportLegacyBackup">Oude JSON-export</button>'+[['Alleen financiën exporteren','exportFinanceOnly'],['Financiële JSON herstellen','importBackupBtn'],['Vorige financiële versie','restoreAutoBackup'],['Vorige Leven-versie','lifeRestorePrevious']].map(([label,id])=>'<button type="button" class="life-btn" data-ms-forward="'+id+'">'+label+'</button>').join('')+'</div></details></div>';
}
function renderPrivacyView(){
 return '<section class="life-panel memento-pin-settings memento-life-security ms-security-fallback" data-ms-privacy-part aria-label="Beveiliging"><h2>Appvergrendeling</h2><p data-memento-pin-status role="status">Handmatige vergrendeling beschikbaar</p><button class="life-btn life-btn-primary" type="button" data-memento-pin-lock-now>Vergrendel Memento</button><p class="life-footnote">Deze vergrendeling vervangt geen versleuteling van je gegevens.</p></section>'+
 '<div class="ms-section-label" data-ms-privacy-part>GEGEVENS</div>'+
 '<section class="ms-content-panel ms-data-panel" data-ms-privacy-part><div class="ms-data-row"><span>Lokale opslag</span><strong>Op dit apparaat</strong></div><div class="ms-data-row"><span>Synchronisatie</span><small>Niet beschikbaar</small></div><details class="ms-disclosure"><summary>Opslagdetails</summary><div class="ms-storage-detail"><p>De appgegevens worden lokaal bewaard en zijn niet door Memento versleuteld.</p><p>Het weer voor Beverwijk wordt via Open-Meteo opgehaald. Zonder internet blijven de laatst opgehaalde gegevens zichtbaar met datum en status.</p><p>Je gegevens worden in deze browser bewaard en niet automatisch tussen apparaten gesynchroniseerd. Bewaar regelmatig een back-up buiten je telefoon. Bij het wissen van browsergegevens kun je appgegevens verliezen.</p><p>Gebruik je een ander apparaat, een andere browser of een los HTML-bestand? Neem je gegevens mee via een back-up.</p><div class="life-card-actions"><button type="button" class="life-btn" id="lifeStorageStatus">Controleer opslagruimte</button><button type="button" class="life-btn" id="lifeRequestPersistentStorage">Vraag blijvende apparaatopslag aan</button><button type="button" class="life-btn" id="lifeRestorePrevious" hidden>Vorige opgeslagen Leven-versie terugzetten</button></div><p class="life-footnote">Blijvende opslag verkleint het risico op automatisch opruimen, maar vervangt geen ZIP-back-up.</p></div></details></section>'+
 '<details class="ms-disclosure" data-ms-privacy-part><summary>Geavanceerde opties</summary><div class="ms-advanced"><button type="button" class="life-btn life-btn-danger" data-ms-forward="clearAllData">Alle financiële gegevens wissen</button></div></details>';
}
function renderTrashView(){
 return '<section class="ms-trash-list" data-ms-trash="1" data-ms-trash-part></section><section class="ms-trash-purge" data-ms-trash-part aria-label="Prullenbak definitief leegmaken"><button type="button" class="life-btn life-btn-danger" id="lifeOpenPurgeTrash">Prullenbak leegmaken</button></section>';
}
function renderBackup(){content.innerHTML=renderBackupView()+renderPrivacyView()+renderTrashView()}
function render(){
 window.MementoResearch?.detach?.(true);
 daglijnInlinePicker?.close();
 dayTrackObserver?.disconnect();dayTrackObserver=null;
 renderNav();const label=views.find(x=>x[0]===view)[2];$('lifeTitle').textContent=label;$('lifeCrumb').textContent='Leven / '+label;
 const descriptions={};
 $('lifeSubtitle').textContent=descriptions[view]||'';$('lifeSubtitle').hidden=!descriptions[view];root.dataset.lifeView=view;if(view==='wishes'&&(kompasOpenId||kompasResearchContext))root.dataset.kompasDetail='1';else delete root.dataset.kompasDetail;const add=$('lifeAdd');add.hidden=['agenda','backup','today','groceries','fitness','notes','checklists','quality'].includes(view);add.textContent=view==='groceries'?'＋ Product':view==='wishes'?'＋ Aankoopwens':view==='notes'?'＋ Notitie':'＋ Nieuwe taak';
 if(view==='fitness'){if(window.MementoFitness){window.MementoFitness.mount(content,window.MementoFitnessBridge)}else{content.innerHTML='<div class="life-panel"><p>Fitness kon niet worden geladen. Vernieuw de app zodra je internet hebt.</p></div>'}return}
 if(view==='quality'){window.MementoQuality.mount(content,{read:()=>state,write:fn=>window.MementoKnowledgeBridge.write(s=>{fn(s);if(s.quality!==undefined)window.MementoQuality.validate(s.quality);window.MementoKnowledgeCore.validate(s);}),open:openLifeView,journal:(date,onExit)=>window.MementoKnowledge?.mountQualityJournal?.(content,window.MementoKnowledgeBridge,date,onExit)});return}
 if(view==='today'){renderToday();window.MementoGlobalSearch?.mount();return}
 if(view==='checklists'){renderChecklists();return}
 if(view==='tasks'){
  content.innerHTML=taskHeading();
  renderTasks();return;
 }

 if(view==='groceries'){renderShopping();return}
 document.body.classList.remove('memento-shopping-mode');delete root.dataset.shoppingMode;
 if(view==='notes'&&window.MementoKnowledge){
  window.MementoKnowledge.mount(content,window.MementoKnowledgeBridge);return;
 }
 if(view==='notes'){
 const categories=[...new Set(state.notes.filter(n=>!n.deletedAt).map(n=>n.category||'Notitie'))].sort((a,b)=>a.localeCompare(b,'nl'));
 content.innerHTML='<div class="memento-notes-toolbar">'+
 '<div class="life-segments memento-notes-tabs" role="group" aria-label="Notitieweergave">'+
 [['active','Alles'],['inbox','Inbox'],['pinned','Vastgezet'],['trash','Prullenbak']].map(([id,label])=>
 '<button type="button" data-life-note-tab="'+id+'" aria-pressed="'+(noteTab===id)+'">'+label+'</button>').join('')+
 '</div><div class="memento-notes-filters"><label class="memento-notes-search"><span>Zoeken</span><input id="lifeSearch" type="search" value="'+esc(search)+'" placeholder="Zoek in notities…" autocomplete="off"></label>'+
 '<label class="memento-notes-category"><span>Categorie</span><select id="lifeNoteCategoryFilter">'+
 option([['all','Alle categorieën'],...categories.map(x=>[x,x])],noteCategoryFilter)+
 '</select></label></div></div><div id="lifeNoteResults"></div>';
 noteCards();return;
 }
 if(view==='wishes'){renderKompas();const host=$('kompasResearchHost');if(host&&kompasResearchContext)window.MementoResearch?.attach?.(host,kompasResearchContext.kind==='wish');return}
 if(view==='agenda')renderAgenda();if(view==='backup'){renderBackup();window.MementoAssistant?.mount(content,window.MementoAssistantBridge)}
}
// Shared Daglijn v08/v12 picker. The existing form control owns the draft;
// confirming a picker never calls a storage function directly.
function attachDaglijnPicker(root){
 let active=null;
 const pad=n=>String(n).padStart(2,'0');
 const dateText=(iso,options)=>new Intl.DateTimeFormat('nl-NL',options).format(parseDate(iso));
 const addDays=(iso,n)=>{const d=parseDate(iso);d.setDate(d.getDate()+n);return formatISO(d)};
 const weekOf=iso=>addDays(iso,-((parseDate(iso).getDay()+6)%7));
 const button=(action,label,extra='')=>'<button type="button" data-dl-pick="'+action+'" '+extra+'>'+label+'</button>';
 const required=field=>field.required||field.hasAttribute('data-dl-required');
 function dispose(p,restore=true){
  if(active!==p)return;
  active=null;if(p.field.matches('select'))p.field.setAttribute('aria-expanded','false');
  if(p.layer.open)p.layer.close();p.layer.remove();
  if(restore&&p.field.isConnected&&!p.field.disabled)p.field.focus({preventScroll:true});
 }
 function close(restore=false){if(active)dispose(active,restore)}
 function commit(p,value){
  if(active!==p||!p.field.isConnected||p.field.disabled){dispose(p,false);return;}
  if(required(p.field)&&!value)return;
  const field=p.field;dispose(p);if(field.value===value)return;field.value=value;
  field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function renderDate(p,focus=''){
  const s=p.selected,t=today(),label=dateText(p.week,{day:'numeric',month:'short'})+' – '+dateText(addDays(p.week,6),{day:'numeric',month:'short',year:'numeric'});
  const day=(v,text,extra='')=>button('day',text,'data-dl-day="'+esc(v)+'" aria-pressed="'+(s===v)+'" '+extra);
  const days=Array.from({length:7},(_,i)=>{const v=addDays(p.week,i),free=validDate(v)&&window.MementoFitnessCore?.duty?.(v)?.code==='V';return day(v,'<small>'+esc(dateText(v,{weekday:'short'}))+'</small><b>'+parseDate(v).getDate()+'</b>','aria-label="'+esc(dateText(v,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(free?', vrije dag':''))+'" data-dl-free="'+free+'" data-today="'+(v===t)+'"')}).join('');
  p.layer.innerHTML='<header class="dl-pick-head"><div><small>Planning</small><h2 id="dl-pick-title">'+esc(p.label)+'</h2></div>'+button('cancel','×','aria-label="Sluiten"')+'</header><p class="dl-date-current">'+(s?esc(dateText(s,{weekday:'long',day:'numeric',month:'long'})):'Geen datum')+'<small>'+esc(s===t?'Vandaag':s===addDays(t,1)?'Morgen':s?dateText(s,{year:'numeric'}):'Ongepland')+'</small></p><div class="dl-date-shortcuts">'+day(t,'Vandaag')+day(addDays(t,1),'Morgen')+(required(p.field)?'':button('empty','Geen datum','aria-pressed="'+(!s)+'"'))+'</div><div class="dl-date-week">'+button('prev','‹','aria-label="Vorige week"')+'<strong>'+esc(label)+'</strong>'+button('next','›','aria-label="Volgende week"')+'</div><div class="dl-date-days">'+days+'</div>'+button('exact','Exacte datum <span aria-hidden="true">'+(p.exact?'−':'+')+'</span>','class="dl-date-toggle" aria-expanded="'+p.exact+'"')+'<div class="dl-date-exact"'+(p.exact?'':' hidden')+'><input data-dl-exact type="text" inputmode="numeric" maxlength="10" aria-label="Exacte datum (dd-mm-jjjj)" placeholder="dd-mm-jjjj" value="'+esc(s?s.split('-').reverse().join('-'):'')+'">'+button('apply','Kies')+'</div><p class="dl-pick-error" role="alert" hidden></p><div class="dl-pick-actions">'+button('cancel','Annuleren')+button('save','Bevestig','class="dl-pick-primary"')+'</div>';
  if(focus)p.layer.querySelector(focus)?.focus({preventScroll:true});
 }
 function renderTime(p){
  const v=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.field.value)?p.field.value:'09:00';
  const col=(unit,up,down,value)=>'<div class="dl-time-col">'+button(up,'⌃','aria-label="'+(unit==='Uur'?'Uur':'Vijf minuten')+' vooruit"')+'<input type="text" inputmode="numeric" maxlength="2" aria-label="'+unit+'" data-dl-clock="'+unit+'" value="'+value+'">'+button(down,'⌄','aria-label="'+(unit==='Uur'?'Uur':'Vijf minuten')+' terug"')+'<small>'+unit+'</small></div>';
  p.layer.innerHTML='<header class="dl-pick-head"><h2 id="dl-pick-title">'+esc(p.label)+'</h2><span aria-hidden="true">◷</span></header><div class="dl-time-dials">'+col('Uur','h+','h-',v.slice(0,2))+'<span>:</span>'+col('Minuut','m+','m-',v.slice(3))+'</div><p class="dl-pick-error" role="alert" hidden></p><div class="dl-pick-actions">'+button('cancel','Annuleren')+(required(p.field)?'':button('empty','Geen tijd'))+button('save','Bevestig','class="dl-pick-primary"')+'</div>';
 }
 function renderChoice(p){
  const options=[...p.field.options].map(option=>button('option',esc(option.textContent),
   'data-dl-option="'+esc(option.value)+'" aria-pressed="'+option.selected+'"'+(option.disabled?' disabled':''))).join('');
  p.layer.innerHTML='<header class="dl-pick-head"><h2 id="dl-pick-title">'+esc(p.label)+'</h2></header><div class="dl-choice-options">'+options+'</div><div class="dl-pick-actions">'+button('cancel','Annuleren')+'</div>';
 }
 function error(p,message){const el=p.layer.querySelector('.dl-pick-error');el.textContent=message;el.hidden=!message;}
 function exact(p){const v=p.layer.querySelector('[data-dl-exact]').value.trim(),m=v.match(/^(\d{2})[-/.]?(\d{2})[-/.]?(\d{4})$/),iso=m?m[3]+'-'+m[2]+'-'+m[1]:'';if(!iso||!validDate(iso)){error(p,'Kies een geldige datum (dd-mm-jjjj).');return null;}return iso;}
 function act(p,a,b){
  if(a==='cancel'){dispose(p);return;}
  if(p.kind==='choice'){if(a==='option')commit(p,b.dataset.dlOption);return;}
  if(p.kind==='date'){
   if(a==='day'){p.selected=b.dataset.dlDay;p.week=weekOf(p.selected);renderDate(p,'[data-dl-day="'+p.selected+'"]');return;}
   if(a==='prev'||a==='next'){const v=addDays(p.week,a==='prev'?-7:7);if(validDate(v)){p.week=v;renderDate(p,'[data-dl-pick="'+a+'"]');}return;}
   if(a==='empty'&&!required(p.field)){p.selected='';p.exact=false;renderDate(p,'[data-dl-pick="empty"]');return;}
   if(a==='exact'){p.exact=!p.exact;renderDate(p,p.exact?'[data-dl-exact]':'[data-dl-pick="exact"]');return;}
   if(a==='apply'||a==='save'){if(p.exact){const v=exact(p);if(!v)return;p.selected=v;p.week=weekOf(v);p.exact=false;if(a==='apply'){renderDate(p,'[data-dl-pick="save"]');return;}}
    if(required(p.field)&&!p.selected){error(p,'Kies een datum.');return;}commit(p,p.selected);}
   return;
  }
  if(a==='empty'){if(!required(p.field))commit(p,'');return;}
  const hour=p.layer.querySelector('[data-dl-clock="Uur"]'),minute=p.layer.querySelector('[data-dl-clock="Minuut"]');
  if(!/^\d{1,2}$/.test(hour.value)||!/^\d{1,2}$/.test(minute.value)||+hour.value>23||+minute.value>59){error(p,'Controleer uur en minuut.');return;}
  let h=+hour.value,m=+minute.value;error(p,'');
  if(a==='save'){commit(p,pad(h)+':'+pad(m));return;}
  if(a==='h+'||a==='h-')h=(h+(a==='h+'?1:23))%24;
  else if(a==='m+'||a==='m-'){const total=(h*60+m+(a==='m+'?5:1435))%1440;h=Math.floor(total/60);m=total%60;}
  hour.value=pad(h);minute.value=pad(m);
 }
 function open(field){
  if(field.disabled||active?.field===field)return;
  close();const kind=field.dataset.dlPicker,layer=document.createElement('dialog');layer.className='dl-picker-dialog';layer.setAttribute('aria-labelledby','dl-pick-title');
  const label=field.dataset.dlLabel||'Kies '+(kind==='date'?'datum':'tijd'),selected=kind==='date'&&validDate(field.value)?field.value:'';
  const p={layer,field,kind,label,selected,week:weekOf(selected||today()),exact:false};active=p;if(field.matches('select'))field.setAttribute('aria-expanded','true');
  if(kind==='date')renderDate(p);else if(kind==='choice')renderChoice(p);else renderTime(p);
  layer.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-dl-pick]');if(b){act(p,b.dataset.dlPick,b);return;}if(e.target===layer){const r=layer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dispose(p);}});
  layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dispose(p);}else if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();e.stopPropagation();act(p,p.kind==='date'?'apply':'save',null);}});
  layer.addEventListener('input',e=>{e.stopPropagation();error(p,'');});layer.addEventListener('change',e=>e.stopPropagation());layer.addEventListener('cancel',e=>{e.preventDefault();dispose(p);});layer.addEventListener('close',()=>dispose(p));
  root.append(layer);layer.showModal();
  (layer.querySelector('[aria-pressed="true"]')||layer.querySelector(kind==='time'?'[data-dl-pick="h+"]':'[data-dl-pick="cancel"]'))?.focus({preventScroll:true});
 }
 const target=e=>e.target.closest?.('[data-dl-picker]');
 root.addEventListener('pointerdown',e=>{if(target(e)&&!target(e).disabled)e.preventDefault();},true);
 root.addEventListener('click',e=>{const field=target(e);if(field&&!field.disabled){e.preventDefault();e.stopPropagation();open(field);}},true);
 root.addEventListener('keydown',e=>{const field=target(e);if(field&&!field.disabled&&(['Enter',' ','F4'].includes(e.key)||(e.altKey&&e.key==='ArrowDown'))){e.preventDefault();e.stopPropagation();open(field);}},true);
 return {close,isOpen:()=>Boolean(active)};
}

function showDialog(title,description,body,footer,variant=''){
 daglijnPicker?.close();window.MementoSortableUI?.clear(dialog);
 previousFocus=document.activeElement?.closest?.('.life-task-menu,.memento-day-note')?.querySelector('summary')||document.activeElement;closeLifePopovers();
 if(variant)dialog.dataset.lifeDialogVariant=variant;else delete dialog.dataset.lifeDialogVariant;
 const editor=variant==='editor';
 $('lifeDialogPanel').innerHTML='<div class="life-dialog-head"><div><h2 id="lifeDialogTitle">'+esc(title)+'</h2>'+'<p class="life-dialog-description">'+esc(description)+'</p>'+'</div><button type="button" class="life-close" data-life-close aria-label="'+(editor?'Terug en annuleren':'Sluiten')+'">'+(editor?'←':'×')+'</button></div><div class="life-dialog-body">'+body+'</div><div class="life-dialog-footer">'+footer+'</div>';
 dialog.hidden=false;dialog.classList.add('open');document.body.style.overflow='hidden';
 setTimeout(()=>{if(dialog.classList.contains('open')&&!dialog.contains(document.activeElement))$('lifeDialogPanel').querySelector('input,textarea,select,button')?.focus()},20);
}
function closeDialog(){daglijnPicker?.close();if(!dialog.classList.contains('open'))return true;if(timerTask()?.timing.session.status==='running'&&!timerCheckpoint('needsReview'))return false;window.MementoSortableUI?.clear(dialog);dialog.hidden=true;dialog.classList.remove('open');document.body.style.overflow='';modal=null;if(previousFocus?.isConnected)previousFocus.focus();return true}
function detail(id){
 const t=state.tasks.find(x=>x.id===id);if(!t)return;modal={mode:'detail',id};
 const disabled=t.deletedAt?' disabled':'';
 showDialog(t.title,t.done?'Afgerond':t.archived?'Gearchiveerd':t.kind==='routine'?'Schoonmaakroutine':'Open taak',
 '<div class="life-detail-summary">'+esc(t.category)+(t.room?' · '+esc(t.room):'')+(t.kind==='routine'?'<br>Herhaling: '+esc(repeatLabel(t)):'')+'</div>'+
 '<form id="lifeTaskDetailForm"><label class="life-form-field">Deadline / plandatum<input id="lifeDetailDate" type="date" data-dl-picker="date" data-dl-label="Deadline / plandatum" aria-haspopup="dialog" value="'+esc(t.date||'')+'"'+disabled+'></label><label class="life-form-field">Tijdstip (optioneel)<input id="lifeDetailTime" type="time" data-dl-picker="time" data-dl-label="Uitvoeringstijd" aria-haspopup="dialog" value="'+esc(t.daySlot?.time||'')+'"'+disabled+'></label>'+
 (t.steps.length?'<div class="mx-checklist-progress"><strong>Checklist</strong><small>'+t.steps.filter(s=>s.done).length+'/'+t.steps.length+'</small></div><div class="life-step-list">'+t.steps.map((step,i)=>'<label><input type="checkbox" data-life-step="'+i+'" data-life-task-id="'+esc(id)+'"'+(step.done?' checked':'')+disabled+'><span>'+esc(step.text)+'</span></label>').join('')+'</div>':'')+
 '<label class="life-form-field">Checklistitem toevoegen<input id="lifeDetailStep" maxlength="300" placeholder="Eén haalbare stap"'+disabled+'></label>'+
 (t.deletedAt?'':'<button type="submit" class="life-btn life-btn-primary">Wijzigingen opslaan</button>')+'</form>'+
 (t.notes?'<div class="life-detail-summary">'+esc(t.notes)+'</div>':'')+
 (t.history.length?'<details><summary>Eerdere afrondingen ('+t.history.length+')</summary><div class="life-detail-summary">'+t.history.slice(-10).reverse().map(h=>fmt(h.date)).join('<br>')+'</div></details>':'')+sourceLink(t)+followupHistory('task',id,t)+(t.sourceWishId?'<button type="button" class="life-btn" data-kompas-wish="'+esc(t.sourceWishId)+'">Aankoopwens openen</button>':'')+(t.sourceNoteId?'<button type="button" class="life-btn" data-life-source-note="'+esc(t.sourceNoteId)+'">Bronnotitie openen</button>':''),
 '<button type="button" class="life-btn" data-life-close>Sluiten</button>'+(t.deletedAt?'<button type="button" class="life-btn" data-life-task-restore="'+esc(id)+'">Terugzetten</button>':'<button type="button" class="life-btn" data-followup-start="task" data-followup-id="'+esc(id)+'">Slim opvolgen</button><button type="button" class="life-btn" data-life-detail-complete="'+esc(id)+'">'+(t.done?'Weer openen':'Afronden')+'</button><button type="button" class="life-btn" data-life-edit="'+esc(id)+'">Alle eigenschappen</button><button type="button" class="life-btn life-btn-danger" data-life-task-delete="'+esc(id)+'">Verwijderen</button>'));
}

function taskEditorSummary(label,icon,preview=''){
 const paths={checklist:'M7 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1 8 3 3 5-6M8 17h8',note:'M6 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1 5h8M7 12h8M7 16h5',manage:'M5 12h.1M12 12h.1M19 12h.1'};
 const image=paths[icon]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[icon]+'"/></svg>':dayIcon(icon);
 return image+'<span class="dl-task-summary-label">'+esc(label)+'</span>'+preview;
}
function editTask(id=null,fromTemplate=null,asTemplate=false){const old=(asTemplate?state.templates:state.tasks).find(t=>t.id===id),t=old||fromTemplate||{title:'',kind:'task',category:'Persoonlijk',room:'Hele huis',repeat:'none',repeatDays:4,date:'',notes:'',steps:[],priority:false};modal={mode:asTemplate?'template':'task',id,fromTemplate:fromTemplate?.id||null,steps:clone(t.steps||[]),estimateSource:t.planning?.estimateSource||'manual'};
 // v25: approved compact task editor in the existing dialog and draft lifecycle.
 const body='<form id="lifeTaskForm" class="dl-editor dl-task-editor">'+daglijnEditorTitle('lifeTaskTitle','Omschrijving',t.title,'Wat wil je doen?')+
  '<section class="dl-editor-planning"><div class="dl-section-head"><h3>Planning</h3></div><div class="dl-plan-top"'+(asTemplate?' hidden':'')+'>'+
  daglijnField('lifeTaskDate','Deadline / plandatum','date',t.date||'')+daglijnField('lifeTaskTime','Uitvoeringstijd','time',t.daySlot?.time||'')+'</div>'+
  presentation.durationField('lifeTaskEstimate',t.planning?.estimateMinutes,true,t.planning?.estimateSource==='measurement'?'Gebaseerd op één meting':t.planning?.estimateMinutes?'Zelf ingesteld':'Onbekend')+'</section>'+
  '<details class="mx-task-checklist"'+(t.steps.length?' open':'')+'><summary>'+taskEditorSummary('Checklist','checklist','<small id="lifeTaskStepCount"></small>')+'</summary><div class="dl-editor-checklist"><div id="lifeTaskStepOrder"></div><button type="button" class="dl-step-add" data-task-step-add>＋ Stap toevoegen</button></div></details>'+
  (old&&!asTemplate?presentation.timerCard(old,taskEditorSummary('Tijdmeting','clock')):'')+
  '<details class="dl-task-fold dl-task-properties wide" data-mg-task-properties="1"><summary>'+taskEditorSummary('Eigenschappen','sort','<small id="lifeTaskPropertiesSummary"></small>')+'</summary><div class="mg-fold-body">'+
  daglijnChoice('lifeTaskKind','Soort',[['task','Eenmalige taak'],['routine','Schoonmaakroutine']],t.kind)+
  daglijnChoice('lifeTaskCategory','Categorie',categories.map(x=>[x,x]),t.category)+
  daglijnChoice('lifeTaskRepeat','Herhaling na afronden',Object.entries(repeats),t.repeat)+
  '<div class="life-form-field" id="lifeRepeatDaysField"'+(t.repeat==='custom'?'':' hidden')+'><label for="lifeTaskRepeatDays">Aantal dagen tussen afrondingen</label><input id="lifeTaskRepeatDays" type="number" min="1" max="3650" step="1" value="'+esc(t.repeatDays||4)+'"'+(t.repeat==='custom'?' required':'')+'><small>Bij 4 dagen: vandaag gedaan → vier dagen later opnieuw aan de beurt.</small></div>'+
  daglijnChoice('lifeTaskRoom','Ruimte',rooms.map(x=>[x,x]),t.room||'Hele huis')+
  daglijnChoice('lifeTaskPriority','Aandacht',[['normal','Normaal'],['high','Belangrijk']],t.priority?'high':'normal')+
  '</div></details>'+daglijnNotes('lifeTaskNotes',t.notes||'',5000)+(old&&!asTemplate?'<details class="dl-editor-fold dl-task-fold"><summary>'+taskEditorSummary('Beheer','manage')+'</summary><div class="dl-fold-body"><button type="button" class="life-btn" data-followup-start="task" data-followup-id="'+esc(id)+'">Slim opvolgen</button>'+(old.archived?'<button type="button" class="life-btn" data-life-archive="'+esc(id)+'">Terugzetten</button>':'<details class="dl-manage-archive"><summary>Naar archief</summary><p>Taak naar het archief verplaatsen?</p><button type="button" class="life-btn" data-life-archive="'+esc(id)+'">Archiveren</button></details>')+daglijnDeleteControl('task',id)+'</div></details>':'')+'</form>';
 showDialog(asTemplate?(old?'Bewaarde taak bewerken':'Een taak bewaren'):(old?'Taak bewerken':'Taak toevoegen'),'',body,
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-primary" form="lifeTaskForm"'+(old||asTemplate?'':' data-dl-create')+'>'+(asTemplate?'Bewaarde taak opslaan':old?'Opslaan':'Taak toevoegen')+'</button>','editor');
 const form=$('lifeTaskForm'),summary=$('lifeTaskPropertiesSummary');
 const syncProperties=()=>{summary.textContent=$('lifeTaskCategory')?.selectedOptions[0]?.textContent||'Persoonlijk';};
 form.addEventListener('change',syncProperties);syncProperties();paintTaskSteps();paintTaskTimer();
}
function editGrocery(id=null){
 const g=state.groceries.find(x=>x.id===id)||{title:'',quantity:'',category:'Overig',notes:'',list:groceryList,favorite:false,needed:groceryTab==='list',budget:''};modal={mode:'grocery',id};
 showDialog(id?'Product bewerken':'Product toevoegen','','<form id="lifeGroceryForm"><div class="life-form-grid">'+
 '<div class="life-form-field wide"><label for="lifeProductTitle">Product *</label><input id="lifeProductTitle" value="'+esc(g.title)+'" maxlength="180" required></div>'+
 '<div class="life-form-field wide"><label for="lifeProductStore">Winkel</label><input id="lifeProductStore" value="'+esc(g.store||'')+'" maxlength="120"></div>'+
 '<div class="life-form-field"><label for="lifeProductQuantity">Hoeveelheid</label><input id="lifeProductQuantity" value="'+esc(g.quantity||'')+'" maxlength="120" placeholder="Bijv. 2 pakken of 6 tot 8"></div>'+
 '<div class="life-form-field"><label for="lifeProductList">Lijst</label><select id="lifeProductList">'+option([['groceries','Boodschappen'],['purchases','Aankopen']],shoppingListOf(g))+'</select></div>'+
 '<div class="life-form-field"><label for="lifeProductCategory">Categorie</label><select id="lifeProductCategory">'+option(shoppingCategoryChoices(),g.category||'Overig')+'</select><input id="lifeProductCustomCategory" maxlength="80" placeholder="Naam nieuwe categorie" aria-label="Nieuwe categorie" hidden></div>'+
 '<div class="life-form-field"><label for="lifeProductNeeded">Op mijn lijst</label><select id="lifeProductNeeded">'+option([['yes','Ja'],['no','Alleen bewaren']],g.needed?'yes':'no')+'</select></div>'+
 '<div class="life-form-field wide"><label for="lifeProductNotes">Opmerking</label><textarea id="lifeProductNotes" rows="2" maxlength="2000" placeholder="Bijv. merk, formaat of voorkeur">'+esc(g.notes||'')+'</textarea>'+(window.MementoDictation?.button?.("lifeProductNotes")||"")+'</div>'+
 '<div class="life-form-field" id="lifeProductBudgetField"'+(shoppingListOf(g)==='purchases'?'':' hidden')+'><label for="lifeProductBudget">Budget (€, optioneel)</label><input id="lifeProductBudget" type="number" min="0" step="0.01" value="'+esc(g.budget??'')+'"'+(shoppingListOf(g)==='purchases'?'':' disabled')+'></div>'+
 '<label class="life-checkbox-label"><input id="lifeProductFavorite" type="checkbox"'+(g.favorite?' checked':'')+'>Favoriet</label></div>'+
 (g.researchSummary?'<details class="shopping-research-result"><summary>Onderzoeksuitkomst</summary><div class="life-note-text">'+esc(g.researchSummary)+'</div></details>':'')+'</form>',
 '<button type="button" class="life-btn" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-primary" form="lifeGroceryForm">Opslaan</button>');
 if(oneOff(g)){
  $('lifeDialogTitle').textContent='Receptingrediënt bewerken';
  for(const name of ['lifeProductList','lifeProductNeeded','lifeProductFavorite']){const input=$(name);input.disabled=true;(input.closest('.life-form-field')||input.closest('label')).hidden=true;}
  $('lifeProductQuantity').maxLength=180;
  const info=document.createElement('p');info.className='life-footnote';info.textContent='Eenmalig uit recept'+(g.recipeImport.title?' · '+g.recipeImport.title:'')+'. Verdwijnt na afvinken.';$('lifeGroceryForm').prepend(info);
 }
}
function wishCaptureProperty(key){
 const form=$('lifeWishForm');if(!form)return;const previous=form.querySelector('[data-wish-panel]:not([hidden])')?.dataset.wishPanel;
 const active=key===previous?'':key;
 form.querySelectorAll('[data-wish-panel]').forEach(p=>{p.hidden=p.dataset.wishPanel!==active});
 form.querySelectorAll('[data-wish-property]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.wishProperty===active)));
 if(active)form.querySelector('[data-wish-panel="'+active+'"] :is(input,textarea,select)')?.focus();
}
function editWish(id=null){
 const w=id?state.wishes.find(x=>x.id===id&&!x.deletedAt):{title:'',url:'',notes:'',status:'idea'};if(!w)return;
 modal={mode:'wish',id};const icon=key=>window.MementoIllustratedIcons?.svg(key,{quiet:true})||'';
 const action=(key,label,symbol)=>'<button type="button" data-wish-property="'+key+'" aria-expanded="false" aria-controls="wish-prop-'+key+'">'+icon(symbol)+'<span>'+label+'</span></button>';
 const prop=(key,markup)=>'<div id="wish-prop-'+key+'" data-wish-panel="'+key+'" class="life-form-field wish-property" hidden>'+markup+'</div>';
 showDialog(id?'Wens bewerken':'Nieuwe wens','',
 '<form id="lifeWishForm"><div class="wish-capture-title"><input id="lifeWishTitle" aria-label="Wat wil je kopen?" placeholder="Wat wil je kopen?" required maxlength="180" value="'+esc(w.title)+'">'+(window.MementoDictation?.button?.('lifeWishTitle')||'')+'</div><div class="wish-property-actions">'+action('budget','Budget','budgets')+action('url','Link','link')+action('notes','Notitie','edit')+action('status','Status','wishes')+'</div><div class="wish-capture-summary" aria-live="polite" hidden></div>'+
 prop('budget','<label for="lifeWishBudget">Budget (€)</label><input id="lifeWishBudget" type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(w.budget||'')+'">')+
 prop('url','<label for="lifeWishUrl">Productlink</label><input id="lifeWishUrl" type="url" value="'+esc(w.url)+'" placeholder="https://">')+
 prop('notes','<label for="lifeWishNotes">Notitie</label><textarea id="lifeWishNotes" maxlength="5000">'+esc(w.notes)+'</textarea>'+(window.MementoDictation?.button?.('lifeWishNotes')||''))+
 prop('status','<label for="lifeWishStatus">Status</label><select id="lifeWishStatus">'+option([['idea','Idee'],['research','Uitzoeken'],['bought','Gekocht']],w.status)+'</select>')+'<p class="wish-capture-error" role="alert" id="lifeWishError" hidden></p></form>',
 '<button type="button" class="life-btn wish-cancel" data-life-close>Annuleren</button><button type="submit" class="life-btn life-btn-primary" form="lifeWishForm">'+icon('check')+'Bewaren</button>','wish-capture');
 const form=$('lifeWishForm');form.noValidate=true;
 const summary=()=>{const values={budget:$('lifeWishBudget').value,url:$('lifeWishUrl').value.trim(),notes:$('lifeWishNotes').value.trim(),status:$('lifeWishStatus').value!=='idea'?$('lifeWishStatus').selectedOptions[0]?.textContent:''};const items=[];if(values.budget!=='')items.push(Number(values.budget).toLocaleString('nl-NL',{style:'currency',currency:'EUR'}));if(values.url)items.push('Link toegevoegd');if(values.notes)items.push('Notitie toegevoegd');if(values.status)items.push(values.status);const host=form.querySelector('.wish-capture-summary');host.textContent=items.join(' · ');host.hidden=!items.length;form.querySelectorAll('[data-wish-property]').forEach(b=>b.toggleAttribute('data-filled',Boolean(values[b.dataset.wishProperty])));};
 form.addEventListener('input',summary);form.addEventListener('change',summary);summary();
 form.addEventListener('click',e=>{const b=e.target.closest('[data-wish-property]');if(b)wishCaptureProperty(b.dataset.wishProperty)});
 $('lifeWishTitle').focus({preventScroll:true});
}
function wishCaptureError(field,message){const el=$(field),key=el.closest('[data-wish-panel]')?.dataset.wishPanel;if(key&&el.closest('[data-wish-panel]').hidden)wishCaptureProperty(key);const error=$('lifeWishError');error.hidden=false;error.textContent=message;el.focus();}
function duplicateTask(id){
 const source=state.tasks.find(t=>t.id===id);
 if(!source||source.deletedAt)return false;
 view='tasks';taskView('Lijsten');taskTab='open';taskScope='all';roomFilter='all';repeatFilter='all';categoryFilter='all';search='';
 return mutate(()=>{
  const copy={...clone(source),id:uid(),title:(source.title.slice(0,172)+' (kopie)').slice(0,180),
   done:false,archived:false,deletedAt:'',lastDone:'',date:'',focusDate:'',history:[],
   steps:(source.steps||[]).map(step=>({...step,done:false}))};
  delete copy.templateId;delete copy.sourceTaskId;delete copy.timing;delete copy.sourceWishId;delete copy.kompasAction;
  state.tasks.unshift(copy);
 },'Taak gedupliceerd. Plan de kopie wanneer je wilt.',true);
}
function removeTask(id){const t=state.tasks.find(x=>x.id===id);if(!t||t.deletedAt)return false;if(t.timing?.session){status('Bevestig of verwerp eerst de tijdmeting.',false,true);return false}return mutate(()=>{t.deletedAt=new Date().toISOString()},'Taak naar prullenbak.',true)}
function restoreTask(id){const t=state.tasks.find(x=>x.id===id);if(!t||!t.deletedAt)return false;return mutate(()=>{t.deletedAt=''},t.archived?'Taak teruggezet in het archief.':t.done?'Taak teruggezet bij Afgerond.':'Taak teruggezet.',true)}
function removeNote(id){const n=state.notes.find(x=>x.id===id);if(!n)return false;return mutate(()=>{n.deletedAt=new Date().toISOString()},'Notitie naar de prullenbak verplaatst.',true)}
function editNote(id=null){const n=state.notes.find(x=>x.id===id)||{title:'',body:'',category:'Persoonlijk'};modal={mode:'note',id};showDialog(id?'Notitie bewerken':'Notitie toevoegen','Een lijstje, gedachte of stukje informatie bewaren.','<form id="lifeNoteForm"><div class="life-form-grid"><div class="life-form-field wide"><label for="lifeNoteTitle">Titel *</label><input id="lifeNoteTitle" required maxlength="180" value="'+esc(n.title)+'"></div><div class="life-form-field wide"><label for="lifeNoteCategory">Onderwerp</label><input id="lifeNoteCategory" maxlength="80" value="'+esc(n.category)+'"></div><div class="life-form-field wide"><label><input type="checkbox" id="lifeNoteChecklist" '+(n.isChecklist?'checked':'')+'> Toon als afvinklijst (één regel per item)</label><label for="lifeNoteBody">Inhoud</label><textarea id="lifeNoteBody" rows="9" maxlength="20000">'+esc(n.body)+'</textarea></div></div></form>',(id?'<button type="button" class="life-btn life-btn-danger" data-life-note-delete="'+esc(id)+'">Verwijderen</button>':'<button type="button" class="life-btn" data-life-close>Annuleren</button>')+'<button type="submit" class="life-btn life-btn-primary" form="lifeNoteForm">Opslaan</button>')}
function markTaskDone(t,completedAt=new Date()){const doneDay=formatISO(completedAt);t.lastDone=doneDay;t.history.push({date:doneDay,at:completedAt.toISOString(),...(t.timing?{occurrenceId:t.timing.occurrenceId}:{})});if(t.timing)t.timing.occurrenceId=uid();t.focusDate='';if(t.kind==='routine'&&t.repeat!=='none'){t.steps.forEach(x=>x.done=false);const next=nextDate(doneDay,t.repeat,t.repeatDays);if(t.daySlot)t.daySlot={...t.daySlot,date:next};t.date=next;t.done=false}else{t.done=true}}
function completeTask(id){const t=state.tasks.find(x=>x.id===id);if(!t||t.deletedAt||t.archived)return;if(t.timing?.session){status('Bevestig of verwerp eerst de tijdmeting in de taakeditor.',false,true);return false}const ok=mutate(()=>{if(t.done){t.done=false;return}markTaskDone(t)},t.done?'Taak heropend.':t.kind==='routine'&&t.repeat!=='none'?'Afgerond. Volgende datum ingesteld.':'Taak afgerond.',true);
 if(ok){
  // Completed rows can move into a collapsed group or behind the navigation.
  const button=[...root.querySelectorAll('[data-life-complete]')].find(el=>{
   if(el.dataset.lifeComplete!==id)return false;
   const r=el.getBoundingClientRect();
   return r.width>0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  window.MementoFeedback?.success(button||$('lifeMessage'));
 }
 return ok;
}
// Android commands are set-done, not toggles. The existing storage guard
// writes a receipt in the same journalled transaction as the domain data.
const ANDROID_ACTION_META='memento_android_action_state_v1';
const nativeAndroid=()=>window.Capacitor?.isNativePlatform?.()&&window.Capacitor.getPlatform?.()==='android';
function freshNativeMeta(){return {generation:uid(),receipts:[]}}
function nativeResetExtra(extra={}){return nativeAndroid()?{...extra,[ANDROID_ACTION_META]:JSON.stringify(freshNativeMeta())}:extra}
function nativeMeta(){
 if(!nativeAndroid()||blocked||!storageGuard?.writable)throw Error('Native opslag niet beschikbaar');
 storageGuard.assertCurrent();
 const raw=localStorage.getItem(ANDROID_ACTION_META);
 if(raw!==null){const meta=JSON.parse(raw);if(typeof meta.generation!=='string'||!meta.generation||!Array.isArray(meta.receipts))throw Error('Native ontvangstbewijzen niet leesbaar');return meta}
 const meta=freshNativeMeta();storageGuard.commit({}, {extra:{[ANDROID_ACTION_META]:JSON.stringify(meta)},backups:false});return meta;
}
function applyNativeAction(action){
 const core=window.MementoAndroidIntegrationCore;
 if(!nativeAndroid()||!core||blocked||!storageGuard?.writable||modal||window.MementoFitness?.hasPending?.()||window.MementoKnowledge?.hasPending?.()||document.body.classList.contains('pin-locked')||window.MementoAndroidPin?.locked?.()||document.hidden)return {status:'deferred'};
 let meta,decision;
 try{meta=nativeMeta();decision=core.assessAction({action,life:state,meta,now:Date.now(),checklistDay:checklistCycleDay});}catch{return {status:'deferred'};}
 if(decision.status==='acknowledge')return {status:decision.result};
 if(decision.status==='deferred'||decision.status==='rejected')return decision;
 const before=clone(state),outcome=decision.status==='apply'?'applied':'alreadyDone';
 let committed=false;
 try{
  const next=core.withReceipt(meta,action,outcome,Date.now());
  const extra={[ANDROID_ACTION_META]:JSON.stringify(next)};
  if(decision.status==='apply'){
   if(action.kind==='taskDone')markTaskDone(state.tasks.find(t=>t.id===action.target),new Date(action.createdAt));
   else{const c=state.checklists.find(c=>c.id===action.target);c.days[action.day]=[...new Set([...(c.days[action.day]||[]),action.step])];}
   validate(clone(state));if(!save(undefined,extra)){state=before;return {status:'deferred'};}
  }else storageGuard.commit({}, {extra,backups:false});
  committed=true;undo=null;render();window.MementoStart?.refreshDay?.();return {status:outcome};
 }catch(e){if(!committed){state=before;return {status:'deferred'};}return {status:outcome};}
}
// Shared creation entry point; no new persistence path. Android widget retains its native gate.
function openLifeInput(kind,context=false){
 if(blocked||modal||!storageGuard?.writable||document.body.classList.contains('pin-locked')||window.MementoAndroidPin?.locked?.())return false;
 if(window.MementoFitness?.hasPending?.()||window.MementoKnowledge?.hasPending?.())return false;
 if(['lifeFastTaskTitle','lifeQuickTitle','lifeShoppingInput'].some(id=>document.getElementById(id)?.value.trim()))return false;
 if(document.querySelector('#modalBackdrop.open,dialog[open],#mementoMenuLayer:not([hidden])'))return false;
 const destination={task:'tasks',product:'groceries',note:'notes',appointment:'agenda'}[kind];if(!destination)return false;
 const date=context&&document.body.dataset.compassArea==='life'&&document.getElementById('lifeApp')?.dataset.lifeView==='agenda'?document.querySelector('#lifeApp .memento-cal-day.selected')?.dataset.gcalDay||today():today();
 if(!openLifeView(destination))return false;
 if(kind==='task')editTask();else if(kind==='product')editGrocery();else if(kind==='appointment')editAppointment(null,date);else if(typeof window.MementoKnowledge?.newNote==='function'){return window.MementoKnowledge.newNote()!==false;}else editNote();
 return true;
}
window.MementoNavigation.openInput=kind=>openLifeInput(kind,true);
window.MementoNativeLifeBridge={
 meta:nativeMeta,apply:applyNativeAction,
 openAppointment:target=>{
  if(!nativeAndroid()||blocked||modal||typeof target!=='string'||!target.startsWith('local:')||!resolveAppointment(target.slice(6))?.event||!openLifeView('agenda'))return false;
  editAppointment(target.slice(6));return true;
 },
 openInput:kind=>nativeAndroid()&&openLifeInput(kind),
 snapshotInput:()=>{if(!nativeAndroid()||blocked||!storageGuard?.writable)throw Error('Leven-opslag niet beschikbaar');storageGuard.assertCurrent();return {life:state,checklistDay:checklistCycleDay,slot:taskTimelineSlot,placement:dayTaskPlacement,appointmentItemsForDay,day:today()};}
};
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function exportLegacyBackup(){if(backupExportInFlight){status('Er wordt al een back-up gemaakt.');return}backupExportInFlight=true;try{if(blocked||!storageGuard)throw Error('De gegevens zijn niet beschikbaar voor een veilige back-up.');storageGuard.assertCurrent();let finance=null;try{finance=JSON.parse(localStorage.getItem(FINANCE_KEY)||'null')}catch{throw Error('De financiële opslag kon niet worden gelezen. De back-up is niet gemaakt.')}const blob=new Blob([JSON.stringify({format:'compass-life-backup',version:1,exportedAt:new Date().toISOString(),lifeState:state,financeState:finance},null,2)],{type:'application/json'});const result=await window.MementoCompleteBackup.save(blob,'compass-leven-financien-'+today()+'.json');status(result.state==='cancelled'?'Export geannuleerd.':result.state==='verified'?'Oude JSON-export opgeslagen en gecontroleerd, zonder bijlagen.':'Oude JSON-export klaargezet, zonder bijlagen.')}catch(e){status(e.message||'JSON-export mislukt.',false,true)}finally{backupExportInFlight=false}}
function requestBackupPassword(create=false){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','mementoBackupPasswordTitle');
  dialog.className='ms-backup-password';
  const form=document.createElement('form');
  form.innerHTML='<h2 id="mementoBackupPasswordTitle">'+(create?'Back-up beveiligen':'Back-up ontgrendelen')+'</h2><p>'+(create?'Kies een uniek wachtwoord van minimaal 12 tekens. Bewaar het apart.':'Voer het wachtwoord van dit bestand in.')+'</p><label>Wachtwoord <input name="password" type="password" required autocomplete="'+(create?'new-password':'current-password')+'" style="display:block;width:100%;box-sizing:border-box"></label>'+(create?'<label>Herhaal wachtwoord <input name="repeat" type="password" required autocomplete="new-password" style="display:block;width:100%;box-sizing:border-box"></label>':'')+'<p role="alert" data-error></p><div class="ms-dialog-actions"><button type="button" class="life-btn" data-cancel>Annuleren</button><button type="submit" class="life-btn life-btn-primary">Doorgaan</button></div>';
  dialog.append(form);document.body.append(dialog);
  const input=form.elements.namedItem('password'),repeat=form.elements.namedItem('repeat');
  let finished=false;
  function finish(value){if(finished)return;finished=true;input.value='';if(repeat)repeat.value='';if(dialog.open)dialog.close();dialog.remove();resolve(value);}
  form.querySelector('[data-cancel]').onclick=()=>finish(null);
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null);});
  dialog.addEventListener('close',()=>finish(null));
  form.addEventListener('submit',e=>{e.preventDefault();const p=input.value;if(create&&(p.length<12||p!==repeat.value)){form.querySelector('[data-error]').textContent=p.length<12?'Gebruik minimaal twaalf tekens.':'Wachtwoorden komen niet overeen.';return;}finish(p);});
  try{dialog.showModal();input.focus();}catch{finish(null);}
 });
}
let backupExportInFlight=false;
function completeBackupInput(committed=false){
  // A new Finance installation may not have saved its first transaction.
  // Export the validated in-memory empty state without inventing a salary date.
  const financeRaw=committed?storageGuard.snapshot('finance'):localStorage.getItem(FINANCE_KEY);
  const finance=financeRaw===null?window.MementoFinanceTrashBridge?.read?.():JSON.parse(financeRaw);
  if(!finance||!Array.isArray(finance.transactions)||!Array.isArray(finance.categories))throw Error('Financiën zijn niet leesbaar. Er is geen onvolledige back-up gemaakt.');
  const extras={};
  for(const key of ['UK_DASHBOARD_PERIOD_MODE','UK_DASHBOARD_SCOPE']){const val=localStorage.getItem(key);if(val!==null)extras[key]=val;}
  // Preserve the legacy backup field with the only supported presentation value.
  extras.memento_card_theme_v1='superdark';
  const forest=localStorage.getItem('memento_forest_choice_v1');if(['auto','ochtendmist','zonnestralen','schemermeer','bosruines','maanmeer','herfstbrug'].includes(forest))extras.memento_forest_choice_v1=forest;
  const lifeRaw=committed?storageGuard.snapshot('life'):null;
  return {life:lifeRaw===null?clone(state):JSON.parse(lifeRaw),finance,extras};
}
function cloudCaptureAllowed(){return nativeAndroid()&&!document.hidden&&!blocked&&!modal&&!document.body.classList.contains('pin-locked')&&!window.MementoAndroidPin?.locked?.()&&!window.MementoFitness?.hasPending?.()&&!window.MementoKnowledge?.hasPending?.()&&!document.querySelector('dialog[open],#lifeDialog[open]');}
async function captureCloudArchive(previousFingerprint='',force=false){
 if(!cloudCaptureAllowed()||backupExportInFlight||!storageGuard?.writable||!window.MementoCompleteBackup||!window.MementoKnowledgeStore)throw Error('Veilige back-up tijdelijk niet beschikbaar.');
 backupExportInFlight=true;let token;
 try{
  token=storageGuard.beginOperation();
  const input=completeBackupInput(true);
  const bytes=new TextEncoder().encode(JSON.stringify(input));
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  storageGuard.assertCurrent(token);
  if(!force&&fingerprint===previousFingerprint)return null;
  const prepared=await window.MementoCompleteBackup.createArchive(input,window.MementoKnowledgeStore);
  storageGuard.assertCurrent(token);
  if(!cloudCaptureAllowed())throw Error('Back-up uitgesteld.');
  return {blob:prepared.blob,fingerprint};
 }finally{if(token)storageGuard.endOperation(token);backupExportInFlight=false;}
}

async function exportBackup(encrypted=false){
 if(backupExportInFlight){status('Er wordt al een back-up gemaakt.');return}
 if(!window.MementoCompleteBackup||!window.MementoKnowledgeStore){
  status('De volledige back-upmodule ontbreekt. Vernieuw de app voordat je exporteert.',false,true);return;
 }
 backupExportInFlight=true;
 let token,password='';
 try{
  if(encrypted){password=await requestBackupPassword(true);if(password===null)return;}
  if(blocked||!storageGuard)throw Error('De gegevens zijn niet beschikbaar voor een veilige volledige back-up.');
  token=storageGuard.beginOperation();
  const input=completeBackupInput();
  status('Volledige back-up met bestanden voorbereiden…');
  const prepared=await window.MementoCompleteBackup.createArchive(input,window.MementoKnowledgeStore);
  storageGuard.assertCurrent(token);
  const blob=encrypted?await window.MementoCompleteBackup.seal(prepared.blob,password):prepared.blob;
  storageGuard.assertCurrent(token);
  const name='memento-volledig-'+today()+(encrypted?'.memento':'.zip');
  // The immutable snapshot is ready; the picker or provider must not hold the data write lock.
  storageGuard.endOperation(token);token=null;
  status('Kies waar je de back-up wilt bewaren…');
  const result=await window.MementoCompleteBackup.save(blob,name);
  if(result.state==='cancelled'){status('Back-up geannuleerd.');return;}
  const dated=rememberExport(result);
  status((result.state==='verified'?(result.local?'Back-up opgeslagen en gecontroleerd.':'Bestand gecontroleerd bij opslagprovider; cloudsync niet bevestigd.'):'Back-up klaargezet: '+name+' · Controleer Downloads.')+(dated?'':' Exportdatum kon niet worden bewaard.'));
 }catch(e){status(e.message||'Volledige back-up mislukt. Opslag niet bevestigd.',false,true)}finally{if(token)storageGuard.endOperation(token);backupExportInFlight=false}
}
async function inspectCompleteBackup(file){
 if(!window.MementoCompleteBackup||!window.MementoKnowledgeStore)throw Error('De volledige back-upmodule ontbreekt.');
 const encrypted=await window.MementoCompleteBackup.isEncrypted(file);
 const password=encrypted?await requestBackupPassword(false):'';
 if(password===null)return null;
 const plain=await window.MementoCompleteBackup.unseal(file,password);
 const parsed=await window.MementoCompleteBackup.prepareArchive(plain,window.MementoKnowledgeStore);
 const life=validate(clone(parsed.life));window.MementoKnowledgeCore?.validate(life);window.MementoKnowledgeWorkspace?.validate(life);
 return {parsed,life};
}
async function verifyCompleteBackup(file){
 const el=$('lifeVerifyStatus');if(!el)return;
 el.textContent='Bestand controleren…';
 try{
  const result=await inspectCompleteBackup(file);
  if(!result){el.textContent='Controle geannuleerd.';return;}
  const {parsed,life}=result;
  el.textContent='Back-up is leesbaar en gecontroleerd: '+life.tasks.length+' taken, '+parsed.finance.transactions.length+' transacties, '+parsed.files.length+' bijlagen. Er is niets gewijzigd.';
 }catch(e){el.textContent='Controle mislukt: '+(e.message||'Onbekende fout')+'. Er is niets gewijzigd.';}
}
async function restoreHistory(domain,at){
 let token;
 try{
  const point=storageGuard.history(domain).find(p=>p.at===at);if(!point)throw Error('Dit herstelpunt is niet meer beschikbaar.');
  const parsed=JSON.parse(point.raw);
  if(domain==='life'){
   validate(parsed);window.MementoKnowledgeCore?.validate(parsed);window.MementoKnowledgeWorkspace?.validate(parsed);
   if(!window.MementoKnowledgeWorkspace||!window.MementoKnowledgeStore)throw Error('Bijlagecontrole ontbreekt.');
  }else if(domain==='finance'){if(!window.MementoFinanceValidation)throw Error('Financiële controle ontbreekt.');window.MementoFinanceValidation.validate(parsed);}
  else throw Error('Onbekend herstelonderdeel.');
  if(!confirm((domain==='life'?'Leven':'Financiën')+' herstellen naar '+new Date(at).toLocaleString('nl-NL')+'? Nieuwere wijzigingen in dit onderdeel worden vervangen. Maak eerst een externe back-up als je ze wilt bewaren.'))return false;
  token=storageGuard.beginOperation();
  if(domain==='life'){
   const existing=new Map((await window.MementoKnowledgeStore.all()).map(r=>[r.id,r]));
   for(const [id,meta] of window.MementoKnowledgeWorkspace.fileReferences(parsed)){
    const record=existing.get(id);
    if(!record?.blob||(meta.hash&&await window.MementoKnowledgeStore.sha256(record.blob)!==meta.hash))throw Error('Een bijlage ontbreekt of is beschadigd; herstel geannuleerd.');
   }
  }
  storageGuard.assertCurrent(token);storageGuard.commit({[domain]:JSON.stringify(parsed)},{token,extra:nativeResetExtra()});
  storageGuard.close();location.reload();return true;
 }catch(e){status(e.message||'Herstelpunt niet teruggezet.',false,true);return false;}
 finally{if(token)storageGuard.endOperation(token);}
}
async function importCompleteBackup(file,{cloud=false}={}){
 if(!window.MementoCompleteBackup||!window.MementoKnowledgeStore){status('De ZIP-herstelmodule ontbreekt.',false,true);return false}
 let token,committed=false;const incoming=[];
 try{
  status('ZIP en bijlagen controleren…');
  const inspected=await inspectCompleteBackup(file);if(!inspected)return false;
  if(cloud&&!cloudCaptureAllowed())throw Error('Cloudherstel uitgesteld. Ontgrendel Memento.');
  const {parsed,life}=inspected;
  if(!confirm('Volledige Memento-back-up herstellen van '+new Date(parsed.manifest.exportedAt).toLocaleString('nl-NL')+'? Dit vervangt Leven EN Financiën. '+life.notes.length+' notities, '+life.tasks.length+' taken, '+parsed.finance.transactions.length+' transacties, '+(life.fitness?.sessions?.length||0)+' trainingssessies en '+parsed.files.length+' bijlagen worden hersteld. Bewaar eerst een back-up van de doelapp indien die gegevens bevat.'))return false;
  if(cloud&&!cloudCaptureAllowed())throw Error('Cloudherstel uitgesteld.');
  if(!storageGuard)throw Error('Veilige opslag ontbreekt. Vernieuw Memento.');
  token=storageGuard.beginOperation();
  const existing=new Map((await window.MementoKnowledgeStore.all()).map(x=>[x.id,x]));
  for(const record of parsed.files){
   const prev=existing.get(record.id);
   if(prev){if(await window.MementoKnowledgeStore.sha256(prev.blob)!==record.hash)throw Error('Bestands-ID bestaat al met andere inhoud: '+record.name+'. Import geannuleerd.');}
   else incoming.push(record);
  }
  storageGuard.assertCurrent(token);
  if(incoming.length)await window.MementoKnowledgeStore.putMany(incoming,token);
  const extra={};for(const key of ['UK_DASHBOARD_PERIOD_MODE','UK_DASHBOARD_SCOPE'])if(typeof parsed.extras?.[key]==='string')extra[key]=parsed.extras[key];
  // Old themes in imported backups migrate to SuperDark; other extras remain unchanged.
  extra.memento_card_theme_v1='superdark';
  if(['auto','ochtendmist','zonnestralen','schemermeer','bosruines','maanmeer','herfstbrug'].includes(parsed.extras?.memento_forest_choice_v1))extra.memento_forest_choice_v1=parsed.extras.memento_forest_choice_v1;
  if(cloud&&!cloudCaptureAllowed())throw Error('Cloudherstel uitgesteld. Er zijn geen gegevens vervangen.');
  storageGuard.commit({life:JSON.stringify(life),finance:JSON.stringify(parsed.finance)},{token,extra:nativeResetExtra(extra)});
  committed=true;state=life;blocked=false;undo=null;
  window.MementoFinanceTrashBridge?.acceptCommitted(token);
  status('Back-up hersteld. Memento wordt opnieuw geladen.');storageGuard.close();location.reload();return true;
 }catch(e){
  // Only newly imported blobs may be removed. Never remove existing/shared files or
  // files after a metadata commit. A lost lock leaves harmless orphans, not missing data.
  if(token&&!committed)for(const record of incoming)try{storageGuard.assertCurrent(token);await window.MementoKnowledgeStore.remove(record.id,token)}catch{}
  status(e.message||'Herstellen mislukt. Bewaar je back-up; de wijziging is niet als geslaagd gemeld.',false,true);return false;
 }finally{if(token)storageGuard.endOperation(token)}
}
async function importBackup(file,includeFinance){
 let data,token;
 try{
  data=JSON.parse(await file.text());if(data.format!=='compass-life-backup'||data.version!==1)throw Error('Kies een back-up van deze Leven-versie.');
  if(data.lifeState&&data.lifeState.fitness===undefined&&state.fitness)data.lifeState.fitness=clone(state.fitness);
  validate(data.lifeState);window.MementoKnowledgeCore?.validate(clone(data.lifeState));window.MementoKnowledgeWorkspace?.validate(clone(data.lifeState));
  if(includeFinance){if(!window.MementoFinanceValidation)throw Error('Financiële controle ontbreekt. Vernieuw Memento.');window.MementoFinanceValidation.validate(data.financeState);}
  if(!confirm('De huidige Leven-gegevens vervangen door '+data.lifeState.tasks.length+' taken uit deze back-up?'+(includeFinance?' Ook de financiële gegevens worden vervangen.':' Je financiële gegevens blijven behouden.')))return false;
  if(!storageGuard)throw Error('Veilige opslag ontbreekt. Vernieuw Memento.');token=storageGuard.beginOperation();
  const changes={life:JSON.stringify(data.lifeState)};if(includeFinance)changes.finance=JSON.stringify(data.financeState);
  storageGuard.commit(changes,{token,extra:nativeResetExtra()});state=clone(data.lifeState);blocked=false;undo=null;savedStatus();render();status('Back-up hersteld.');
  if(includeFinance){window.MementoFinanceTrashBridge?.acceptCommitted(token);storageGuard.close();location.reload()}
  return true;
 }catch(e){status(e.message||'Herstellen mislukt. Bewaar je back-up en je invoer.',false,true);return false}
 finally{if(token)storageGuard.endOperation(token)}
}
function restorePreviousLife(){
 try{
  const old=localStorage.getItem(RECOVERY);if(!old)throw Error('Er is nog geen vorige versie beschikbaar.');
  const parsed=validate(JSON.parse(old));window.MementoKnowledgeCore?.validate(clone(parsed));window.MementoKnowledgeWorkspace?.validate(clone(parsed));if(!confirm('De vorige opgeslagen Leven-versie terugzetten? Je financiën blijven behouden.'))return false;
  if(!storageGuard)throw Error('Veilige opslag ontbreekt. Vernieuw Memento.');
  storageGuard.commit({life:JSON.stringify(parsed)},{extra:nativeResetExtra()});state=parsed;blocked=false;undo=null;savedStatus();render();status('Vorige Leven-versie teruggezet.');return true;
 }catch(e){status(e.message,false,true);return false}
}
function exportICS(){const clean=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');const items=state.tasks.filter(t=>!t.deletedAt&&!t.archived&&!t.done&&t.date),stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Compass//Leven//NL','CALSCALE:GREGORIAN'];items.forEach(t=>{const end=parseDate(t.date);end.setDate(end.getDate()+1);lines.push('BEGIN:VEVENT','UID:'+clean(t.id)+'-'+t.date+'@compass.local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+t.date.replace(/-/g,''),'DTEND;VALUE=DATE:'+formatISO(end).replace(/-/g,''),'SUMMARY:'+clean(t.title),'DESCRIPTION:'+clean(t.notes),'END:VEVENT')});lines.push('END:VCALENDAR');const encoder=new TextEncoder(),fold=line=>{let out='',len=0;for(const c of line){const n=encoder.encode(c).length;if(len+n>73){out+='\r\n ';len=1}out+=c;len+=n}return out};download('compass-taken-'+today()+'.ics',lines.map(fold).join('\r\n')+'\r\n','text/calendar;charset=utf-8');status('Agenda-bestand gedownload. Dit is een eenmalige export.')}
document.querySelectorAll('#compassAreaBar [data-compass-area]').forEach(b=>b.addEventListener('click',()=>setArea(b.dataset.compassArea)));
root.addEventListener('click',e=>{
 const summary=e.target.closest('.memento-task-category>summary');
 const section=summary?.parentElement;
 if(section?.matches?.('.memento-task-category')){const id=section.dataset.taskGroup;if(section.open){expandedTaskCategories.delete(id);if(section.querySelector('.dl-task-focus')){dayDetailId='';section.querySelector('.dl-task-focus')?.remove();section.querySelector('.tk-extra')?.remove();section.querySelector('[data-life-detail][aria-expanded=true]')?.setAttribute('aria-expanded','false');}}else expandedTaskCategories.add(id);}
 const card=e.target.closest('[data-dr-card]');
 const b=e.target.closest('button')||card?.querySelector('[data-dr-open]');if(!b)return;const d=b.dataset;
 if(d.tk!==undefined){taskToolAction(b);return}
 if(d.d4Search!==undefined){daySearchOpen=!daySearchOpen;$('d4SearchPanel').hidden=!daySearchOpen;b.setAttribute('aria-expanded',String(daySearchOpen));if(daySearchOpen)$('mgsInput')?.focus();return;}
 if(d.d4Sort!==undefined){daySortOpen=!daySortOpen;b.setAttribute('aria-pressed',String(daySortOpen));activateLifeSortables();if(!daySortOpen)root.querySelectorAll('.life-day-column .memento-sort-handle').forEach(x=>x.remove());syncDayHeight();return;}
 if(d.d4PlanTime){planTask(d.d4PlanTime);return;}
 if(d.drOpen){checklistOpenId=d.drOpen;checklistTrash=false;renderChecklists();window.scrollTo(0,0);return}
 if(d.drBack!==undefined){checklistOpenId='';renderChecklists();return}
 if(d.drComplete){completeChecklist(d.drComplete);return}
 if(d.drReset){resetChecklist(d.drReset);return}
 if(d.drNew!==undefined){editChecklist();return}
 if(d.drEdit){editChecklist(d.drEdit);return}
 if(d.drTrash!==undefined){checklistTrash=!checklistTrash;checklistOpenId='';renderChecklists();return}
 if(d.drDuplicate){const c=state.checklists.find(x=>x.id===d.drDuplicate);if(c)mutate(()=>{state.checklists.push({...clone(c),id:uid(),title:c.title+' (kopie)',days:{},runHistory:[],deletedAt:'',steps:c.steps.map(s=>({...s,id:uid()}))})},'Checklist gekopieerd.');return}
 if(d.drDelete){const c=state.checklists.find(x=>x.id===d.drDelete);if(c&&confirm('Checklist naar de prullenbak verplaatsen?'))mutate(()=>{c.deletedAt=new Date().toISOString();checklistOpenId=''},'Checklist naar de prullenbak verplaatst.',true);return}
 if(d.drRestore){const c=state.checklists.find(x=>x.id===d.drRestore);if(c)mutate(()=>{c.deletedAt=''},'Checklist hersteld.',true);return}
 if(d.drPurge){const c=state.checklists.find(x=>x.id===d.drPurge);if(c&&confirm('Checklist en alle afvinkgeschiedenis definitief verwijderen?'))mutate(()=>{state.checklists=state.checklists.filter(x=>x.id!==c.id)},'Checklist definitief verwijderd.');return}
 if(d.drPlan){planTask(d.drPlan);return}
 
 if(d.shoppingImport!==undefined){openRecipeImport();return}
  if(d.followupStart&&d.followupId){startFollowup(d.followupStart,d.followupId);return;}
  if(d.followupOpen&&d.followupId){followupOpen(d.followupOpen,d.followupId);return;}
 if(d.lifeDaySlide!==undefined){showDaySlide(Number(d.lifeDaySlide));return}
 
 
 
 if(d.mementoDeleteDayEvent){const r=resolveAppointment(d.mementoDeleteDayEvent);if(r?.key)editAppointment(d.mementoDeleteDayEvent);else deleteAppointment(d.mementoDeleteDayEvent);return}
 if(d.lifeSourceNote){if(setView('notes'))window.MementoKnowledge?.showNote?.(d.lifeSourceNote);return}
 if(d.shoppingSection){groceryMode='compact';tripStore='';groceryCategoryChoice='';groceryList=d.shoppingSection==='purchases'?'purchases':'groceries';groceryTab=d.shoppingSection==='stock'?'stock':d.shoppingSection==='saved'?'saved':'list';groceryDraft='';groceryBoughtOpen=false;grocerySortOpen=false;render();return}
 if(d.stockDelta!==undefined){stepStock(d.stockProduct,d.stockId,Number(d.stockDelta));return}
 if(d.stockNew!==undefined){editStock('','',groceryDraft.trim());return}
 if(d.stockToList){addShoppingItem(d.stockToList);return}
 if(d.stockAdd){editStock(d.stockAdd);return}
 if(d.stockFromPurchase){const g=state.groceries.find(x=>x.id===d.stockFromPurchase&&x.list==='purchases'&&!x.deletedAt);if(g)editStock('','',g.title);return}
 if(d.stockEdit){editStock(d.stockEdit,d.stockId);return}
 if(d.stockUse){useStock(d.stockUse,d.stockId);return}
 if(d.stockDelete){deleteStock(d.stockDelete,d.stockId);return}
 if(d.stockFilter){stockFilter=d.stockFilter;renderStock();root.querySelectorAll('[data-stock-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stockFilter===stockFilter)));return}
 if(d.shoppingMode){d.shoppingMode==='shop'?enterShoppingMode():exitShoppingMode();return}
 if(d.tripStore!==undefined){tripStore=d.tripStore;renderShop();return}
 if(d.tripFinish!==undefined){openTripFinish();return}
 if(d.shoppingSort){grocerySortOpen=!grocerySortOpen;render();return}
 if(d.shoppingList){groceryList=d.shoppingList==='purchases'?'purchases':'groceries';groceryTab='list';groceryDraft='';groceryBoughtOpen=false;grocerySortOpen=false;render();return}
 if(d.shoppingBulk!==undefined){openShoppingBulk();return}
 if(d.shoppingAdd){addShoppingItem(d.shoppingAdd);return}
 if(d.shoppingFavorite){changeShoppingItem(d.shoppingFavorite,'favorite');return}
 if(d.shoppingMove){changeShoppingItem(d.shoppingMove,'move');return}
 if(d.shoppingResearch){openShoppingResearch(d.shoppingResearch);return}
 if(d.shoppingGroup){groceryGrouped=!groceryGrouped;render();return}
 if(d.shoppingNew){editGrocery();return}
 if(d.gcalDay&&$('mementoDutyDetail'))$('mementoDutyDetail').textContent=dutyDetail(d.gcalDay);
 if(d.lifeJournal!==undefined){if(!window.MementoKnowledgeBridge.openJournalInQuality(window.MementoKnowledgeCore?.journalDate?.()||today()))return;requestAnimationFrame(()=>document.getElementById('kc-body')?.focus({preventScroll:true}));return}
 if(d.mementoCompleteEvent){toggleAppointmentCompletion(d.mementoEventSource,d.mementoCompleteEvent);return}
 if(d.mementoNewEvent!==undefined){const chosen=document.querySelector('#lifeApp[data-life-view="agenda"] .memento-cal-day.selected')?.dataset.gcalDay;editAppointment(null,d.mementoNewEvent||chosen||today());return}
 if(d.mementoEditEvent){editAppointment(d.mementoEditEvent);return}
 if(d.mementoConvert&&d.mementoNoteId){convertNote(d.mementoNoteId,d.mementoConvert);return}
 if(d.mementoGcalConnect){window.MementoGoogleCalendar?.connect?.();return}
 if(d.mementoDayShift!==undefined){
  const selected=root.querySelector('.memento-cal-day.selected')?.dataset.gcalDay||today();const date=parseDate(selected);date.setDate(date.getDate()+Number(d.mementoDayShift));const iso=formatISO(date),now=new Date();
  const offset=(date.getFullYear()-now.getFullYear())*12+date.getMonth()-now.getMonth();
  if(offset!==mementoAgendaOffset){mementoAgendaOffset=offset;renderAgenda()}
  root.querySelector('[data-gcal-day="'+iso+'"]')?.click();return;
 }
 if(d.mementoAgendaShift!==undefined){if(d.mementoAgendaShift==='0'){mementoAgendaOffset=0;window.MementoGoogleCalendar?.selectToday?.()}else mementoAgendaOffset+=Number(d.mementoAgendaShift);renderAgenda();return}
 if(d.lifeEditTask){editTask(d.lifeEditTask);return}if(d.lifeDuplicate){duplicateTask(d.lifeDuplicate);return}if(d.lifeTaskDelete){removeTask(d.lifeTaskDelete);return}if(d.lifeTaskRestore){restoreTask(d.lifeTaskRestore);return}
 if(d.lifeGroceryDelete){const item=state.groceries.find(g=>g.id===d.lifeGroceryDelete);if(oneOff(item)){mutate(()=>{state.groceries=state.groceries.filter(g=>g.id!==item.id)},'Receptingrediënt verwijderd.',true);return}}
 if(d.kompasAction){handleKompas(d.kompasAction,d.kompasId||'');return}
 if(d.lifeWishTab){wishTab=d.lifeWishTab;kompasOpenId='';search='';wishFilter='all';render();return}if(d.lifeWishDelete||d.lifeWishRestore||d.lifeGroceryDelete||d.lifeGroceryRestore){const wish=Boolean(d.lifeWishDelete||d.lifeWishRestore),id=d.lifeWishDelete||d.lifeWishRestore||d.lifeGroceryDelete||d.lifeGroceryRestore,item=(wish?state.wishes:state.groceries).find(x=>x.id===id);if(item)mutate(()=>{item.deletedAt=(d.lifeWishDelete||d.lifeGroceryDelete)?new Date().toISOString():''},(d.lifeWishDelete||d.lifeGroceryDelete)?'Naar prullenbak verplaatst.':'Teruggezet.',true);return}if(d.mementoNoteAi){openMementoNoteAI(d.mementoNoteAi);return}
 if(d.mementoNoteToggle){noteOpenId=noteOpenId===d.mementoNoteToggle?'':d.mementoNoteToggle;noteCards();return}
 if(d.mementoNotePin){const n=state.notes.find(x=>x.id===d.mementoNotePin&&!x.deletedAt);if(n){noteOpenId=n.id;mutate(()=>{n.pinned=!n.pinned;n.updatedAt=new Date().toISOString()},n.pinned?'Notitie losgemaakt.':'Notitie vastgezet.',true)}return}
 if(d.lifeNoteTab){noteTab=d.lifeNoteTab;noteOpenId='';noteCategoryFilter='all';render();return}if(d.lifeTemplateTab){templateTab=d.lifeTemplateTab;render();return}
 if(d.lifeNoteDelete){removeNote(d.lifeNoteDelete);return}if(d.lifeNoteRestore){const n=state.notes.find(x=>x.id===d.lifeNoteRestore);mutate(()=>{n.deletedAt=''},'Notitie teruggezet.',true);return}
 if(d.lifeTemplateUse){const t=state.templates.find(x=>x.id===d.lifeTemplateUse);if(t){const exists=state.tasks.some(x=>!x.deletedAt&&!x.archived&&!x.done&&(x.templateId===t.id||x.title.toLowerCase()===t.title.toLowerCase()));if(exists&&!confirm('Er staat al een actieve taak met deze naam. Toch een nieuwe taak inplannen?'))return;editTask(null,clone(t))}return}
 if(d.lifeTemplateEdit){editTask(d.lifeTemplateEdit,null,true);return}
 if(d.lifeTemplateDelete||d.lifeTemplateRestore){const t=state.templates.find(x=>x.id===(d.lifeTemplateDelete||d.lifeTemplateRestore));mutate(()=>{t.deletedAt=d.lifeTemplateDelete?new Date().toISOString():''},d.lifeTemplateDelete?'Sjabloon naar de prullenbak verplaatst.':'Sjabloon teruggezet.',true);return}
 if(d.lifeView){setView(d.lifeView);return}if(d.d7TaskNote){const t=state.tasks.find(x=>x.id===d.d7TaskNote&&!x.deletedAt);if(!t)return;const linked=state.notes.find(n=>n.id===t.sourceNoteId&&!n.deletedAt);const body=String(t.notes||linked?.body||'').trim();modal={mode:'day-note',id:t.id};showDialog('Notitie',t.title,'<div class="d7-note-preview">'+(body?'<p>'+esc(body)+'</p>':'<p>Geen notitietekst.</p>')+(linked?'<button type="button" class="life-btn" data-life-source-note="'+esc(linked.id)+'">Open gekoppelde notitie</button>':'')+'</div>','<button type="button" class="life-btn" data-life-close>Sluiten</button>');return;}
 if(d.lifeDetail){
  taskNow.editingPlace='';
  if(view!=='today'&&!(view==='tasks'&&taskTab==='open')){detail(d.lifeDetail);return;}
  dayDetailId=dayDetailId===d.lifeDetail?'':d.lifeDetail;
  render();
  const title=root.querySelector('[data-life-detail="'+CSS.escape(d.lifeDetail)+'"]');
  title?.focus({preventScroll:true});
  window.MementoFeedback?.reveal?.(dayDetailId?title?.closest('.life-task')?.querySelector('.dl-task-focus'):title);
  return;
 }
 if(d.dlOpenTimer){
  editTask(d.dlOpenTimer);
  const timer=dialog.querySelector('.memento-task-timer');
  if(timer){timer.open=true;timer.querySelector('summary').focus();timer.scrollIntoView({block:'nearest'});}return;
 }
 if(d.lifeComplete){completeTask(d.lifeComplete);return}
 if(d.lifeFocus){const t=state.tasks.find(x=>x.id===d.lifeFocus);mutate(()=>{t.focusDate=t.focusDate===today()?'':today()},'Dagselectie bijgewerkt.');return}
 if(d.lifeStar){const t=state.tasks.find(x=>x.id===d.lifeStar);mutate(()=>{t.priority=!t.priority});return}
 if(d.lifeRestore){const t=state.tasks.find(x=>x.id===d.lifeRestore);mutate(()=>{t.archived=false},'Taak teruggezet.',true);return}
 if(d.mgClearTask){const k=d.mgClearTask;if(k==='search')search='';if(k==='taskScope')taskScope='all';if(k==='categoryFilter')categoryFilter='all';if(k==='roomFilter')roomFilter='all';if(k==='repeatFilter')repeatFilter='all';render();return;}
 if(d.mgSaveTaskFilter!==undefined){modal={mode:'task-filter'};showDialog('Selectie bewaren','','<form id="mgSavedTaskFilterForm"><label>Naam<input id="mgTaskFilterName" maxlength="80" required></label></form>','<button class="life-btn" type="button" data-life-close>Annuleren</button><button class="life-btn life-btn-primary" type="submit" form="mgSavedTaskFilterForm">Bewaren</button>');return;}
 if(d.mgLoadTaskFilter){const f=state.uiPreferences?.taskFilters?.find(x=>x.id===d.mgLoadTaskFilter);if(f){restoreTaskFilter(f.filters);taskView(({done:'Afgerond',saved:'Bewaard',archived:'Archief',trash:'Prullenbak'})[taskTab]||'Lijsten');render();}return;}
 if(d.mgRemoveTaskFilter){mutate(()=>{state.uiPreferences.taskFilters=state.uiPreferences.taskFilters.filter(f=>f.id!==d.mgRemoveTaskFilter);},'Bewaarde selectie verwijderd.',true);return;}
 if(d.lifeGroceryTab){groceryMode='compact';tripStore='';groceryTab=d.lifeGroceryTab;groceryDraft='';groceryCategoryChoice='';grocerySortOpen=false;render();return}
 if(d.lifeNeeded){changeShoppingItem(d.lifeNeeded,'needed');return}
 if(d.lifeGroceryEdit){editGrocery(d.lifeGroceryEdit);return}if(d.lifeWishEdit){editWish(d.lifeWishEdit);return}if(d.lifeNoteEdit){editNote(d.lifeNoteEdit);return}
 if(d.lifeResearch){const w=state.wishes.find(x=>x.id===d.lifeResearch&&!x.deletedAt);if(w)window.MementoResearch?.openForWish?.(w.id,{product:w.title,budget:w.budget||'',preferences:w.notes||''});return}
 if(d.lifeAction==='dismiss-notice'){clearTimeout(messageTimer);$('lifeMessage').textContent='';return}
 if(d.lifeAction==='undo'&&undo){const current=clone(state);state=undo;undo=null;if(save(undefined,nativeResetExtra())){render();status('Laatste wijziging hersteld.')}else state=current;return}
 if(b.id==='lifeAdd'){if(view==='groceries')editGrocery();else if(view==='wishes')editWish();else if(view==='notes')window.MementoKnowledge?.newNote?.()||editNote();else editTask();return}
 if(b.id==='lifeClearBought'){clearShoppingBought();return}
 if(b.id==='lifeStorageStatus'){const store=window.MementoKnowledgeStore;if(!store){status('Bestandsopslag niet beschikbaar.',false,true);return}store.storageInfo().then(info=>{if(!info)throw Error('Browser toont geen opslaginformatie.');const mb=n=>(n/1048576).toLocaleString('nl-NL',{maximumFractionDigits:1});status('Opslag: '+mb(info.used)+' MB van circa '+mb(info.quota)+' MB; '+(info.persisted?'blijvende opslag actief.':'blijvende opslag niet bevestigd.'));}).catch(e=>status(e.message||'Opslaginformatie niet beschikbaar.',false,true));return}
 if(b.id==='lifeRequestPersistentStorage'){const store=window.MementoKnowledgeStore;if(!store){status('Bestandsopslag niet beschikbaar.',false,true);return}store.requestPersistence().then(ok=>status(ok?'Blijvende apparaatopslag toegestaan. Maak daarnaast regelmatig een ZIP-back-up.':'Browser heeft blijvende opslag niet toegestaan. Maak regelmatig een ZIP-back-up.',false,!ok)).catch(e=>status(e.message||'Opslagaanvraag mislukt.',false,true));return}
 if(b.id==='lifeOpenPurgeTrash'){openPermanentTrashDialog();return}if(b.id==='lifeExportBackup'){exportBackup();return}if(b.id==='lifeExportEncryptedBackup'){exportBackup(true);return}if(b.id==='lifeExportLegacyBackup'){exportLegacyBackup();return}if(b.id==='lifeExportIcs'){exportICS();return}
 if(b.id==='lifeRestorePrevious'){restorePreviousLife();return}
 if(d.lifeRecoveryDomain&&d.lifeRecoveryAt){restoreHistory(d.lifeRecoveryDomain,d.lifeRecoveryAt);return}
});
root.addEventListener('scroll',e=>{if(e.target.id!=='lifeDayTrack')return;const track=e.target;const index=Math.max(0,Math.min(2,Math.round(track.scrollLeft/Math.max(1,track.clientWidth))));if(daySlide!==index){closeLifePopovers();daySlide=index;syncDayCarousel()}},true);
root.addEventListener('keydown',e=>{if(e.target.id==='lifeDayTrack'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();showDaySlide(daySlide+(e.key==='ArrowRight'?1:-1))}});
root.addEventListener('input',e=>{if(e.target.id==='lifeStockSearch'){groceryDraft=e.target.value;renderStock();return}if(e.target.id==='lifeShoppingInput'){groceryDraft=e.target.value;groceryCategoryChoice='';renderGroceries();return}if(e.target.id!=='lifeSearch')return;search=e.target.value;if(view==='tasks')renderTasks();else if(view==='groceries')renderGroceries();else if(view==='wishes')wishCards();else if(view==='notes')noteCards();});
root.addEventListener('change',e=>{
 if(e.target.dataset.drCheck){window.MementoDayRhythm.toggle(e.target.dataset.drCheck,e.target.dataset.drStep);return}
 if(e.target.dataset.dlTaskDeadline){
  const field=e.target,task=state.tasks.find(t=>t.id===field.dataset.dlTaskDeadline&&!t.deletedAt);
  if(!task||!validDate(field.value))return;
  if(mutate(()=>{task.date=field.value},'Plandatum bijgewerkt.',true))root.querySelector('[data-dl-task-deadline]')?.focus({preventScroll:true});
  else field.value=task.date||'';
  return;
 }
 if(e.target.dataset.dlCheckStep!==undefined){
  const input=e.target,task=state.tasks.find(t=>t.id===input.dataset.taskId&&!t.deletedAt);
  const index=Number(input.dataset.dlCheckStep),step=task?.steps?.[index];
  if(!step)return;
  if(mutate(()=>{step.done=input.checked},'Checklist bijgewerkt.'))root.querySelector('[data-dl-check-step="'+index+'"]')?.focus({preventScroll:true});
  else input.checked=!input.checked;
  return;
 }
 const el=e.target;if(el.id==='shoppingCategoryChoice'){groceryCategoryChoice=el.value;$('shoppingCustomCategory').hidden=el.value!=='__new__';return}if(el.dataset.lifeNoteCheck){const n=state.notes.find(x=>x.id===el.dataset.lifeNoteCheck);if(n)mutate(()=>{n.checkedLines=(n.checkedLines||[]).filter(i=>i!==Number(el.dataset.line));if(el.checked)n.checkedLines.push(Number(el.dataset.line))});return}if(el.id==='lifeNoteCategoryFilter'){noteCategoryFilter=el.value;noteOpenId='';noteCards();return}if(el.id==='lifeKompasSort'){kompasSort=el.value;wishCards();return}if(el.id==='lifeWishFilter'){wishFilter=el.value;wishCards();return}if(el.id==='lifeTaskSort'){taskSort=el.value;renderTasks();return}if(el.id==='lifeMobileView'){if(!setView(el.value))el.value=view;return}if(el.id==='lifeTaskScopeFilter'){taskScope=el.value;renderTasks();return}if(el.id==='lifeRoomFilter'){roomFilter=el.value;renderTasks();return}if(el.id==='lifeRepeatFilter'){repeatFilter=el.value;renderTasks();return}if(el.id==='lifeCategoryFilter'){categoryFilter=el.value;renderTasks();return}
 if(el.dataset.lifeBought){changeShoppingItem(el.dataset.lifeBought,'bought',el.checked);return}
 if(el.id==='lifeVerifyFile'&&el.files[0]){const file=el.files[0];el.value='';verifyCompleteBackup(file);return}
 if(el.id==='lifeImportFile'&&el.files[0]){const file=el.files[0],include=$('lifeRestoreFinance').checked;el.value='';if(/\.(zip|memento)$/i.test(file.name))importCompleteBackup(file);else importBackup(file,include)}
});
root.addEventListener('submit',e=>{
 if(e.target.matches('[data-task-place]')){
  e.preventDefault();
  const t=state.tasks.find(t=>t.id===e.target.dataset.taskPlace&&!t.deletedAt);
  const place=e.target.elements.place.value.trim();
  if(!t||place.length>60)return;
  taskNow.editingPlace='';
  if(!mutate(()=>{t.place=place},'Plek bijgewerkt.',true))taskNow.editingPlace=t.id;
  return;
 }
 if(e.target.id==='lifeFastTaskForm'){e.preventDefault();submitFastTask();return}if(e.target.id==='lifeShoppingForm'){e.preventDefault();if(groceryTab==='stock')editStock('','',groceryDraft.trim());else addShoppingItem();return}if(e.target.dataset.dlAddFocusStep){e.preventDefault();addDaglijnFocusStep(e.target)}});
dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-life-close]')){closeDialog();return}const b=e.target.closest('button');if(!b)return;if(modal?.mode==='stock-last'&&['consume','list'].includes(b.dataset.stockLast)){finishLastStock(b.dataset.stockLast==='list');return}if(b.dataset.kompasAction){handleKompas(b.dataset.kompasAction,b.dataset.kompasId||'');return}if(b.dataset.kompasWish){window.MementoLife.openWish(b.dataset.kompasWish);return}
 if(b.hasAttribute('data-dl-clear')){const host=b.closest('[data-dl-duration]');if(host)changeDaglijnDuration(host,'');return;}
 if(modal?.mode==='checklist'&&(b.dataset.drStepAdd!==undefined||b.dataset.drStepMove||b.dataset.drStepRemove)){
  syncChecklistEditorSteps();
  if(b.dataset.drStepAdd!==undefined)modal.checklistSteps.push({id:uid(),text:''});
  else if(b.dataset.drStepRemove)modal.checklistSteps=modal.checklistSteps.filter(s=>s.id!==b.dataset.drStepRemove);
  else {const i=modal.checklistSteps.findIndex(s=>s.id===b.dataset.drStepMove),j=i+Number(b.dataset.direction);if(i>=0&&j>=0&&j<modal.checklistSteps.length)[modal.checklistSteps[i],modal.checklistSteps[j]]=[modal.checklistSteps[j],modal.checklistSteps[i]];}
  renderChecklistEditorSteps();
  if(b.dataset.drStepAdd!==undefined){const list=$('drStepEditor').querySelectorAll('[data-dr-step-text]');list[list.length-1]?.focus();}
  return;
 }
 if(b.dataset.d4Slot){
  const field=$('drPlanTime');field.value=b.dataset.d4Slot;field.dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 if(b.dataset.drUnplan){const t=state.tasks.find(x=>x.id===b.dataset.drUnplan);if(t&&mutate(()=>{delete t.daySlot},'Taak weer zonder tijd.',true))closeDialog();return}
 if(b.hasAttribute('data-recipe-import-back')&&recipeImportDraft){recipeImportDraft.stage='input';renderRecipeImport();return}
 if(b.dataset.followupStart&&b.dataset.followupId){startFollowup(b.dataset.followupStart,b.dataset.followupId);return;}
  if(b.dataset.followupOpen&&b.dataset.followupId){closeDialog();followupOpen(b.dataset.followupOpen,b.dataset.followupId);return;}
  if(b.dataset.taskTimer){taskTimerAction(b.dataset.taskTimer);return;}
 if(modal?.steps&&(b.hasAttribute('data-task-step-add')||b.dataset.taskStepMove!==undefined||b.dataset.taskStepRemove!==undefined)){
  const steps=modal.steps;
  if(b.hasAttribute('data-task-step-add')){
   steps.push({text:'',done:false});paintTaskSteps();
   dialog.querySelector('[data-task-step-text="'+(steps.length-1)+'"]').focus();return;
  }
  if(b.dataset.taskStepRemove!==undefined){
   const index=Number(b.dataset.taskStepRemove);
   steps.splice(index,1);paintTaskSteps();
   (dialog.querySelector('[data-task-step-text="'+Math.min(index,steps.length-1)+'"]')||dialog.querySelector('[data-task-step-add]')).focus();return;
  }
  const index=Number(b.dataset.taskStepMove),next=index+Number(b.dataset.direction);
  if(next>=0&&next<steps.length){
   [steps[index],steps[next]]=[steps[next],steps[index]];paintTaskSteps();
   const menu=dialog.querySelector('[data-order-id="'+next+'"] .dl-step-menu');menu.open=true;menu.querySelector('summary').focus();
  }
  return;
 }
 if(b.dataset.dlSegment!==undefined){
  const tree=b.closest('[data-dl-segments]'),field=$(tree.dataset.dlSegments);
  field.value=b.dataset.dlSegment;
  field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));return;
 }
 if(b.hasAttribute('data-dl-add-reminder')||b.hasAttribute('data-dl-remove-reminder')||b.dataset.dlReminderPreset!==undefined){
  const rows=$('mementoEventReminderRows'),add=dialog.querySelector('[data-dl-add-reminder]');
  if(b.dataset.dlReminderPreset!==undefined){
   const preset=Number(b.dataset.dlReminderPreset);
   const existing=[...rows.querySelectorAll('input')].find(input=>input.valueAsNumber===preset);
   if(existing)existing.closest('.dl-reminder').remove();else if(rows.children.length<8)rows.insertAdjacentHTML('beforeend',daglijnReminderRow(preset));
  }else if(b===add&&rows.children.length<8){rows.insertAdjacentHTML('beforeend',daglijnReminderRow(''));rows.lastElementChild.querySelector('input').focus();}
  else if(b!==add){b.closest('.dl-reminder').remove();add.disabled=false;add.focus();}
  paintDaglijnReminderSummary();paintDaglijnRecurrenceSummary();return;
 }
 if(b.dataset.mementoExpandNotes){const id=b.dataset.mementoExpandNotes,expanded=$(id+'Field').classList.toggle('memento-appt-note-expanded');b.setAttribute('aria-expanded',String(expanded));b.setAttribute('aria-label',expanded?'Notitie verkleinen':'Notitie vergroten');$(id).focus();return;}
 if(b.hasAttribute('data-dl-cancel-delete')){const disclosure=b.closest('.dl-manage-delete');disclosure.open=false;disclosure.querySelector('summary').focus();return;}
 if(b.dataset.mementoDeleteEvent){deleteAppointment(b.dataset.mementoDeleteEvent,$('mementoEventScope')?.value||'series',b.hasAttribute('data-dl-confirmed-delete'));return;
 }if(b.dataset.lifeSourceNote){if(setView("notes"))window.MementoKnowledge?.showNote?.(b.dataset.lifeSourceNote);return}if(b.dataset.lifeDetailComplete){if(completeTask(b.dataset.lifeDetailComplete))detail(b.dataset.lifeDetailComplete);return}if(b.dataset.lifeDuplicate){if(duplicateTask(b.dataset.lifeDuplicate))closeDialog();return}if(b.dataset.lifeTaskDelete){if(removeTask(b.dataset.lifeTaskDelete))closeDialog();return}if(b.dataset.lifeTaskRestore){if(restoreTask(b.dataset.lifeTaskRestore))closeDialog();return}if(b.dataset.lifeNoteDelete){if(removeNote(b.dataset.lifeNoteDelete))closeDialog();return}if(b.dataset.lifeSaveTemplate){const t=state.tasks.find(x=>x.id===b.dataset.lifeSaveTemplate);if(mutate(()=>storeTemplate(t),'Taak bewaard in je bibliotheek.'))b.textContent='✓ Bewaard in bibliotheek';return}if(b.dataset.lifeEdit){editTask(b.dataset.lifeEdit);return}if(b.dataset.lifeArchive){const t=state.tasks.find(x=>x.id===b.dataset.lifeArchive);if(t?.timing?.session){status('Bevestig of verwerp eerst de tijdmeting.',false,true);return}if(mutate(()=>{t.archived=!t.archived},t.archived?'Taak teruggezet.':'Taak naar het archief verplaatst.',true))closeDialog()}});
dialog.addEventListener('input',e=>{const el=e.target;
 const textSummary=el.closest('[data-dl-text-summary]');
 if(textSummary?.dataset.dlTextSummary===el.id)textSummary.querySelector('summary small').textContent=el.value.trim()||({lifeTaskNotes:'Geen notitie',mementoEventLocation:'Locatie toevoegen',mementoEventNotes:'Notitie toevoegen'}[el.id]||'');
 const apptError=el.closest('#mementoAppointmentForm')?.querySelector('#mementoAppointmentError');if(apptError&&!apptError.hidden){apptError.hidden=true;apptError.textContent='';}
 if(el.dataset.dlFormat!==undefined){
  el.closest('.dl-field-control').querySelector('output').textContent=daglijnFieldValue(el.dataset.dlPicker,el.value,el.dataset.dlFormat);
  if(el.id==='mementoEventTime'||el.id==='mementoEventEnd')daglijnAppointmentDuration();
  if(el.id==='drPlanTime')dialog.querySelectorAll('[data-d4-slot]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.d4Slot===el.value)));
 }
 if(el.dataset.dlPicker==='choice')el.closest('.dl-choice-row').querySelector('output').innerHTML=esc(el.selectedOptions[0]?.textContent)+' <span>›</span>';
 const segments=el.closest('[data-dl-segments]');
 if(segments&&el.tagName==='SELECT'){
  segments.querySelectorAll('[data-dl-segment]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dlSegment===el.value)));
  if(el.id==='mementoEventReminderMode')$('mementoEventReminders').hidden=$('mementoEventReminders').disabled=el.value!=='custom';
  paintDaglijnRecurrenceSummary();
 }
 if(el.hasAttribute('data-dl-reminder')){paintDaglijnReminderSummary();paintDaglijnRecurrenceSummary();}
 if(el.matches('[data-dl-range]')){const host=el.closest('[data-dl-duration]');if(host)changeDaglijnDuration(host,el.value);return;}if(el.closest('[data-dl-duration]'))syncDaglijnDuration(el);if(el.dataset.taskStepText!==undefined&&modal?.steps)modal.steps[Number(el.dataset.taskStepText)].text=el.value;if(el.id==='lifeTaskEstimate'&&modal){modal.estimateSource='manual';$('lifeEstimateSource').textContent=el.value===''?'Onbekend':'Zelf ingesteld';}if(el.id==='drPlanMinutes')refreshDayPlanSuggestions();});
dialog.addEventListener('change',e=>{if(modal?.mode==='day-plan'&&['drPlanDate','drPlanMinutes'].includes(e.target.id)){refreshDayPlanSuggestions();return;}if(e.target.id==='mementoEventScope'){editAppointment(modal.id,today(),'','',e.target.value);return}if(e.target.dataset.taskStepCheck!==undefined&&modal?.steps){modal.steps[Number(e.target.dataset.taskStepCheck)].done=e.target.checked;return}if(e.target.id==='mementoEventAllDay'){daglijnAppointmentDuration();return;}if(e.target.id==='lifeProductCategory'){$('lifeProductCustomCategory').hidden=e.target.value!=='__new__';if(e.target.value==='__new__')$('lifeProductCustomCategory').focus();return}if(e.target.id==='lifeProductList'){$('lifeProductBudgetField').hidden=e.target.value!=='purchases';$('lifeProductBudget').disabled=e.target.value!=='purchases';return}if(e.target.id==='followupTarget'||e.target.id==='followupTime'){updateFollowupPresentation();return;}
 if(e.target.id==='lifeTaskRepeat'){const custom=e.target.value==='custom';$('lifeRepeatDaysField').hidden=!custom;$('lifeTaskRepeatDays').required=custom;return}if(e.target.dataset.lifeStep!==undefined){const t=state.tasks.find(x=>x.id===e.target.dataset.lifeTaskId),checked=e.target.checked;mutate(()=>{t.steps[Number(e.target.dataset.lifeStep)].done=checked})}});
function saveTaskEditor(){
 const {mode,id,fromTemplate}=modal;
 if(mode==='task'&&state.tasks.find(t=>t.id===id)?.timing?.session){status('Bevestig of verwerp eerst de tijdmeting.',false,true);return false}
 const estimateRaw=$('lifeTaskEstimate').value,estimate=estimateRaw===''?null:Number(estimateRaw);
 if(estimate!==null&&(!Number.isInteger(estimate)||estimate<1||estimate>1440)){status('Kies een geheel aantal minuten tussen 1 en 1440, of laat de duur leeg.',false,true);return false}
 const title=$('lifeTaskTitle').value.trim(),date=mode==='template'?'':$('lifeTaskDate').value,time=mode==='template'?'':$('lifeTaskTime').value,repeat=$('lifeTaskRepeat').value,repeatDays=Number($('lifeTaskRepeatDays').value);if(repeat==='custom'&&(!Number.isInteger(repeatDays)||repeatDays<1||repeatDays>3650)){status('Kies een heel aantal dagen tussen 1 en 3650.',false,true);return false}if(!title||!validDate(date)||time&&!date&&!state.tasks.find(x=>x.id===id)?.daySlot?.date){status('Controleer de omschrijving, datum en tijd.',false,true);return false}
 const old=(mode==='template'?state.templates:state.tasks).find(x=>x.id===id),template=state.templates.find(x=>x.id===fromTemplate),steps=modal.steps.map(step=>({...step,text:step.text.trim()})).filter(step=>step.text);
 const updated={...(old||{id:uid(),done:false,archived:false,deletedAt:'',lastDone:'',history:[],focusDate:'',sourceUrl:'',sourceLabel:'Zelf toegevoegd'}),title,kind:repeat!=='none'?'routine':$('lifeTaskKind').value,category:$('lifeTaskCategory').value,room:$('lifeTaskRoom').value,repeat,repeatDays:Number.isInteger(repeatDays)&&repeatDays>0&&repeatDays<=3650?repeatDays:4,date,priority:$('lifeTaskPriority').value==='high',notes:$('lifeTaskNotes').value.trim(),steps};
 if(mode==='task'){
  const slot=taskSlotFromForm(old,date,time,estimate);
  if(slot&&taskSlotChanged(old,slot)&&taskSlotOverlaps(updated.id,slot.date,slot.time,slot.minutes)){status('Dit tijdstip overlapt een afspraak of geplande taak. Kies een andere tijd.',false,true);return false}
  if(slot)updated.daySlot=slot;else delete updated.daySlot;
 }
 if(old?.planning||template?.planning||estimate!==null)updated.planning={...(old?.planning||template?.planning||{}),schemaVersion:1,estimateMinutes:estimate,estimateSource:modal.estimateSource};
 if(mode==='template'){
  if(!old)templateTab='active';
  const saved={...(old||{}),...templateOf(updated),id:old?.id||updated.id,sourceTaskId:old?.sourceTaskId||'',deletedAt:''};
  if(!mutate(()=>{if(old)state.templates[state.templates.findIndex(x=>x.id===id)]=saved;else state.templates.push(saved)},'Taak bewaard in je bibliotheek.'))return false;
 }else{
  if(old&&repeat!=='none'){
   const changed=old.repeat!==repeat||(repeat==='custom'&&old.repeatDays!==updated.repeatDays);
   if(old.done)updated.done=false;
   if(old.lastDone&&(old.done||changed)&&date===(old.date||''))updated.date=nextDate(old.lastDone,repeat,updated.repeatDays);
  }
  if(!old){if(view==='tasks'){taskView('Lijsten');expandedTaskCategories.clear()}taskTab='open';taskScope='all';roomFilter='all';repeatFilter='all';categoryFilter='all';search='';}
  if(template){updated.sourceUrl=template.sourceUrl||'';updated.sourceLabel='Takenbibliotheek';updated.templateId=template.id;}
  if(!mutate(()=>{
   if(old)state.tasks[state.tasks.findIndex(x=>x.id===id)]=updated;
   else{state.tasks.push(updated);trackConversion(updated,'task');}
  },'Taak opgeslagen.'))return false;
 }
 closeDialog();return true;
}
dialog.addEventListener('submit',e=>{
 if(e.target.id==='recipeImportForm'){e.preventDefault();submitRecipeImport();return}
 e.preventDefault();if(!modal)return;const {mode,id}=modal;
 if(e.target.id==='kompasForm'){saveKompasDialog();return}
 if(mode==='shopping-trip-finish'&&e.target.id==='shoppingTripFinishForm'){saveTripFinish();return}
 if(mode==='shopping-bulk'&&e.target.id==='shoppingBulkForm'){saveShoppingBulk();return}
 if(e.target.id==='drChecklistForm'){saveChecklist(id);return}
 if(e.target.id==='drPlanForm'){saveTaskSlot();return}
 if(e.target.id==='mementoFollowupForm'){saveFollowup();return;}
 if(e.target.id==='mgSavedTaskFilterForm'){e.preventDefault();const name=$('mgTaskFilterName').value.trim();if(!name)return;if((state.uiPreferences?.taskFilters||[]).length>=12){status('Je kunt maximaal 12 selecties bewaren.',false,true);return;}const filters=taskFilterSnapshot();if(mutate(()=>{state.uiPreferences||={};state.uiPreferences.taskFilters||=[];state.uiPreferences.taskFilters.push({id:uid(),name,filters});},'Selectie bewaard.'))closeDialog();return;}
 if(mode==='detail'&&e.target.id==='lifeTaskDetailForm'){const t=state.tasks.find(x=>x.id===id),date=$('lifeDetailDate').value,time=$('lifeDetailTime').value,text=$('lifeDetailStep').value.trim();if(!t||t.deletedAt||!validDate(date)||time&&!date&&!taskTimelineSlot(t)?.date){status('Controleer de datum en het tijdstip.',false,true);return}const slot=taskSlotFromForm(t,date,time,t.planning?.estimateMinutes);if(slot&&taskSlotChanged(t,slot)&&taskSlotOverlaps(t.id,slot.date,slot.time,slot.minutes)){status('Dit tijdstip overlapt een afspraak of geplande taak.',false,true);return}if(mutate(()=>{t.date=date;if(slot)t.daySlot=slot;else delete t.daySlot;if(text&&!t.steps.some(s=>s.text===text))t.steps.push({text,done:false})},'Taak bijgewerkt.',true))detail(id);return}
 if(mode==='permanent-purge'){performPermanentTrashPurge();return}
 if(mode==='memento-appointment'){saveAppointment(id);return}
 if(mode==='task'||mode==='template'){saveTaskEditor();return}
 if(mode==='stock'){saveStock(modal.productId,modal.stockId);return}
 if(mode==='stock-use'){saveStockUse(modal.productId,modal.stockId);return}
 if(mode==='grocery'){saveShoppingProduct(id);return}
 if(mode==='wish'){const title=$('lifeWishTitle').value.trim(),url=$('lifeWishUrl').value.trim(),budgetField=$('lifeWishBudget'),budget=Number(budgetField.value);if(!title||title.length>180){wishCaptureError('lifeWishTitle','Vul een naam van maximaal 180 tekens in.');return}if(url&&!safeLink(url)){wishCaptureError('lifeWishUrl','Gebruik een geldige http- of https-link.');return}if(!budgetField.validity.valid||!Number.isFinite(budget)||budget<0){wishCaptureError('lifeWishBudget','Vul een geldig budget in.');return}const old=state.wishes.find(x=>x.id===id&&!x.deletedAt);if(id&&!old)return;const obj={...(old||{id:uid(),sourceUrl:''}),title,url,notes:$('lifeWishNotes').value.trim(),budget,status:$('lifeWishStatus').value};if(old&&(old.title!==obj.title||Number(old.budget||0)!==obj.budget||String(old.notes||'')!==obj.notes||String(old.url||'')!==obj.url))obj.kompasRevision=(old.kompasRevision||0)+1;const startResearch=modal.startResearch;if(mutate(()=>{if(old)state.wishes[state.wishes.findIndex(x=>x.id===id)]=obj;else {state.wishes.push(obj);trackConversion(obj,'wish')}},'Aankoopwens opgeslagen.')){closeDialog();if(!old&&view==='wishes'){wishTab=obj.status==='bought'?'bought':'active';wishFilter='all';search='';render();}if(startResearch){openKompasWish(obj.id);openKompasResearchWish(obj.id);}}return}
 if(mode==='note'){if(!id)noteTab='active';const title=$('lifeNoteTitle').value.trim();if(!title)return;const old=state.notes.find(x=>x.id===id),now=new Date().toISOString(),obj={...(old||{id:uid(),sourceUrl:'',createdAt:now}),title,category:$('lifeNoteCategory').value.trim()||'Notitie',body:$('lifeNoteBody').value.trim(),isChecklist:$('lifeNoteChecklist').checked,checkedLines:old?.body===$('lifeNoteBody').value.trim()?(old.checkedLines||[]):[],updatedAt:now};if(mutate(()=>{if(old)state.notes[state.notes.findIndex(x=>x.id===id)]=obj;else state.notes.push(obj)},'Notitie opgeslagen.')){noteOpenId=obj.id;noteTab='active';noteCategoryFilter='all';closeDialog();render()}}
});
document.addEventListener('keydown',e=>{if(!dialog.classList.contains('open')||daglijnPicker?.isOpen())return;if(e.key==='Escape'){closeDialog();return}if(e.key==='Tab'){const items=[...dialog.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}});
new MutationObserver(()=>{if(document.body.classList.contains('pin-locked'))closeDialog()}).observe(document.body,{attributes:true,attributeFilter:['class']});
try{const prior=sessionStorage.getItem('compass_preview_area');if(prior==='finance')area='finance'}catch{}
let displayedDay=today(),midnightTimer=null;
function refreshDay(){if(today()===displayedDay)return;displayedDay=today();render();}
function scheduleDayRefresh(){clearTimeout(midnightTimer);const next=new Date();next.setHours(24,0,0,50);midnightTimer=setTimeout(()=>{refreshDay();scheduleDayRefresh()},Math.max(1000,next-new Date()))}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshDay();scheduleDayRefresh()}});
window.addEventListener('focus',()=>{refreshDay();scheduleDayRefresh()});
// One dismissal policy for the day menus and note previews. Closing a dialog must
// never leave an open background menu or a released carousel behind.
function closeLifePopovers(except=null){root.querySelectorAll('.life-task-menu[open],.memento-day-note[open]').forEach(m=>{if(m!==except)m.open=false;});}
document.addEventListener('click',e=>{root.querySelectorAll('.life-task-menu[open],.memento-day-note[open]').forEach(m=>{if(!m.contains(e.target))m.open=false;});});
root.addEventListener('toggle',e=>{if(e.target.id==='shoppingBought'&&e.target.isConnected)groceryBoughtOpen=e.target.open;if(e.target.open&&e.target.matches('.life-task-menu,.memento-day-note'))closeLifePopovers(e.target);},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLifePopovers();});
// MEMENTO_STORAGE_FIXTURE_BOUNDARY: keep immediately before runtime bootstrap.
daglijnPicker=attachDaglijnPicker(dialog);
daglijnInlinePicker=attachDaglijnPicker(root);
scheduleDayRefresh();
// Migrate only schedules representable by ordinary tasks. Keep the original checklist
// (including its day-by-day state) in the legacy trash, and preserve free-day schedules.
if(!blocked&&Array.isArray(state.checklists)){
 const beforeMigration=clone(state);
 let migrated=false;
 for(const c of state.checklists){
  if(c.deletedAt||!['manual','daily'].includes(c.repeat)||!c.steps.length)continue;
  const id='legacy-checklist-'+c.id;
  if(state.tasks.some(t=>t.id===id))continue;
  const p=checklistStats(c),daily=c.repeat==='daily',finished=daily&&p.finishedToday;
  const checked=new Set(checklistDone(c,p.day));
  const history=(c.runHistory||[]).map(r=>({date:r.day,at:r.completedAt}));
  const lastDone=history.map(h=>h.date).sort().at(-1)||'';
  state.tasks.push({id,title:c.title,kind:daily?'routine':'task',category:'Persoonlijk',room:'Hele huis',repeat:daily?'daily':'none',repeatDays:4,date:daily?(finished?nextDate(p.day,'daily'):p.day):'',priority:Boolean(c.pinned),notes:c.moment==='any'?'':'Oorspronkelijk dagmoment: '+momentName(c.moment),steps:c.steps.map(s=>({text:s.text,done:!finished&&checked.has(s.id)})),done:false,archived:false,deletedAt:'',lastDone,history,focusDate:'',sourceUrl:'',sourceLabel:'Overgezet uit Checklisten',legacyChecklist:clone(c)});
  c.deletedAt=new Date().toISOString();
  migrated=true;
 }
 if(migrated&&!save())state=beforeMigration;
}
render();setArea(area);window.MementoStart?.refreshDay?.();if(!blocked&&storageGuard?.writable)save();else if(blocked){$('lifeSaveStatus').hidden=false;$('lifeSaveStatus').textContent='Herstel een back-up';$('lifeSaveStatus').dataset.error='true';status('De bestaande Leven-opslag kon niet worden gelezen en is niet overschreven.',false,true)}
storageGuard?.ready.then(ok=>{if(ok&&!blocked)save();});
try{
 const shared=new URLSearchParams(window.location.search);
 if(shared.get('memento-share')==='1'&&window.MementoKnowledge){
  const title=(shared.get('title')||'').slice(0,180),text=(shared.get('text')||'').slice(0,20000),url=(shared.get('url')||'').slice(0,2000);
  if(title||text||url){
   if(openLifeView('notes'))window.MementoKnowledge.prefillShared({title,text,url});
  }
  window.history.replaceState(null,'',window.location.pathname+window.location.hash);
 }
}catch(e){status('Gedeelde inhoud kon niet worden geopend. Probeer handmatig te plakken.',false,true)}
})();


