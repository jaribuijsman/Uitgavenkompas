/* Native meditation view: the service measures time; guarded Leven data is canonical. */
(()=>{'use strict';
const integration=window.MementoAndroidIntegration;if(!integration)return;
const plugin=integration.plugin,bridge=()=>window.MementoKnowledgeBridge,DAY=86400000;
const methods={focus:['Aandachtmeditatie','Richt je aandacht op je ademhaling of een vast punt. Merk afleiding op en keer terug.'],breath:['Rustige ademhaling','Adem ontspannen in en uit. Forceer je ademhaling niet.'],body:['Body scan','Verplaats je aandacht langzaam door je lichaam.'],silent:['Stille meditatie','Alleen jij en de tijd.']};
let dialog=null,loop=null,busy=false,polling=false,state=null,selected='focus',audio='silent',duration=5,before='',lastActive='',error='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scoreOptions=value=>'<option value="">Niet invullen</option>'+Array.from({length:11},(_,n)=>'<option value="'+n+'" '+(String(value)===String(n)?'selected':'')+'>'+n+'/10</option>').join('');
const sessions=()=>bridge()?.read?.()?.quality?.mindfulness?.sessions||[];
const safe=()=>!integration.locked()&&!document.hidden&&window.MementoStorageGuard?.writable&&!window.MementoFitness?.hasPending?.()&&!window.MementoKnowledge?.hasPending?.()&&!document.querySelector('#lifeDialog[open],#lifeDialog.open,#modalBackdrop.open');
async function sync(){
 if(!safe()||busy)return;
 busy=true;
 try{
  state=await plugin.getMindfulnessState();
  if(!safe())return;
  const meta=window.MementoNativeLifeBridge.meta();
  for(const s of state.pending||[]){
   if(!safe())break;
   if(s.generation!==meta.generation){await plugin.acknowledgeMindfulness({id:s.id});continue;}
   if(!sessions().some(x=>x.id===s.id)){
    const row={id:s.id,startedAt:s.startedAt,finishedAt:s.finishedAt,durationSeconds:s.durationSeconds,technique:s.technique,audio:s.audio,...(Number.isInteger(s.before)?{before:s.before}:{})};
    const ok=bridge().write(life=>{life.quality??=window.MementoQuality.newData();life.quality.mindfulness??={version:1,sessions:[]};if(!life.quality.mindfulness.sessions.some(x=>x.id===row.id))life.quality.mindfulness.sessions.push(row);window.MementoQuality.validate(life.quality);});
    if(!ok){error='Sessie nog niet opgeslagen. Je kunt later opnieuw synchroniseren.';break;}
   }
   await plugin.acknowledgeMindfulness({id:s.id});
  }
 }catch(e){error=e.message||'Meditatie niet beschikbaar';}finally{busy=false;}
}
function time(ms){let n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function activeRemaining(s){return s.remainingMs??s.durationSeconds*1000;}
function render(){
 if(!dialog?.open)return;
 const active=state?.active,rows=sessions(),recent=rows.filter(s=>s.finishedAt>Date.now()-7*DAY),today=rows.filter(s=>new Date(s.finishedAt).toDateString()===new Date().toDateString());
 const latest=rows[rows.length-1],planned=integration.state().state?.planned?.filter(r=>r.category==='mindfulness')||[],next=planned.find(r=>r.at>=Date.now());
 const paired=recent.filter(s=>Number.isInteger(s.before)&&Number.isInteger(s.after));const delta=paired.length?paired.reduce((n,s)=>n+s.after-s.before,0)/paired.length:null;
 dialog.innerHTML='<header><div><small>MEMENTO · LEVENSKWALITEIT</small><h2>Mindfulness</h2></div><button data-mind-close aria-label="Sluiten">×</button></header><div class="mind-body"><p class="mind-error" role="status">'+esc(error||(state?.interrupted?'Een eerdere sessie werd onderbroken en is niet als voltooid geregistreerd.':''))+'</p>'+
 (active?'<section class="mind-focus"><h3>'+esc(methods[active.technique]?.[0]||'Meditatie')+'</h3><div class="mind-orb" data-mind-timer>'+time(activeRemaining(active))+'</div><p>Je kunt het scherm uitzetten.</p><button class="mind-quiet" data-mind-stop>Stoppen</button></section>':'<section class="mind-focus"><small>'+(next?'VOLGEND MOMENT · '+esc(new Date(next.at).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})):'EEN MOMENT VOOR JEZELF')+'</small><div class="mind-orb">'+time(duration*60000)+'</div><h3>'+esc(methods[selected][0])+'</h3><p>'+esc(methods[selected][1])+'</p><div class="mind-options"><label>Techniek<select data-mind-technique>'+Object.entries(methods).map(([k,v])=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+esc(v[0])+'</option>').join('')+'</select></label><label>Minuten<select data-mind-duration>'+[1,3,5,10,15].map(n=>'<option '+(duration===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Begeleiding<select data-mind-audio>'+[['silent','Stilte'],['forest','Forest Awakening'],['guided','Gesproken (offline stem indien beschikbaar)']].map(([k,v])=>'<option value="'+k+'" '+(audio===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Rust vooraf (optioneel)<select data-mind-before>'+scoreOptions(before)+'</select></label></div><button class="mind-primary" data-mind-start>Start '+duration+' minuten</button></section>')+
 '<section class="mind-stats"><div><small>Vandaag</small><strong>'+today.length+'</strong><span>sessies</span></div><div><small>7 dagen</small><strong>'+Math.round(recent.reduce((n,s)=>n+s.durationSeconds,0)/60)+'</strong><span>minuten</span></div><div><small>Rustverschil</small><strong>'+(delta===null?'—':(delta>=0?'+':'')+delta.toFixed(1))+'</strong><span>'+paired.length+' metingen</span></div></section>'+
 (!active&&latest&&Date.now()-latest.finishedAt<30*60000?'<section class="mind-history"><h3>Hoe voel je je na de sessie?</h3><label>Rust (optioneel)<select data-mind-after>'+scoreOptions(latest.after??'')+'</select></label><button data-mind-save-after="'+esc(latest.id)+'">Rustscore opslaan</button></section>':'')+
 '<section class="mind-history"><h3>Recente sessies</h3>'+(rows.length?rows.slice(-10).reverse().map(s=>'<div><span>'+esc(new Date(s.finishedAt).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+'</span><span>'+s.durationSeconds/60+' min · '+esc(methods[s.technique]?.[0])+'</span></div>').join(''):'<p>Je hebt nog geen sessies afgerond.</p>')+'<button data-mind-settings>Meditatieherinneringen instellen</button><small>Rustscore is persoonlijk en geen medische meting. Mediteer nooit tijdens autorijden of machinebediening.</small></section></div>';
}
async function tick(){
 if(polling||!dialog?.open||document.hidden||integration.locked())return;polling=true;
 try{await sync();const id=state?.active?.id||'';if(id!==lastActive){lastActive=id;render();}else if(id){const el=dialog.querySelector('[data-mind-timer]');if(el)el.textContent=time(activeRemaining(state.active));}}
 finally{polling=false;}
}
function close(){if(dialog?.open)dialog.close();}
function open(){
 if(!safe())return false;
 if(dialog?.open)return true;
 duration=integration.state().state?.preferences?.categories?.mindfulness?.durationMinutes||5;
 dialog=document.createElement('dialog');dialog.id='mementoMindfulness';dialog.setAttribute('aria-label','Mindfulness');
 document.body.append(dialog);dialog.addEventListener('close',()=>{clearInterval(loop);dialog.remove();dialog=null;},{once:true});
 dialog.addEventListener('change',e=>{const el=e.target;if(el.matches('[data-mind-technique]')){selected=el.value;render();}else if(el.matches('[data-mind-duration]')){duration=Number(el.value);render();}else if(el.matches('[data-mind-audio]'))audio=el.value;else if(el.matches('[data-mind-before]'))before=el.value;});
 dialog.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.mindClose!==undefined){close();return;}if(d.mindSettings!==undefined){close();window.MementoNotificationCenter.open();return;}
  if(!safe())return;
  try{
   if(d.mindStart!==undefined){b.disabled=true;const m=window.MementoNativeLifeBridge.meta(),result=await plugin.startMindfulness({generation:m.generation,minutes:duration,technique:selected,audio,...(before!==''?{before:Number(before)}:{})});state={...state,active:result};lastActive=result.id;error='';render();}
   else if(d.mindStop!==undefined){b.disabled=true;await plugin.stopMindfulness();await sync();lastActive='';render();}
   else if(d.mindSaveAfter){const v=dialog.querySelector('[data-mind-after]').value;const ok=bridge().write(life=>{const s=life.quality.mindfulness.sessions.find(x=>x.id===d.mindSaveAfter);if(!s)throw Error('Sessie ontbreekt');if(v==='')delete s.after;else s.after=Number(v);window.MementoQuality.validate(life.quality);});if(!ok)throw Error('Rustscore niet opgeslagen');error='Rustscore opgeslagen.';render();}
  }catch(e){error=e.message||'Actie mislukt';render();}
 });
 dialog.showModal();render();sync().then(()=>{lastActive=state?.active?.id||'';render();});loop=setInterval(tick,1000);return true;
}
window.MementoMindfulness={open,sync};
window.addEventListener('memento-pin-status',()=>{if(integration.locked())close();});
})();
