/* Native meditation view: the service measures time; guarded Leven data is canonical. */
(()=>{'use strict';
const integration=window.MementoAndroidIntegration;if(!integration)return;
const plugin=integration.plugin,bridge=()=>window.MementoKnowledgeBridge,DAY=86400000,R=window.MementoReflectionCore,D=window.MementoRitualCore;if(!R||!D)return;
const methods={focus:['Aandachtmeditatie','Richt je aandacht op je ademhaling of een vast punt. Merk afleiding op en keer terug.'],breath:['Rustige ademhaling','Adem ontspannen in en uit. Forceer je ademhaling niet.'],body:['Body scan','Verplaats je aandacht langzaam door je lichaam.'],silent:['Stille meditatie','Alleen jij en de tijd.']};
let dialog=null,loop=null,busy=false,polling=false,state=null,selected='focus',audio='silent',duration=5,before='',lastActive='',error='';
let view='',reflectId='',draft=null,weekOffset=0,lastFinished='',starting=false,syncEpoch=0,dailyId='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scoreOptions=value=>'<option value="">Niet invullen</option>'+Array.from({length:11},(_,n)=>'<option value="'+n+'" '+(String(value)===String(n)?'selected':'')+'>'+n+'/10</option>').join('');
const sessions=()=>bridge()?.read?.()?.quality?.mindfulness?.sessions||[];
function openBlockReason(){
 if(integration.locked()||document.hidden)return 'locked';
 if(window.MementoFitness?.hasPending?.()||window.MementoKnowledge?.hasPending?.())return 'draft';
 if(document.querySelector('#lifeDialog[open],#lifeDialog.open,#modalBackdrop.open'))return 'dialog';
 if(!window.MementoStorageGuard?.writable)return 'storage';
 return '';
}
const safe=()=>!openBlockReason();
async function sync(){
 if(!safe()||busy||starting)return;
 const epoch=syncEpoch;busy=true;
 try{
  const incoming=await plugin.getMindfulnessState();
  if(!safe()||starting||epoch!==syncEpoch)return;
  state=incoming;
  const meta=window.MementoNativeLifeBridge.meta();
  for(const s of (state.pending||[]).slice().sort((a,b)=>a.finishedAt-b.finishedAt)){
   if(!safe())break;
   if(s.generation!==meta.generation){await plugin.acknowledgeMindfulness({id:s.id});continue;}
   if(!sessions().some(x=>x.id===s.id)){
    const row={id:s.id,startedAt:s.startedAt,finishedAt:s.finishedAt,durationSeconds:s.durationSeconds,technique:s.technique,audio:s.audio,...(Number.isInteger(s.before)?{before:s.before}:{})};
    const ok=bridge().write(life=>{life.quality??=window.MementoQuality.newData();life.quality.mindfulness??={version:1,sessions:[]};const list=life.quality.mindfulness.sessions;if(!list.some(x=>x.id===row.id)){const daily=D.plan(list,row);if(daily)row.dailyCheckin=daily;list.push(row);}window.MementoQuality.validate(life.quality);});
    if(!ok){error='Sessie nog niet opgeslagen. Je kunt later opnieuw synchroniseren.';break;}
   }
   await plugin.acknowledgeMindfulness({id:s.id});
  }
 }catch(e){error=e.message||'Meditatie niet beschikbaar';}finally{busy=false;}
}
function time(ms){let n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function activeRemaining(s){return s.remainingMs??s.durationSeconds*1000;}
function beginReflection(id){const s=sessions().find(x=>x.id===id);if(!s||s.reflection?.step===4)return;reflectId=id;draft=s.reflection?JSON.parse(JSON.stringify(s.reflection)):{...R.draft(sessions()),version:2};view='reflect';error='';render();}
function latestUnfinished(){const s=D.first(sessions(),D.day(Date.now()));return s?.dailyCheckin&&!s.dailyCheckin.offered?s:null;}
function dailySession(){return sessions().find(x=>x.id===dailyId);}
function beginDaily(id){const s=sessions().find(x=>x.id===id);if(!s?.dailyCheckin||!safe())return;
 if(s.dailyCheckin.step>=D.questionsFor(s.dailyCheckin).length){if(s.reflection?.step!==4)beginReflection(id);else {view='done';render();}return;}
 const ok=s.dailyCheckin.offered||bridge().write(life=>{const x=life.quality.mindfulness.sessions.find(r=>r.id===id);x.dailyCheckin.offered=true;window.MementoQuality.validate(life.quality);});if(!ok){error='Check-in niet geopend. Probeer opnieuw.';render();return;}
 if(s.dailyCheckin.version===3){
  window.MementoQuality.openRitual(bridge(),s.dailyCheckin.date,{finalize:life=>{
   const row=life.quality.mindfulness.sessions.find(x=>x.id===id);
   if(!row)throw Error('Sessie ontbreekt');
   row.dailyCheckin.step=D.questionsFor(row.dailyCheckin).length;window.MementoQuality.validate(life.quality);
  },onFinish:()=>{
   if(s.reflection?.step===4){view='done';render();}else beginReflection(id);
  }});
  window.MementoHealthConnect?.sync?.();return;
 }
 dailyId=id;view='daily';error='';render();window.MementoHealthConnect?.sync?.();
}
function dailyHTML(){const s=dailySession(),d=s?.dailyCheckin;if(!d)return '';const [key,label]=D.questionsFor(d)[d.step],C=window.MementoKnowledgeCore,j=C.findJournal(bridge().read(),d.date)?.journal||{},isSleep=key==='sleepMinutes',imported=j.health?.sleepMinutes,manual=j.manualHealth?.sleepMinutes,val=isSleep?(manual??imported):j.quality?.[key],display=val==null?'—':isSleep?Math.floor(val/60)+'u '+String(val%60).padStart(2,'0')+'m':val+'/10';
 const control=isSleep?'<p><strong>'+esc(display)+'</strong></p><small>'+(manual!=null?'Handmatige registratie':imported!=null?'Automatisch uit Health Connect':'Nog geen slaapgegevens. Je kunt minuten invullen.')+'</small><label>Handmatig corrigeren (minuten)<input data-mind-daily-sleep type="number" min="0" max="2160" placeholder="Optioneel"></label>':'<div class="mind-daily-score"><output data-mind-daily-output>'+esc(display)+'</output><input type="range" min="0" max="10" value="'+(val??5)+'" data-mind-daily-score data-set="'+(val==null?'0':'1')+'" aria-label="'+esc(label)+'"><div><small>Laag · 0</small><small>Hoog · 10</small></div></div>';
 return '<header><div><small>DAGELIJKSE CHECK-IN</small><h2>Een moment voor jou</h2></div><button data-mind-close aria-label="Sluiten">×</button></header><div class="mind-body mind-reflection"><p class="mind-error" role="status">'+esc(error)+'</p><div class="mind-progress">'+D.questionsFor(d).map((_,n)=>'<i class="'+(n<=d.step?'on':'')+'"></i>').join('')+'</div><small>Stap '+(d.step+1)+' van '+D.questionsFor(d).length+' · '+esc(d.date)+'</small><h3>'+esc(label)+'</h3>'+control+'<div class="mind-actions"><button class="mind-primary" data-mind-daily-save>'+(d.step===D.questionsFor(d).length-1?'Naar reflectie':'Opslaan en verder')+'</button><button class="mind-quiet" data-mind-daily-skip>Overslaan</button></div></div>';
}
function persistDaily(skip){const s=dailySession(),d=s?.dailyCheckin;if(!d||!safe())return;const key=D.questionsFor(d)[d.step][0],el=dialog.querySelector(key==='sleepMinutes'?'[data-mind-daily-sleep]':'[data-mind-daily-score]');let value=null;
 if(!skip&&el?.validity.badInput){dialog.querySelector('.mind-error').textContent='Controleer je invoer.';return;}
 if(!skip&&el&&((key==='sleepMinutes'&&el.value!=='')||(key!=='sleepMinutes'&&el.dataset.set==='1'))){value=Number(el.value);if(!Number.isInteger(value)||value<0||value>(key==='sleepMinutes'?2160:10)){error='Controleer je invoer.';render();return;}}
 const C=window.MementoKnowledgeCore,ok=bridge().write(life=>{const row=life.quality.mindfulness.sessions.find(x=>x.id===dailyId);if(!row)throw Error('Sessie ontbreekt');if(value!==null){let n=C.findJournal(life,d.date),old=n?.journal||{version:1,date:d.date,mood:''};const j={...old};if(key==='sleepMinutes')j.manualHealth={...old.manualHealth,version:1,sleepMinutes:value};else j.quality={...old.quality,version:1,[key]:value};if(n)C.updateNote(life,n.id,{journal:j});else{C.migrateHierarchy(life);const col=life.knowledge.collections.find(c=>c.special==='journal'&&!c.archived);if(!col)throw Error('Dagboekverzameling ontbreekt');n=C.makeNote({title:d.date,body:'',collectionId:col.id},life);n.journal=j;C.validateNote(life,n);life.notes.push(n);}}row.dailyCheckin={...d,step:d.step+1,offered:true};window.MementoQuality.validate(life.quality);});
 if(!ok){error='Niet opgeslagen. Probeer opnieuw.';render();return;}error='';if(d.step+1===D.questionsFor(d).length){if(s.reflection?.step===4){view='done';render();}else beginReflection(s.id);}else render();
}

function persistStep(skip=false){
 if(!draft||!reflectId||!safe())return;
 const step=draft.step,next={...draft,step:draft.version===2&&step===0?3:step+1};
 const value=sel=>dialog.querySelector(sel)?.value||'';
 const chosen=kind=>Array.from(dialog.querySelectorAll('[data-mind-choice="'+kind+'"][aria-pressed="true"]')).map(b=>b.dataset.value);
 if(step===0)next.answer=skip?'':value('[data-mind-answer]');
 if(step===1){next.emotions=skip?[]:chosen('emotion');next.emotionText=skip?'':value('[data-mind-emotion-text]');}
 if(step===2){next.needs=skip?[]:chosen('need');next.needText=skip?'':value('[data-mind-need-text]');}
 if(step===3)next.note=skip?'':value('[data-mind-note]');
 const ok=bridge().write(life=>{const s=life.quality?.mindfulness?.sessions.find(x=>x.id===reflectId);if(!s)throw Error('Sessie ontbreekt');s.reflection=next;window.MementoQuality.validate(life.quality);});
 if(!ok){const el=dialog.querySelector('.mind-error');if(el)el.textContent='Niet opgeslagen. Je kunt opnieuw proberen.';return;}
 draft=next;error='';if(next.step===4)view='done';render();
}
const area=(attr,value,placeholder)=>'<textarea '+attr+' maxlength="8000" rows="3" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea>';
function choices(kind,items,values){return '<div class="mind-choices '+(kind==='emotion'?'mind-emoji':'')+'">'+items.map(([symbol,label])=>'<button type="button" data-mind-choice="'+kind+'" data-value="'+esc(label)+'" aria-pressed="'+values.includes(label)+'">'+(symbol?'<span aria-hidden="true">'+esc(symbol)+'</span>':'')+esc(label)+'</button>').join('')+'</div>';}
function reflectionHTML(){
 const step=draft.step,steps=draft.version===2?[0,3]:[0,1,2,3],labels=['Ontdek jezelf','Wat voel je nu?','Wat heb jij nodig?','Wat houdt je bezig?'];let inner='';
 if(step===0)inner='<div class="mind-reflection-kicker"><small>'+esc(draft.theme)+'</small><button data-mind-other>Andere vraag</button></div><h3>'+esc(draft.question)+'</h3>'+area('data-mind-answer',draft.answer,'Wat komt er bij je op?')+'<small>Er is geen goed of fout antwoord.</small>';
 if(step===1)inner=choices('emotion',R.emotions,draft.emotions)+'<label>In je eigen woorden'+area('data-mind-emotion-text',draft.emotionText,'Beschrijf je gevoel of licht het toe…')+'</label>';
 if(step===2)inner=choices('need',R.needs.map(x=>['',x]),draft.needs)+'<label>In je eigen woorden'+area('data-mind-need-text',draft.needText,'Wat heb jij nodig?')+'</label>';
 if(step===3)inner='<p>Een paar woorden zijn voldoende. Schrijf over wat je op dit moment bezighoudt.</p>'+area('data-mind-note',draft.note,'Op dit moment…');
 return '<header><div><small>INNERLIJKE CHECK-IN</small><h2>'+esc(labels[step])+'</h2></div><button data-mind-close aria-label="Sluiten">×</button></header><div class="mind-body mind-reflection"><p class="mind-error" role="status">'+esc(error)+'</p><div class="mind-progress" aria-label="Stap '+(step+1)+' van 4">'+steps.map(n=>'<i class="'+(n<=step?'on':'')+'"></i>').join('')+'</div><small>Stap '+(steps.indexOf(step)+1)+' van '+steps.length+' · na je meditatie</small>'+inner+'<div class="mind-actions"><button class="mind-primary" data-mind-save-reflection>'+(step===3?'Journalfragment opslaan':'Opslaan en verder')+'</button><button class="mind-quiet" data-mind-skip-reflection>'+(step===3?'Afronden zonder notitie':'Overslaan')+'</button></div></div>';
}
function reportHTML(){const r=R.report(sessions(),Date.now(),weekOffset);const counts=xs=>xs.length?'<div class="mind-report-counts">'+xs.map(([n,c])=>'<span>'+esc(n)+' · '+c+'×</span>').join('')+'</div>':'<p>Geen geregistreerde waarden.</p>';return '<header><div><small>MEMENTO · JOURNAL</small><h2>Mijn weekreflectie</h2></div><button data-mind-home aria-label="Terug">×</button></header><div class="mind-body mind-report"><p class="mind-error" role="status">'+esc(error)+'</p><div class="mind-week-nav"><button data-mind-week="-1" aria-label="Vorige week">‹</button><strong>'+esc(r.label)+'</strong><button data-mind-week="1" aria-label="Volgende week" '+(weekOffset>=0?'disabled':'')+'>›</button></div><div class="mind-stats"><div><small>Sessies</small><strong>'+r.all.length+'</strong></div><div><small>Minuten</small><strong>'+r.minutes+'</strong></div><div><small>Reflecties</small><strong>'+r.completed+'</strong></div></div><section class="mind-history"><h3>Emoties</h3>'+counts(r.feel)+'<h3>Behoeften</h3>'+counts(r.need)+'</section><section class="mind-history"><h3>Journalfragmenten</h3>'+(r.fragments.length?r.fragments.map(s=>{const f=s.reflection;return '<details><summary>'+esc(R.timeLabel(s.finishedAt))+' · '+esc(f.theme)+(f.step!==4?' · Concept':'')+'</summary><p><strong>'+esc(f.question)+'</strong></p><p>'+esc(f.answer||'Geen antwoord')+'</p><p>Emoties: '+esc([f.emotions.join(', '),f.emotionText].filter(Boolean).join(' · ')||'—')+'</p><p>Behoeften: '+esc([f.needs.join(', '),f.needText].filter(Boolean).join(' · ')||'—')+'</p><p>'+esc(f.note||'Geen momentnotitie')+'</p>'+(f.step!==4?'<button data-mind-reflect="'+esc(s.id)+'">Verder schrijven</button>':'')+'</details>';}).join(''):'<p>Geen journalfragmenten deze week.</p>')+'</section><small>Het rapport bevat je eigen woorden. Deel het alleen met wie jij kiest.</small><button class="mind-primary" data-mind-share>Deel weekrapport</button><button data-mind-copy>Kopieer weekrapport</button><label>Volledige tekst (ook handmatig te kopiëren)<textarea data-mind-report-text readonly rows="4">'+esc(r.text)+'</textarea></label><button data-mind-home>Terug naar mindfulness</button></div>';}
function doneHTML(){return '<header><div><small>INNERLIJKE CHECK-IN</small><h2>Een moment voor jou</h2></div><button data-mind-close aria-label="Sluiten">×</button></header><div class="mind-body mind-reflection mind-done"><div class="mind-done-mark" aria-hidden="true">✓</div><h3>Journalfragment opgeslagen</h3><p>Je eigen woorden staan in je weekreflectie. Je hoeft nu niets meer te doen.</p><button class="mind-primary" data-mind-report>Bekijk mijn weekreflectie</button><button data-mind-close>Sluiten</button></div>';}

function render(){
 if(!dialog?.open)return;
 dialog.classList.remove('mind-active');if(view==='daily'){dialog.innerHTML=dailyHTML();dialog.scrollTop=0;return;}
 if(view==='reflect'&&draft){dialog.innerHTML=reflectionHTML();dialog.scrollTop=0;return;}
 if(view==='report'){dialog.innerHTML=reportHTML();dialog.scrollTop=0;return;}
 if(view==='done'){dialog.innerHTML=doneHTML();dialog.scrollTop=0;return;}
 const active=state?.active;dialog.classList.toggle('mind-active',!!active);const rows=sessions(),recent=rows.filter(s=>s.finishedAt>Date.now()-7*DAY),today=rows.filter(s=>D.day(s.finishedAt)===D.day(Date.now()));
 const ritual=D.first(today,D.day(Date.now())),latest=rows[rows.length-1],planned=integration.state().state?.planned?.filter(r=>r.category==='mindfulness')||[],next=planned.find(r=>r.at>=Date.now());
 const paired=recent.filter(s=>Number.isInteger(s.before)&&Number.isInteger(s.after));const delta=paired.length?paired.reduce((n,s)=>n+s.after-s.before,0)/paired.length:null;
 dialog.innerHTML='<header><div><small>MEMENTO · LEVENSKWALITEIT</small><h2>Mindfulness</h2></div><button data-mind-close aria-label="Sluiten">×</button></header><div class="mind-body"><p class="mind-error" role="status">'+esc(error||(state?.interrupted?'Een eerdere sessie werd onderbroken en is niet als voltooid geregistreerd.':''))+'</p>'+
 (active?'<section class="mind-focus"><h3>'+esc(methods[active.technique]?.[0]||'Meditatie')+'</h3><div class="mind-orb" data-mind-timer>'+time(activeRemaining(active))+'</div><p>Een moment voor jezelf. Je kunt het scherm uitzetten.</p><button class="mind-quiet" data-mind-stop>Stoppen</button></section>':'<section class="mind-focus"><small>'+(next?'VOLGEND MOMENT · '+esc(new Date(next.at).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):'EEN MOMENT VOOR JEZELF')+'</small><div class="mind-orb">'+time(duration*60000)+'</div><h3>'+esc(methods[selected][0])+'</h3><p>'+esc(methods[selected][1])+'</p><div class="mind-options"><label>Techniek<select data-mind-technique>'+Object.entries(methods).map(([k,v])=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+esc(v[0])+'</option>').join('')+'</select></label><label>Minuten<select data-mind-duration>'+[1,3,5,10,15].map(n=>'<option '+(duration===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Begeleiding<select data-mind-audio>'+[['silent','Stilte'],['forest','Forest Awakening'],['guided','Gesproken (offline stem indien beschikbaar)']].map(([k,v])=>'<option value="'+k+'" '+(audio===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Rust vooraf (optioneel)<select data-mind-before>'+scoreOptions(before)+'</select></label></div><button class="mind-primary" data-mind-start>Start '+duration+' minuten</button></section>')+
 '<section class="mind-stats"><div><small>Vandaag</small><strong>'+today.length+'</strong><span>sessies</span></div><div><small>7 dagen</small><strong>'+Math.round(recent.reduce((n,s)=>n+s.durationSeconds,0)/60)+'</strong><span>minuten</span></div><div><small>Rustverschil</small><strong>'+(delta===null?'—':(delta>=0?'+':'')+delta.toFixed(1))+'</strong><span>'+paired.length+' metingen</span></div></section>'+
 (!active&&latest&&Date.now()-latest.finishedAt<30*60000?'<section class="mind-history"><h3>Hoe voel je je na de sessie?</h3><label>Rust (optioneel)<select data-mind-after>'+scoreOptions(latest.after??'')+'</select></label><button data-mind-save-after="'+esc(latest.id)+'">Rustscore opslaan</button></section>':'')+
 (!active&&ritual?.dailyCheckin&&(ritual.dailyCheckin.step<D.questionsFor(ritual.dailyCheckin).length||ritual.reflection?.step!==4)?'<section class="mind-history"><h3>Jouw dagelijkse moment</h3><button data-mind-daily="'+esc(ritual.id)+'">Check-in en reflectie voortzetten</button></section>':'')+
 '<section class="mind-history"><button class="mind-primary" data-mind-report>Mijn weekreflectie</button><h3>Recente sessies</h3>'+(rows.length?rows.slice(-10).reverse().map(s=>'<div><span>'+esc(new Date(s.finishedAt).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+'</span><span>'+s.durationSeconds/60+' min · '+esc(methods[s.technique]?.[0])+'</span>'+(!active&&s.reflection?.step!==4?'<button data-mind-reflect="'+esc(s.id)+'">'+(s.reflection?'Verder':'Reflectie')+'</button>':'')+'</div>').join(''):'<p>Je hebt nog geen sessies afgerond.</p>')+'<button data-mind-settings>Meditatieherinneringen instellen</button><small>Rustscore is persoonlijk en geen medische meting. Mediteer nooit tijdens autorijden of machinebediening.</small></section></div>';
}
async function tick(){
 if(polling||starting||!dialog?.open||document.hidden||integration.locked())return;polling=true;
 try{await sync();if(!dialog?.open||starting)return;const id=state?.active?.id||'',finished=latestUnfinished();if(!id&&finished&&finished.id!==lastFinished&&!view){lastFinished=finished.id;lastActive='';beginDaily(finished.id);}else if(id!==lastActive){lastActive=id;if(!view)render();}else if(id&&!view){const el=dialog.querySelector('[data-mind-timer]');if(el)el.textContent=time(activeRemaining(state.active));}}
 finally{polling=false;}
}
function close(){if(dialog?.open)dialog.close();}
function open(){
 if(!safe())return false;
 if(dialog?.open)return true;
 view='';reflectId='';dailyId='';draft=null;weekOffset=0;lastFinished='';error='';
 duration=integration.state().state?.preferences?.categories?.mindfulness?.durationMinutes||5;
 dialog=document.createElement('dialog');dialog.id='mementoMindfulness';dialog.setAttribute('aria-label','Mindfulness');
 document.body.append(dialog);dialog.addEventListener('close',()=>{clearInterval(loop);dialog.remove();dialog=null;},{once:true});
 dialog.addEventListener('input',e=>{const el=e.target;if(el.matches('[data-mind-daily-score]')){el.dataset.set='1';const o=dialog.querySelector('[data-mind-daily-output]');if(o)o.textContent=el.value+'/10';}});
 dialog.addEventListener('change',e=>{const el=e.target;if(el.matches('[data-mind-technique]')){selected=el.value;render();}else if(el.matches('[data-mind-duration]')){duration=Number(el.value);render();}else if(el.matches('[data-mind-audio]'))audio=el.value;else if(el.matches('[data-mind-before]'))before=el.value;});
 dialog.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.mindClose!==undefined){close();return;}if(d.mindSettings!==undefined){close();window.MementoNotificationCenter.open();return;}
  if(!safe()){const msg=dialog?.querySelector('.mind-error');if(msg)msg.textContent='Even wachten: Memento is nog bezig met een andere actie.';return;}
  try{
   if(d.mindHome!==undefined){view='';error='';render();return;}
   if(d.mindReport!==undefined){view='report';weekOffset=0;error='';render();return;}
   if(d.mindWeek!==undefined){weekOffset=Math.min(0,weekOffset+Number(d.mindWeek));error='';render();return;}
   if(d.mindDaily){beginDaily(d.mindDaily);return;}if(d.mindDailySave!==undefined||d.mindDailySkip!==undefined){persistDaily(d.mindDailySkip!==undefined);return;}
   if(d.mindReflect){const s=sessions().find(x=>x.id===d.mindReflect);if(s?.dailyCheckin&&s.dailyCheckin.step<D.questionsFor(s.dailyCheckin).length)beginDaily(s.id);else beginReflection(d.mindReflect);return;}
   if(d.mindOther!==undefined&&draft?.step===0){const field=dialog.querySelector('[data-mind-answer]');if(field?.value.trim()){const msg=dialog.querySelector('.mind-error');if(msg)msg.textContent='Wis je antwoord eerst om van vraag te wisselen.';return;}const q=R.choose(sessions(),draft.questionId);draft={...draft,questionId:q.id,theme:q.theme,question:q.question,answer:''};render();return;}
   if(d.mindChoice){b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));return;}
   if(d.mindSaveReflection!==undefined||d.mindSkipReflection!==undefined){persistStep(d.mindSkipReflection!==undefined);return;}
   if(d.mindShare!==undefined||d.mindCopy!==undefined){const text=R.report(sessions(),Date.now(),weekOffset).text;const status=dialog.querySelector('.mind-error');try{if(d.mindShare!==undefined){await plugin.shareReflectionReport({text});}else{await plugin.copyReflectionReport({text});if(status)status.textContent='Rapport gekopieerd.';}}catch(e){if(status)status.textContent='Delen of kopiëren lukt niet. Selecteer de tekst onderaan om handmatig te kopiëren.';}return;}
   if(d.mindStart!==undefined){if(starting)return;starting=true;syncEpoch++;b.disabled=true;try{const m=window.MementoNativeLifeBridge.meta(),result=await plugin.startMindfulness({generation:m.generation,minutes:duration,technique:selected,audio,...(before!==''?{before:Number(before)}:{})});if(!result?.id)throw Error('Geen timerbevestiging ontvangen');state={...state,active:result};lastActive=result.id;error='';}finally{starting=false;}render();}
   else if(d.mindStop!==undefined){b.disabled=true;await plugin.stopMindfulness();await sync();lastActive='';render();}
   else if(d.mindSaveAfter){const v=dialog.querySelector('[data-mind-after]').value;const ok=bridge().write(life=>{const s=life.quality.mindfulness.sessions.find(x=>x.id===d.mindSaveAfter);if(!s)throw Error('Sessie ontbreekt');if(v==='')delete s.after;else s.after=Number(v);window.MementoQuality.validate(life.quality);});if(!ok)throw Error('Rustscore niet opgeslagen');error='Rustscore opgeslagen.';render();}
  }catch(e){error=e.message||'Actie mislukt';render();}
 });
 try{dialog.showModal();render();}catch(e){if(dialog?.open)dialog.close();else{dialog?.remove();dialog=null;}throw e;}sync().then(()=>{if(!dialog?.open||starting)return;lastActive=state?.active?.id||'';const s=latestUnfinished();if(!lastActive&&s&&!view){lastFinished=s.id;beginDaily(s.id);}else render();});loop=setInterval(tick,1000);return true;
}
window.MementoMindfulness={open,sync,openBlockReason,openReport:()=>{if(!open())return false;view='report';weekOffset=0;render();return true;}};
window.addEventListener('memento-native-foreground',()=>{if(!safe()||dialog?.open||document.querySelector('dialog[open]'))return;sync().then(()=>{if(safe()&&!dialog?.open&&!document.querySelector('dialog[open]')&&!state?.active&&latestUnfinished())open();});});
window.addEventListener('memento-health-changed',()=>{if(dialog?.open&&view==='daily'&&dailySession()?.dailyCheckin?.step===0&&!dialog.querySelector('[data-mind-daily-sleep]')?.value&&document.activeElement!==dialog.querySelector('[data-mind-daily-sleep]'))render();});
window.addEventListener('memento-pin-status',()=>{if(integration.locked())close();});
})();
