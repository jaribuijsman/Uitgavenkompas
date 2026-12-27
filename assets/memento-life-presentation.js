/* Pure task presentation: no DOM, clocks, stored state or writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoLifePresentation=api;})(globalThis,()=>{
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function timerCard(t,summary='Tijdmeting'){
 if(!t?.id)return '<p class="life-footnote">Sla de taak op om optioneel tijd te meten.</p>';
 return '<details class="memento-task-timer dl-task-fold"><summary>'+summary+'</summary><div id="lifeTaskTimer"></div></details>';
}
function timerElapsed(seconds){return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(Math.floor(seconds%60)).padStart(2,'0');}
function timerControls(t,clockId){
 const s=t.timing?.session,last=t.timing?.measurements.at(-1);
 const button=(action,text,label=text)=>'<button type="button" class="life-btn" data-task-timer="'+action+'" aria-label="'+label+'">'+text+'</button>';
 const clock=(seconds,label,control)=>'<div class="dl-timer-clock"><div><small>'+label+'</small><div><output data-dl-elapsed>'+timerElapsed(seconds)+'</output> <small>min:sec</small></div></div>'+control+'</div>';
 const discard='<details class="dl-timer-discard"><summary>Verwerpen</summary><p>Deze meting verwerpen?</p>'+button('discard','Meting verwerpen')+'</details>';
 if(!s){return clock(last?.activeSeconds||0,last?'Laatste meting':'Klaar om te meten',button('start','▶',last?'Opnieuw meten':'Start meting'));}
 const live=s.status==='running'&&clockId===s.id;
 const review=s.status==='needsReview'||(s.status==='running'&&!live);
 if(live||s.status==='paused')return clock(s.activeSeconds,live?'Meting actief':'Gepauzeerd',live?button('pause','Ⅱ','Pauzeren'):button('resume','▶','Hervatten'))+button('stop','Stoppen')+discard;
 return '<small>'+esc(review?'Meting controleren':'Te bevestigen')+'</small><label class="dl-timer-minutes" for="lifeMeasuredMinutes">Actieve tijd <input id="lifeMeasuredMinutes" type="number" min="0" max="1440" step="0.01" value="'+(Math.round(s.activeSeconds/60*100)/100)+'"> min</label>'+
  '<label class="dl-use-estimate"><input type="checkbox" id="lifeUseMeasuredEstimate" checked>Ook gebruiken als geschatte duur</label><div class="dl-timer-actions">'+discard+button('confirm','Bevestigen','Meting bevestigen')+'</div>';
}
function taskSteps(steps){
 return steps.map((step,index)=>{
  const position=index+1;
  return '<div class="memento-step-order" data-order-id="'+index+'"><span class="dl-step-index" aria-hidden="true">'+String(position).padStart(2,'0')+'</span>'+
   '<textarea rows="1" maxlength="300" data-task-step-text="'+index+'" aria-label="Checkliststap '+position+'" placeholder="Stap beschrijven">'+esc(step.text)+'</textarea>'+
   '<details class="dl-step-menu"><summary aria-label="Opties en sleepgreep voor stap '+position+'">⠿</summary><div class="dl-step-actions">'+
   '<label><input type="checkbox" data-task-step-check="'+index+'"'+(step.done?' checked':'')+'>Afgevinkt</label>'+
   '<button type="button" data-task-step-move="'+index+'" data-direction="-1" aria-label="Stap '+position+' omhoog"'+(index===0?' disabled':'')+'>Omhoog</button>'+
   '<button type="button" data-task-step-move="'+index+'" data-direction="1" aria-label="Stap '+position+' omlaag"'+(index===steps.length-1?' disabled':'')+'>Omlaag</button>'+
   '<button type="button" data-task-step-remove="'+index+'">Verwijderen</button></div></details></div>';
 }).join('');
}
function durationField(id,value,optional=false,source=''){
 const n=Number(value),known=value!==null&&value!==undefined&&value!==''&&Number.isInteger(n)&&n>=1&&n<=1440,max=Math.max(180,known?n:1);
 const label=optional?'Geschatte actieve tijd':'Duur';
 return '<section class="dl-duration" data-dl-duration="'+esc(id)+'"><div class="dl-duration-head"><label for="'+esc(id)+'">'+label+'</label><span><input id="'+esc(id)+'" type="number" min="1" max="1440" step="1"'+(optional?'':' required')+' value="'+(known?n:'')+'" placeholder="'+(optional?'Onbekend':'')+'" aria-label="'+label+' in minuten"><span class="dl-duration-unit">min</span></span></div>'+
  '<div class="dl-duration-track"><input type="range" data-dl-range min="1" max="'+max+'" step="1" value="'+(known?n:1)+'" style="--dl-duration-progress:'+((known?n-1:0)/(max-1)*100)+'%" aria-label="'+label+' aanpassen">'+(optional?'<button type="button" data-dl-clear'+(known?'':' disabled')+'>Wissen</button>':'')+'</div>'+
  '<div class="dl-duration-scale">'+(optional?'<small id="lifeEstimateSource">'+esc(source||'Onbekend')+'</small>':'<small>1 min</small>')+'<small data-dl-max>'+max+' min</small></div></section>';
}
return {timerCard,timerControls,timerElapsed,taskSteps,durationField};
});
