/* Memento Life Assistant — explicit export, audited batch import and undo. */
(()=>{"use strict";
const Core=window.MementoAssistantCore;
if(!Core)return;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const PROMPT=[
"Analyseer deze Memento-export zorgvuldig. Maak een JSON-bestand als antwoord, zonder markdown:",
'{"format":"memento-life-assistant-proposal","version":1,"changes":[{"type":"task","id":"EXACT_ID","expected":{"category":"HUIDIGE_CATEGORIE","kind":"task","repeat":"none"},"set":{"category":"Huishouden","kind":"routine","repeat":"weekly"},"reason":"Korte onderbouwing"}]}',
"Gebruik uitsluitend bestaande id's, en uitsluitend velden uit de export. Vul bij ieder gewijzigd veld expected in met exact de huidige waarde. Maak alleen inhoudelijk goed onderbouwde voorstellen, geen fictieve taken.",
"Taakvelden: category (Huishouden, Huis & klussen, Administratie, Persoonlijk, Samen, Gezondheid, Werk), room (Keuken, Badkamer & toilet, Slaapkamer, Wasruimte, Hele huis), kind (task of routine), repeat (none, daily, weekly, monthly, quarterly, yearly, custom), repeatDays (1-3650), priority (boolean). Zet bij herhaling ook kind op routine.",
"Notities: type note, set uitsluitend collectionId op een bestaande verzameling-id uit de export, expected collectionId op huidige waarde. Bijlagen en dagboeken niet bewerken.",
"Boodschappen: type grocery, uitsluitend category; aankoopwensen alleen adviseren in je toelichting, nog niet automatisch bewerken.",
"Geen verwijderingen, samenvoegingen, nieuwe records of wijzigingen in data/afrondingsstatus. Bij twijfel overslaan. Vermeld reden per wijziging. Lever een te downloaden JSON-voorstel zodat ik dat in Memento kan importeren."
].join("\n\n");
let proposal=null, chosen=new Set();
function download(name,content){const url=URL.createObjectURL(new Blob([content],{type:"application/json;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function feedback(box,msg,error=false){box.textContent=msg;box.dataset.error=String(error);box.setAttribute("role",error?"alert":"status");}
function labelValue(v){return typeof v==="string"?v:JSON.stringify(v);}
function showBulkResult(message){
 // The guarded write already re-renders Leven. Keep the native settings disclosure
 // open after the glass decorator has wrapped the refreshed card.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const current=document.querySelector('#mementoAssistant');
  const disclosure=current?.closest('details.mg-fold');
  if(disclosure)disclosure.open=true;
  const status=current?.querySelector('#ma-status');
  if(status)feedback(status,message);
 }));
}
function mount(host,bridge){
 if(!host||!bridge)return;
 const section=document.createElement("section");section.id="mementoAssistant";section.className="life-panel ma-panel";
 section.className='ma-panel';
 section.innerHTML='<div data-ma-view="home"><div class="ma-hero"><svg viewBox="0 0 320 116" aria-hidden="true"><defs><radialGradient id="ma-glow"><stop stop-color="#829b65" stop-opacity=".4"/><stop offset="1" stop-color="#10241c" stop-opacity="0"/></radialGradient></defs><ellipse cx="160" cy="58" rx="120" ry="58" fill="url(#ma-glow)"/><ellipse cx="160" cy="58" rx="76" ry="39" fill="none" stroke="#79987b" opacity=".3" transform="rotate(-23 160 58)"/><ellipse cx="160" cy="58" rx="76" ry="39" fill="none" stroke="#79987b" opacity=".3" transform="rotate(23 160 58)"/><path d="M160 12Q164 48 202 58Q165 66 160 103Q155 66 118 58Q155 48 160 12Z" fill="#dcc48b"/><circle cx="87" cy="83" r="3" fill="#a5be9e"/><circle cx="230" cy="33" r="3" fill="#a5be9e"/></svg><h3>Inzicht in jezelf</h3></div><div class="ma-actions-group"><button type="button" class="ma-route ma-primary" data-ma-purpose="Weekreflectie"><span>✦</span><span><b>Weekreflectie</b><small>Verbanden en ontwikkelingen</small></span><i>›</i></button><button type="button" class="ma-route" data-ma-purpose="Vrije analyse"><span>◈</span><span>Vrije analyse</span><i>›</i></button></div><h4>ORGANISEREN</h4><div class="ma-actions-group"><button type="button" class="ma-route" data-ma-purpose="Organiseren"><span>☑</span><span>Gegevens organiseren</span><i>›</i></button><button type="button" class="ma-route" data-ma-open="import"><span>⇩</span><span>Voorstel importeren</span><i>›</i></button><button type="button" class="ma-route" id="ma-undo" hidden>Laatste wijzigingen herstellen</button></div><p class="ma-privacy">♧ Alleen delen met jouw toestemming</p></div>'+
 '<div data-ma-view="compose" hidden><div class="ma-subhead"><button type="button" data-ma-open="home" aria-label="Terug">‹</button><h3 id="ma-purpose"></h3></div><div id="ma-period"><div class="ms-segments"><button type="button" data-ma-range="7" aria-pressed="true">7 dagen</button><button type="button" data-ma-range="30">30 dagen</button><button type="button" data-ma-range="custom">Aangepast</button></div><div id="ma-dates" hidden><label>Vanaf<input type="date" id="ma-from"></label><label>Tot<input type="date" id="ma-to"></label></div></div><div class="ma-label"><small>ONDERDELEN</small><span id="ma-count"></span></div><div class="ma-prefs" role="group" aria-label="Gegevens voor analyse"></div><details class="ma-question"><summary>Eigen analysevraag (optioneel)</summary><label><textarea id="ma-question" aria-label="Eigen analysevraag" maxlength="2000" rows="2"></textarea></label></details><button type="button" class="life-btn life-btn-primary ma-main" data-ma="preview">Voorbeeld bekijken ›</button></div>'+
 '<div data-ma-view="preview" hidden><div class="ma-subhead"><button type="button" data-ma-open="compose" aria-label="Terug">‹</button><h3>Jouw analyse</h3></div><div id="ma-preview"></div><label class="ma-consent"><input type="checkbox" id="ma-consent"> Ik wil deze gegevens delen met ChatGPT.</label><button type="button" class="life-btn life-btn-primary ma-main" data-ma="share" hidden>Delen met ChatGPT</button><button type="button" class="life-btn life-btn-primary ma-main" data-ma="export">Analysebestand downloaden</button><button type="button" class="life-btn" data-ma-open="compose">Selectie aanpassen</button></div>'+
 '<div data-ma-view="import" hidden><div class="ma-subhead"><button type="button" data-ma-open="home" aria-label="Terug">‹</button><h3>Voorstel importeren</h3></div><label class="ma-file">Voorstelbestand kiezen (.json)<input type="file" id="ma-file" accept=".json,application/json"></label><div id="ma-review" class="ma-review" aria-live="polite"></div></div>'+
 '<p id="ma-status" class="ma-status" role="status"></p>';
 host.prepend(section);
 const $=s=>section.querySelector(s),notice=$("#ma-status"),review=$("#ma-review");
 const undoInfo=()=>{const u=bridge.undoInfo();$("#ma-undo").hidden=!u;$("#ma-undo").textContent=u?"Laatste wijzigingen herstellen ("+u.changes.length+")":"Laatste wijzigingen herstellen";};
 function renderReview(){
  review.replaceChildren();
  if(!proposal)return;
  let info;
  try{info=Core.prepare(bridge.read(),proposal)}catch(err){feedback(notice,err.message,true);return;}
  chosen=new Set(info.changes.map(c=>c.key));
  const head=document.createElement("p");head.className="ma-hint";head.textContent=info.total+" bruikbare voorstellen. Controleer hieronder, vink uitzonderingen uit en verwerk de rest in één keer.";review.append(head);
  if(!info.total){feedback(notice,"Dit bestand bevat geen veranderingen voor de huidige gegevens.");return;}
  const list=document.createElement("div");list.className="ma-review-list";
  for(const change of info.changes){
   const label=document.createElement("label");label.className="ma-change";
   const check=document.createElement("input");check.type="checkbox";check.checked=true;check.setAttribute("aria-label","Overnemen: "+change.label);
   check.addEventListener("change",()=>{if(check.checked)chosen.add(change.key);else chosen.delete(change.key);applyButton.disabled=!chosen.size;applyButton.textContent="Geselecteerde wijzigingen verwerken ("+chosen.size+")";});
   const detail=document.createElement("span");const title=document.createElement("strong");title.textContent=change.label+" · "+({task:"Taak",note:"Notitie",grocery:"Boodschap",wish:"Wens"}[change.type]||"");
   const fields=document.createElement("small");fields.textContent=Object.keys(change.after).map(k=>k+": "+labelValue(change.before[k])+" → "+labelValue(change.after[k])).join(" · ");
   const reason=document.createElement("small");reason.textContent=change.reason;
   detail.append(title,fields,reason);label.append(check,detail);list.append(label);
  }
  review.append(list);
  const applyButton=document.createElement("button");applyButton.type="button";applyButton.className="life-btn life-btn-primary ma-apply";applyButton.textContent="Geselecteerde wijzigingen verwerken ("+chosen.size+")";
  applyButton.addEventListener("click",()=>{
   if(!chosen.size)return;
   if(!confirm(chosen.size+" geselecteerde wijzigingen toepassen? Gegevens blijven bestaan. Je kunt deze bulkbewerking herstellen."))return;
   try{
    const n=bridge.apply(proposal,[...chosen]);
    proposal=null;chosen.clear();
    showBulkResult(n+" wijzigingen verwerkt. Je kunt alle items later afzonderlijk aanpassen.");
   }catch(e){feedback(notice,e.message,true);}
  });
  review.append(applyButton);
 }
 const domainLabels={sleep:'Slaap',mental:'Mentaal welzijn',physical:'Lichamelijke gezondheid',meditation:'Meditatie',care:'Verzorging',food:'Voeding',sport:'Sport',journal:'Dagboek',tasks:'Taken en routines',notes:'Notities',groceries:'Boodschappen',wishes:'Aankoopwensen'};
 const domainIcons={sleep:'☾',mental:'◈',physical:'♡',meditation:'♧',care:'✧',food:'♨',sport:'▥',journal:'▤',tasks:'☑',notes:'▧',groceries:'▦',wishes:'◇'};
 let purpose='Weekreflectie',range='7',selected=new Set(),prepared=null;
 const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d),get=k=>p.find(x=>x.type===k).value;return get('year')+'-'+get('month')+'-'+get('day')};
 function show(view){for(const node of section.querySelectorAll('[data-ma-view]'))node.hidden=node.dataset.maView!==view;feedback(notice,'');if(view!=='preview'){$('#ma-consent').checked=false;prepared=null;}for(let node=section;node;node=node.parentElement){if(node.scrollTop)node.scrollTop=0;}window.scrollTo(0,0);}
 function setRange(value){range=value;$('#ma-dates').hidden=value!=='custom';if(value!=='custom'){$('#ma-from').value=day(1-Number(value));$('#ma-to').value=day();}section.querySelectorAll('[data-ma-range]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.maRange===value)));}
 function renderSelection(){const keys=purpose==='Organiseren'?['tasks','notes','groceries','wishes']:Core.DOMAINS;$('.ma-prefs').innerHTML=keys.map(k=>'<label class="ma-option"><input type="checkbox" data-ma-part="'+k+'" '+(selected.has(k)?'checked':'')+'><span class="ma-option-icon">'+domainIcons[k]+'</span><span>'+domainLabels[k]+'</span></label>').join('');$('.ma-prefs').querySelectorAll('input').forEach(x=>x.onchange=()=>{x.checked?selected.add(x.dataset.maPart):selected.delete(x.dataset.maPart);count()});count();}
 function count(){$('#ma-count').textContent=selected.size+' geselecteerd';$('[data-ma="preview"]').disabled=!selected.size;}
 section.querySelectorAll('[data-ma-purpose]').forEach(x=>x.onclick=()=>{purpose=x.dataset.maPurpose;selected=new Set(purpose==='Weekreflectie'?['sleep','mental','physical','meditation','sport']:purpose==='Organiseren'?['tasks','notes']:[]);$('#ma-purpose').textContent=purpose;$('#ma-question').value='';$('#ma-period').hidden=purpose==='Organiseren';$('#ma-from').max=$('#ma-to').max=day();setRange('7');renderSelection();show('compose');});
 section.querySelectorAll('[data-ma-open]').forEach(x=>x.onclick=()=>show(x.dataset.maOpen));
 section.querySelectorAll('[data-ma-range]').forEach(x=>x.onclick=()=>setRange(x.dataset.maRange));
 $('[data-ma="preview"]').onclick=()=>{try{
  if(!selected.size)throw Error('Selecteer minstens één onderdeel.');
  const question=$('#ma-question').value.trim();
  prepared=purpose==='Organiseren'?{...Core.snapshot(bridge.read(),Object.fromEntries(['tasks','notes','groceries','wishes'].map(k=>[k,selected.has(k)]))),question,instruction:PROMPT}:Core.analysisSnapshot(bridge.read(),{domains:[...selected],from:$('#ma-from').value,to:$('#ma-to').value,question,purpose});
  if(JSON.stringify(prepared).length>1800000)throw Error('De gekozen export is te groot. Selecteer minder onderdelen.');
  const data=prepared.data||Object.fromEntries(Object.entries(prepared).filter(([k])=>selected.has(k)||k==='collections'));
  const box=$('#ma-preview');box.replaceChildren();const info=document.createElement('p');info.className='ma-hint';info.textContent=prepared.period?prepared.period.from+' – '+prepared.period.to:'Geselecteerde gegevens';box.append(info);
  for(const [k,value] of Object.entries(data)){const detail=document.createElement('details');detail.className='ma-preview-row';const summary=document.createElement('summary');summary.textContent=(domainLabels[k]||({dayContext:'Dagcontext',collections:'Verzamelingen'})[k]||k)+' · '+(Array.isArray(value)?value.length+' registraties':'Details');const content=document.createElement('div');content.className='ma-preview-content';const field=(key,val)=>{const row=document.createElement('div');row.className='ma-preview-field';const label=document.createElement('span');label.textContent=key.replace(/([a-z])([A-Z])/g,'$1 $2');const data=document.createElement('span');data.textContent=typeof val==='object'&&val!==null?JSON.stringify(val):String(val??'—');row.append(label,data);return row;};const records=Array.isArray(value)?value:[value];if(!records.length){const empty=document.createElement('small');empty.textContent='Geen registraties';content.append(empty);}for(const item of records){const group=document.createElement('section');group.className='ma-preview-record';if(item&&typeof item==='object'&&!Array.isArray(item))for(const [key,val] of Object.entries(item))group.append(field(key,val));else group.append(field('Waarde',item));content.append(group);}detail.append(summary,content);box.append(detail);}
  if(question){const p=document.createElement('p');p.textContent=question;box.append(p);}
  const raw=JSON.stringify(prepared,null,2),file=new File([raw],'memento-analyse.json',{type:'application/json'});let shareable=false;try{shareable=typeof navigator.share==='function'&&navigator.canShare?.({files:[file]})===true}catch{}
  $('[data-ma="share"]').hidden=!shareable;$('#ma-consent').checked=false;show('preview');
 }catch(e){feedback(notice,e.message,true)}};
 function ready(){if(!prepared||!$('#ma-consent').checked)throw Error('Bevestig eerst dat je de geselecteerde inhoud wilt delen.');return JSON.stringify(prepared,null,2);}
 $('[data-ma="export"]').onclick=()=>{try{download('memento-analyse-'+day()+'.json',ready());feedback(notice,'Analysebestand gedownload. Deel het bestand zelf met ChatGPT.');}catch(e){feedback(notice,e.message,true)}};
 $('[data-ma="share"]').onclick=async()=>{try{const file=new File([ready()],'memento-analyse-'+day()+'.json',{type:'application/json'});await navigator.share({files:[file],title:'Memento-analyse'});feedback(notice,'Deelactie afgerond.')}catch(e){if(e.name!=='AbortError')feedback(notice,'Delen niet beschikbaar. Download het analysebestand.',true)}};
 $("#ma-file").addEventListener("change",async e=>{
  try{
   const file=e.target.files?.[0];if(!file)return;
   if(file.size>2000000||!file.size)throw Error("Kies een JSON-voorstel van maximaal 2 MB.");
   const data=JSON.parse(await file.text());
   proposal=data;feedback(notice,"Voorstel ingelezen; nog niets gewijzigd.");renderReview();
  }catch(err){proposal=null;review.replaceChildren();feedback(notice,"Voorstel geweigerd: "+err.message,true);}
 });
 $("#ma-undo").addEventListener("click",()=>{
  const u=bridge.undoInfo();if(!u)return;
  if(!confirm("De laatste bulkbewerking terugdraaien? Alleen de aangepaste velden worden hersteld; andere wijzigingen blijven behouden."))return;
  try{
   const n=bridge.undo();
   proposal=null;
   showBulkResult(n+" wijzigingen hersteld.");
  }catch(e){feedback(notice,e.message,true);}
 });
 undoInfo();
}
window.MementoAssistant=Object.freeze({mount});
})();