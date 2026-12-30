(()=>{
'use strict';
const modes={notion:['Verwerken in Notion','Slim bewaren in het juiste hoofdkwartier'],brainstorm:['Brainstormen','Ideeën verkennen en kritisch verbeteren'],research:['Onderzoeken','Bronnen, mogelijkheden en onzekerheden'],plan:['Actieplan maken','Van idee naar concrete uitvoerbare stappen'],checklist:['Checklist maken','Korte afvinklijst zonder extra taakopslag'],summary:['Samenvatten','Van lange notitie naar helder overzicht'],ask:['Vraag het aan AI','Stel een vrije vraag over deze notitie']};
const groups=[
 ['Begrijpen','doc',['summary','explain','ask']],
 ['Verdiepen','search',['brainstorm','research','decide']],
 ['Reflecteren','message',['reflect','patterns']],
 ['Uitwerken','steps',['plan','checklist','actions']],
 ['Schrijven','doc',['improve','structure','shorter','translate']],
 ['Organiseren','notion',['organize','notion']],
];
const newModes={explain:'Uitleggen',decide:'Vergelijken & beslissen',reflect:'Reflecteren & analyseren',patterns:'Verbanden ontdekken',actions:'Van gedachte naar actie',improve:'Tekst verbeteren',structure:'Structureren',shorter:'Inkorten',translate:'Vertalen',organize:'Slim ordenen'};
for(const [id,title] of Object.entries(newModes))modes[id]=[title,''];
const parameters={explain:['Kennisniveau',['Beginner','Basiskennis','Gevorderd']],improve:['Stijl',['Eigen toon behouden','Zakelijk','Informeel','Helder en compact']],translate:['Doeltaal',['Engels','Nederlands','Duits','Frans','Deens','Spaans']]};
const focusModes=['ask','research','reflect','decide','patterns'];
const depthModes=['summary','research','brainstorm','explain','reflect','decide','patterns'];
const illustrations={sparkles:'<path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2Z"/><path d="m20 17 .7 2.3L23 20l-2.3.7L20 23l-.7-2.3L17 20l2.3-.7L20 17Z"/>',search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/>',steps:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',checks:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 11 3 3 6-6"/>',doc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',message:'<path d="M20 12a8 8 0 0 1-8 8 8.3 8.3 0 0 1-4-.98L3 21l1.9-5A8 8 0 1 1 20 12Z"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5.1.7c0 1.7-2.6 2.3-2.6 3.8M12 17h.01"/>',notion:'<path d="m5 4 14 1v15l-14-1V4Z"/><path d="m9 16V8l6 8V8"/>',back:'<path d="m15 18-6-6 6-6"/>',close:'<path d="M18 6 6 18M6 6l12 12"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',share:'<path d="m12 16 0-13m-5 5 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',home:'<path d="m3 10 9-7 9 7v10H3V10Z"/><path d="M9 20v-7h6v7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',knowledge:'<path d="M4 4h8a3 3 0 0 1 3 3v14H7a3 3 0 0 0-3-3V4Zm16 0h-5a3 3 0 0 0-3 3"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',plus:'<path d="M12 5v14M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/>',shield:'<path d="M12 2 4 5v6c0 5 3.7 8.5 8 11 4.3-2.5 8-6 8-11V5l-8-3Z"/><path d="m9 12 2 2 4-4"/>',folder:'<path d="M3 6h7l2 3h9v11H3V6Z"/>'};
function icon(name,size=21){return `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${illustrations[name]||illustrations.doc}</svg>`}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeLink=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048?u.href:''}catch{return ''}};
const notionLink=value=>{const href=safeLink(value);if(!href)return '';const u=new URL(href);return /(^|\.)(notion\.so|notion\.com)$/.test(u.hostname)&&u.pathname.length>6?href:''};
let api,dialog,hub;
let recentModes=[];
function note(){return api.read().notes.find(n=>n.id===hub.id&&!n.deletedAt)}
function snapshot(n){return JSON.stringify([n?.title,n?.body,n?.items,n?.document,n?.revision]);}
function contextBlocks(n){
 if(n.document?.blocks?.length)return n.document.blocks.map(b=>[b.id,(b.type==='check'?(b.checked?'[x] ':'[ ] '):'')+window.MementoKnowledgeCore.documentText({version:n.document.version,blocks:[b]})]);
 if(n.kind==='checklist'&&n.items?.length)return n.items.map(b=>[b.id,(b.done?'[x] ':'[ ] ')+b.text]);
 return [['body',n.body||'']];
}
function sourcesText(){return hub.sources.length?hub.sources.map(s=>s.kind+': '+s.value).join('\n\n'):'Geen';}
function build(){
 const n=note();if(!n)return '';
 const fields={TITEL:hub.title?n.title:'',INHOUD:contextBlocks(n).filter(([id])=>hub.blocks.includes(id)).map(([,text])=>text).join('\n\n'),BRONNEN:sourcesText(),VRAAG:focusModes.includes(hub.mode)?hub.question.trim():'',ACTUEEL:hub.actueel?'JA':'NEE'};
 if(hub.properties&&n.properties)fields.INHOUD+='\n\nEigenschappen: '+Object.entries(n.properties).map(([key,value])=>key+': '+value).join('; ');
 const old=window.MementoAIHubPrompts[hub.mode],additional=window.MementoAIHubAdditionalPrompts;
 let result=old?old.replace(/{{(TITEL|INHOUD|BRONNEN|VRAAG|ACTUEEL)}}/g,(_,key)=>fields[key]):
  [additional.shared,additional.modules[modes[hub.mode][0]],'Gekozen context',fields.TITEL,fields.INHOUD,fields.BRONNEN,fields.VRAAG].filter(Boolean).join('\n\n');
 if(hub.mode==='summary')result+='\n\nGewenst detailniveau: '+hub.detail+'.';
 if(hub.mode!=='summary'&&depthModes.includes(hub.mode))result+='\n\nGewenste diepgang: '+hub.detail+'.';
 if(old&&hub.mode!=='ask'&&fields.VRAAG)result+='\n\nFocus: '+fields.VRAAG;
 if(hub.instruction.trim())result+='\n\nEigen instructie: '+hub.instruction.trim();
 if(parameters[hub.mode])result+='\n\n'+parameters[hub.mode][0]+': '+(hub.parameter[hub.mode]||parameters[hub.mode][1][0])+'.';
 if(hub.mode==='notion'&&hub.actueel)result+='\n\nActueel-rubriek: '+hub.rubriek+'. Bij AI bepaalt: kies op basis van de beschikbare context zonder zelf een deadline te verzinnen.';
 if(old&&hub.mode!=='notion')result+='\n\nAanvullende afspraak voor vervolgvragen: stel maximaal één noodzakelijke samenhangende vraag tegelijk. Laat meerdere toepasselijke opties aanvinken én vrije tekst combineren. Als interactieve invoer niet beschikbaar is, geef een duidelijk tekstueel alternatief.';
 return result;
}
function prompt(){return hub.drafts[hub.mode]??build()}
function dirty(){return Object.hasOwn(hub.drafts,hub.mode)}
function status(message,error=false){const el=dialog.querySelector('#mementoNoteAIStatus');if(el){el.textContent=message;el.dataset.error=String(error)}}
function cards(){
 return '<div class="ai-hero ai-choose-source">'+icon('doc',21)+'<div><strong>'+esc(note().title)+'</strong><small>'+esc(note().body.slice(0,100))+'</small></div><button type="button" class="ai-edit" data-hub="edit" aria-label="Bewerk oorspronkelijke notitie">Bewerk</button></div>'+
 (hub.recent.length?'<div class="ai-recent"><strong>Recent</strong>'+hub.recent.map(card).join('')+'</div>':'')+
 '<div class="ai-groups">'+groups.map(([group,picture,keys])=>'<section><button class="ai-card" type="button" data-hub="group" data-group="'+esc(group)+'" aria-expanded="'+(hub.group===group)+'"><span class="ai-icon">'+icon(picture)+'</span><strong>'+group+'</strong><small class="ai-group-count">'+keys.length+'</small><b aria-hidden="true">'+(hub.group===group?'⌄':'›')+'</b></button>'+(hub.group===group?'<div>'+keys.map(card).join('')+'</div>':'')+'</section>').join('')+'</div>';
}
function card(key){return '<button type="button" class="ai-card ai-submode" data-hub="mode" data-mode="'+key+'"><strong>'+esc(modes[key][0])+'</strong><b aria-hidden="true">›</b></button>';}
function sourceList(){return hub.sources.map((s,i)=>'<span class="ai-source">'+esc(s.label)+' <button type="button" data-hub="remove-source" data-index="'+i+'" aria-label="Verwijder bron '+esc(s.label)+'">×</button></span>').join('')}
function sourceCount(){return hub.sources.length+(hub.title||hub.blocks.length||hub.properties?1:0);}
function contextPicker(){
 return '<div class="ai-context-picker"><label class="ai-check"><input type="checkbox" id="ai-context-title" '+(hub.title?'checked':'')+'>Titel · '+esc(note().title)+'</label>'+
 contextBlocks(note()).map(([id,text],i)=>'<label class="ai-check"><input type="checkbox" data-ai-context-block="'+esc(id)+'" '+(hub.blocks.includes(id)?'checked':'')+'><span>'+esc(text||'Blok '+(i+1))+'</span></label>').join('')+
 (note().properties?'<label class="ai-check"><input type="checkbox" id="ai-context-properties" '+(hub.properties?'checked':'')+'>Eigenschappen</label>':'')+'</div>'+
 '<p class="ai-hint">Bestanden, opnamen en afbeeldingen blijven op je toestel.</p>';
}
function sourcePicker(){
 return '<details class="ai-source-picker" open><summary>Notitie</summary><label>Andere Memento-notitie<select id="ai-source-note"><option value="">Kies bewust een notitie</option>'+api.read().notes.filter(n=>!n.deletedAt&&n.id!==hub.id).map(n=>'<option value="'+esc(n.id)+'">'+esc(n.title)+'</option>').join('')+'</select></label><button type="button" data-hub="add-note">Notitie toevoegen</button></details>'+
 '<details class="ai-source-picker"><summary>Link</summary><label>HTTPS- of Notion-link<input id="ai-source-link" type="url" inputmode="url" maxlength="2048" placeholder="https://…"></label><button type="button" data-hub="add-link">Link toevoegen</button></details>'+
 '<details class="ai-source-picker"><summary>Tekst</summary><label>Vrije tekst<textarea id="ai-source-text" rows="3" maxlength="10000"></textarea></label><button type="button" data-hub="add-text">Tekst toevoegen</button></details>'+statusMarkup();
}
function composer(){let extra='';
 if(depthModes.includes(hub.mode))extra+='<fieldset class="ai-field ai-depth"><legend>Diepgang</legend>'+['Kort','Normaal','Uitgebreid'].map(v=>'<label><input type="radio" name="ai-detail" value="'+v+'" '+(hub.detail===v?'checked':'')+'> '+v+'</label>').join('')+'</fieldset>';
 if(focusModes.includes(hub.mode))extra+='<label class="ai-field">'+(hub.mode==='ask'?'Mijn vraag':'Focus · optioneel')+'<textarea id="ai-question" rows="2" maxlength="10000" placeholder="'+(hub.mode==='ask'?'Wat wil je weten?':'Waar wil je op inzoomen?')+'">'+esc(hub.question)+'</textarea></label>';
 if(parameters[hub.mode]){const [label,choices]=parameters[hub.mode];extra+='<label class="ai-field">'+esc(label)+'<select id="ai-parameter">'+choices.map(x=>'<option'+(hub.parameter[hub.mode]===x?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>';}
 if(hub.mode==='notion')extra+='<label class="ai-check"><input id="ai-actueel" type="checkbox" '+(hub.actueel?'checked':'')+'><span><strong>Ook in Actueel</strong><small>Extra verwijzing; de inhoud blijft in het juiste hoofdkwartier.</small></span></label>'+(hub.actueel?'<label class="ai-field">Rubriek in Actueel (optioneel)<select id="ai-rubriek">'+['AI bepaalt','Nu oppakken','Binnenkort','Wachten op'].map(x=>'<option '+(hub.rubriek===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>':'');
 return '<div class="ai-selected"><strong>'+modes[hub.mode][0]+'</strong><small>'+modes[hub.mode][1]+'</small></div><div class="ai-hero"><span aria-hidden="true">'+icon('doc',21)+'</span><div><strong>'+esc(note().title)+'</strong><small>'+esc(note().body.slice(0,100))+'</small></div></div><button type="button" class="ai-edit" data-hub="edit">Bewerk oorspronkelijke notitie</button>'+extra+
 '<div class="ai-context-picker"><button type="button" class="ai-card" data-hub="context">'+icon('doc')+'<span><strong>Context</strong><small>'+sourceCount()+' '+(sourceCount()===1?'bron':'bronnen')+' · '+hub.blocks.length+' '+(hub.blocks.length===1?'blok':'blokken')+'</small></span><b aria-hidden="true">›</b></button><div class="ai-sources">'+sourceList()+'</div><button type="button" class="ai-back" data-hub="sources">＋ Bron toevoegen</button></div>'+
 '<details class="ai-field ai-source-picker"><summary>Eigen instructie</summary><label>Toevoeging<textarea id="ai-instruction" rows="2" maxlength="10000">'+esc(hub.instruction)+'</textarea></label></details>'+statusMarkup();
}
function statusMarkup(){return '<p id="mementoNoteAIStatus" role="status" aria-live="polite"></p>';}
function preview(){
 const words=prompt().trim().split(/\s+/).filter(Boolean).length,count=sourceCount();
 return '<button type="button" data-hub="compose" class="ai-back">‹ Instellingen</button><div class="ai-preview-summary"><strong>'+esc(modes[hub.mode][0])+'</strong><small>'+count+' '+(count===1?'bron':'bronnen')+' · <span id="ai-word-count">'+words+'</span> woorden</small></div>'+
 (hub.stale?'<p class="ai-hint">De geselecteerde gegevens zijn gewijzigd. Stel de opdracht opnieuw samen voordat je deze deelt.</p>':'')+
 '<label class="ai-field">Exacte deeltekst<textarea id="mementoNoteAIPreview" rows="8" spellcheck="false">'+esc(prompt())+'</textarea></label>'+(dirty()||hub.stale?'<button type="button" class="ai-back" data-hub="regenerate">Opnieuw samenstellen</button>':'')+
 '<label class="ai-check ai-review"><input id="ai-handoff-confirm" type="checkbox" '+(hub.handoffConfirmed?'checked':'')+(hub.stale?' disabled':'')+'>Ik heb de opdracht en gedeelde gegevens gecontroleerd.</label>'+statusMarkup();
}
function confirmScreen(){return '<div class="ai-selected"><strong>Verwerking bevestigen</strong><small>Alleen na werkelijk gecontroleerde verwerking in Notion</small></div><p class="ai-hint">Memento kan Notion niet zelf controleren. Controleer de opgeslagen pagina eerst in Notion. Bevestig alleen als de juiste pagina met je notitie is opgeslagen.</p><label class="ai-field">Notion-paginalink<input id="ai-notion-link" type="url" inputmode="url" maxlength="2048" placeholder="https://app.notion.com/p/..." value="'+esc(hub.notionLink)+'"></label><label class="ai-check"><input id="ai-notion-confirm" type="checkbox" '+(hub.confirmed?'checked':'')+'>Ik heb de pagina in Notion geopend en de inhoud gecontroleerd.</label><p id="mementoNoteAIStatus" role="status" aria-live="polite"></p>'}
function resultForm(){
 const life=api.read(),core=window.MementoKnowledgeCore;
 return '<label class="ai-field">Antwoord<textarea id="ai-result-body" rows="8" maxlength="20000">'+esc(hub.answer)+'</textarea></label>'+(hub.screen==='review'?'<label class="ai-field">Titel<input id="ai-result-title" maxlength="180" value="'+esc(hub.resultTitle)+'"></label><label class="ai-field">Bestemming<select id="ai-result-destination"><option value="inbox">Inbox</option>'+life.knowledge.collections.filter(c=>core.activeCollection(life,c.id)&&!c.special).map(c=>'<option value="'+esc(c.id)+'" '+(hub.destination===c.id?'selected':'')+'>'+esc(core.collectionPath(life,c.id))+'</option>').join('')+'</select></label>':'')+'<p id="mementoNoteAIStatus" role="status" aria-live="polite"></p>';
}
function render(){
 const n=note();if(!n){api.close();return;}
 const body={choose:cards,confirm:confirmScreen,compose:composer,preview,context:contextPicker,sources:sourcePicker,answer:resultForm,review:resultForm}[hub.screen]();
 const button=(label,action,primary=false)=>'<button type="button" class="life-btn'+(primary?' life-btn-primary':'')+'" data-hub="'+action+'">'+label+'</button>';
 const answer=button('Ontvangen antwoord toevoegen','answer');
 const footer=hub.screen==='compose'?button('Controleer opdracht','preview',true)+answer+(hub.mode==='notion'?button('Verwerking bevestigen','confirm-screen'):''):
  hub.screen==='preview'?button('Kopieer prompt','copy')+button('Android delen','share')+button('Open ChatGPT','open',true)+answer:
  hub.screen==='context'?button('Gereed','context-done',true):hub.screen==='sources'?button('Terug naar opdracht','compose') :
  hub.screen==='confirm'?button('Link bewaren en archiveren','archive',true):hub.screen==='answer'?button('Antwoord controleren','review',true):hub.screen==='review'?button('Bewaar als notitie','save-result',true):'';
 api.show({choose:'AI Hub',confirm:'Verwerking bevestigen',compose:modes[hub.mode][0],preview:'Opdracht controleren',context:'Context selecteren',sources:'Bron toevoegen',answer:'Antwoord toevoegen',review:'Resultaat bewaren'}[hub.screen],'',body,footer);
 const panel=dialog.querySelector('.life-dialog-panel');panel.dataset.aiScreen=hub.screen;
 if(!['choose','preview'].includes(hub.screen)){const head=dialog.querySelector('.life-dialog-head');head.insertAdjacentHTML('afterbegin','<button type="button" class="ai-header-back" data-hub="'+(hub.screen==='review'?'answer':hub.screen==='compose'?'back':'compose')+'" aria-label="Terug">'+icon('back',20)+'</button>');}
}
function sync(){hub.handoffConfirmed=false;const box=dialog.querySelector('#ai-handoff-confirm');if(box)box.checked=false;if(dirty()){hub.stale=true;return;}const preview=dialog.querySelector('#mementoNoteAIPreview');if(preview)preview.value=build();}
function checkPrompt(){if(hub.stale||snapshot(note())!==hub.snapshot){status('De bronselectie is gewijzigd. Stel de prompt opnieuw samen.',true);return '';}if(!hub.handoffConfirmed){status('Controleer en bevestig eerst de te delen tekst.',true);return '';}if(hub.mode==='ask'&&!hub.question.trim()){status('Stel eerst een vraag.',true);dialog.querySelector('#ai-question')?.focus();return ''}const p=prompt().trim();if(!p){status('Schrijf eerst een opdracht.',true);return ''}return p}
async function copy(){const p=checkPrompt();if(!p)return;let ok=false;try{await navigator.clipboard.writeText(p);ok=true}catch{}if(!ok)try{const field=dialog.querySelector('#mementoNoteAIPreview');field.focus();field.select();ok=document.execCommand('copy')}catch{}status(ok?'Prompt gekopieerd.':'Kopiëren mislukt; selecteer de prompt handmatig.',!ok)}
async function click(e){const b=e.target.closest('[data-hub]');if(!b||!hub||!dialog.contains(b))return;const action=b.dataset.hub;
 if(action==='close'){api.close();return}if(action==='back'){hub.screen='choose';render();return}if(action==='compose'){hub.screen='compose';render();return}if(action==='mode'){if(!Object.hasOwn(modes,b.dataset.mode))return;hub.mode=b.dataset.mode;recentModes=[hub.mode,...recentModes.filter(x=>x!==hub.mode)].slice(0,3);hub.recent=recentModes;hub.screen='compose';hub.stale=snapshot(note())!==hub.snapshot;hub.handoffConfirmed=false;render();return}
 if(action==='group'){hub.group=hub.group===b.dataset.group?'':b.dataset.group;render();return;}
 if(action==='context'||action==='sources'||action==='context-done'){hub.screen=action==='context-done'?'compose':action;render();return;}
 if(action==='preview'){
  if(hub.mode==='ask'&&!hub.question.trim()){status('Vul eerst je vraag in.',true);dialog.querySelector('#ai-question')?.focus();return;}
  if(!sourceCount()&&!(focusModes.includes(hub.mode)&&hub.question.trim())){status('Selecteer inhoud of voeg een vraag toe.',true);return;}
  hub.screen='preview';hub.handoffConfirmed=false;render();return;
 }
 if(action==='answer'){hub.screen='answer';render();return;}
 if(action==='review'){
  if(!hub.answer.trim()){status('Voeg eerst een antwoord toe.',true);return;}
  if(!hub.resultTitle)hub.resultTitle=modes[hub.mode][0]+' · '+note().title.slice(0,145);
  hub.screen='review';render();return;
 }
 if(action==='save-result'){
  const core=window.MementoKnowledgeCore,id=hub.resultId||=(core.uid()),sourceId=hub.id;
  if(!hub.answer.trim()||hub.answer.length>20000||!hub.resultTitle.trim()){status('Controleer de titel en inhoud.',true);return;}
  const ok=api.write(life=>{
   if(life.notes.some(n=>n.id===id))return;
   if(!life.notes.some(n=>n.id===sourceId&&!n.deletedAt))throw Error('Bronnotitie is niet meer beschikbaar.');
   const n=core.makeNote({title:hub.resultTitle,body:hub.answer,collectionId:hub.destination},life);
   n.id=id;n.links=[{kind:'note',id:sourceId}];core.validateNote(life,n);life.notes.unshift(n);
  });
  if(!ok){status('Opslaan mislukt. Je antwoord blijft behouden.',true);return;}
  hub.resultId=null;hub.answer='';hub.resultTitle='';api.close();api.showNote(id);return;
 }
 if(action==='edit'){const id=hub.id;api.close();api.edit(id);return}
 if(action==='remove-source'){hub.sources.splice(Number(b.dataset.index),1);sync();render();return}
 if(action==='add-note'){const id=dialog.querySelector('#ai-source-note').value,n=api.read().notes.find(x=>x.id===id&&!x.deletedAt);if(!n){status('Kies eerst een notitie.',true);return}if(hub.sources.some(s=>s.kind==='Memento'&&s.id===id)){status('Deze bron is al toegevoegd.',true);return}hub.sources.push({kind:'Memento',id,label:n.title,value:n.title+'\n'+n.body});sync();hub.screen='compose';render();return}
 if(action==='add-link'){const href=safeLink(dialog.querySelector('#ai-source-link').value.trim());if(!href){status('Gebruik een geldige HTTPS-link van maximaal 2048 tekens.',true);return}hub.sources.push({kind:'Link',label:new URL(href).hostname,value:href});sync();hub.screen='compose';render();return}
 if(action==='add-text'){const value=dialog.querySelector('#ai-source-text').value.trim();if(!value){status('Vul eerst tekst in.',true);return}hub.sources.push({kind:'Toelichting',label:value.slice(0,32),value});sync();hub.screen='compose';render();return}
 if(action==='regenerate'){if(dirty()&&!confirm('Handmatige promptwijzigingen vervangen door de nieuwste opgeslagen notitie?'))return;delete hub.drafts[hub.mode];hub.snapshot=snapshot(note());hub.stale=false;hub.handoffConfirmed=false;render();return}
 if(action==='copy'){copy();return}
 if(action==='share'){
  const p=checkPrompt();if(!p)return;
  if(typeof navigator.share!=='function'){status('Android delen is niet beschikbaar. Gebruik Kopieer prompt.',true);return;}
  navigator.share({title:'Memento · AI Hub',text:p}).then(()=>status('Deelmenu gesloten.')).catch(error=>status(error?.name==='AbortError'?'Delen geannuleerd.':'Delen mislukt.',error?.name!=='AbortError'));return;
 }
 if(action==='open'){
  const p=checkPrompt();if(!p)return;
  if(!navigator.onLine){status('Je bent offline. Kopieer de prompt en probeer later opnieuw.',true);return;}
  try{await navigator.clipboard.writeText(p);}catch{status('Kopieer de prompt handmatig vóór je ChatGPT opent.',true);return;}
  window.open('https://chatgpt.com/','_blank','noopener,noreferrer');hub.screen='answer';render();status('Prompt gekopieerd. Plak deze in ChatGPT.');return;
 }
 if(action==='confirm-screen'){hub.screen='confirm';render();return}
 if(action==='archive'){const href=notionLink(hub.notionLink);if(!href||!hub.confirmed){status('Controleer de Notion-paginalink en bevestig de opgeslagen inhoud.',true);return}const current=note();if(!current){status('Notitie niet beschikbaar.',true);return}if(current.archived&&current.notionUrl){if(current.notionUrl!==href){status('Deze notitie heeft al een andere Notion-link. Controleer deze eerst.',true);return}api.close();api.showNote(hub.id);return}const expected=JSON.stringify(current);const ok=api.write(life=>{const target=life.notes.find(n=>n.id===hub.id&&!n.deletedAt);if(!target||JSON.stringify(target)!==expected)throw Error('Notitie is elders gewijzigd. Archivering is niet opgeslagen.');window.MementoKnowledgeCore.updateNote(life,target.id,{archived:true});target.notionUrl=href;});if(!ok){status('Opslaan mislukt. De notitie en je link zijn behouden; probeer opnieuw.',true);return}api.close();api.showNote(hub.id);return}
}
function input(e){if(!hub||!dialog.contains(e.target))return;const id=e.target.id;if(id==='mementoNoteAIPreview'){hub.drafts[hub.mode]=e.target.value;hub.handoffConfirmed=false;const box=dialog.querySelector('#ai-handoff-confirm');if(box)box.checked=false;dialog.querySelector('#ai-word-count').textContent=String(e.target.value.trim().split(/\s+/).filter(Boolean).length);return}if(id==='ai-question'){hub.question=e.target.value;sync();return}if(id==='ai-instruction'){hub.instruction=e.target.value;sync();return}if(id==='ai-result-body')hub.answer=e.target.value;if(id==='ai-result-title')hub.resultTitle=e.target.value;if(id==='ai-notion-link'){hub.notionLink=e.target.value;hub.confirmed=false;const box=dialog.querySelector('#ai-notion-confirm');if(box)box.checked=false;return}}
function change(e){if(!hub||!dialog.contains(e.target))return;const id=e.target.id;if(id==='ai-handoff-confirm'){hub.handoffConfirmed=e.target.checked;return;}if(id==='ai-result-destination'){hub.destination=e.target.value;return;}if(id==='ai-parameter'){hub.parameter[hub.mode]=e.target.value;sync();return;}if(id==='ai-context-title'||id==='ai-context-properties'||e.target.dataset.aiContextBlock){if(id==='ai-context-title')hub.title=e.target.checked;else if(id==='ai-context-properties')hub.properties=e.target.checked;else{const key=e.target.dataset.aiContextBlock;hub.blocks=e.target.checked?[...new Set([...hub.blocks,key])]:hub.blocks.filter(x=>x!==key);}sync();return;}if(id==='ai-actueel'){hub.actueel=e.target.checked;sync();render()}else if(id==='ai-rubriek'){hub.rubriek=e.target.value;sync()}else if(id==='ai-notion-confirm'){hub.confirmed=e.target.checked}else if(e.target.name==='ai-detail'){hub.detail=e.target.value;sync()}}
window.MementoAIHub={open(id,options){api=options;dialog=options.dialog;const n=options.read().notes.find(x=>x.id===id&&!x.deletedAt);if(!n)return false;if(hub?.id===id){hub.screen='choose';hub.handoffConfirmed=false;hub.stale=hub.stale||snapshot(n)!==hub.snapshot;hub.confirmed=false;if(!Object.keys(hub.drafts).length)hub.snapshot=snapshot(n)}else hub={id,screen:'choose',mode:'notion',group:'',recent:recentModes,parameter:{},title:false,blocks:[],properties:false,handoffConfirmed:false,answer:'',resultTitle:'',resultId:null,destination:'inbox',drafts:{},sources:[],question:'',instruction:'',detail:'Normaal',actueel:false,rubriek:'AI bepaalt',notionLink:n.notionUrl||'',confirmed:false,snapshot:snapshot(n),stale:false};if(!dialog.dataset.aiHubBound){dialog.addEventListener('click',click);dialog.addEventListener('input',input);dialog.addEventListener('change',change);dialog.dataset.aiHubBound='true'}render();return true}};
})();
