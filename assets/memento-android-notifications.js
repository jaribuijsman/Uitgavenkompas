/* Native Android notification center. UI uses system settings for delivery. */
(()=>{'use strict';
const integration=window.MementoAndroidIntegration;if(!integration)return;
const plugin=integration.plugin,DAY=86400000;
const categories=[['daily','Dagoverzicht','☀'],['tasks','Geplande taken','✓'],['appointments','Afspraken','▣'],['routines','Zelfzorgroutines','☾'],['checkin','Dagelijkse check-in','♡'],['backup','Back-ups','◇'],['updates','App-updates','↑'],['mindfulness','Mindfulness','✿']];
const label=k=>categories.find(c=>c[0]===k)?.[1]||(k==='missed'?'Gemiste taken':'Memento');
const defaults=()=>true;
const icon=k=>categories.find(c=>c[0]===k)?.[2]||'•';
const stamp=t=>new Date(t).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dialog=null,tab='inbox',state=null,message='',snoozeKey=null,editing=false,loading=false;
const sync=()=>{const next=integration.state();if(next.state)state=next.state;return next};
function badge(){if(!state)sync();const count=state?.history?.filter(r=>!r.read).length||0;document.querySelectorAll('[data-memento-bell]').forEach(b=>{b.dataset.unread=String(count);b.setAttribute('aria-label','Notificaties'+(count?', '+count+' ongelezen':''));});}
function bell(){const b=document.createElement('button');b.type='button';b.className='memento-nc-bell';b.dataset.mementoBell='';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';b.onclick=()=>open();return b}
function mount(){
 for(const host of document.querySelectorAll('.life-topline,.topbar .top-actions,#mementoStart .ms-brand')){
  if(!host.querySelector('[data-memento-bell]'))host.append(bell());
 }
 badge();
}
function close(){plugin.previewSound({sound:'silent'}).catch(()=>{});if(dialog?.open)dialog.close();}
async function open(key=null){
 if(integration.locked())return;
 if(dialog?.open){if(key){snoozeKey=key;render()}return}
 tab='inbox';message='';snoozeKey=key;editing=false;dialog=document.createElement('dialog');dialog.id='mementoNotificationCenter';dialog.setAttribute('aria-label','Notificaties');
 document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();dialog=null;editing=false;},{once:true});
 dialog.addEventListener('click',click);dialog.addEventListener('input',e=>{if(e.target.closest('[data-nc-settings]'))editing=true;});
 dialog.showModal();sync();render();
 try{state=await plugin.getNotificationState();badge();if(dialog?.open&&!editing)render()}catch(e){message=e.message;render();}
}
function sectionRow(r,planned=false){
 const key=esc(r.key),cat=esc(label(r.category)),time=stamp(r.at),status=planned?(r.snoozed?'Uitgesteld':'Gepland'):({posted:'Aangeboden aan Android',dispatching:'Aflevering onzeker',failed:'Niet aangeboden'}[r.status]||r.status);
 const actions=planned?'<button data-nc-snooze="'+key+'">Uitstellen</button>':(!r.read?'<button data-nc-read="'+key+'">Markeer gelezen</button>':'')+(['daily','tasks','appointments','routines','checkin','missed','mindfulness'].includes(r.category)?'<button data-nc-snooze="'+key+'">Uitstellen</button>':'');
 return '<article class="nc-card"><span class="nc-icon">'+esc(icon(r.category))+'</span><div><div class="nc-title">'+esc(r.title)+' '+(!planned&&!r.read?'<i aria-label="Ongelezen"></i>':'')+'</div><p>'+cat+' · '+esc(status)+'</p><small>'+esc(time)+'</small><div class="nc-actions">'+actions+'</div></div></article>';
}
function settingsHTML(){
 const p=state?.preferences||{},cats=p.categories||{},profiles=p.profiles||{};
 const catHTML=categories.map(([k,title])=>{const c=cats[k]||{};return '<details class="nc-setting"><summary><strong>'+esc(title)+'</strong><span>'+ ((c.enabled??defaults(k))?'Aan':'Uit') +'</span></summary><label class="nc-switch">Meldingen aan<input type="checkbox" name="'+k+'_enabled" '+((c.enabled??defaults(k))?'checked':'')+'></label><label>Geluid<select name="'+k+'_sound">'+[['default','Standaard'],['silent','Stil'],['android','Android'],['cashmere','Cashmere'],['prism','Prism'],['forest','Forest Awakening'],['memento','Memento (klassiek)']].map(([v,t])=>'<option value="'+v+'" '+((c.sound||'default')===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label class="nc-switch">Trillen<input type="checkbox" name="'+k+'_vibrate" '+((c.vibrate??['tasks','appointments','updates'].includes(k))?'checked':'')+'></label>'+(k==='appointments'?'<label>Herinneringen vooraf (minuten, komma gescheiden)<input name="lead" value="'+esc((c.leadMinutesList??(c.leadMinutes!==undefined&&c.leadMinutes!==30?[c.leadMinutes]:[1440,30,5])).join(','))+'"></label>':k==='routines'?'<label class="nc-switch">Een extra herinnering<input type="checkbox" name="routineExtra" '+(c.repeatOnce!==false?'checked':'')+'></label>':k==='daily'?'<label class="nc-switch">Avondoverzicht<input type="checkbox" name="evening" '+(c.evening?'checked':'')+'></label><label>Weerplaats (optioneel)<input name="weatherCity" maxlength="100" placeholder="Bijv. Beverwijk" value="'+esc(c.weatherCity||'')+'"></label><small>Alleen deze plaats wordt naar Open-Meteo gestuurd. Geen GPS of persoonlijke planning.</small>':k==='checkin'?'<label class="nc-switch">Wekelijkse terugblik<input type="checkbox" name="weekly" '+(c.weekly!==false?'checked':'')+'></label>':k==='mindfulness'?'<label>Interval (uren)<select name="mindInterval">'+[2,3,4,5].map(n=>'<option '+((c.intervalHours??3)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Sessieduur (minuten)<select name="mindDuration">'+[1,3,5,10,15].map(n=>'<option '+((c.durationMinutes??5)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label class="nc-switch">Rekening houden met afspraken en werkvensters<input type="checkbox" name="mindSmart" '+(c.smart!==false?'checked':'')+'></label>'+['O','M','N','V'].map(k=>'<label>Niet storen tijdens '+({O:'ochtenddienst',M:'middagdienst',N:'nachtdienst',V:'vrije dag'})[k]+' (bijv. 06:00-10:00,10:30-14:00)<input name="busy_'+k+'" value="'+esc((c.busyByShift?.[k]||[]).map(b=>b.start+'-'+b.end).join(','))+'"></label>').join(''):'')+'<div class="nc-actions"><button type="button" data-nc-preview="'+k+'">▶ Beluisteren</button><button type="button" data-nc-test="'+k+'">Testmelding</button></div></details>'}).join('');
 const shiftHTML=[['O','Ochtenddienst'],['M','Middagdienst'],['N','Nachtdienst'],['V','Vrije dag']].map(([k,t])=>{const c=profiles[k]||{};return '<details class="nc-setting"><summary><strong>'+t+'</strong><span>'+(c.wake?esc(c.wake+' – '+c.sleep):'Niet ingesteld')+'</span></summary><label>Wektijd<input type="time" name="'+k+'_wake" value="'+esc(c.wake||'')+'"></label><label>Bedtijd<input type="time" name="'+k+'_sleep" value="'+esc(c.sleep||'')+'"></label><small>Bedtijd vóór wektijd betekent de volgende kalenderdag. Laat beide leeg om dit profiel uit te schakelen.</small></details>'}).join('');
 return '<form data-nc-settings><label class="nc-switch nc-main-switch">Notificaties inschakelen<input type="checkbox" name="enabled" '+(p.enabled?'checked':'')+'></label><p class="nc-muted">Android: '+(state?.permission?'toegestaan':'niet toegestaan')+' · '+(state?.exact?'exacte alarmen mogelijk':'flexibele timing')+'</p><div class="nc-actions"><button type="button" data-nc-permission>Machtiging</button><button type="button" data-nc-system>Android</button><button type="button" data-nc-exact>Exacte alarmen</button></div><label class="nc-switch">Volledige vergrendelschermtekst<input type="checkbox" name="publicVisibility" '+(p.publicVisibility!==false?'checked':'')+'></label><h3>Diagnostiek</h3><div class="nc-muted">Laatste synchronisatie: '+(state?.diagnostics?.snapshotAt?esc(stamp(state.diagnostics.snapshotAt)):'Nog niet')+'<br>Projectie geldig tot: '+(state?.diagnostics?.snapshotUntil?esc(stamp(state.diagnostics.snapshotUntil)):'Onbekend')+'<br>Batterijoptimalisatie: '+(state?.diagnostics?.batteryExempt?'Uit voor Memento':'Android beheert achtergrondactiviteit')+'<br>Weer: '+esc(state?.diagnostics?.weather?.resolved||'Niet beschikbaar')+'</div><div class="nc-actions"><button type="button" data-nc-repair>Nu synchroniseren</button><button type="button" data-nc-battery>Batterijbeheer</button></div><h3>Categorieën</h3>'+catHTML+'<h3>Slaapvensters</h3><p class="nc-muted">Kies je eigen wektijd en bedtijd per dienst. Zonder ingesteld profiel worden geen adaptieve meldingen verzonnen.</p>'+shiftHTML+'<h3>Daguitzondering</h3><label>Datum<input type="date" name="overrideDay"></label><label>Wektijd<input type="time" name="overrideWake"></label><label>Bedtijd<input type="time" name="overrideSleep"></label><div class="nc-actions"><button type="button" data-nc-override>Daguitzondering opslaan</button><button type="button" data-nc-override-delete>Verwijderen</button></div><p class="nc-muted">'+Object.entries(p.overrides||{}).map(([d,o])=>esc(d+' · '+o.wake+' – '+o.sleep)).join('<br>')+'</p><button class="nc-primary" type="button" data-nc-save>Instellingen opslaan</button></form>';
}
function render(){
 if(!dialog?.open)return;
 const header='<header><div><small>MEMENTO</small><h2>Notificaties</h2></div><button data-nc-close aria-label="Sluiten">×</button></header><nav role="tablist">'+[['inbox','Inbox'],['planned','Gepland'],['settings','Instellingen']].map(([v,t])=>'<button role="tab" aria-selected="'+(v===tab)+'" data-nc-tab="'+v+'">'+t+'</button>').join('')+'</nav><p class="nc-feedback" role="status">'+esc(message||(!state?'Gegevens laden…':''))+'</p>';
 let body='';
 if(snoozeKey){body='<section class="nc-card nc-snooze"><div><h3>Herinnering uitstellen</h3><div class="nc-actions">'+[15,30,60].map(n=>'<button data-nc-minutes="'+n+'">'+(n===60?'1 uur':n+' min')+'</button>').join('')+'</div><label>Zelf kiezen (minuten)<input type="number" id="ncCustomMinutes" min="1" max="10080" value="45"></label><button data-nc-custom>Uitstellen</button> <button data-nc-cancel>Annuleren</button></div></section>';}
 if(tab==='inbox'){
  body+='<div class="nc-section-head"><strong>Laatste 30 dagen</strong><button data-nc-read-all>Alles gelezen</button></div>'+(state?.history?.length?state.history.map(r=>sectionRow(r)).join(''):'<p class="nc-empty">Nog geen meldingen.</p>')+'<button class="nc-quiet" data-nc-clear>Geschiedenis wissen</button>';
  const rejected=state?.actions?.filter(a=>a.status==='rejected')||[];
  if(rejected.length)body+='<p class="nc-muted">'+rejected.length+' verouderde widgetactie(s) niet uitgevoerd. Je gegevens zijn niet overschreven.</p>';
 }else if(tab==='planned'){
  body+='<p class="nc-muted">Geplande tijden zijn afhankelijk van Android-machtigingen en batterijbeheer.</p>'+(state?.planned?.length?state.planned.map(r=>sectionRow(r,true)).join(''):'<p class="nc-empty">Geen geplande meldingen. Controleer je slaapvensters en instellingen.</p>');
 }else body+=settingsHTML();
 dialog.innerHTML=header+'<div class="nc-body">'+body+'</div>';
}
async function act(fn){if(loading)return;loading=true;try{const result=await fn();if(result?.preferences)state=result;message='';}catch(e){message=e.message||'Actie mislukt';}finally{loading=false;badge();if(dialog?.open)render();}}
async function save(overrideAction=null){
 const form=dialog.querySelector('[data-nc-settings]'),p=state?.preferences||{},categoriesNext={},profiles={};
 const leadText=form.elements.lead.value.trim(),leadMinutesList=leadText?leadText.split(',').map(s=>Number(s.trim())):[];
 if(leadMinutesList.length>8||leadMinutesList.some(n=>!Number.isInteger(n)||n<0||n>10080)||leadText.split(',').some(s=>leadText&&!s.trim())){message='Controleer de afspraakherinneringen.';render();return;}
 const busyByShift={};for(const k of ['O','M','N','V']){const raw=form.elements['busy_'+k].value.trim();if(!raw)continue;const list=raw.split(',').map(v=>v.trim().split('-'));if(list.length>8||list.some(pair=>pair.length!==2||pair.some(v=>!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(v))||pair[0]===pair[1])){message='Controleer de werkvensters bij '+k;render();return;}busyByShift[k]=list.map(([start,end])=>({start,end}));}
 for(const [k] of categories)categoriesNext[k]={...(p.categories?.[k]||{}),enabled:form.elements[k+'_enabled'].checked,sound:form.elements[k+'_sound'].value,vibrate:form.elements[k+'_vibrate'].checked,...(k==='appointments'?{leadMinutesList}:k==='routines'?{repeatOnce:form.elements.routineExtra.checked}:k==='daily'?{evening:form.elements.evening.checked,weatherCity:form.elements.weatherCity.value.trim()}:k==='checkin'?{weekly:form.elements.weekly.checked}:k==='mindfulness'?{intervalHours:Number(form.elements.mindInterval.value),durationMinutes:Number(form.elements.mindDuration.value),smart:form.elements.mindSmart.checked,busyByShift}:{})};
 for(const k of ['O','M','N','V']){
  const wake=form.elements[k+'_wake'].value,sleep=form.elements[k+'_sleep'].value;if(!wake&&!sleep)continue;if(!wake||!sleep){message='Vul beide tijden in bij '+k;render();return;}
  profiles[k]={wake,sleep};
 }
 const overrides={...(p.overrides||{})},overrideDay=form.elements.overrideDay.value;
 if(overrideAction){if(!overrideDay){message='Kies een datum.';return;}if(overrideAction==='delete')delete overrides[overrideDay];else{const wake=form.elements.overrideWake.value,sleep=form.elements.overrideSleep.value;if(!wake||!sleep){message='Kies een wek- en bedtijd.';return;}overrides[overrideDay]={wake,sleep};}}
 const next={...p,enabled:form.elements.enabled.checked,publicVisibility:form.elements.publicVisibility.checked,categories:categoriesNext,profiles,overrides,enabledAt:p.enabledAt||Date.now()};
 await act(async()=>{state=await plugin.updatePreferences({preferences:next});editing=false;integration.schedule();return state});
}
async function snooze(minutes){if(!snoozeKey||!Number.isInteger(minutes)||minutes<1||minutes>10080)return;const key=snoozeKey;await act(async()=>{const r=await plugin.snooze({key,at:Date.now()+minutes*60000+1000});snoozeKey=null;integration.schedule();return r});}
function click(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.ncClose!==undefined){close();return}
 if(d.ncTab){if(editing&&!confirm('Niet-opgeslagen instellingen verwerpen?'))return;editing=false;tab=d.ncTab;render();return}
 if(d.ncSnooze){snoozeKey=d.ncSnooze;render();return}
 if(d.ncCancel!==undefined){snoozeKey=null;render();return}
 if(d.ncMinutes){snooze(Number(d.ncMinutes));return}
 if(d.ncCustom!==undefined){snooze(Number(dialog.querySelector('#ncCustomMinutes').value));return}
 if(d.ncSave!==undefined){save();return}
 if(d.ncOverride!==undefined){save('set');return}
 if(d.ncOverrideDelete!==undefined){save('delete');return}
 if(d.ncPermission!==undefined){act(()=>plugin.requestNotificationPermission());return}
 if(d.ncSystem!==undefined){plugin.openNotificationSettings();return}
 if(d.ncExact!==undefined){plugin.openExactAlarmSettings();return}
 if(d.ncBattery!==undefined){plugin.openBatterySettings();return}
 if(d.ncRepair!==undefined){if(editing){message="Sla je instellingen eerst op.";dialog.querySelector(".nc-feedback").textContent=message;return;}act(async()=>{await integration.refresh();return plugin.getNotificationState()});return;}
 if(d.ncPreview){const k=d.ncPreview,el=dialog.querySelector('[name="'+k+'_sound"]');let sound=el?.value||'default';if(sound==='default')sound=k==='mindfulness'?'forest':k==='appointments'?'prism':['tasks','routines'].includes(k)?'cashmere':['daily','checkin','backup'].includes(k)?'silent':'android';plugin.previewSound({sound}).catch(e=>{message=e.message;const feedback=dialog?.querySelector('.nc-feedback');if(feedback)feedback.textContent=message});return;}
 if(d.ncTest){if(editing){message='Sla je instellingen eerst op om de gekozen klank te testen.';dialog.querySelector('.nc-feedback').textContent=message;return;}act(()=>plugin.sendTestNotification({category:d.ncTest}));return}
 if(d.ncRead){act(async()=>{const r=await plugin.markRead({key:d.ncRead});integration.schedule();return r});return}
 if(d.ncReadAll!==undefined){act(async()=>{const r=await plugin.markRead({});integration.schedule();return r});return}
 if(d.ncClear!==undefined&&confirm('Zichtbare notificatiegeschiedenis wissen? Je appgegevens blijven intact.'))act(async()=>{const r=await plugin.clearHistory();integration.schedule();return r});
}
window.MementoNotificationCenter={open};
window.addEventListener('memento-native-notifications-state',()=>{sync();badge();if(dialog?.open&&!editing&&!loading)render()});
window.addEventListener('memento-pin-status',()=>{if(integration.locked())close()});
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
})();