/* Memento Notities UI. Mounts within the existing Life view; no network access. */
(function(root){
"use strict";
const C=root.MementoKnowledgeCore,S=root.MementoKnowledgeStore,ArtUI=root.MementoKnowledgeCoverUI;
if(!C)return;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iconPaths={
 folder:'M3 7h7l2 2h9v11H3z M3 7V4h7l2 3',route:'M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M7 17h8a4 4 0 0 0 0-8h-6a3 3 0 0 1 0-6h8',
 journal:'M5 3h14v18H5z M3 7h4 M3 12h4 M3 17h4 M10 8h5 M10 12h5',house:'M3 11 12 3l9 8 M5 10v11h5v-7h4v7h5V10',
 'book-open':'M12 5v16 M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 1-3-2-6-2-9-1z',heart:'M20 5c-3-3-6 0-8 2-2-2-5-5-8-2-5 5 2 10 8 15 6-5 13-10 8-15',
 person:'M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M4 21v-3c0-7 16-7 16 0v3',lightbulb:'M9 18h6 M9 21h6 M8 15c-7-7 0-15 7-11 5 3 3 8 1 11l-1 3H9z',
 'folder-kanban':'M3 6h7l2 2h9v13H3z M7 11v6 M12 11v3 M17 11v8',tools:'M14 4a5 5 0 0 0-6 6L3 18l3 3 8-7a5 5 0 0 0 6-6l-4 3-3-3z',
 devices:'M3 4h18v12H3z M8 21h8 M12 16v5',pet:'M7 11 4 4l7 3h2l7-3-3 7c5 12-15 12-10 0 M9 14h.01 M15 14h.01 M11 17h2',
 recipe:'M4 5h16v16H4z M8 9h8 M8 13h8 M8 17h5',drink:'M4 3h16l-8 9z M12 12v9 M8 21h8',travel:'M4 7h16v14H4z M9 7V3h6v4 M8 11v6 M16 11v6',
 document:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h6',search:'M15 9a6 6 0 1 0-12 0 6 6 0 0 0 12 0 M14 14l7 7',
 music:'M9 18V5l12-2v13 M3 18a3 3 0 1 0 6 0 3 3 0 0 0-6 0 M15 16a3 3 0 1 0 6 0 3 3 0 0 0-6 0',camera:'M3 7h5l2-3h4l2 3h5v14H3z M16 14a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
 fitness:'M3 8v8 M6 5v14 M6 12h12 M18 5v14 M21 8v8',leaf:'M4 20C-2 5 10 3 21 3c0 12-3 19-15 15 M4 20 16 8'
};
const iconLabels={folder:'Map',route:'Route',journal:'Dagboek',house:'Huis','book-open':'Boek',heart:'Hart',person:'Persoon',lightbulb:'Lampje','folder-kanban':'Projecten',tools:'Gereedschap',devices:'Apparaten',pet:'Huisdier',recipe:'Recept',drink:'Dranken',travel:'Reizen',document:'Document',search:'Onderzoek',music:'Muziek',camera:'Camera',fitness:'Fitness',leaf:'Natuur',lantern:'Lantaarn',compass:'Kompas',archive:'Archiefkast',sofa:'Zitbank',chef:'Koksmuts',herbs:'Kruiden',project:'Ontwerpkaart',scroll:'Documentenrol',reference:'Naslagwerk',palette:'Palet',notebook:'Notitieboek',books:'Boekenstapel',sun:'Zon',tasks:'Checklist',agenda:'Kalender',groceries:'Mand',star:'Ster',image:'Landschap'};
const iconAliases={'flask-conical':'recipe',sparkles:'lightbulb','file-text':'document','panels-top-left':'folder-kanban'};
function symbol(id){const key=iconAliases[id]||id;return root.MementoIllustratedIcons?.svg(key)||'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(iconPaths[key]||iconPaths.folder)+'"/></svg>';}

function collectionIconChoices(d){
 const I=root.MementoIllustratedIcons,source=I?.sourceDefaults[d.id],preferred=I?.categoryDefaults[d.id];
 const entries=Object.entries(iconLabels).filter(([id])=>id!==source||!preferred);
 if(preferred&&source)entries.unshift([source,iconLabels[preferred]||iconLabels[source]]);
 return entries.map(([id,label])=>{
  const art=preferred&&id===source?I.svg(preferred):symbol(id);
  return '<button type="button" data-kc="choose-icon" data-id="'+id+'" aria-label="'+label+'" aria-pressed="'+(d.icon===id)+'">'+art+'<span>'+label+'</span></button>';
 }).join('');
}

const kindNames={note:"Notitie",link:"Link",recipe:"Recept",checklist:"Checklist",pdf:"PDF",image:"Afbeelding"};
const readable=d=>{try{return new Date(d).toLocaleDateString("nl-NL",{day:"numeric",month:"short"});}catch{return ""}};
function safeURL(s){try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}}
function htmlInline(input){
 let result=esc(input);
 result=result.replace(/\[([^\]]{1,120})\]\((https?:\/\/[^\s)]+)\)/g,(full,title,url)=>safeURL(url)?'<a href="'+esc(safeURL(url))+'" target="_blank" rel="noopener noreferrer">'+title+"</a>":full);
 result=result.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g,"$1<em>$2</em>").replace(/&#96;([^&\n]+)&#96;/g,"<code>$1</code>");
 return result;
}
function markdown(value){
 const lines=String(value||"").split(/\r?\n/);let inList=false;
 const blocks=[];
 for(const line of lines){
  const t=line.trim();if(!t){if(inList){blocks.push("</ul>");inList=false;}continue;}
  const list=/^[-*]\s+(.+)$/.exec(t);
  if(list){if(!inList){blocks.push("<ul>");inList=true;}blocks.push("<li>"+htmlInline(list[1])+"</li>");continue;}
  if(inList){blocks.push("</ul>");inList=false;}
  const head=/^(#{1,3})\s+(.+)$/.exec(t);
  if(head){blocks.push("<h"+Math.min(4,head[1].length+2)+">"+htmlInline(head[2])+"</h"+Math.min(4,head[1].length+2)+">");continue;}
  if(t.startsWith("> ")){blocks.push("<blockquote>"+htmlInline(t.slice(2))+"</blockquote>");continue;}
  blocks.push("<p>"+htmlInline(line)+"</p>");
 }
 if(inList)blocks.push("</ul>");
 return blocks.join("")||'<p class="kc-muted">Nog geen inhoud</p>';
}
const btn=(text,action,id="",primary=false)=>'<button type="button" class="kc-btn'+(primary?" kc-primary":"")+'" data-kc="'+action+'" data-id="'+esc(id)+'">'+text+"</button>";
let centralQuery="",centralType="",centralCollection="",centralStatus="active";
let focusWriting=false,journalSearch="",recipeFactor=1,journalHome=null;
const recipeChecks=new Map();
let collectionReturnHome=false,collectionReturnManage=false;
let colDraft=null,sortState=null,journalFilter="",migrationBusy=false,filtersExpanded=false;
let quickDraft="",quickListening=false;
let diaryDictating=false;
let diaryKeyboardBase=0;
let host=null,bridge=null,screen="home",collectionId="inbox",selectedId="",query="",kindFilter="",tagFilter="",sort="recent",viewOverride="",editing=null,dirty=false,aiEditMode=false,timer=0,notice="",fileUrl="",fileId="",fileRecord=null,linkQuery="";
let newNoteReturn=null,lastRenderedRoute="";
// Browser history contains only view identifiers, never note bodies or stored data.
const historySession=String(Date.now()),notesTrail=[];
let notesIndex=-1,restoreTransientBack=0;
const historyScreens=new Set(['home','collection','detail','smart-detail','all','inbox','archive','trash','pinned','search','collections']);
const listPages=new Map();
const LIST_PAGE_SIZE=30;
function pagedNotes(items,scope,signature,enabled=true){
 const key=JSON.stringify(signature),old=listPages.get(scope),pages=Math.max(1,Math.ceil(items.length/LIST_PAGE_SIZE));
 const page=enabled&&old?.key===key?Math.max(0,Math.min(old.page,pages-1)):0;
 listPages.set(scope,{key,page,pages:enabled?pages:1});
 const rows=enabled?items.slice(page*LIST_PAGE_SIZE,(page+1)*LIST_PAGE_SIZE):items;
 const controls=enabled&&pages>1?'<nav class="kc-page-nav" aria-label="Paginering"><button type="button" class="kc-btn" data-kc="page-notes" data-id="'+esc(scope)+'" data-page-step="-1" '+(page===0?'disabled':'')+'>Vorige</button><span role="status">'+(page*LIST_PAGE_SIZE+1)+'–'+Math.min(items.length,(page+1)*LIST_PAGE_SIZE)+' van '+items.length+'</span><button type="button" class="kc-btn" data-kc="page-notes" data-id="'+esc(scope)+'" data-page-step="1" '+(page===pages-1?'disabled':'')+'>Volgende</button></nav>':'';
 return {rows,controls};
}
function listPage(items,variant='',enabled=true){return pagedNotes(items,'notes',[screen,screen==='collection'?collectionId:'',query,kindFilter,tagFilter,sort,viewOverride,variant],enabled);}
function resetListFilters(){inboxClear(true);listPages.delete('notes');filtersExpanded=false;smartSearchOpen=false;query="";kindFilter="";tagFilter="";viewOverride="";sort="recent";}
function routeKey(s=screen,cid=collectionId,nid=selectedId){return s+(s==='collection'?':'+cid:s==='smart-detail'?':'+cid+':'+nid:s==='detail'?':'+nid:'');}
function listContext(s,cid,nid){return ['collection','smart-detail','detail'].includes(s)?cid:s;}
function rememberListRoute(){const r=notesTrail[notesIndex];if(!r||!['home','collection','all','inbox','archive','trash','pinned','search'].includes(screen))return;r.list={recentOpen:host?.querySelector('[data-action=recent]')?.getAttribute('aria-expanded')==='true',query,kindFilter,tagFilter,sort,viewOverride,filtersExpanded,smartSearchOpen,page:listPages.has('notes')?{...listPages.get('notes')}:null,inboxExpanded,inboxProcessing,inboxSeen:[...inboxSeen],inboxTotal,scrollY:root.scrollY||0,inboxY:host?.querySelector('.kc-inbox-scroll')?.scrollTop||0};}
function backToPreviousRoute(){const prior=notesTrail[notesIndex-1];if(!prior)return false;root.history.go(-1);return true;}
function readerReturnScreen(){const last=notesTrail[notesIndex];return last?.selectedId===selectedId&&last.screen==='smart-detail'?'smart-detail':'detail';}
let recentReads=[];
function portalRecent(life){
 const active=life.notes.filter(n=>!n.journal&&!n.archived&&!n.deletedAt)
  .sort((a,b)=>String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||'')));
 const byId=new Map(active.map(n=>[n.id,n]));
 return [...new Set([...recentReads,...byId.keys()])].filter(id=>byId.has(id)).slice(0,8).map(id=>byId.get(id));
}
function openRead(id){if(!inboxGuard())return;rememberListRoute();inboxClear();if(selectedId!==id)recipeFactor=1;const n=read().notes.find(x=>x.id===id);const smart=screen==='collection'&&n&&workspaceReady()&&C.memberships(read(),n).includes(collectionId)&&W.smartConfig(read(),collectionId)&&!W.smartConfig(read(),collectionId).detached;selectedId=id;editing=null;screen=smart?'smart-detail':'detail';render();}
function syncNotesHistory(){
 if(!root.history?.pushState||!historyScreens.has(screen)||restoreTransientBack)return;
 const next={screen,collectionId,selectedId,key:routeKey()};
 if(notesTrail[notesIndex]?.key===next.key)return;
 notesTrail.splice(notesIndex+1);notesTrail.push(next);notesIndex=notesTrail.length-1;
 const state={...root.history.state,mementoNotes:{session:historySession,index:notesIndex}};
 root.history[notesIndex===0?'replaceState':'pushState'](state,'');
}
function historyBackTo(next,id=''){
 if(!historyScreens.has(screen))return false;
 const key=routeKey(next,id),index=notesTrail.findLastIndex((r,i)=>i<notesIndex&&r.key===key);
 if(index<0)return false;
 root.history.go(index-notesIndex);return true;
}
root.addEventListener('popstate',event=>{
 if(!host||document.querySelector('#lifeApp')?.dataset.lifeView!=='notes')return;
 if(restoreTransientBack){const useAppBack=restoreTransientBack===1;restoreTransientBack=0;if(useAppBack)back();return;}
 const target=event.state?.mementoNotes;
 if(target?.session!==historySession||!notesTrail[target.index])return;
 // A hardware Back in an editor must use the same save/cancel guard as app Back.
 if(!historyScreens.has(screen)||isInboxList()&&(inboxDraft||inboxChoices||inboxFilterDraft||inboxProcessing||host.querySelector('.kc-inbox-screen dialog[open]'))){
  restoreTransientBack=1;root.history.go(notesIndex-target.index);return;
 }
 if(dirty&&!flush()){restoreTransientBack=2;root.history.go(notesIndex-target.index);return;}
 const next=notesTrail[target.index];
 if(next.list){({query,kindFilter,tagFilter,sort,viewOverride,filtersExpanded,smartSearchOpen}=next.list);if(next.list.page)listPages.set('notes',next.list.page);else listPages.delete('notes');inboxClear(true);inboxExpanded=next.list.inboxExpanded||'';inboxProcessing=!!next.list.inboxProcessing;inboxSeen=new Set(next.list.inboxSeen||[]);inboxTotal=next.list.inboxTotal||0;}
 else if(listContext(screen,collectionId,selectedId)!==listContext(next.screen,next.collectionId,next.selectedId))resetListFilters();
 notesIndex=target.index;screen=next.screen;collectionId=next.collectionId;selectedId=next.selectedId;editing=null;
 notice="";render();if(next.list)root.requestAnimationFrame(()=>{root.scrollTo?.({top:next.list.scrollY,behavior:'instant'});const inbox=host?.querySelector('.kc-inbox-scroll');if(inbox){inbox.scrollTop=next.list.inboxY;inboxFocus(inboxExpanded?'inbox-toggle':'inbox-folders',inboxExpanded);}});
});
const read=()=>bridge.read();
const allCollections=()=>C.ensure(read()).collections;
const collections=()=>allCollections().filter(c=>C.activeCollection(read(),c.id));
const children=parent=>collections().filter(c=>parent===null?c.parentId===null:c.parentId===parent).sort((a,b)=>(a.order||0)-(b.order||0));
const rootCollections=()=>children(null);
const legacyCollections=()=>collections().filter(c=>c.parentId===undefined);
const pathName=c=>C.collectionPath(read(),c.id);
function tryMigration(){
 if(migrationBusy||read().knowledge?.hierarchyVersion===1)return;
 if(!root.MementoStorageGuard?.writable)return;
 migrationBusy=true;const ok=write(s=>C.migrateHierarchy(s));migrationBusy=false;
 if(!ok)notice='De nieuwe indeling kon niet worden opgeslagen. Bestaande verzamelingen blijven beschikbaar. Probeer opnieuw.';
}
function notify(t){notice=t;
 const stream=host?.querySelector('.kc-inbox-screen');
 if(stream&&t&&!stream.querySelector('#kc-inbox-location-error,.kc-stream-notice,dialog[open]')){
  stream.querySelector('footer').insertAdjacentHTML('beforebegin',inboxNotice(false));
  return;
 }
 const n=host?.querySelector('dialog[open] [data-kc-sheet-status]')||host?.querySelector('#kc-inbox-location-error,.kc-stream-notice>span')||host?.querySelector('#kc-notice,#mm-status');if(n){n.textContent=t;n.hidden=!t;}}
function counts(id){return C.collectionCounts(read(),id).total;}
function chips(tags){return (tags||[]).slice(0,3).map(tag=>'<span class="kc-tag">#'+esc(tag)+"</span>").join("");}
function collectionIcon(c){return '<span class="kc-collection-icon" aria-hidden="true">'+(root.MementoIllustratedIcons?.forCollection(c)||symbol(c?.icon))+"</span>";}
function collectionName(id){return C.collectionName(read(),id);}
function itemIcon(n){const type=C.typeOf(n),names={recipe:"recipe",link:"link",pdf:"document",image:"image",checklist:"tasks",note:"journal"};return root.MementoIllustratedIcons?.svg(names[type]||"journal")||({recipe:"⚗",link:"↗",pdf:"▣",image:"▧",checklist:"☑",note:"▤"}[type]||"▤");}
function backAction(){return '<button type="button" class="kc-icon-btn" data-kc="back" aria-label="Terug">'+(root.MementoIllustratedIcons?.svg("arrow-left",{quiet:true})||"‹")+"</button>";}
function header(title,back=false,actions=""){
 return '<header class="kc-header">'+(back?backAction():'<span class="kc-mark" aria-hidden="true">✦</span>')+
 '<div class="kc-head-label"><span>MEMENTO · NOTITIES</span><h2 tabindex="-1">'+esc(title)+'</h2></div>'+actions+"</header>";
}
function itemRows(items,mode="list",{filtered=false,create=false,atlas=false}={}){
 if(!items.length)return '<div class="kc-empty"><strong>'+(filtered?'Geen resultaten':'Hier staan nog geen notities')+'</strong>'+(filtered?btn('Wis filters','clear-filters'):create?btn('+ Nieuwe notitie','new','',true):'')+'</div>';
 return '<div class="kc-item-list kc-'+esc(mode)+'"'+(screen==='collection'&&sort==='manual'?' data-manual-sort="true"':'')+'>'+items.map(n=>{
  const type=C.typeOf(n),locations=atlas?C.memberships(read(),n).length:0;
  const shortMeta=kindNames[type]+' · '+readable(n.updatedAt||n.createdAt)+(locations>1?' · '+locations+' locaties':'');
  const preview=String(n.body||n.sourceUrl||kindNames[type]||"").slice(0,95)||kindNames[type];
  return '<button type="button" class="kc-item" data-kc="open" data-id="'+esc(n.id)+'" data-order-id="'+esc(n.id)+'"'+(screen==='collection'&&sort==='manual'?' aria-label="'+esc(n.title)+' · houd vast om te verslepen; Alt + pijltjes om te verplaatsen"':'')+'>'+
   (screen==='collection'&&sort==='manual'?'<span class="memento-note-grip" aria-hidden="true">⠿</span>':'')+'<span class="kc-item-icon" aria-hidden="true">'+itemIcon(n)+'</span><span class="kc-item-main"><strong>'+esc(n.title)+(atlas&&n.pinned?' <span class="kc-atlas-pin" aria-label="Vastgezet">·</span>':'')+'</strong><small>'+esc(atlas?shortMeta:n.body?.trim()===n.title.trim()?kindNames[type]:preview)+'</small>'+
    (atlas?'':'<span class="kc-item-tags">'+chips(n.tags)+(n.pinned?'<span class="kc-tag">Vastgezet</span>':"")+'</span>')+'</span>'+
   '<span class="kc-item-side">'+(!atlas&&n.updatedAt?readable(n.updatedAt):"")+'<span aria-hidden="true">›</span></span></button>';
 }).join("")+"</div>";
}
function collectionRows(items,covers=false){
 return '<div class="kc-collection-rows">'+items.map(c=>'<button type="button" data-kc="collection" data-id="'+esc(c.id)+'" class="kc-collection-row '+(covers?'kc-art-row':'kc-folder-row')+'">'+collectionIcon(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+counts(c.id)+' notities</small></span><span class="kc-card-arrow" aria-hidden="true">›</span>'+(covers?ArtUI?.cards(c)||'':'')+'</button>').join('')+'</div>';
}
function quickMsg(t){const el=host?.querySelector("#kc-quick-status");if(el)el.textContent=t;}
function quickPaint(){const el=host?.querySelector("#kc-quick-mic");if(!el)return;el.classList.toggle("kc-listening",quickListening);el.setAttribute("aria-pressed",String(quickListening));el.setAttribute("aria-label",quickListening?"Stop inspreken":"Spraak transcriberen");}
function quickStop(){
 const field=host?.querySelector("#kc-quick-text");
 if(root.MementoDictation?.isActive(field))root.MementoDictation.stop();
 quickListening=false;quickPaint();
}
function quickToggleSpeech(){
 const field=host?.querySelector("#kc-quick-text"),button=host?.querySelector("#kc-quick-mic");
 if(!field)return;
 root.MementoDictation?.start?.(field,{button,onState:on=>{quickListening=on;quickPaint();},onStatus:quickMsg});
}
function quickSave(){
 quickStop();const body=quickDraft.trim();
 if(!body){quickMsg("Schrijf of spreek eerst iets in.");host?.querySelector("#kc-quick-text")?.focus();return;}
 if(!write(s=>s.notes.unshift(C.makeNote({body,kind:"note",collectionId:"inbox"},s)))){quickMsg("Opslaan mislukt; je tekst is nog aanwezig. Probeer opnieuw.");return;}
 quickDraft="";notice="Snelle notitie opgeslagen in Inbox.";render();
}
function quickExpand(){
 quickStop();if(!quickDraft.trim()){quickMsg("Schrijf of spreek eerst iets in.");return;}
 selectedId="";editing=C.makeNote({body:quickDraft,kind:"note",collectionId:"inbox"},read());dirty=true;quickDraft="";screen="edit";render();setSaveIndicator("Nog niet opgeslagen");
}

function centralSearchBox(){return '<label class="kc-central-search"><input aria-label="Zoek in mappen, notities en taken" type="search" data-kc-input="central-search" value="'+esc(centralQuery)+'" placeholder="Map, titel, inhoud of tags…" autocomplete="off"></label>';}
function highlight(value,query){const text=String(value||""),word=String(query||"").trim();if(!word)return esc(text);const lower=text.toLocaleLowerCase('nl-NL'),q=word.toLocaleLowerCase('nl-NL');let start=0,out='',i;while((i=lower.indexOf(q,start))!==-1){out+=esc(text.slice(start,i))+'<mark>'+esc(text.slice(i,i+word.length))+'</mark>';start=i+word.length;}return out+esc(text.slice(start));}
function matchingFolders(){
 const q=centralQuery.trim().toLocaleLowerCase('nl');
 if(!q||centralType||centralCollection||!['active','all'].includes(centralStatus))return [];
 const life=read(),hidden=new Set();
 for(const card of life.knowledge.portal?.cards||[]){
  if(!card.hidden)continue;
  const id=C.portalCollection(life,card);
  if(id)for(const child of C.descendants(life,id))hidden.add(child);
 }
 return collections().filter(c=>!c.special&&!hidden.has(c.id)&&c.name.toLocaleLowerCase('nl').includes(q));
}
function renderCentralSearch(){
 const folders=matchingFolders();
 const rows=C.centralSearch(read(),{query:centralQuery,type:centralType,collectionId:centralCollection,status:centralStatus});
 const total=folders.length+rows.length;
 const advanced=centralCollection||centralStatus!=='active';
 return header('Zoeken',true)+centralSearchBox()+'<div class="kc-search-tabs">'+
 [['','Alles'],['note','Notities'],['task','Taken']].map(([v,l])=>'<button type="button" data-kc="central-type" data-id="'+v+'" aria-pressed="'+(centralType===v)+'">'+l+'</button>').join('')+'</div>'+
 '<details class="kc-search-options"'+(advanced?' open':'')+'><summary>Status en verzameling</summary><div class="kc-central-filters">'+
 '<label>Status<select data-kc-central="status">'+[['active','Actief / open'],['all','Alle bewaarde items'],['done','Afgeronde taken'],['archive','Archief']].map(([v,l])=>'<option value="'+v+'"'+(centralStatus===v?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<label>Verzameling<select data-kc-central="collection"><option value="">Alle bestemmingen</option><option value="inbox"'+(centralCollection==='inbox'?' selected':'')+'>Inbox</option>'+allCollections().map(c=>'<option value="'+esc(c.id)+'"'+(centralCollection===c.id?' selected':'')+'>'+esc(pathName(c))+'</option>').join('')+'</select></label></div>'+
 '</details><div class="kc-filter-status" role="status">'+total+(total===1?' resultaat':' resultaten')+btn('Wissen','central-clear')+'</div>'+
 '<div class="kc-central-results">'+folders.map(c=>'<button type="button" class="kc-central-result" data-kc="collection" data-id="'+esc(c.id)+'"><small>Map'+(c.parentId?' · '+esc(C.collectionPath(read(),c.parentId)):'')+'</small><strong>'+esc(c.name)+'</strong></button>').join('')+(rows.length?rows.map(x=>'<button class="kc-central-result" type="button" data-kc="search-result" data-kind="'+x.type+'" data-id="'+esc(x.id)+'"><small>'+esc(x.type==='task'?'Taak':'Notitie')+' · '+esc(x.context)+'</small><strong>'+esc(x.title)+'</strong><span>'+highlight(x.snippet===x.title?'':x.snippet,centralQuery)+'</span></button>').join(''):folders.length?'':'<p>Geen resultaten.</p>')+'</div><p class="kc-muted">Zoekt lokaal in mappen, notities en taken. PDF-inhoud en financiële transacties hebben geen centrale zoekindex.</p>';
}
function breadcrumbs(){
 if(['home','search','edit','collection-editor','sort'].includes(screen))return '';
 const note=['detail','file','versions'].includes(screen)?read().notes.find(n=>n.id===selectedId):null;
 const cid=note?C.collectionOf(read(),note):collectionId;
 const c=allCollections().find(c=>c.id===cid),parent=c?.parentId?allCollections().find(x=>x.id===c.parentId):null;
 return '<nav class="kc-breadcrumbs" aria-label="Kruimelpad">'+btn('Notities','home')+(parent?'<span>›</span>'+btn(esc(parent.name),'collection',parent.id):'')+(c&&['detail','file','versions'].includes(screen)?'<span>›</span>'+btn(esc(c.name),'collection',c.id):'')+'</nav>';
}
function currentItems(){
 const cid=screen==="collection"?collectionId:screen==="inbox"?"inbox":"";
 const status=screen==="trash"?"trash":screen==="archive"?"archive":screen==="pinned"?"pinned":"active";
 return C.search(read(),{collectionId:cid,query,kind:kindFilter,tag:tagFilter,status,sort:sort==='manual'&&screen!=='collection'?'recent':sort});
}
const inboxScreens=['inbox','pinned','archive','all','trash'];
const isInboxList=()=>inboxScreens.includes(screen);
let inboxExpanded='',inboxChoices='',inboxProcessing=false,inboxSeen=new Set(),inboxTotal=0,inboxDraft=null,inboxFilterDraft=null,inboxUndoContext=null;
const inboxGroupOrder={Vandaag:0,Gisteren:1,Eerder:2};
function inboxDateGroup(n){
 const today=C.journalDate(),d=new Date(n.updatedAt||n.createdAt),day=Number.isFinite(d.getTime())?C.journalDate(d):'';
 return day===today?'Vandaag':day===diaryOffset(today,-1)?'Gisteren':'Eerder';
}
function inboxOrder(items){
 return sort==='recent'?items.slice().sort((a,b)=>inboxGroupOrder[inboxDateGroup(a)]-inboxGroupOrder[inboxDateGroup(b)]||Number(!!b.pinned)-Number(!!a.pinned)||String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||''))):items;
}
function inboxButton(op,label,icon='',id='',attrs='',extra=''){
 return '<button type="button" class="kc-btn kc-stream-action '+extra+'" data-kc="'+op+'" data-id="'+esc(id)+'" '+attrs+'>'+(icon?kcV3Icon(icon):'')+'<span>'+esc(label)+'</span></button>';
}
function inboxFocus(op,id='',scroll=false){
 root.requestAnimationFrame(()=>{const el=host?.querySelector('.kc-inbox-screen [data-kc="'+op+'"][data-id="'+CSS.escape(id)+'"]')||(!id?host?.querySelector('.kc-inbox-screen [data-kc="'+op+'"]'):null);
 if(!el){host?.querySelector('.kc-inbox-screen h2')?.focus({preventScroll:true});return;}
 if(el){el.focus({preventScroll:true});if(scroll)el.scrollIntoView({block:'nearest',behavior:root.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}});
}
function inboxStop(){inboxProcessing=false;inboxSeen.clear();inboxTotal=0;}
function inboxClear(reset=false){inboxDraft=null;inboxChoices='';inboxFilterDraft=null;if(reset){inboxExpanded='';inboxStop();}}
function inboxChanged(){return !!inboxDraft&&(inboxDraft.primary!==inboxDraft.originalPrimary||JSON.stringify([...inboxDraft.ids].sort())!==JSON.stringify([...inboxDraft.originalIds].sort()));}
function inboxGuard(){
 if(!inboxChanged())return true;
 const e=host?.querySelector('#kc-inbox-location-error');if(e){e.textContent='Bewaar of annuleer eerst je wijzigingen.';e.focus({preventScroll:true});}return false;
}
function inboxClosePanel(){const id=inboxDraft?.id||inboxChoices,op=inboxDraft?'inbox-organize':'inbox-options';inboxClear();render();if(id)inboxFocus(op,id);}
function inboxBack(){
 if(!isInboxList())return false;
 const listMenu=host?.querySelector('.kc-inbox-screen dialog[open]');if(listMenu){listMenu.close();if(listMenu.id==='kc-inbox-lists')inboxFocus('inbox-tools');return true;}
 if(inboxDraft||inboxChoices){if(inboxGuard())inboxClosePanel();return true;}
 if(inboxFilterDraft){inboxFilterDraft=null;render();inboxFocus('inbox-filters');return true;}
 if(inboxProcessing){inboxStop();inboxExpanded='';render();inboxFocus('inbox-process');return true;}
 return false;
}
function inboxSnapshot(){return {screen,inboxExpanded,processing:inboxProcessing,seen:[...inboxSeen],total:inboxTotal,page:listPages.has('notes')?{...listPages.get('notes')}:null,scroll:host?.querySelector('.kc-inbox-scroll')?.scrollTop||0,query,kindFilter,tagFilter,sort};}
function inboxRememberUndo(context){inboxUndoContext={...context,after:workspaceUndoAfter};}
function inboxStartDraft(id){
 const life=read(),n=life.notes.find(x=>x.id===id&&!x.deletedAt);if(!n)return;if(!workspaceReady()){notify('Kenniscentrum is nog niet beschikbaar.');return;}
 const primary=C.collectionOf(life,n),ids=[...new Set(C.memberships(life,n))];
 inboxChoices='';inboxExpanded=id;inboxFilterDraft=null;
 inboxDraft={id,revision:n.revision||0,originalPrimary:primary,originalIds:[...ids],primary,ids,extraIds:ids.filter(x=>x!==primary),section:'primary',query:'',showAll:false};
 render();root.requestAnimationFrame(()=>{const title=host?.querySelector('.kc-stream-panel-title');title?.focus({preventScroll:true});title?.scrollIntoView({block:'nearest',behavior:root.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
}
function inboxLocations(){
 const d=inboxDraft,life=read();if(!d)return '';
 const maps=[{id:'inbox',name:'Inbox'},...allCollections()].filter(c=>C.activeCollection(life,c.id)||d.ids.includes(c.id)||d.originalIds.includes(c.id));
 const path=id=>C.collectionPath(life,id),primary=d.section==='primary';
 const matches=maps.filter(c=>(primary||c.id!==d.primary)&&path(c.id).toLocaleLowerCase('nl').includes(d.query.trim().toLocaleLowerCase('nl')));
 const sorted=[...matches.filter(c=>d.ids.includes(c.id)),...matches.filter(c=>!d.ids.includes(c.id))],shown=primary&&!d.showAll&&!d.query?sorted.slice(0,3):sorted;
 const rows=shown.map(c=>{
  const label='<span class="kc-stream-map-label">'+esc(c.name)+(c.parentId?'<small>'+esc(path(c.parentId))+'</small>':'')+(!C.activeCollection(life,c.id)?'<small>Gearchiveerd</small>':'')+'</span>';
  const icon=c.id==='inbox'?kcV3Icon('inbox'):collectionIcon(c);
  if(primary)return '<button type="button" class="kc-stream-menu-row" data-kc="inbox-primary" data-id="'+esc(c.id)+'" aria-current="'+(c.id===d.primary)+'" '+(!C.activeCollection(life,c.id)&&c.id!==d.primary?'disabled':'')+'>'+icon+label+(c.id===d.primary?kcV3Icon('check'):'')+'</button>';
  return '<label class="kc-stream-menu-row"><input type="checkbox" data-inbox-location="'+esc(c.id)+'" '+(d.ids.includes(c.id)?'checked':'')+(!C.activeCollection(life,c.id)&&!d.ids.includes(c.id)?' disabled':'')+'>'+icon+label+'</label>';
 }).join('');
 return (rows||'<p class="kc-muted">Geen passende mappen.</p>')+(primary&&!d.query&&sorted.length>3?inboxButton('inbox-more-maps',d.showAll?'Minder mappen':'Alle mappen ('+sorted.length+')','right','','aria-expanded="'+d.showAll+'"'):'');
}
function inboxLocationPanel(){
 const d=inboxDraft,life=read(),choices='<div class="kc-stream-location-body"><input type="search" data-kc-input="inbox-map-search" aria-label="Zoek een map" placeholder="Zoek een map" value="'+esc(d.query)+'"><div class="kc-stream-map-list">'+inboxLocations()+'</div></div>';
 const fold=(id,label,icon,value)=>'<button type="button" class="kc-stream-fold" data-kc="inbox-location-tab" data-id="'+id+'" aria-expanded="'+(d.section===id)+'">'+kcV3Icon(icon)+'<span>'+label+'<small>'+esc(value)+'</small></span>'+kcV3Icon('down')+'</button>'+(d.section===id?choices:'');
 return '<div class="kc-stream-inline"><div class="kc-stream-inline-head"><h3 class="kc-stream-panel-title" tabindex="-1">Ordenen</h3>'+inboxButton('inbox-cancel','','close',d.id,'aria-label="Ordenen annuleren"')+'</div>'+fold('primary','Hoofdmap','folder',C.collectionPath(life,d.primary))+fold('extra','Extra locaties','link',Math.max(0,d.ids.length-1)+' gekoppeld')+'</div>';
}
function inboxSaveLocations(){
 const d=inboxDraft;if(!d)return;
 if(!inboxChanged()){inboxClosePanel();return;}
 const context=inboxSnapshot(),ids=[...new Set(d.ids)];notice='';
 if(!ids.includes(d.primary)){notify('Kies een geldige hoofdmap.');return;}
 const ok=workspaceWrite(life=>{
  const n=life.notes.find(x=>x.id===d.id&&!x.deletedAt);
  if(!n||(n.revision||0)!==d.revision)throw Error('Notitie is inmiddels gewijzigd. Annuleer en open Ordenen opnieuw.');
  if(ids.some(id=>id!=='inbox'&&!life.knowledge.collections.some(c=>c.id===id)))throw Error('Een map is niet meer beschikbaar.');
  if(ids.some(id=>!d.originalIds.includes(id)&&!C.activeCollection(life,id)))throw Error('Een gekozen map is niet meer actief.');
  W.setLocations(life,d.id,ids,d.primary);
 },{undo:true});
 if(!ok){const e=host?.querySelector('#kc-inbox-location-error');if(e){e.textContent=notice||'Opslaan mislukt. Je selectie blijft behouden.';e.focus({preventScroll:true});}return;}
 inboxRememberUndo(context);if(inboxProcessing&&!ids.includes('inbox'))inboxSeen.add(d.id);
 inboxDraft=null;notice=ids.includes('inbox')?'Locaties bewaard.':'Geordend in '+C.collectionPath(read(),d.primary)+'.';render();
 if(inboxProcessing&&inboxExpanded)inboxFocus('inbox-toggle',inboxExpanded,true);else inboxFocus('inbox-organize',d.id);
}
function inboxOptions(n){
 const id=n.id,trash=!!n.deletedAt;
 return '<div class="kc-stream-inline"><div class="kc-stream-inline-head"><h3 class="kc-stream-panel-title" tabindex="-1">Notitieacties</h3>'+inboxButton('inbox-close-options','','close',id,'aria-label="Notitieacties sluiten"')+'</div><div class="kc-stream-menu">'+
 (trash?inboxButton('inbox-restore','Herstellen','restore',id):inboxButton('inbox-pin',n.pinned?'Losmaken':'Vastzetten','pin',id)+inboxButton('inbox-archive',n.archived?'Herstellen uit archief':'Archiveren',n.archived?'restore':'archive',id)+inboxButton('inbox-trash','Naar prullenbak','trash',id,'','kc-stream-danger'))+'</div></div>';
}
function inboxEmpty(){
 const filtered=query||kindFilter||tagFilter;
 const title=filtered?'Geen passende notities':screen==='inbox'?'Alles bijgewerkt':screen==='trash'?'Prullenbak is leeg':'Nog geen notities';
 const detail=filtered?'Probeer een andere zoekterm of wis je filters.':screen==='inbox'?'Er staat niets meer te verwerken.':'';
 return '<div class="kc-stream-empty">'+(root.MementoIllustratedIcons?.svg(filtered?'reference':screen==='trash'?'folder':'journal')||'')+'<h3>'+title+'</h3>'+(detail?'<p>'+detail+'</p>':'')+(filtered?inboxButton('clear-filters','Wis zoekopdracht en filters'):screen==='inbox'?inboxButton('new','Nieuwe notitie','plus'):'')+'</div>';
}
function inboxGroups(items){
 const life=read(),groups=new Map();
 for(const n of items){const label=sort==='title'?(n.title?.[0]||'#').toLocaleUpperCase('nl'):inboxDateGroup(n);if(!groups.has(label))groups.set(label,[]);groups.get(label).push(n);}
 return [...groups].map(([label,notes])=>'<section class="kc-inbox-group"><h3>'+esc(label)+' <small>'+notes.length+'</small></h3><div>'+notes.map(n=>{
  const expanded=inboxExpanded===n.id,options=inboxChoices===n.id,organizing=inboxDraft?.id===n.id,trash=!!n.deletedAt;
  const time=inboxDateGroup(n)==='Eerder'?readable(n.updatedAt||n.createdAt):new Date(n.updatedAt||n.createdAt).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Amsterdam'});
  const tags=[...(n.tags||[]).map(t=>'#'+t),...(C.memberships(life,n).length>1?C.memberships(life,n).filter(id=>id!=='inbox').map(id=>C.collectionName(life,id)):[])].join(' · ');
  const text=String(n.body||n.sourceUrl||kindNames[C.typeOf(n)]||'').replace(/\s+/g,' ');
  return '<article class="kc-inbox-row" data-note-id="'+esc(n.id)+'" data-open="'+expanded+'"'+(inboxHighlight===n.id?' data-highlight="true"':'')+'><div class="kc-inbox-row-main"><button type="button" data-kc="inbox-toggle" data-id="'+esc(n.id)+'" aria-expanded="'+expanded+'" aria-controls="kc-preview-'+esc(n.id)+'"><span class="kc-stream-time"><time>'+esc(time)+'</time>'+itemIcon(n)+(n.pinned?kcV3Icon('pin'):'')+'</span><span class="kc-stream-copy"><strong>'+esc(n.title||'Naamloze notitie')+'</strong><small class="kc-stream-excerpt">'+esc(text)+'</small>'+(tags?'<span class="kc-stream-tags">'+esc(tags)+'</span>':'')+'</span></button>'+
  '<button type="button" class="kc-inbox-more" data-kc="inbox-options" data-id="'+esc(n.id)+'" aria-label="Opties voor '+esc(n.title)+'" aria-expanded="'+options+'">'+kcV3Icon('more-horizontal')+'</button></div>'+
  '<div class="kc-stream-grid" id="kc-preview-'+esc(n.id)+'"'+(expanded?'':' inert')+'>'+(expanded?'<div class="kc-inbox-expand">'+(organizing?inboxLocationPanel():options?inboxOptions(n):'<p>'+esc(n.body||n.sourceUrl||'Geen tekst')+'</p><div class="kc-stream-meta">'+(tags?'<span>'+esc(tags)+'</span>':'')+inboxButton('open','Volledig lezen','read',n.id)+'</div><div class="kc-stream-actions">'+(trash?inboxButton('inbox-restore','Herstellen','restore',n.id):inboxButton('inbox-organize','Ordenen','folder',n.id,'aria-expanded="false"')+inboxButton('edit','Bewerken','edit',n.id)+inboxButton('inbox-ai','AI','spark',n.id))+'</div>')+'</div>':'')+'</div></article>';
 }).join('')+'</div></section>').join('');
}
function inboxSearchTools(){
 const d=inboxFilterDraft,active=!!(kindFilter||tagFilter||sort!=='recent');
 const field='<label class="kc-search">'+kcV3Icon('search')+'<span class="kc-sr">Zoek in deze notities</span><input type="search" data-kc-input="search" placeholder="Zoek een notitie" value="'+esc(query)+'"></label>';
 const filter=inboxButton('inbox-filters','','adjust','','aria-label="Filters'+(active?' actief':'')+'" aria-expanded="'+!!d+'"','kc-stream-filter');
 const select=(key,label,values)=>'<label>'+label+'<select data-inbox-filter="'+key+'">'+values.map(([id,text])=>'<option value="'+esc(id)+'"'+(d[key]===id?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
 const tags=[...new Set(read().notes.flatMap(n=>n.tags||[]))].sort((a,b)=>a.localeCompare(b,'nl'));
 const panel=d?'<div class="kc-stream-filters">'+select('kind','Type',[['','Alles'],...Object.entries(kindNames)])+select('tag','Tag',[['','Alle tags'],...tags.map(t=>[t,t])])+select('sort','Sortering',[['recent','Recent'],['title','Titel'],['old','Oudste']])+'<div class="kc-stream-filter-actions">'+inboxButton('inbox-filter-reset','Wis filters')+inboxButton('inbox-filter-apply','Toepassen','check')+'</div></div>':'';
 const pills=[kindFilter?['kind',kindNames[kindFilter]||kindFilter]:null,tagFilter?['tag','#'+tagFilter]:null,sort!=='recent'?['sort',sort==='title'?'Titel':'Oudste']:null].filter(Boolean).map(([k,label])=>inboxButton('inbox-filter-remove',label,'close',k,'aria-label="'+esc(label)+' verwijderen"')).join('');
 return '<div class="kc-search-tools">'+field+filter+'</div>'+panel+(pills?'<div class="kc-stream-pills">'+pills+'</div>':'');
}
 function inboxNotice(undo){return '<div class="kc-stream-notice" role="status"><span>'+esc(notice)+'</span>'+(undo?inboxButton('ws-undo','Ongedaan maken','restore'):'')+inboxButton('inbox-dismiss','','close','','aria-label="Melding sluiten"')+'</div>';}
function inboxFolderRows(term=''){
 const life=read(),q=term.trim().toLocaleLowerCase('nl'),counts=new Map();
 for(const n of life.notes)if(!n.deletedAt&&!n.archived)for(const id of C.memberships(life,n))counts.set(id,(counts.get(id)||0)+1);
 return life.knowledge.collections.filter(c=>C.activeCollection(life,c.id)&&C.collectionPath(life,c.id).toLocaleLowerCase('nl').includes(q)).map(c=>
  '<button type="button" class="kc-stream-menu-row" data-kc="collection" data-id="'+esc(c.id)+'">'+collectionIcon(c)+'<span class="kc-stream-map-label">'+esc(c.name)+(c.parentId?'<small>'+esc(C.collectionPath(life,c.parentId))+'</small>':'')+'</span><small>'+(counts.get(c.id)||0)+'</small></button>'
 ).join('')||'<p role="status">Geen mappen gevonden.</p>';
}
function inboxFolders(){
 const stream=host.querySelector('.kc-inbox-screen');
 stream.insertAdjacentHTML('beforeend',kcV3Sheet('kc-inbox-folders','Mappen',
  '<input type="search" aria-label="Zoek een map" placeholder="Zoek een map"><div class="kc-stream-folder-results">'+inboxFolderRows()+'</div>'+inboxButton('collections','Mappen beheren','folder')));
 const sheet=stream.querySelector('#kc-inbox-folders');
 sheet.querySelector('input').oninput=e=>{sheet.querySelector('.kc-stream-folder-results').innerHTML=inboxFolderRows(e.target.value);};
 sheet.onclose=()=>{sheet.remove();if(stream.isConnected)inboxFocus('inbox-folders');};
 sheet.showModal();
}
function renderInbox(items){
 items=inboxOrder(items);let page=listPage(items,'inbox');
 const labels={inbox:'Inbox',pinned:'Vastgezet',archive:'Archief',all:'Alle notities',trash:'Prullenbak'},icons={inbox:'inbox',pinned:'pin',archive:'archive',all:'file',trash:'trash'};
 if(screen!=='inbox'&&inboxProcessing)inboxStop();
 if(inboxProcessing){
  if(!items.some(n=>n.id===inboxExpanded&&!inboxSeen.has(n.id)))inboxExpanded=items.find(n=>!inboxSeen.has(n.id))?.id||'';
  if(!inboxExpanded){inboxStop();notice='Ronde afgerond. Overgeslagen notities blijven staan.';}
  else{const pageNo=Math.floor(items.findIndex(n=>n.id===inboxExpanded)/LIST_PAGE_SIZE),state=listPages.get('notes');if(state&&state.page!==pageNo){state.page=pageNo;page=listPage(items,'inbox');}}
 }
 const choices=Object.entries(labels).map(([id,label])=>inboxButton(id,label,icons[id],'','aria-current="'+(screen===id)+'"')).join('');
 const head='<header class="kc-header">'+backAction()+'<div class="kc-head-label"><h2 tabindex="-1"><button type="button" data-kc="inbox-tools" class="kc-stream-title" aria-label="Notitielijsten: '+esc(labels[screen])+'" aria-haspopup="dialog">'+esc(labels[screen])+kcV3Icon('down')+'</button></h2></div></header>';
 const d=inboxDraft,context=d?'<div class="kc-stream-context"><div class="kc-stream-location-status" role="status">'+kcV3Icon('inbox')+'<span>'+(d.ids.includes('inbox')?'Blijft zichtbaar in de Inbox.':'Uit de Inbox na bewaren.')+'</span></div><div id="kc-inbox-location-error" role="alert" tabindex="-1"></div><div class="kc-stream-footer-actions">'+inboxButton('inbox-cancel','Annuleren','',d.id)+inboxButton('inbox-save','Bewaren','check',d.id)+'</div></div>':'';
 const footer=context||inboxButton('inbox-folders','Mappen','folder')+(screen==='trash'?'':inboxButton('new','Notitie','plus'));
 const processing=inboxProcessing?'<section class="kc-stream-process"><div><strong>Verwerken</strong> <small>'+inboxSeen.size+' / '+inboxTotal+' bekeken</small>'+inboxButton('inbox-process','Stop verwerken')+'</div><progress aria-label="Bekeken tijdens verwerken" max="'+Math.max(1,inboxTotal)+'" value="'+Math.min(inboxSeen.size,inboxTotal)+'"></progress><div><small>'+items.length+' in deze lijst</small>'+inboxButton('inbox-next','Overslaan','right')+'</div></section>':'';
 const canProcess=screen==='inbox'&&items.length&&!inboxProcessing,purge=screen==='trash'&&C.search(read(),{status:'trash'}).length;
 const undo=workspaceUndo&&JSON.stringify(read())===workspaceUndoAfter;
 const message=(notice||undo)&&!d?inboxNotice(undo):'';

 return '<div class="kc-inbox-screen">'+head+'<div class="kc-inbox-scroll">'+inboxSearchTools()+
 '<div class="kc-inbox-heading"><small><strong>'+items.length+'</strong> '+(screen==='inbox'&&inboxProcessing?'te verwerken':items.length===1?'notitie':'notities')+'</small>'+(canProcess?inboxButton('inbox-process','Verwerken','process'):purge?inboxButton('purge-trash','Leegmaken','trash','','','kc-stream-danger'):'')+'</div>'+processing+
 (items.length?inboxGroups(page.rows)+page.controls:inboxEmpty())+
 '</div>'+message+'<footer>'+footer+'</footer>'+kcV3Sheet('kc-inbox-lists','Notitielijsten','<div class="kc-inbox-list-menu">'+choices+'</div>')+'</div>';
}
let smartPresetChoice='',smartDetail='',templateDraft=null,smartLinkQuery='';
let importPlan=null,importDestination='inbox',importChoices={},importBatchId='',importError='',importPreserve=true,importFolderChoices=Object.create(null),importPreviewSignature='';
const NI=root.MementoKnowledgeNotionImport;
function routeWorkspace(panel){
 if(screen!=='workspace')workspaceContext=screen==='collection'?collectionId:'overview';
 workspacePanel=panel;screen='workspace';render();
}
function importPanel(){
 const life=read(),trail=ws().notionImports;
 const title=({ 'notion-history':'Importgeschiedenis','notion-rollback':'Importdetails','notion-rollback-confirm':'Import terugdraaien','notion-result':'Import voltooid' })[workspacePanel]||(importPlan?'Import controleren':'Uit Notion importeren');
 const heading='<header class="kc-header kc-import-head"><div class="kc-head-label"><h2>'+title+'</h2></div><button type="button" class="kc-icon-btn" data-kc="back" aria-label="Sluiten">×</button></header>';
 const error='<p role="alert" class="kc-import-error">'+esc(importError)+'</p>';
 const batch=trail?.batches.find(x=>x.id===importBatchId);
 if(workspacePanel==='notion-history')return heading+error+(trail?.batches||[]).map(b=>'<article class="kc-import-item"><strong>'+esc(b.name)+'</strong><small>'+esc(readable(b.date))+' · '+(b.rolledBackAt?'Teruggedraaid':b.records.length+' '+(b.records.length===1?'notitie':'notities'))+'</small>'+btn('Bekijk batch','notion-rollback-preview',b.id)+'</article>').join('')+btn('Nieuwe import','notion-source');
 if(workspacePanel==='notion-result'&&batch){
  const saved=batch.records.map(r=>life.notes.find(n=>n.id===r.id&&!n.deletedAt)).filter(Boolean);
  const summary=batch.records.length===1?'1 notitie opgeslagen':batch.records.length+' notities opgeslagen';
  const importedMaps=[...new Set((batch.folderMappings||[]).map(r=>r.collectionId))].filter(id=>C.activeCollection(life,id));
  const mapLinks=importedMaps.length?'<details class="kc-compact-fold"><summary>Geïmporteerde mappen · '+importedMaps.length+'</summary>'+importedMaps.map(id=>btn(esc(C.collectionPath(life,id)),'collection',id)).join('')+'</details>':'';
  return heading+'<div class="kc-import-success"><strong>✓ '+summary+'</strong><small>'+esc(C.collectionPath(life,batch.destination))+(Number.isInteger(batch.skipped)?' · '+batch.skipped+' niet toegevoegd':'')+'</small></div>'+
   '<div class="kc-import-rows">'+saved.map(n=>'<button type="button" class="kc-import-result-row" data-kc="open" data-id="'+esc(n.id)+'">'+symbol('document')+'<span><strong>'+esc(n.title)+'</strong><small>Open notitie</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>'+mapLinks+
   '<div class="kc-import-actions">'+btn('Open bestemming',batch.destination==='inbox'?'inbox':'collection',batch.destination,true)+btn('Importgeschiedenis','notion-history')+'</div>';
 }
 if(workspacePanel==='notion-rollback-confirm'&&batch){
  const count=NI.rollbackPreview(life,importBatchId).filter(r=>r.eligible).length;
  return heading+error+'<p>'+count+' ongewijzigde '+(count===1?'notitie verwijderen':'notities verwijderen')+' uit Memento?</p>'+
   '<p class="kc-muted">De oorspronkelijke export, mappen en gewijzigde of gekoppelde notities blijven bewaard.</p>'+btn('Annuleren','notion-rollback-preview',batch.id)+btn('Terugdraaien','notion-rollback',batch.id,true);
 }
 if(workspacePanel==='notion-rollback'){
  const b=batch,rows=NI.rollbackPreview(life,importBatchId);
  return heading+error+'<h3>'+esc(b?.name)+'</h3>'+rows.map(r=>'<div class="kc-import-item"><strong>'+esc(r.title)+'</strong><small>'+(r.eligible?'Kan worden teruggedraaid':'Blijft bewaard')+'</small>'+(!r.eligible?btn('Open notitie','open',r.id):'')+'</div>').join('')+
   (b?.warnings?.length?'<details><summary>Importmeldingen</summary><ul>'+b.warnings.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>':'')+
   (rows.some(x=>x.eligible)?btn('Import terugdraaien','notion-confirm-rollback',importBatchId,true):'')+btn('Download herstelkopie','notion-snapshot',importBatchId)+btn('Importgeschiedenis','notion-history');
 }
 const choose='<label class="kc-import-picker">Notion-export kiezen<input type="file" id="kc-notion-import-file" accept=".md,.csv,.zip,text/markdown,text/csv,application/zip"></label>';
 if(!importPlan)return heading+error+choose+'<p class="kc-muted">Markdown, CSV of ZIP · maximaal 180 MB</p>'+btn('Importgeschiedenis','notion-history');
 const destinations='<label class="kc-import-destination">'+symbol('folder')+'<span aria-hidden="true"><strong>'+esc(C.collectionPath(life,importDestination))+'</strong><small>Bestemming</small></span><i aria-hidden="true">›</i><select id="kc-notion-destination" aria-label="Bestemming"><option value="inbox">Inbox</option>'+collections().filter(c=>!c.special).map(c=>'<option value="'+esc(c.id)+'" '+(importDestination===c.id?'selected':'')+'>'+esc(pathName(c))+'</option>').join('')+'</select></label>';
 const selected=importPlan.items.filter((item,i)=>!item.blocked&&['create','update','copy'].includes(importChoices[i]?.action)&&(!item.warnings.length||importChoices[i]?.acceptWarning)).length;
 const duplicates=importPlan.items.filter(item=>item.match.type==='duplicate').length;
 const hierarchy=NI.hierarchyPreview(life,importPlan,importChoices,importDestination,{preserve:importPreserve,choices:importFolderChoices});
 importPreviewSignature=hierarchy.signature;
 const hasFolders=importPlan.items.some(item=>item.folderPath);
 const mapOptions=collections().filter(c=>!c.special);
 const structure=hasFolders?'<details class="kc-compact-fold kc-import-hierarchy"'+(hierarchy.errors.length||hierarchy.folders.length||!importPreserve?' open':'')+'><summary>Mapstructuur · '+hierarchy.folders.length+'</summary><label class="kc-v3-sheet-check"><input id="kc-notion-preserve" type="checkbox" '+(importPreserve?'checked':'')+'>Behoud bronhiërarchie</label>'+(!importPreserve?'<p class="kc-muted">Nieuwe notities gaan naar de gekozen bestemming. De bronpaden blijven bewaard.</p>':'')+hierarchy.folders.map((row,i)=>'<div class="kc-import-folder"><strong>'+esc(row.path)+'</strong><small>'+esc(row.error||row.localPath)+'</small><label>Bestemming<select data-notion-folder="'+esc(row.path)+'"><option value="auto" '+((importFolderChoices[row.path]||'auto')==='auto'?'selected':'')+'>Bronstructuur behouden</option><option value="new" '+(importFolderChoices[row.path]==='new'?'selected':'')+'>Aparte lokale map maken</option>'+mapOptions.map(c=>'<option value="map:'+esc(c.id)+'" '+(importFolderChoices[row.path]==='map:'+c.id?'selected':'')+'>'+esc(C.collectionPath(life,c.id))+'</option>').join('')+'</select></label></div>').join('')+'</details>':'';
 const hierarchyErrors=hierarchy.errors.length?'<p role="alert" class="kc-import-error">'+esc(hierarchy.errors[0])+'</p>':'';
 return heading+error+'<button type="button" class="kc-import-back" data-kc="notion-source">‹ Bron kiezen</button>'+destinations+structure+hierarchyErrors+'<p class="kc-import-summary" aria-live="polite">'+esc(importPlan.name)+' · '+selected+' geselecteerd · '+duplicates+' dubbel</p><div class="kc-import-rows">'+importPlan.items.map((item,i)=>{
  const choice=importChoices[i]||{},s=item.match.type,target=life.notes.find(n=>n.id===item.match.id);
  const options=[['skip','Overslaan'],[s==='new'?'create':'copy',s==='new'?'Importeren':'Nieuwe kopie'],...(s==='conflict'&&item.match.updateAllowed?[['update','Bestaande notitie bijwerken']]:[])];
  const ready=!item.blocked&&s==='new'&&!item.warnings.length,on=Boolean(choice.action&&choice.action!=='skip'),state=item.blocked||({new:item.warnings[0]||(/\.csv(\/|$)/i.test(item.path)?'CSV':'Markdown')+' · nieuw',duplicate:'Al geïmporteerd',conflict:item.match.updateAllowed?'Gewijzigde bron':'Lokale versie beschermd',ambiguous:'Meerdere overeenkomsten'}[s]);
  const name='<span class="kc-import-mark" aria-hidden="true">'+(item.blocked||item.warnings.length?'!':(on||s==='duplicate')?'✓':'○')+'</span><span><strong>'+esc(item.title)+'</strong><small>'+esc(state)+'</small>'+(item.folderPath?'<small>'+esc(hierarchy.routes.find(r=>r.index===i)?.localPath||item.folderPath)+'</small>':'')+'</span>';
  return '<article class="kc-import-entry"><div class="kc-import-line">'+(ready?'<button type="button" data-kc="notion-select" data-id="'+i+'" aria-pressed="'+on+'">'+name+'</button>':'<div>'+name+'</div>')+
   '<button type="button" class="kc-icon-btn" data-kc="notion-detail" data-id="'+i+'" aria-expanded="'+(importExpanded===i)+'" aria-label="Voorbeeld '+esc(item.title)+'">›</button></div>'+
   (importExpanded===i?'<div class="kc-import-item"><p>'+esc(item.body)+'</p><small>'+esc(item.path)+' · '+esc(item.notionId||item.hash)+'</small>'+
   (item.blocked||ready?'':'<label>Actie<select data-notion-choice="'+i+'">'+options.map(([id,label])=>'<option value="'+id+'" '+(choice.action===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>')+
   (s==='conflict'&&!item.match.updateAllowed?'<p class="kc-muted">De lokale versie is gewijzigd of niet verifieerbaar. Sla over of maak een nieuwe kopie.</p>':'')+(target&&choice.action==='update'?'<p>Bestaande versie '+(target.revision||1)+' · '+esc(target.title)+'</p>':'')+
   (item.warnings.length?'<ul>'+item.warnings.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+(!item.blocked?'<label class="kc-v3-sheet-check"><input type="checkbox" data-notion-warning="'+i+'" '+(choice.acceptWarning?'checked':'')+'>Importeer met deze waarschuwing</label>':''):'')+'</div>':'')+'</article>';
 }).join('')+'</div>'+(importPlan.ignored.length?'<details><summary>Overgeslagen bestanden · '+importPlan.ignored.length+'</summary><ul>'+importPlan.ignored.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>':'')+
 '<p class="kc-muted">Niet-ondersteunde items worden overgeslagen. Bron en bestaande notities blijven intact.</p>'+(selected&&!hierarchy.errors.length?btn('Importeer '+selected+' '+(selected===1?'notitie':'notities'),'notion-commit','',true):'<p class="kc-muted" role="status">Selecteer minimaal één notitie.</p>');
}
let importExpanded=-1;
async function loadNotion(file){
 if(!file||workspaceBusy)return;
 workspaceBusy=true;importError='';
 try{
  const next=await NI.prepare(file,C.clone(read()),S);
  importPlan=next;importExpanded=-1;importPreserve=true;importFolderChoices=Object.create(null);importChoices=Object.fromEntries(next.items.map((item,i)=>[i,{action:'skip'}]));
 }catch(error){importError=error.message;}
 finally{workspaceBusy=false;render();}
}
async function performNotion(action){
 if(workspaceBusy)return;
 workspaceBusy=true;importError='';
 const services={bridge,store:S,guard:root.MementoStorageGuard,backup:KB};
 try{
  if(action==='notion-commit'){
   if(!importPlan)return;
   const choices=Object.fromEntries(Object.entries(importChoices).filter(([index,choice])=>!importPlan.items[index]?.warnings.length||choice.acceptWarning));
   const batch=await NI.commit(importPlan,choices,importDestination,{...services,hierarchy:{preserve:importPreserve,choices:importFolderChoices,expected:importPreviewSignature}});
   importPlan=null;importChoices={};importBatchId=batch.id;workspacePanel='notion-result';
  }else if(action==='notion-rollback'){
   const result=await NI.rollback(importBatchId,services);
   workspacePanel='notion-rollback';importError=result.removed+' notities teruggedraaid · '+result.retained+' behouden.';
  }
 }catch(error){importError=error.message;}
 finally{workspaceBusy=false;render();}
}
function smartPanel(){
 const c=W.smartConfig(read(),collectionId),panel=workspacePanel;
 if(panel==='smart-presets'||panel==='smart-preview'){
  const preset=W.smartPresets[smartPresetChoice];
  return header('Slim organiseren',true)+(panel==='smart-presets'?Object.entries(W.smartPresets).map(([id,p])=>'<button type="button" class="kc-smart-preset" data-kc="smart-preset" data-id="'+id+'">'+symbol(p.icon)+'<span><strong>'+esc(p.label)+'</strong><small>'+esc(p.subtitle)+'</small></span>›</button>').join(''):
   '<h3>'+esc(preset.label)+'</h3><p>'+esc(preset.subtitle)+'</p><ul>'+preset.fields.map(([,label])=>'<li>'+esc(label)+'</li>').join('')+'</ul>'+btn('Activeer indeling','smart-activate','',true)+btn('Andere indeling','smart-presets'));
 }
 if(panel==='smart-new')return header('Nieuw item',true)+'<form id="kc-smart-new"><label>Titel<input name="title" maxlength="180" required></label><button class="kc-primary">Item maken</button></form>'+btn('Bestaande notitie koppelen','smart-link')+btn('Van sjabloon','ws-templates');
 if(panel==='smart-link'){
  const life=read(),matches=C.search(life,{query:smartLinkQuery,sort:'title'}).filter(n=>!n.journal&&!C.memberships(life,n).includes(collectionId));
  const page=pagedNotes(matches,'smart-link',[collectionId,smartLinkQuery]);
  return header('Bestaande notitie koppelen',true)+'<label class="kc-search"><span class="kc-sr">Zoek een bestaande notitie</span><input type="search" data-kc-input="smart-link-search" placeholder="Zoek een notitie" value="'+esc(smartLinkQuery)+'"></label><div class="kc-compact-list">'+(page.rows.length?page.rows.map(n=>'<button type="button" class="kc-compact-row" data-kc="smart-link-note" data-id="'+esc(n.id)+'"><strong>'+esc(n.title)+'</strong><small>'+esc(C.collectionPath(life,C.collectionOf(life,n)))+'</small><span aria-hidden="true">›</span></button>').join(''):'<p class="kc-muted">Geen passende notities.</p>')+'</div>'+page.controls;
 }
 if(panel==='smart-manage'){
  const active=c.fields.filter(f=>!f.hidden),hidden=c.fields.filter(f=>f.hidden);
  return header('Organiseren',true)+'<h3>Eigenschappen</h3>'+active.map(f=>'<div class="kc-smart-admin-row"><strong>'+esc(f.label)+'</strong>'+btn('Instellen','smart-field-edit',f.id)+'</div>').join('')+
   (hidden.length?'<details><summary>Verborgen eigenschappen</summary>'+hidden.map(f=>btn('Herstel '+esc(f.label),'smart-field-show',f.id)).join('')+'</details>':'')+
   btn('+ Eigenschap','smart-field-new')+'<h3>Weergaven</h3>'+
   c.views.map(v=>'<div class="kc-smart-admin-row"><strong>'+esc(v.label)+(c.defaultView===v.id?' · standaard':'')+'</strong>'+btn('Instellen','smart-view-edit',v.id)+'</div>').join('')+
   '<form id="kc-smart-view"><label>Naam<input name="label" maxlength="80" required></label><label>Weergave<select name="type">'+W.smartViewTypes.map(type=>'<option value="'+type+'">'+esc(smartViewName(type))+'</option>').join('')+'</select></label><button>Voeg weergave toe</button></form>'+btn('Slimme indeling loskoppelen','smart-detach');
 }
 if(panel==='smart-field-new'||panel==='smart-field-edit'){
  const f=panel==='smart-field-edit'?c.fields.find(x=>x.id===smartDetail):null;
  return header(f?'Eigenschap aanpassen':'Nieuwe eigenschap',true)+'<form id="kc-smart-field"><label>Naam<input name="label" maxlength="80" required value="'+esc(f?.label)+'"></label>'+
   (f?'<p>'+esc(smartFieldName(f.type))+'</p>':'<label>Type<select name="type">'+W.fieldTypes.map(type=>'<option value="'+type+'">'+smartFieldName(type)+'</option>').join('')+'</select></label><label>Opties voor status of selectie<input name="options" maxlength="500" placeholder="Gescheiden door komma’s"></label>'+smartFieldOptions(c))+
   '<button class="kc-primary">Eigenschap bewaren</button></form>'+(f?btn('Verberg eigenschap','smart-field-hide',f.id):'');
 }
 if(panel==='smart-view'){
  const v=c.views.find(x=>x.id===smartDetail),fields=c.fields.filter(f=>!f.hidden),opts=(list,value)=>'<option value="">Geen</option>'+list.map(f=>'<option value="'+f.id+'" '+(value===f.id?'selected':'')+'>'+esc(f.label)+'</option>').join('');
  const selected=(type,value)=>'<option value="'+type+'" '+(value===type?'selected':'')+'>'+esc(smartViewName(type))+'</option>';
  const filters=v.filters??(v.filter?[v.filter]:[]),rules=Array.from({length:Math.max(3,filters.length)},(_,i)=>filters[i]||{});
  return header('Weergave instellen',true)+'<form id="kc-smart-configure"><label>Naam<input name="label" maxlength="80" required value="'+esc(v.label)+'"></label><label>Indeling<select name="type">'+W.smartViewTypes.map(type=>selected(type,v.type)).join('')+'</select></label><label>Sortering<select name="sort">'+['recent','title','old','manual'].map(id=>'<option '+(id===v.sort?'selected ':'')+'value="'+id+'">'+({recent:'Recent',title:'Titel',old:'Oudste',manual:'Handmatig'}[id])+'</option>').join('')+'</select></label>'+
   '<details><summary>Eigenschappen en sortering</summary><label>Sorteren op eigenschap<select name="sortField">'+opts(fields,v.sortField)+'</select></label><label>Volgorde<select name="direction"><option value="asc">Oplopend</option><option value="desc" '+(v.direction==='desc'?'selected':'')+'>Aflopend</option></select></label><label>Groeperen op<select name="group">'+opts(fields.filter(f=>['status','select','checkbox'].includes(f.type)),v.group)+'</select></label><label>Datumveld voor kalender<select name="date">'+opts(fields.filter(f=>f.type==='date'),v.date)+'</select></label><label>Kerngetal voor inzicht<select name="metric">'+opts(fields.filter(f=>['number','rating','price','formula','rollup'].includes(f.type)),v.metric)+'</select></label><fieldset><legend>Zichtbare eigenschappen</legend>'+fields.map(f=>'<label class="kc-v3-sheet-check"><input type="checkbox" name="visible" value="'+f.id+'" '+(!v.visible||v.visible.includes(f.id)?'checked':'')+'>'+esc(f.label)+'</label>').join('')+'</fieldset></details>'+
   '<details><summary>Filters</summary><label>Komen overeen met<select name="logic"><option value="all">Alle regels</option><option value="any" '+(v.logic==='any'?'selected':'')+'>Een regel</option></select></label>'+rules.map((r,i)=>'<div class="kc-smart-filter"><label>Eigenschap<select name="field-'+i+'">'+opts(fields,r.field)+'</select></label><label>Bewerking<select name="operation-'+i+'">'+Object.entries({is:'Is','is-not':'Is niet',contains:'Bevat',lt:'Kleiner dan',gt:'Groter dan',missing:'Is leeg',present:'Is ingevuld'}).map(([id,label])=>'<option value="'+id+'" '+(r.op===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Waarde<input name="value-'+i+'" value="'+esc(r.value?.minor!==undefined?r.value.minor/100+' '+r.value.currency:r.value??'')+'"></label></div>').join('')+'</details>'+
   '<label class="kc-v3-sheet-check"><input type="checkbox" name="default" '+(c.defaultView===v.id?'checked':'')+'>Standaardweergave</label><button class="kc-primary">Weergave bewaren</button></form>'+btn('Dupliceer weergave','smart-view-copy',v.id)+(c.views.length>1?btn('Verwijder weergave','smart-view-delete',v.id):'');
 }
 return '';
}
function smartFieldName(type){return {text:'Tekst',number:'Getal',date:'Datum',status:'Status',select:'Selectie',rating:'Beoordeling',price:'Prijs',checkbox:'Afvinkvak',relation:'Verwijzing',formula:'Berekening',rollup:'Samenvatting'}[type];}
function smartFieldOptions(c){
 const fields=c.fields.filter(f=>['number','rating','price','formula','rollup'].includes(f.type));
 const opts=fields.map(f=>'<option value="'+f.id+'">'+esc(f.label)+'</option>').join('');
 const relations=c.fields.filter(f=>f.type==='relation'),targets=collections().filter(x=>W.smartConfig(read(),x.id)&&!W.smartConfig(read(),x.id).detached);
 return '<details><summary>Geavanceerde eigenschap</summary><label>Relatiemap<select name="target"><option value="">Alle notities</option>'+targets.map(x=>'<option value="'+esc(x.id)+'">'+esc(pathName(x))+'</option>').join('')+'</select></label><label><input type="checkbox" name="multiple">Meerdere notities</label>'+
  '<label>Berekening<select name="formula-op">'+W.formulaOps.map((op,i)=>'<option value="'+op+'">'+['Optellen','Aftrekken','Vermenigvuldigen','Delen','Percentage'][i]+'</option>').join('')+'</select></label><label>Eerste eigenschap<select name="left">'+opts+'</select></label><label>Tweede eigenschap<select name="right">'+opts+'</select></label>'+
  '<label>Relatie voor samenvatting<select name="relation">'+relations.map(f=>'<option value="'+f.id+'">'+esc(f.label)+'</option>').join('')+'</select></label><label>Samenvatbewerking<select name="rollup-op">'+W.rollupOps.map((op,i)=>'<option value="'+op+'">'+['Aantal','Som','Gemiddelde','Minimum','Maximum'][i]+'</option>').join('')+'</select></label><label>Doeleigenschap<select name="rollup-field"><option value="">Geen</option>'+targets.flatMap(target=>W.smartConfig(read(),target.id).fields.filter(f=>['number','rating','price','formula','rollup'].includes(f.type)).map(f=>'<option value="'+esc(f.id)+'">'+esc(target.name+' · '+f.label)+'</option>')).join('')+'</select></label></details>';
}
function smartViewName(id){return {list:'Lijst',table:'Tabel',board:'Statusbord',gallery:'Galerij',calendar:'Kalender',lens:'Inzicht'}[id]||id;}
function smartDisplay(value){if(value===undefined||value===null)return '—';if(value.currency)return new Intl.NumberFormat('nl-NL',{style:'currency',currency:value.currency}).format(value.minor/100);return typeof value==='number'?value.toLocaleString('nl-NL',{maximumFractionDigits:2}):String(value);}
let relationDraft=null;
function relationIds(value){return Array.isArray(value)?[...value]:value?[value]:[];}
function relationEligible(life,n,d){return n.id!==d.noteId&&!n.deletedAt&&!n.archived&&(!d.field.target||C.memberships(life,n).includes(d.field.target));}
function relationLabel(life,id,d){const n=life.notes.find(x=>x.id===id);return n&&!n.deletedAt?n.title+(relationEligible(life,n,d)?'':' · Niet beschikbaar'):'Niet beschikbaar';}
function renderRelationRows(){
 const d=relationDraft,dialog=host.querySelector('#kc-smart-relation-sheet');if(!d||!dialog)return;
 const life=read(),matches=C.search(life,{query:d.query,sort:'title'}).filter(n=>relationEligible(life,n,d)&&!d.selected.includes(n.id));
 const page=pagedNotes(matches,'smart-relation',[d.noteId,d.cid,d.field.id,d.query]);
 dialog.querySelector('[data-relation-selected]').innerHTML=d.selected.length?'<h4>Geselecteerd · '+d.selected.length+'</h4>'+d.selected.map(id=>'<button type="button" class="kc-compact-row" data-kc="relation-toggle" data-id="'+esc(id)+'" aria-label="Loskoppelen: '+esc(relationLabel(life,id,d))+'"><strong>'+esc(relationLabel(life,id,d))+'</strong><span aria-hidden="true">×</span></button>').join(''):'<p class="kc-muted">Geen verwijzingen geselecteerd.</p>';
 dialog.querySelector('[data-relation-results]').innerHTML='<div class="kc-compact-list">'+(page.rows.length?page.rows.map(n=>'<button type="button" class="kc-compact-row" data-kc="relation-toggle" data-id="'+esc(n.id)+'"><strong>'+esc(n.title)+'</strong><small>'+esc(C.collectionPath(life,C.collectionOf(life,n)))+'</small><span aria-hidden="true">+</span></button>').join(''):'<p class="kc-muted">Geen passende notities.</p>')+'</div>'+page.controls;
}
function openRelationPicker(el){
 const life=read(),note=life.notes.find(n=>n.id===el.dataset.smartNote&&!n.deletedAt),cid=el.dataset.smartCid,field=W.smartConfig(life,cid)?.fields.find(f=>f.id===el.dataset.smartField&&f.type==='relation');
 if(!note||!field||!C.memberships(life,note).includes(cid))return;
 const selected=relationIds(note.smartValues?.[cid]?.[field.id]);
 relationDraft={noteId:note.id,cid,field:C.clone(field),base:JSON.stringify(note.smartValues?.[cid]?.[field.id]??null),selected,query:''};listPages.delete('smart-relation');
 const dialog=host.querySelector('#kc-smart-relation-sheet');if(!dialog){relationDraft=null;return;}
 dialog.querySelector('h2').textContent=field.label;dialog.querySelector('[data-kc-input="relation-search"]').value='';dialog.querySelector('[data-kc-sheet-status]').hidden=true;
 renderRelationRows();dialog.addEventListener('close',()=>{relationDraft=null;},{once:true});dialog.showModal();
}
function relationPickerHTML(){return '<dialog class="kc-v3-sheet kc-workspace-sheet" id="kc-smart-relation-sheet" aria-labelledby="kc-relation-title"><div class="kc-workspace-sheet-grip"></div><header class="kc-relation-head"><button type="button" class="kc-icon-btn" data-kc="relation-cancel" aria-label="Annuleren">‹</button><h2 id="kc-relation-title">Verwijzingen</h2><button type="button" class="kc-relation-save" data-kc="relation-save">Bewaar</button></header><p data-kc-sheet-status role="status" hidden></p><div data-relation-selected></div><label class="kc-search"><span class="kc-sr">Zoek een notitie om te koppelen</span><input type="search" data-kc-input="relation-search" placeholder="Zoek een notitie" autocomplete="off"></label><div data-relation-results></div></dialog>';}
function smartInput(field,value,note,cid){
 if(['formula','rollup'].includes(field.type))return '<output>'+esc(smartDisplay(W.smartResult(read(),note,cid,field.id)))+'</output>';
 const attrs=' data-smart-value="'+esc(field.id)+'" data-smart-note="'+esc(note.id)+'" data-smart-cid="'+esc(cid)+'" aria-label="'+esc(field.label+' · '+note.title)+'"';
 const option=(id,label)=>'<option value="'+esc(id)+'" '+((Array.isArray(value)?value.includes(id):value===id)?'selected':'')+'>'+esc(label)+'</option>';
 if(field.type==='status'||field.type==='select')return '<select'+attrs+'>'+option('','—')+field.options.map(o=>option(o.id,o.label)).join('')+'</select>';
 if(field.type==='relation'){const life=read(),d={noteId:note.id,field},ids=relationIds(value),label=ids.length?ids.map(id=>relationLabel(life,id,d)).join(', '):'Kies notitie';return '<button type="button" class="kc-btn kc-relation-picker" data-kc="relation-open" data-smart-field="'+esc(field.id)+'" data-smart-note="'+esc(note.id)+'" data-smart-cid="'+esc(cid)+'" aria-label="'+esc(field.label+' · '+note.title)+'">'+esc(label)+'</button>';}
 if(field.type==='checkbox')return '<select'+attrs+'>'+option('','—')+'<option value="true" '+(value===true?'selected':'')+'>Ja</option><option value="false" '+(value===false?'selected':'')+'>Nee</option></select>';
 if(field.type==='price')return '<div class="kc-smart-price"><input inputmode="decimal" type="number" step="0.01"'+attrs+' value="'+esc(value?value.minor/100:'')+'"><select data-smart-currency aria-label="Valuta">'+['EUR','USD','GBP'].map(c=>'<option '+(value?.currency===c?'selected ':'')+'>'+c+'</option>').join('')+'</select></div>';
 const type=field.format==='url'?'url':{date:'date',number:'number',rating:'number'}[field.type]||'text';
 return '<input type="'+type+'" '+(field.type==='rating'?'min="1" max="'+field.max+'" step="1"':field.type==='number'?'step="any"':'maxlength="2000"')+attrs+' value="'+esc(value??'')+'">';
}
let smartSearchOpen=false;
function atlasPath(c){
 const byId=new Map(allCollections().map(x=>[x.id,x])),seen=new Set([c.id]),parents=[];
 let parent=byId.get(c.parentId);
 while(parent&&!seen.has(parent.id)){seen.add(parent.id);parents.unshift(parent);parent=byId.get(parent.parentId);}
 return '<nav class="kc-smart-path" aria-label="Kruimelpad">'+btn('Hoofdkwartieren','home')+parents.map(p=>'<span aria-hidden="true">›</span>'+btn(esc(p.name),'collection',p.id)).join('')+'</nav>';
}
function renderSmartCollection(c,config,searchField,filterDrawer,subs){
 const view=config.views.find(v=>v.id===config.selectedView)||config.views.find(v=>v.id===config.defaultView),state=read();
 let items=C.search(state,{collectionId:c.id,query,kind:kindFilter,tag:tagFilter,sort:view.sort});
 const values=n=>n.smartValues?.[c.id]||{};
 items=items.filter(n=>W.smartFilter(state,n,c.id,view));
 if(view.sortField){const collator=new Intl.Collator('nl-NL',{numeric:true});items.sort((a,b)=>{
  const x=W.smartResult(state,a,c.id,view.sortField),y=W.smartResult(state,b,c.id,view.sortField);
  if(x===undefined)return y===undefined?0:1;if(y===undefined)return -1;
  const compared=typeof x==='number'&&typeof y==='number'?x-y:collator.compare(smartDisplay(x),smartDisplay(y));
  return (view.direction==='desc'?-1:1)*compared;
 });}
 const status=config.fields.find(f=>f.id===view.group)||config.fields.find(f=>f.type==='status'),date=config.fields.find(f=>f.id===view.date)||config.fields.find(f=>f.type==='date');
 const visibleFields=config.fields.filter(f=>!f.hidden&&(!view.visible||view.visible.includes(f.id)));
 const rows=notes=>'<div class="kc-smart-list">'+notes.map(n=>{
  const v=values(n),progress=W.smartPercentage(config,v),statusLabel=status?.options?.find(o=>o.id===v[status.id])?.label;
  const theme=config.fields.find(f=>f.id==='theme')?.options?.find(o=>o.id===v.theme)?.label||v.author||v.theme||v.place||v.shop||'';
  const subtitle=[theme,v.rating?(''+v.rating+' / 5'):''].filter(Boolean).join(' · ');
  const control=status?'<div class="kc-smart-status">'+(statusLabel?'<span aria-hidden="true">'+esc(statusLabel)+'</span>':'')+smartInput(status,v[status.id],n,c.id)+'</div>':'';
  return '<div class="kc-smart-row"><button type="button" data-kc="smart-properties" data-id="'+esc(n.id)+'">'+symbol(W.smartPresets[config.preset]?.icon||'document')+'<span><strong>'+esc(n.title)+'</strong>'+(subtitle?'<small>'+esc(subtitle)+'</small>':'')+'</span></button><div class="kc-smart-progress" data-status="'+esc(v[status?.id])+'">'+control+(progress!==null?'<small>'+progress.toLocaleString('nl-NL',{maximumFractionDigits:2})+'%</small><progress max="100" value="'+progress+'"></progress>':'')+'</div></div>';
 }).join('')+'</div>';
 const page=listPage(items,'smart:'+view.id,!['board','calendar'].includes(view.type));
 let content=rows(page.rows);
 if(view.type==='table')content='<div class="kc-smart-table"><table><thead><tr><th>Titel</th>'+visibleFields.map(f=>'<th>'+esc(f.label)+'</th>').join('')+'</tr></thead><tbody>'+page.rows.map(n=>'<tr><th>'+btn(esc(n.title),'open',n.id)+'</th>'+visibleFields.map(f=>'<td>'+smartInput(f,values(n)[f.id],n,c.id)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 if(view.type==='board'&&status)content=[...(status.options?status.options.map(o=>[o.id,o.label]):[[true,'Ja'],[false,'Nee']]),['','Zonder status']].map(([id,label])=>'<h3>'+esc(label)+'</h3>'+rows(items.filter(n=>(values(n)[status.id]??'')===id))).join('');
 if(view.type==='calendar'&&date){const dates=[...new Set(items.map(n=>values(n)[date.id]||''))].sort();content=dates.map(d=>'<h3>'+esc(d||'Zonder datum')+'</h3>'+rows(items.filter(n=>(values(n)[date.id]||'')===d))).join('');}
 if(view.type==='gallery')content=itemRows(page.rows,'gallery');
 if(view.type==='lens'){const result=items.map(n=>view.metric?W.smartResult(state,n,c.id,view.metric):W.smartPercentage(config,values(n))??undefined).filter(v=>v!==undefined);const total=W.summarizeSmart(result,view.metric?'sum':'avg');content='<p>'+items.length+' items'+(total===undefined?'':' · '+esc(smartDisplay(total))+(view.metric?'':'% gemiddeld'))+'</p>'+content;}
 const parent=c.parentId?state.knowledge.collections.find(map=>map.id===c.parentId):null;
 const headerActions='<div class="kc-collection-actions"><details class="kc-tools"><summary aria-label="Instellingen van deze verzameling">☰</summary><div>'+btn('Organiseren','smart-manage')+btn('Uit Notion importeren','notion-import')+btn('Map bewerken','edit-collection',c.id)+'</div></details></div>';
 return '<div class="kc-smart-collection">'+header('Kenniscentrum',true,headerActions)+atlasPath(c)+'<div class="kc-smart-hero kc-atlas-folder">'+(ArtUI?.cards(c,parent?.name)||'')+'<div><small>Verzameling</small><h2>'+esc(c.name)+'</h2><small>'+items.length+' notities</small></div>'+btn('+ Nieuw','smart-new','',true)+'</div>'+
 (subs.length?'<details class="kc-compact-fold"><summary>Submappen · '+subs.length+'</summary>'+collectionRows(subs)+'</details>':'')+
 '<div class="kc-smart-toolbar"><label class="kc-smart-view">'+symbol('folder')+'<span class="kc-sr">Weergave</span><select id="kc-smart-view">'+config.views.map(v=>'<option value="'+v.id+'" '+(v.id===view.id?'selected':'')+'>'+esc(v.label)+'</option>').join('')+'</select></label>'+
 '<button class="kc-icon-btn" data-kc="smart-search-toggle" type="button" aria-label="Zoeken" aria-expanded="'+smartSearchOpen+'">'+symbol('search')+'</button>'+filterDrawer+'</div>'+
 (smartSearchOpen?searchField:'')+
 (!items.length?'<p class="kc-muted">Geen passende notities.</p>':content+page.controls)+'<details class="kc-smart-dashboard"><summary>Mapdashboard</summary>'+renderWorkspaceWidgets(c.id)+'</details></div>';
}
function renderSmartFields(life,note,cid){
 const config=W.smartConfig(life,cid);
 if(!config||config.detached||!C.memberships(life,note).includes(cid))return '';
 const view=config.views.find(v=>v.id===config.selectedView)||config.views.find(v=>v.id===config.defaultView);
 const fields=config.fields.filter(f=>!f.hidden);
 const visible=view.visible?view.visible.map(id=>fields.find(f=>f.id===id)).filter(Boolean):fields.slice(0,4);
 const other=fields.filter(f=>!visible.includes(f)),values=note.smartValues?.[cid]||{};
 const row=f=>{
  const value=W.smartResult(life,note,cid,f.id);
  const label=f.options?.find(o=>o.id===value)?.label??(f.type==='checkbox'&&value!==undefined?value?'Ja':'Nee':undefined);
  const scalar=label??(f.type==='relation'&&value!==undefined?(Array.isArray(value)?value:[value]).map(id=>life.notes.find(n=>n.id===id&&!n.deletedAt&&!n.archived)?.title||'Niet beschikbaar').join(', '):smartDisplay(value));
  const done=f.type==='formula'||f.type==='rollup',percent=f.type==='formula'&&f.op==='percent'&&typeof value==='number';
  const icon=f.type==='rating'?symbol('star'):f.type==='select'?kcV3Icon('filter'):symbol('folder');
  const content='<span>'+icon+esc(f.label)+'</span><strong>'+esc(scalar)+(percent?'%<progress max="100" value="'+Math.max(0,Math.min(value,100))+'"></progress>':'')+'</strong>';
  return done||note.deletedAt?'<div class="kc-smart-detail-value">'+content+'</div>':'<details class="kc-smart-detail-field" data-reader-fold="field-'+esc(cid)+'-'+esc(f.id)+'"'+readerFold('field-'+cid+'-'+f.id)+'><summary class="kc-smart-detail-value">'+content+kcV3Icon('right')+'</summary><div>'+smartInput(f,values[f.id],note,cid)+'</div></details>';
 };
 return '<section class="kc-reader-properties"><h3>'+esc(C.collectionPath(life,cid))+'</h3>'+visible.map(row).join('')+
  (other.length?'<details class="kc-smart-more-values" data-reader-fold="more-'+esc(cid)+'"'+readerFold('more-'+cid)+'><summary>Meer eigenschappen <small>'+other.length+'</small></summary>'+other.map(row).join('')+'</details>':'')+'</section>';
}

function renderList(){
 const c=collections().find(x=>x.id===collectionId);
 const title=screen==="collection"?c?.name||"Verzameling":{all:"Alle notities",inbox:"Inbox",archive:"Archief",trash:"Prullenbak",pinned:"Vastgezet"}[screen]||"Notities";
 const availableTags=[...new Set(read().notes.flatMap(n=>n.tags||[]))].sort((a,b)=>a.localeCompare(b,"nl"));
 const items=currentItems(),mode=viewOverride||c?.view||"list";
 if(screen==='collection'&&c?.special==='journal')return renderJournal(c);
 const subs=screen==='collection'?children(collectionId):[];
 const filtered=Boolean(query||kindFilter||tagFilter);
 const tools=screen==='collection'?'<div class="kc-collection-actions"><details class="kc-tools"><summary aria-label="Instellingen van deze verzameling">⋯</summary><div>'+btn('Bewerken','edit-collection',collectionId)+(C.collectionPath(read(),collectionId).split(' / ').length<3?btn('Submap toevoegen','new-sub',collectionId)+btn('Volgorde wijzigen','sort-children',collectionId):'')+(workspaceReady()?btn('Standaardsjabloon','ws-map-template')+btn('Map verwijderen','ws-delete-folder')+(W.smartConfig(read(),collectionId)?.detached?btn('Slimme indeling herstellen','smart-restore'):btn('Slim organiseren','smart-presets'))+btn('Uit Notion importeren','notion-import'):'')+'</div></details></div>':'';
 const inboxList=isInboxList(),atlasCollection=screen==='collection'&&Boolean(c);
 const smart=screen==='collection'&&workspaceReady()?W.smartConfig(read(),collectionId):null;
 const smartList=smart&&!smart.detached;
 const searchField='<label class="kc-search">'+(inboxList?symbol('search'):'')+'<span class="kc-sr">Zoek in deze notities</span><input type="search" data-kc-input="search" placeholder="'+(inboxList?'Zoek een notitie':atlasCollection?'Zoek in notities':'Zoek in deze notities…')+'" value="'+esc(query)+'"></label>';
 const filterDrawer='<details id="kc-filter-drawer" class="kc-filter-drawer"'+(filtersExpanded?' open':'')+'><summary'+(inboxList||atlasCollection?' aria-label="Filters'+(kindFilter||tagFilter?' actief':'')+'"':'')+'>'+((atlasCollection||inboxList)?kcV3Icon('filter'):'Filters'+(kindFilter||tagFilter?' · actief':''))+'</summary><div class="kc-filters">'+
 '<div class="kc-filterline"><label>Type<select data-kc-change="kind"><option value="">Alles</option>'+Object.entries(kindNames).map(([v,n])=>'<option value="'+v+'"'+(kindFilter===v?" selected":"")+">"+n+"</option>").join("")+"</select></label>"+
 '<label>Tag<select data-kc-change="tag"><option value="">Alle tags</option>'+availableTags.map(v=>'<option value="'+esc(v)+'"'+(tagFilter===v?" selected":"")+">"+esc(v)+"</option>").join("")+"</select></label>"+
 (smartList?'':'<label>Sortering<select data-kc-change="sort"><option value="recent"'+(sort==="recent"?" selected":"")+'>Recent</option><option value="title"'+(sort==="title"?" selected":"")+'>Titel</option><option value="old"'+(sort==="old"?" selected":"")+'>Oudste</option>'+(screen==='collection'?'<option value="manual"'+(sort==='manual'?' selected':'')+'>Handmatig</option>':'')+'</select></label>')+'</div>'+
 btn('Wis filters','clear-filters')+'</div></details>';
 const searchTools='<div class="kc-search-tools">'+searchField+filterDrawer+'</div>';
 if(inboxList)return renderInbox(items);
 if(smartList)return renderSmartCollection(c,smart,searchField,filterDrawer,subs);
 const page=listPage(items,mode,!(screen==='collection'&&sort==='manual'&&!filtered));
 if(atlasCollection){
  const parent=c.parentId?allCollections().find(map=>map.id===c.parentId):null;
  const nav=atlasPath(c);
  const total=counts(c.id),mapSummary=total+' '+(total===1?'notitie':'notities')+(subs.length?' · '+subs.length+' '+(subs.length===1?'submap':'submappen'):'');
  const viewButtons='<div class="kc-mode-switch" role="group" aria-label="Weergave">'+btn('Lijst','mode','list',mode==='list')+btn('Galerij','mode','gallery',mode==='gallery')+btn('Tabel','mode','table',mode==='table')+'</div>';
  return '<div class="kc-atlas-collection">'+header('Kenniscentrum',true,tools)+nav+
   '<div class="kc-smart-hero kc-atlas-folder">'+(ArtUI?.cards(c,parent?.name)||'')+'<div><small>Verzameling</small><h2>'+esc(c.name)+'</h2><small>'+esc(mapSummary)+'</small></div>'+btn('+ Nieuw','new','',true)+'</div>'+
   (subs.length?'<div class="kc-section-head"><h3>Submappen</h3>'+(C.collectionPath(read(),c.id).split(' / ').length<3?btn('+ Map','new-sub',c.id):'')+'</div>'+collectionRows(subs):'')+
   '<div class="kc-section-head"><h3>Notities in deze map</h3></div>'+searchTools+viewButtons+
   itemRows(page.rows,mode,{filtered,create:true,atlas:mode==='list'})+page.controls+
   (workspaceReady()?renderWorkspaceWidgets(c.id):'')+'</div>';
 }
 const summary=screen==='collection'?counts(collectionId)+' notities'+(subs.length?' · '+subs.length+' subverzamelingen':''):items.length+' notities';
 return header(title,true,tools)+'<div class="kc-list-summary"><p class="kc-count">'+summary+'</p>'+(screen==='trash'?btn('Definitief leegmaken','purge-trash'):items.length||filtered?btn('+ Nieuw','new','',true):'')+'</div>'+
 searchTools+itemRows(page.rows,mode,{filtered,create:screen!=='trash'})+page.controls;
}
function renderCollections(){
 return header('Verzamelingen beheren',true,btn('+ Nieuwe','new-collection','',true))+
 '<p class="kc-muted">Archiveren verbergt een verzameling; alle inhoud en subverzamelingen blijven bewaard. Er worden geen verzamelingen definitief verwijderd.</p><div class="kc-manage-collections">'+allCollections().map(c=>'<div class="kc-manage-row"><span class="kc-manage-name">'+collectionIcon(c)+'<span><strong>'+esc(pathName(c))+'</strong><small>'+(c.archived?'Gearchiveerd':c.parentId?'Subverzameling':c.parentId===null?'Hoofdverzameling':'Nog in te delen')+'</small></span></span>'+btn(c.archived?'Herstellen':'Bewerk',c.archived?'restore-collection':'edit-collection',c.id)+'</div>').join('')+'</div>';
}
function openCollectionEditor(id='',parentId=null){
 collectionReturnHome=screen==='home';collectionReturnManage=screen==='collections';
 const c=allCollections().find(c=>c.id===id);collectionId=id;ArtUI?.start(c);colDraft={id,name:c?.name||'',subtitle:c?.subtitle||'',icon:iconAliases[c?.icon]||c?.icon||'folder',view:c?.view||'list',parentId:c?.parentId||parentId||'',coverFile:c?.coverFile||null,externalUrl:c?.externalUrl||'',dirty:false};screen='collection-editor';render();
}
function renderCollectionEditor(){
 const d=colDraft;if(!d)return '';const c=allCollections().find(c=>c.id===d.id);
 return '<div class="kc-editor-head">'+header(collectionReturnHome?(c?'Hoofdkwartier bewerken':'Hoofdkwartier toevoegen'):(c?'Verzameling bewerken':'Nieuwe verzameling'),true,btn('Opslaan','save-collection','',true))+'</div>'+
 '<form id="kc-collection-form" class="kc-editor-fields"><label>Naam<input maxlength="80" id="kc-col-name" data-kc-col="name" value="'+esc(d.name)+'" required></label>'+
 '<label>Korte omschrijving<input maxlength="100" data-kc-col="subtitle" value="'+esc(d.subtitle||'')+'"></label>'+
 (d.hq?'<label>Begin met een categorie<select data-kc-hq-template><option value="">Eigen hoofdkwartier</option>'+hqTemplates.map((t,i)=>'<option value="'+i+'">'+esc(t[0])+'</option>').join('')+'</select></label>':'')+
 (d.hq?'':'<label>Bovenliggende verzameling<select id="kc-col-parent" data-kc-col="parentId"><option value="">Geen · hoofdverzameling</option>'+collections().filter(x=>x.id!==d.id&&C.collectionPath(read(),x.id).split(' / ').length<3&&(!d.id||!C.descendants(read(),d.id).has(x.id))).map(x=>'<option value="'+esc(x.id)+'"'+(d.parentId===x.id?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>')+
 (d.hq?'':'<label>Standaardweergave<select id="kc-col-view" data-kc-col="view">'+[['list','Lijst'],['gallery','Galerij'],['table','Tabel']].map(([id,label])=>'<option value="'+id+'"'+(d.view===id?' selected':'')+'>'+label+'</option>').join('')+'</select></label>')+
 '<label>'+(d.hq?'Notion-link':'Externe koppeling (optioneel)')+'<input type="url" inputmode="url" placeholder="https://www.notion.so/..." maxlength="2048" data-kc-col="externalUrl" value="'+esc(d.externalUrl||'')+'"></label><p class="kc-muted">Vul een volledige https://-link in. Een kaart met link opent de externe app of website; via Bewerken pas je de afbeelding en link aan.</p>'+ '<fieldset class="kc-icon-picker"><legend>Pictogram</legend><div role="group" aria-label="Kies een pictogram">'+collectionIconChoices(d)+'</div></fieldset>'+(ArtUI?.render(d,allCollections().find(x=>x.id===d.parentId)?.name||'')||'')+
 '<div class="kc-editor-actions">'+btn('Annuleren','cancel-collection')+(c?btn('Archiveren','archive-collection',c.id):'')+'</div></form>';
}

const diaryScenes=["schemermeer.webp","zonnestralen.webp","maanmeer.webp","ochtendmist.webp","herfstbrug.webp","bosruines.webp"];
const diaryQuestions=["Wat ging er vandaag goed?","Wat kostte je vandaag energie?","Waar ben je dankbaar voor?","Wat heb je geleerd?","Wat heeft je verrast?","Wat gaf je rust?","Wat wil je onthouden?","Wat wil je morgen anders doen?","Waar was je trots op?"];
function diaryOffset(day,delta){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10);}
function diaryScene(day){const n=Math.floor(Date.parse(day+"T12:00:00Z")/86400000);return diaryScenes[((n%6)+6)%6];}
function journalLabel(date){return new Date(date+"T12:00:00Z").toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam",weekday:"long",day:"numeric",month:"long",year:"numeric"});}
function diaryHero(date){return '<div class="kc-diary-hero"><img src="./assets/pin-forests/'+diaryScene(date)+'" alt="" decoding="async"><div><span>MEMENTO · LEVENSPAD</span><strong>Een moment voor jezelf</strong></div></div>';}
function diaryWeek(date){
 const marked=new Set(read().notes.filter(n=>!n.deletedAt&&n.journal).map(n=>n.journal.date));
 return '<nav class="kc-diary-week" aria-label="Dagboekdagen"><button type="button" data-kc="journal-move" data-id="-7" aria-label="Vorige week">‹</button><div class="kc-diary-days">'+
 Array.from({length:7},(_,i)=>{const d=diaryOffset(date,i-3),t=new Date(d+"T12:00:00Z");return '<button type="button" data-kc="journal-jump" data-id="'+d+'" aria-label="'+esc(journalLabel(d))+'" aria-current="'+(d===date?"date":"false")+'" class="'+(d===date?"selected":"")+'"><small>'+t.toLocaleDateString("nl-NL",{timeZone:"UTC",weekday:"short"}).replace(".","")+'</small><strong>'+t.getUTCDate()+'</strong><i class="'+(marked.has(d)?"written":"")+'"></i></button>';}).join("")+'</div><button type="button" data-kc="journal-move" data-id="7" aria-label="Volgende week">›</button></nav>';
}
function diarySummary(j){
 const m=j?.manualHealth||{},h=j?.health||{},parts=[],sleep=m.sleepMinutes??h.sleepMinutes,steps=m.steps??h.steps;
 if(sleep!==undefined)parts.push("Slaap "+Math.floor(sleep/60)+"u "+String(sleep%60).padStart(2,"0")+"m");
 if(steps!==undefined)parts.push(steps.toLocaleString("nl-NL")+" stappen");
 if(!parts.length&&m.sleepScore!==undefined)parts.push("Slaapscore "+m.sleepScore);
 if(!parts.length&&(m.exerciseMinutes??h.exerciseMinutes)!==undefined)parts.push("Training "+(m.exerciseMinutes??h.exerciseMinutes)+" min");
 if(!parts.length&&(m.restingHeartRateBpm??h.restingHeartRateBpm)!==undefined)parts.push("Rusthartslag "+(m.restingHeartRateBpm??h.restingHeartRateBpm)+" bpm");
 return parts.join(" · ")||"Samsung Health";
}
function diaryHealth(j){
 const m=j.manualHealth||{},h=j.health,android=/Android/i.test(navigator.userAgent);
 const healthAppLink="https://shealth.samsung.com/deepLink?sc_id=app.main";
 const openLink=android?"intent://shealth.samsung.com/deepLink?sc_id=app.main#Intent;scheme=https;action=android.intent.action.VIEW;package=com.sec.android.app.shealth;end":healthAppLink;
 const numeric=(key,title,max,min=0,wide=false)=>'<label'+(wide?' class="kc-diary-health-wide"':'')+'>'+title+'<input type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="1" data-kc-manual-health="'+key+'" value="'+esc(m[key]??"")+'" placeholder="—"></label>';
 const sleep=m.sleepMinutes===undefined?null:m.sleepMinutes;
 const sleepField=(key,label,value,max)=>'<label>'+label+'<input type="number" inputmode="numeric" min="0" max="'+max+'" step="1" data-kc-manual-health="'+key+'" value="'+esc(value??"")+'" placeholder="—"></label>';
 const imported=[["steps","Stappen",v=>v.toLocaleString("nl-NL")],["sleepMinutes","Slaap",v=>Math.floor(v/60)+"u "+String(v%60).padStart(2,"0")+"m"],["restingHeartRateBpm","Rusthartslag",v=>v+" bpm"],["exerciseMinutes","Training",v=>v+" min"]];
 return '<details class="kc-diary-health"><summary><span class="kc-diary-health-icon" aria-hidden="true">♡</span><span><strong>Gezondheid & welzijn</strong><small id="kc-diary-summary">'+esc(diarySummary(j))+'</small></span><b aria-hidden="true">⌄</b></summary><div class="kc-diary-health-body">'+
 '<div class="kc-diary-health-source"><span>Samsung Health</span><a class="kc-diary-health-link" data-kc="journal-health-open" href="'+esc(openLink)+'" rel="noopener noreferrer">Open Samsung Health <span aria-hidden="true">↗</span></a></div>'+
 '<section class="kc-diary-health-section"><h4>Slaap</h4><div class="kc-diary-health-grid">'+
 sleepField("sleepHours","Uren geslapen",sleep===null?null:Math.floor(sleep/60),35)+
 sleepField("sleepRestMinutes","Minuten",sleep===null?null:sleep%60,59)+
 numeric("sleepScore","Slaapscore",100,0,true)+
 '</div></section>'+
 '<section class="kc-diary-health-section"><h4>Activiteit</h4><div class="kc-diary-health-grid">'+
 numeric("steps","Stappen",200000)+numeric("exerciseMinutes","Training · min",1440)+
 '</div></section>'+
 '<section class="kc-diary-health-section"><h4>Hart</h4><div class="kc-diary-health-grid">'+
 numeric("restingHeartRateBpm","Rusthartslag · bpm",250,20,true)+
 '</div></section>'+
 (h?'<details class="kc-diary-health-import"><summary>Eerdere import</summary><div>'+imported.filter(([key])=>h[key]!==undefined).map(([key,label,format])=>'<div class="kc-diary-health-metric"><span>'+label+'</span><strong>'+esc(format(h[key]))+'</strong></div>').join("")+'<small>'+esc(h.source==="samsung-health"?"Samsung Health":"Health Connect")+' · '+esc(new Date(h.importedAt).toLocaleString("nl-NL"))+'</small></div></details>':'')+
 '</div></details>';
}
function diaryPrompts(date){const seed=Math.floor(Date.parse(date+"T12:00:00Z")/86400000);return '<div class="kc-diary-prompts"><div class="kc-diary-heading"><strong>✧ Reflectievragen</strong><small>optioneel</small></div>'+[0,1,2].map(i=>{const q=diaryQuestions[((seed+i*3)%9+9)%9];return '<button type="button" data-kc="journal-prompt" data-id="'+esc(q)+'"><span>'+esc(q)+'</span><b>+</b></button>';}).join("")+'</div>';}
function diaryDictationUI(){
 return '<div class="kc-diary-dictation"><button class="kc-btn'+(diaryDictating?' kc-dictating':'')+'" type="button" data-kc="journal-speech" aria-pressed="'+diaryDictating+'" aria-label="'+(diaryDictating?'Stop transcriberen':'Start transcriberen')+'">'+(diaryDictating?'■ Stop':'◉ Transcriberen')+'</button><span id="kc-diary-speech-status" role="status" aria-live="polite"></span></div>';
}
function diarySpeechStatus(message){
 const el=host?.querySelector("#kc-diary-speech-status");if(el)el.textContent=message;
}
function paintDiarySpeech(){
 const el=host?.querySelector('[data-kc="journal-speech"]');if(!el)return;
 el.classList.toggle("kc-dictating",diaryDictating);
 el.setAttribute("aria-pressed",String(diaryDictating));
 el.setAttribute("aria-label",diaryDictating?"Stop transcriberen":"Start transcriberen");
 el.textContent=diaryDictating?"■ Stop":"◉ Transcriberen";
}
function diarySpeechEditor(){
 return screen==="edit"&&Boolean(editing?.journal)&&root.MementoDictation?.isActive(host?.querySelector("#kc-body"));
}
function stopDiaryDictation(message="",keepPreview=true){
 if(diaryDictating)root.MementoDictation?.stop?.({discardPreview:!keepPreview,message});
 diaryDictating=false;paintDiarySpeech();
}
function toggleDiaryDictation(){
 const field=host?.querySelector("#kc-body"),button=host?.querySelector('[data-kc="journal-speech"]');
 if(!editing?.journal||!field)return;
 root.MementoDictation.start(field,{button,onState:on=>{diaryDictating=on;paintDiarySpeech();},onStatus:diarySpeechStatus});
}
function diaryAI(){
 const android=/Android/i.test(navigator.userAgent);
 return '<section class="kc-diary-ai"><div class="kc-diary-heading"><strong>✧ AI-schrijfhulp</strong><small>Gratis kopiëren</small></div><p>Kopieer de opdracht, open ChatGPT en plak hem daar. Het resultaat kun je na controle terugplakken in Memento.</p><div>'+btn("1. Kopieer opdracht","journal-ai-copy")+
 '<a class="kc-btn kc-primary" href="'+(android?"intent://chatgpt.com/#Intent;scheme=https;package=com.openai.chatgpt;end":"https://chatgpt.com/")+'" rel="noopener noreferrer">2. Open ChatGPT'+(android?"-app":"")+'</a></div><small id="kc-ai-status" role="status">Niets wordt automatisch verzonden of vervangen.</small></section>';
}
function renderJournal(c){
 if(journalHome)return qualityJournalHistory();
 const today=C.journalDate(),day=journalFilter||today,days=read().notes.filter(n=>!n.deletedAt&&!n.archived&&n.journal?.version===1&&C.collectionOf(read(),n)===c.id&&n.journal.date<today&&(!journalSearch||[n.title,n.body,(n.tags||[]).join(' '),n.journal.date].join(' ').toLocaleLowerCase('nl-NL').includes(journalSearch.toLocaleLowerCase('nl-NL')))).sort((a,b)=>b.journal.date.localeCompare(a.journal.date)),note=C.findJournal(read(),day);
 return header("Mijn dagboek",true,btn("Vandaag","journal-today",c.id))+
 diaryHero(day)+diaryWeek(day)+
 '<div class="kc-diary-selected"><div><small>'+(day===today?"VANDAAG":"GEKOZEN DAG")+'</small><h3>'+esc(journalLabel(day))+'</h3></div>'+btn(note?"Open dag":"Schrijf","journal-date-open",day,true)+'</div>'+
 (note?'<button class="kc-diary-daypreview" type="button" data-kc="journal-date-open" data-id="'+day+'"><strong>'+esc(note.title===day?"Dagboek":note.title)+'</strong><small>'+esc(diarySummary(note.journal))+'</small><span>'+esc(note.body.slice(0,160)||"Check-in of opname bekijken")+'</span></button>':'<p class="kc-diary-empty">Nog niets vastgelegd voor deze dag. Een gemiste dag is geen probleem.</p>')+
 '<label class="kc-journal-search">Zoek in eerdere dagen<input type="search" data-kc-input="journal-search" value="'+esc(journalSearch)+'" placeholder="Tekst, tag of datum…"></label><div class="kc-diary-heading kc-diary-history-title"><strong>Eerdere dagen</strong>'+btn("Beheer","edit-collection",c.id)+'</div>'+
 (days.length?'<div class="kc-diary-history">'+days.slice(0,20).map(n=>'<button type="button" data-kc="journal-open" data-id="'+esc(n.id)+'"><span style="background-image:url(./assets/pin-forests/'+diaryScene(n.journal.date)+')"></span><span><strong>'+esc(journalLabel(n.journal.date))+'</strong><small>'+esc(diarySummary(n.journal))+'</small><small>'+esc((n.body||'').slice(0,90))+'</small></span><b>›</b></button>').join("")+'</div>':'<p class="kc-diary-empty">Je eerdere dagboekdagen verschijnen hier.</p>');
}
function openJournal(day){
  if(!journalHome&&bridge?.openJournalInQuality)return bridge.openJournalInQuality(day);
  aiEditMode=false;
 stopDiaryDictation();const existing=C.findJournal(read(),day);if(existing){collectionId=C.collectionOf(read(),existing);startEdit(existing.id);return;}
 const target=allCollections().find(c=>c.id===collectionId&&c.special==="journal")||collections().find(c=>c.special==="journal");
 if(!target){notify("Open eerst je dagboekverzameling.");return;}
 beginNew(target.id);editing.journal={version:1,date:day,mood:""};editing.title="";dirty=false;render();
}
function renderJournalEditor(){
 if(journalHome)return renderQualityJournalEditor();
 const e=editing,j=e.journal;
 return '<div class="kc-editor-head">'+header("Mijn dagboek",true,btn(focusWriting?"Normaal":"Schrijfstand","writing-mode")+btn("Sluiten","save","",true))+'</div>'+
 '<p id="kc-save-state" class="kc-save-state" role="status">'+(dirty?"Niet opgeslagen":selectedId?"Opgeslagen":"Concept · nog niet opgeslagen")+'</p>'+
 diaryWeek(j.date)+'<div class="kc-diary-selected"><div><small>DAGBOEK</small><h3>'+esc(journalLabel(j.date))+'</h3></div></div>'+

 '<section class="kc-diary-write"><div class="kc-diary-heading"><strong>✎ Mijn verhaal</strong><small>Vrij schrijven</small></div><label for="kc-body" class="kc-sr">Dagboektekst</label><textarea id="kc-body" data-kc-edit="body" maxlength="20000" rows="9" placeholder="Wat heb je vandaag meegemaakt?">'+esc(e.body)+'</textarea>'+diaryDictationUI()+'<div class="kc-diary-actions">'+btn("Versiegeschiedenis","versions")+'</div><details class="mg-fold"><summary>Titel en tags · optioneel</summary><div class="mg-fold-body"><label>Titel · optioneel<input id="kc-title" data-kc-edit="title" maxlength="180" value="'+esc(e.title===j.date?"":e.title)+'" placeholder="Titel van deze dag"></label><label>Tags · optioneel<input data-kc-edit="tags" maxlength="1000" value="'+esc((e.tags||[]).join(", "))+'"></label></div></details></section>'+
 diaryHealth(j)+'<details class="kc-diary-optional"><summary>Reflectievragen · optioneel</summary>'+diaryPrompts(j.date)+'</details>'+diaryAI()+attachmentsHTML(e)+'<div class="kc-editor-actions">'+btn("Sluiten","cancel-journal")+btn("Concept verwerpen","discard-draft")+'</div>';
}
function renderSort(){
 const list=sortState?.ids||[];
 if(sortState?.deferred&&!sortState.manage)return header('Volgorde bewerken',true)+'<p class="kc-muted">Sleep aan de greep om een hoofdkwartier te verplaatsen.</p><div class="kc-editor-actions">'+btn('Volgorde opslaan','hq-save-order','',true)+btn('Annuleren','sort-done')+'</div><div class="kc-sort-list kc-hq-sort" role="list">'+list.map(id=>{const c=sortState.cards.find(c=>c.id===id);return '<div class="kc-sort-row" role="listitem" data-sort-id="'+esc(id)+'"><strong>'+esc(c.name)+'</strong><button type="button" class="kc-drag-handle" data-drag-id="'+esc(id)+'" aria-label="Versleep '+esc(c.name)+'; gebruik pijltjes omhoog en omlaag">'+writeIcon('grip')+'</button></div>';}).join('')+'</div>'+btn('Volgorde opslaan','hq-save-order','',true);
 return header('Volgorde wijzigen',true,sortState?.manage?btn('Opslaan','manage-save-order','',true):btn('Klaar','sort-done','',true))+'<p class="kc-muted">Houd de sleepgreep even vast en versleep. Alleen de volgorde in deze verzameling verandert. Je kunt ook de pijlen gebruiken.'+(sortState?.manage?' Pas na Opslaan wordt de volgorde gewijzigd.':'')+'</p><div class="kc-sort-list" role="list">'+list.map((id,i)=>{const c=allCollections().find(c=>c.id===id);return '<div class="kc-sort-row" role="listitem" data-sort-id="'+esc(id)+'"><button type="button" class="kc-drag-handle" data-drag-id="'+esc(id)+'" aria-label="Versleep '+esc(c.name)+'">'+writeIcon('grip')+'</button>'+collectionIcon(c)+'<strong>'+esc(c.name)+'</strong><div><button type="button" class="kc-btn" data-kc="sort-up" data-id="'+esc(id)+'" aria-label="'+esc(c.name)+' omhoog"'+(i===0?' disabled':'')+'>↑</button><button type="button" class="kc-btn" data-kc="sort-down" data-id="'+esc(id)+'" aria-label="'+esc(c.name)+' omlaag"'+(i===list.length-1?' disabled':'')+'>↓</button></div></div>';}).join('')+'</div>';
}
function attachmentsHTML(n,exclude=new Set()){
 const files=(n.attachments||[]).filter(a=>!exclude.has(a.id));
 if(!files.length)return "";
 return '<div class="kc-attachments"><h3>Bijlagen</h3>'+
 files.map(a=>'<div class="kc-attachment"><span aria-hidden="true">'+(a.type==="application/pdf"?"▣":String(a.type).startsWith("audio/")?"♫":"▧")+'</span><button type="button" data-kc="file" data-id="'+esc(a.id)+'">'+esc(a.name)+'</button><small>'+Math.round(a.size/1024)+' KB</small>'+
 (screen==="edit"?'<button type="button" data-kc="remove-file" data-id="'+esc(a.id)+'" aria-label="Bijlage loskoppelen">×</button>':"")+'</div>').join("")+"</div>";
}
function linkedHTML(n){
 const links=[...(n.links||[]),...(n.conversions||[]).map(l=>({kind:l.kind,id:l.id}))];
 if(!links.length)return "";
 return '<div class="kc-related"><h3>Verbonden met</h3>'+links.map(l=>{
  const other=l.kind==="note"?read().notes.find(x=>x.id===l.id):l.kind==="task"?read().tasks.find(x=>x.id===l.id):null;
  const state=l.kind==="task"?(other?.deletedAt?"Verwijderd · herstelbaar":other?.archived?"Archief":other?.done?"Afgerond":"Open"):"";
  return '<button type="button" data-kc="related" data-kind="'+esc(l.kind)+'" data-id="'+esc(l.id)+'">'+esc((state?"Taak · "+state+" · ":"")+(other?.title||{task:"Taak",appointment:"Afspraak",wish:"Aankoopwens"}[l.kind]||"Gekoppeld item"))+' <span aria-hidden="true">↗</span></button>';
 }).join("")+"</div>";
}
function ingredientRows(recipe){return (Array.isArray(recipe?.ingredients)?recipe.ingredients:[]).map(x=>({...x,amount:root.MementoReviewCore.scale(x.amount,recipeFactor)}));}
function recipeHTML(r){
 const ingredients=ingredientRows(r),checked=recipeChecks.get(selectedId)||new Set();
 return '<section class="kc-recipe"><div class="kc-recipe-hero"><span>RECEPTKAART</span><strong>'+esc(r?.status||"concept")+' · versie '+esc(r?.version||1)+'</strong></div><div class="mg-recipe-tools"><label>Hoeveelheid<select data-mg-recipe-scale>'+[[1,'Origineel · ×1'],[.5,'Halve hoeveelheid'],[2,'Dubbele hoeveelheid'],[3,'Drievoudige hoeveelheid']].map(([v,label])=>'<option value="'+v+'"'+(recipeFactor===v?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+btn('Kies voor boodschappen','recipe-shop')+'</div><h3>Ingrediënten</h3>'+
 (ingredients.length?ingredients.map((x,i)=>'<label class="mg-recipe-check"><input type="checkbox" data-mg-cook="'+i+'"'+(checked.has(i)?' checked':'')+'><span>'+esc(x.name)+' · '+esc(x.amount)+' '+esc(x.unit)+'</span></label>').join(''):'<p class="kc-muted">Nog geen ingrediënten vastgelegd.</p>')+
 (r?.notes?'<details class="mg-fold"><summary>Testnotities</summary><p class="mg-fold-body">'+esc(r.notes)+'</p></details>':'')+'<button type="button" class="kc-btn" data-mg-cooking="">Kookstand</button></section>';
}
function renderRecipeShop(){const note=read().notes.find(n=>n.id===selectedId);if(!note)return header('Recept niet gevonden',true);const rows=ingredientRows(note.recipe);return header('Ingrediënten kiezen',true,btn('Op boodschappenlijst','recipe-shop-confirm','',true))+'<div class="life-panel">'+rows.map((x,i)=>'<label class="mg-recipe-check"><input data-mg-shop="'+i+'" type="checkbox" checked><span>'+esc(x.name)+' · '+esc(x.amount)+' '+esc(x.unit)+'</span></label>').join('')+'</div>';}
function recipeEditRows(recipe){return '<div id="mg-recipe-rows">'+(recipe.ingredients||[]).map((x,i)=>'<div class="mg-recipe-row">'+[['name','Ingrediënt',120],['amount','Hoeveelheid',40],['unit','Eenheid',40]].map(([key,label,max])=>'<label>'+label+'<input data-mg-ingredient="'+i+'" data-key="'+key+'" maxlength="'+max+'" value="'+esc(x[key])+'"></label>').join('')+btn('×','recipe-remove',i)+'</div>').join('')+'</div>'+btn('+ Ingrediënt','recipe-add');}

function followupLinksForNote(n,skipDisplayedOrigin=false){
 const origin=skipDisplayedOrigin?null:n.mementoFlow?.origin;
 const next=[['note',read().notes],['task',read().tasks],['appointment',read().appointments||[]]]
  .flatMap(([kind,items])=>items.filter(x=>!x.deletedAt&&x.mementoFlow?.origin?.kind==='note'&&x.mementoFlow.origin.id===n.id)
   .map(x=>({kind,id:x.id,title:x.title})));
 if(!origin&&!next.length)return '';
 const link=(kind,id,label)=>btn(esc(label),'followup-open',kind+'|'+id);
 return '<section class="kc-detail-actions"><strong>Opvolging</strong>'+
  (origin?link(origin.kind,origin.id,'Bron: '+origin.title):'')+
  next.map(x=>link(x.kind,x.id,'Vervolg: '+x.title)).join('')+'</section>';
}
function renderDetail(){
 if(!journalHome)recentReads=[selectedId,...recentReads.filter(id=>id!==selectedId)].slice(0,8);
 const life=read(),n=life.notes.find(x=>x.id===selectedId);
 if(n&&workspaceReady()&&!n.journal)return renderAtlasReader(life,n);
 if(!n)return header("Notitie niet gevonden",true)+"<p>Dit kennisitem is niet meer beschikbaar.</p>";
 const cid=C.collectionOf(read(),n);
 const actions=n.deletedAt?btn("Herstellen","restore",n.id,true):btn("Meer opties","edit",n.id,true);
 const direct=!n.deletedAt&&!n.journal&&C.typeOf(n)==="note"&&!n.document;
 if(direct&&(!editing||editing.id!==n.id||!dirty)){editing=C.clone(n);editing.collectionId=cid;dirty=false;rememberBase();}
 const original=safeURL(n.sourceUrl||"");
 const check=C.typeOf(n)==="checklist"?'<p class="mg-chip">'+C.checklistItems(n).filter(x=>x.done).length+' van '+C.checklistItems(n).length+' afgevinkt</p><div class="kc-checklist">'+C.checklistItems(n).slice().sort((a,b)=>Number(a.done)-Number(b.done)).map(item=>'<label class="kc-check"><input data-kc-check="'+esc(item.id)+'" data-note="'+esc(n.id)+'" type="checkbox"'+(item.done?" checked":"")+(n.deletedAt?" disabled":"")+'><span>'+esc(item.text)+'</span></label>').join("")+"</div>":"";
 return header(n.journal?journalLabel(n.journal.date):n.body?.trim()===n.title.trim()?"Notitie":n.title,true,actions)+
 (n.journal?'<p class="kc-muted">'+esc(n.journal.mood||'Geen stemming')+'</p>':'')+
 '<div class="kc-detail-meta"><span>'+esc(collectionName(cid))+"</span><span>·</span><span>"+esc(kindNames[C.typeOf(n)]||"Notitie")+"</span><span>·</span><span>"+readable(n.updatedAt||n.createdAt)+"</span></div>"+
 '<div class="kc-tagline">'+chips(n.tags)+'</div>'+
 (n.notionImport?'<details class="kc-compact-fold"><summary>Herkomst · Notion</summary><p>'+esc(n.notionImport.path)+'</p><small>'+esc(n.notionImport.hash)+'</small></details>':'')+
 (C.typeOf(n)==="recipe"?recipeHTML(n.recipe):"")+
 (direct?'<div class="kc-editor-fields kc-direct-editor"><label>Verzameling<select id="kc-collection" data-kc-edit="collectionId"><option value="inbox"'+(editing.collectionId==="inbox"?' selected':'')+'>Inbox</option>'+collections().map(c=>'<option value="'+esc(c.id)+'"'+(editing.collectionId===c.id?' selected':'')+'>'+esc(pathName(c))+'</option>').join('')+'</select></label><label for="kc-body">Inhoud</label><textarea id="kc-body" data-kc-edit="body" maxlength="20000">'+esc(editing.body)+'</textarea><p id="kc-save-state" class="kc-save-state" role="status">'+(dirty?'Concept':'Opgeslagen')+'</p>'+btn('Opslaan','save','',true)+'<details class="mg-fold"><summary>Titel en tags · optioneel</summary><div class="mg-fold-body"><label>Titel · optioneel<input id="kc-title" data-kc-edit="title" maxlength="180" value="'+esc(n.body?.trim()===n.title.trim()?"":editing.title)+'"></label></div></details></div>':n.document?'<div class="kc-readable">'+renderDocumentRead(n.document)+'</div>':check||'<div class="kc-readable">'+markdown(n.body)+"</div>")+
 (original?'<a class="kc-source" href="'+esc(original)+'" target="_blank" rel="noopener noreferrer">Bron openen ↗</a>':"")+
 (safeURL(n.notionUrl)?'<a class="kc-source" href="'+esc(safeURL(n.notionUrl))+'" target="_blank" rel="noopener noreferrer">Notion-pagina openen ↗</a>':'')+attachmentsHTML(n)+linkedHTML(n)+followupLinksForNote(n)+(n.deletedAt?'':passageActions())+
 (n.deletedAt?"":'<div class="kc-detail-actions">'+(workspaceReady()?(n.document?"":btn("Visueel bewerken","ws-convert",n.id))+btn("Mappen koppelen","ws-locations"):"")+btn(n.pinned?"Losmaken":"Vastzetten","pin",n.id)+btn(n.archived?"Terug uit archief":"Archiveren","archive-item",n.id)+btn("Koppelen","link",n.id)+(n.journal?"":btn("Verwerken met AI","ai",n.id))+
 '<details class="kc-note-menu"><summary aria-label="Notitie beheren">⋯</summary><div>'+btn("Versiegeschiedenis","versions")+btn("Concept verwerpen","discard-draft")+btn("Slim opvolgen","followup-start",n.id)+btn("Als taak","convert-task",n.id)+btn("Als afspraak","convert-appointment",n.id)+btn("Als aankoopwens","convert-wish",n.id)+btn("Verwijderen","delete",n.id)+'</div></details></div>');
}
const readerFolds=new Map();
function readerContextKey(n){return n.id+'|'+collectionId;}
function readerFold(key){return readerFolds.get(readerContextKey({id:selectedId}))?.has(key)?' open':'';}
function captureReaderFolds(){const prior=host?.querySelector('.kc-atlas-reader');if(prior)readerFolds.set(prior.dataset.readerKey,new Set([...prior.querySelectorAll('details[data-reader-fold][open]')].map(d=>d.dataset.readerFold)));}
function renderAtlasReader(life,n){
 const cid=C.collectionOf(life,n),locations=C.memberships(life,n),smartIds=locations.filter(id=>W.smartConfig(life,id)&&!W.smartConfig(life,id).detached);
 if(smartIds.includes(collectionId))smartIds.sort((a,b)=>a===collectionId?-1:b===collectionId?1:0);
 const label=kindNames[C.typeOf(n)]||'Notitie',state=n.deletedAt?'Prullenbak':n.archived?'Archief':'',readOnly=Boolean(n.deletedAt);
 const textAction=(label,op,id=n.id)=>'<button type="button" class="kc-reader-text-action" data-kc="'+op+'" data-id="'+esc(id)+'">'+label+'</button>';
 const check=C.typeOf(n)==='checklist'?'<div class="kc-checklist">'+C.checklistItems(n).map(item=>'<label class="kc-check"><input data-kc-check="'+esc(item.id)+'" data-note="'+esc(n.id)+'" type="checkbox"'+(item.done?' checked':'')+(readOnly?' disabled':'')+'><span>'+esc(item.text)+'</span></label>').join('')+'</div>':'';
 const embedded=new Set((n.document?.blocks||[]).filter(b=>C.attachmentBlockTypes.includes(b.type)).map(b=>b.fileId));
 const original=safeURL(n.sourceUrl||''),notion=safeURL(n.notionUrl||'');
 const fields=smartIds.map(id=>renderSmartFields(life,n,id)).join('');
 const backlinks=W.smartBacklinks(life,n.id);
 const related=backlinks.length?'<section class="kc-related"><h3>Verwijzingen naar deze notitie</h3>'+backlinks.map(x=>btn(esc(x.title),'open',x.id)).join('')+'</section>':'';
 const menu=kcV3Sheet('kc-reader-menu','Meer opties','<div class="kc-reader-menu-items"><h4>Organiseren</h4>'+btn(n.pinned?'Losmaken':'Vastzetten','pin',n.id)+btn('Versiegeschiedenis','versions')+(!n.document?btn('Visueel bewerken','ws-convert',n.id):'')+btn('Concept verwerpen','discard-draft')+'<h4>Opvolgen</h4>'+btn('Slim opvolgen','followup-start',n.id)+passageActions()+btn('Als afspraak','convert-appointment',n.id)+btn('Als aankoopwens','convert-wish',n.id)+'<h4>Beheer</h4>'+btn(n.archived?'Uit archief halen':'Archiveren','archive-item',n.id)+btn('Naar prullenbak','delete',n.id)+'</div>').replace('class="kc-v3-sheet"','class="kc-v3-sheet kc-workspace-sheet"');
 return '<div class="kc-atlas-reader'+(screen==='smart-detail'?' kc-smart-detail':'')+'" data-reader-key="'+esc(readerContextKey(n))+'"><header class="kc-reader-bar">'+backAction()+'<span class="kc-reader-context">'+esc(state)+'</span>'+(readOnly?textAction('Herstellen','restore'):textAction('Bewerken','edit')+'<button type="button" class="kc-icon-btn" data-kc="reader-more" aria-label="Meer opties" aria-haspopup="dialog">'+kcV3Icon('more')+'</button>')+'</header><article class="kc-reader-article"><div class="kc-reader-meta">'+esc(label)+' · '+esc(readable(n.updatedAt||n.createdAt))+(n.pinned?' · Vastgezet':'')+'</div><h1 tabindex="-1">'+esc(n.title)+'</h1><div class="kc-readable">'+(n.document?renderDocumentRead(n.document,{readerNote:n}):check||markdown(n.body))+'</div>'+
  attachmentsHTML(n,embedded)+(C.typeOf(n)==='recipe'?recipeHTML(n.recipe):'')+
  (original?'<a class="kc-source kc-reader-source" href="'+esc(original)+'" target="_blank" rel="noopener noreferrer">Bron openen ↗</a>':'')+(notion?'<a class="kc-source kc-reader-source" href="'+esc(notion)+'" target="_blank" rel="noopener noreferrer">Notion-bron ↗</a>':'')+
  (n.notionImport?'<details class="kc-compact-fold" data-reader-fold="provenance"'+readerFold('provenance')+'><summary>Herkomst · Notion</summary><p>'+esc(n.notionImport.path)+'</p><small>'+esc(n.notionImport.hash)+'</small></details>':'')+
  (readOnly?'':'<div class="kc-reader-actions">'+textAction(symbol('lightbulb')+' AI Hub','ai')+textAction(kcV3Icon('link')+' Koppelen','link')+'</div>')+
  '<details class="kc-reader-info" data-reader-fold="info"'+readerFold('info')+'><summary><strong>Gegevens</strong><small>'+esc(collectionName(cid))+(n.tags?.length?' · #'+esc(n.tags[0]):'')+'</small><span aria-hidden="true">⌄</span></summary><div class="kc-reader-info-body"><div class="kc-reader-label">Locaties'+(readOnly?'':textAction('Wijzigen','ws-locations'))+'</div>'+locations.map(id=>'<button type="button" class="kc-compact-row" data-kc="'+(id==='inbox'?'inbox':'collection')+'" data-id="'+esc(id)+'"><span><strong>'+esc(C.collectionPath(life,id))+'</strong><small>'+(id===cid?'Hoofdmap':'Ook zichtbaar')+'</small></span><span aria-hidden="true">›</span></button>').join('')+'<div class="kc-reader-label">Labels'+(readOnly?'':textAction('Wijzigen','edit'))+'</div><div class="kc-tagline">'+((n.tags||[]).map(t=>'<span class="kc-tag">#'+esc(t)+'</span>').join('')||'<span class="kc-muted">Geen labels</span>')+'</div>'+fields+'</div></details>'+linkedHTML(n)+related+followupLinksForNote(n)+'</article>'+(readOnly?'':menu)+'</div>';
}
function kcV3Icon(name){
 const icons={
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  adjust:'<path d="M3 5h4m5 0h9M3 12h10m5 0h3M3 19h6m5 0h7"/><circle cx="9.5" cy="5" r="2.3"/><circle cx="15.5" cy="12" r="2.3"/><circle cx="11.5" cy="19" r="2.3"/>',
  process:'<path d="m3 5 2 2 4-4M12 6h9M3 12l2 2 4-4m3 3h9M4 20h4m4 0h9"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4 4 10-10"/>',
  'more-horizontal':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  pin:'<path d="m16 3 5 5-4 3-1 5-3 1-3-3-6 6m5-9 4-1 3-7Z"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M9 13h6"/>',
  trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  restore:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  read:'<path d="M4 5h5q3 0 3 3 0-3 3-3h5v14h-5q-3 0-3 2 0-2-3-2H4zM12 8v13"/>',
  spark:'<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z"/>',
  inbox:'<path d="M4 4h16l2 11v5H2v-5zM2 14h6l2 3h4l2-3h6"/>',
  edit:'<path d="m3 17 12-12 4 4L7 21H3z M13 7l4 4"/>',
  filter:'<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3z"/>',
  branch:'<circle cx="6" cy="4" r="2"/><path d="M6 6v12"/><circle cx="6" cy="20" r="2"/><circle cx="18" cy="6" r="2"/><path d="M18 8a6 6 0 0 1-6 6H6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.5.4l3-3a5 5 0 0 0-7-7l-2 2"/><path d="M14 11a5 5 0 0 0-7.5-.4l-3 3a5 5 0 0 0 7 7l2-2"/>',
  file:'<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v5h5"/>',
  paperclip:'<path d="m19 12-7 7a5 5 0 0 1-7-7L13 4a3 3 0 0 1 4 4l-8 8a1 1 0 0 1-2-2l7-7"/>',
  task:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',
  more:'<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  right:'<path d="m9 6 6 6-6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>'
 };
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.file)+'</svg>';
}
function kcV3Sheet(id,title,body){
 return '<dialog id="'+id+'" class="kc-v3-sheet" aria-label="'+esc(title)+'"><div class="kc-v3-sheet-handle" aria-hidden="true"></div><div class="kc-v3-sheet-head"><h3>'+esc(title)+'</h3><button type="button" class="kc-v3-sheet-close" data-kc="editor-sheet-close" aria-label="Sluiten">×</button></div>'+body+'</dialog>';
}
function kcV3SingleTextDocument(note){
 const blocks=note?.document?.blocks;
 return Array.isArray(blocks)&&blocks.length===1&&blocks[0]?.type==='text'&&!(blocks[0].marks||[]).length;
}
function renderEditor(){
 const e=editing;if(!e)return "";if(e.journal)return renderJournalEditor();
 const type=C.typeOf(e),isRecipe=type==="recipe",isLink=type==="link",life=read(),writeSheet=Boolean(e.document);
 const tags=(e.tags||[]).join(", "),cid=C.collectionOf(life,e);
 const recipe=e.recipe||{ingredients:[],status:"concept",version:1,notes:""};
 const more='<button type="button" class="kc-v3-more-trigger" data-kc="editor-menu" aria-label="Meer kennisitemacties" aria-haspopup="dialog">'+kcV3Icon('more')+'</button>';
 const title='<label class="kc-v3-field-group">Titel<input id="kc-title" data-kc-edit="title" maxlength="180" placeholder="Titel of onderwerp" value="'+esc(e.title==="Naamloze notitie"&&!selectedId?"":e.title)+'"></label>';
 const kind='<label class="kc-v3-field-group">Type<select data-kc-edit="kind" id="kc-kind">'+Object.entries(kindNames).filter(([key])=>key!=="pdf"&&key!=="image").map(([key,label])=>'<option value="'+key+'"'+(type===key?" selected":"")+">"+label+"</option>").join("")+"</select></label>";
 const collection='<label class="kc-v3-field-group">Verzameling<select data-kc-edit="collectionId" id="kc-collection">'+
 '<option value="inbox"'+(cid==="inbox"?" selected":"")+'>Inbox</option>'+
 collections().map(c=>'<option value="'+esc(c.id)+'"'+(cid===c.id?" selected":"")+">"+esc(pathName(c))+"</option>").join("")+"</select></label>";
 const toolbar='<div class="kc-v3-format" role="toolbar" aria-label="Tekst bewerken">'+
 '<button type="button" data-kc="format" data-id="# " title="Kop">H1</button>'+
 '<button type="button" data-kc="format" data-id="**" title="Vet"><strong>Vet</strong></button>'+
 '<button type="button" data-kc="format" data-id="- " title="Lijst">☷ Lijst</button>'+
 '<button type="button" data-kc="format" data-id="[tekst](https://)" title="Link">'+kcV3Icon('link')+' Link</button>'+
 '<button type="button" class="kc-v3-text-task" data-kc="selection-task" title="Taak van geselecteerde tekst">'+kcV3Icon('task')+' Taak</button></div>';
 const body=writeSheet
  ?'<span class="kc-v3-content-label">Inhoud</span><div class="kc-v3-editor-pane kc-v3-block-pane">'+renderVisualDocument()+'</div>'+renderTemplateFields(e)
  :'<label class="kc-v3-content-label" for="kc-body">Inhoud</label><div class="kc-v3-editor-pane">'+toolbar+
    '<textarea id="kc-body" data-kc-edit="body" maxlength="20000" rows="11" placeholder="Schrijf je notitie…">'+esc(e.body||"")+'</textarea></div>'+
    '<div class="kc-v3-helper-bar"><span>Selecteer tekst en kies Taak om die te verwerken.</span>'+(root.MementoDictation?.button?.("kc-body")||"")+btn("Voorbeeld","preview")+'</div>'+(e.document?renderTemplateFields(e):'');
 const recipeFields=isRecipe?'<div class="kc-recipe-fields"><h3>Receptgegevens</h3><label>Status<select data-kc-edit="recipeStatus"><option value="concept"'+(recipe.status==="concept"?" selected":"")+'>Concept</option><option value="testen"'+(recipe.status==="testen"?" selected":"")+'>Testen</option><option value="definitief"'+(recipe.status==="definitief"?" selected":"")+'>Definitief</option></select></label>'+recipeEditRows(recipe)+
  '<details class="mg-fold"><summary>Tekstinvoer ingrediënten</summary><label>Ingrediënten (één per regel, met | als scheiding)<textarea data-kc-edit="ingredients" rows="4">'+esc((recipe.ingredients||[]).map(x=>[x.name,x.amount,x.unit].join(" | ")).join("\n"))+'</textarea></label></details>'+
  '<label>Testnotities<textarea data-kc-edit="recipeNotes" rows="3">'+esc(recipe.notes||"")+'</textarea></label></div>':"";
 const tagsHTML=e.tags?.length?e.tags.map(t=>'<span class="kc-v3-chip">#'+esc(t)+'</span>').join(""):'Geen labels';
 const origin=e.mementoFlow?.origin,source=origin?.title||"";
 const originHTML=source?'<button type="button" class="kc-v3-related" data-kc="followup-open" data-id="'+esc(origin.kind+'|'+origin.id)+'">'+kcV3Icon(origin.kind==="appointment"?"calendar":"link")+'<span><strong>Bron: '+esc(source)+'</strong><small>De oorspronkelijke '+(origin.kind==="appointment"?"afspraak":"informatie")+' blijft apart bestaan.</small></span></button>':"";
 const actionButtons='<div class="kc-v3-row-actions">'+
 '<button class="kc-v3-primary-action" type="button" data-kc="editor-followup">'+kcV3Icon('plus')+' Nieuw vervolg</button>'+
 '<button type="button" class="kc-v3-secondary-action" data-kc="editor-relations" aria-label="Koppelingen en vervolgacties">'+kcV3Icon('more')+'</button></div>';
 const folderChoices='<button type="button" class="kc-v3-sheet-item" data-kc="editor-folder-select" data-id="inbox">Inbox</button>'+collections().map(c=>'<button type="button" class="kc-v3-sheet-item" data-kc="editor-folder-select" data-id="'+esc(c.id)+'">'+esc(pathName(c))+'</button>').join("");
 const locationIds=C.memberships(life,e);
 const linkedChoices=['inbox',...allCollections().filter(c=>!c.archived).map(c=>c.id)].map(id=>'<label class="kc-v3-sheet-check"><input type="checkbox" data-kc-location="'+esc(id)+'"'+(locationIds.includes(id)?' checked':'')+'><span>'+esc(C.collectionPath(life,id))+'</span></label>').join("");
 const linksBody='<div class="kc-v3-sheet-group">KOPPELINGEN</div>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-link-note">'+kcV3Icon('link')+'<span>Notitie koppelen<small>Voeg een verwijzing toe, geen kopie</small></span></button>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-linked-folders">'+kcV3Icon('folder')+'<span>Mappen koppelen<small>Dezelfde notitie op meerdere plekken</small></span></button>'+
 '<button class="kc-v3-sheet-item" data-kc="selection-task">'+kcV3Icon('task')+'<span>Taak uit geselecteerde tekst<small>Selecteer eerst tekst in de editor</small></span></button>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-manual-passage">'+kcV3Icon('file')+'<span>Passage handmatig invoeren<small>Maak een taak uit een passage</small></span></button>';
 const fileCount=(e.attachments||[]).length;
 const legacy= '<div class="kc-v3-prototype-editor">'+
 '<div class="kc-v3-eyebrow">Leven <span>›</span> <strong>Notities</strong> <span>›</span> Kenniscentrum</div>'+
 '<div class="kc-editor-head kc-v3-editor-head">'+header(selectedId?"Kennisitem bewerken":"Nieuw kennisitem",true,(aiEditMode?btn('Annuleren','cancel-ai-edit'):'')+more+'<button type="button" class="kc-v3-save-btn" data-kc="save">Opslaan</button>')+'</div>'+
 '<p class="kc-save-state kc-v3-save-state" id="kc-save-state" role="status">'+(dirty?"Niet opgeslagen wijzigingen":selectedId?"Opgeslagen":"Concept · nog niet opgeslagen")+'</p>'+
 '<section class="kc-v3-writing-card" aria-label="Kennisitem schrijven">'+title+
 '<div class="kc-v3-meta-two">'+kind+collection+'</div>'+
 (isLink?'<label class="kc-v3-field-group">Website<input type="url" id="kc-source" data-kc-edit="sourceUrl" value="'+esc(e.sourceUrl||"")+'" placeholder="https://…"></label>':"")+
 body+recipeFields+'</section>'+
 '<section class="kc-v3-organization" aria-label="Organiseren"><div class="kc-v3-section-title">'+
 '<span class="kc-v3-section-icon">'+kcV3Icon('folder')+'</span><span><h3>Organiseren</h3><small>Waar hoort deze notitie thuis?</small></span></div>'+
 '<div class="kc-v3-compact-line"><span>Verzameling</span><strong>'+esc(C.collectionPath(life,cid))+'</strong><button type="button" data-kc="editor-folder" aria-label="Verzameling wijzigen">'+kcV3Icon('right')+'</button></div>'+
 '<div class="kc-v3-compact-line"><span>Labels</span><strong class="kc-v3-chip-row">'+tagsHTML+'</strong><button type="button" data-kc="editor-tags" aria-label="Labels beheren">'+kcV3Icon('right')+'</button></div>'+
 '<button type="button" class="kc-v3-management" data-kc="editor-linked-folders">'+kcV3Icon('folder')+' Ook tonen in andere mappen <small>Optioneel</small>'+kcV3Icon('right')+'</button></section>'+
 '<section class="kc-v3-followups" aria-label="Opvolging en koppelingen"><div class="kc-v3-section-title">'+
 '<span class="kc-v3-section-icon">'+kcV3Icon('branch')+'</span><span><h3>Opvolging &amp; koppelingen</h3><small>Maak een vervolg zonder informatie kwijt te raken.</small></span></div>'+
 originHTML+(selectedId?followupLinksForNote(e,true):"")+actionButtons+'</section>'+
 '<section class="kc-v3-extras" aria-label="Extra mogelijkheden">'+
 '<button type="button" class="kc-v3-management" data-kc="editor-attachments">'+kcV3Icon('paperclip')+' Bijlagen <small>'+(fileCount?fileCount+' bestand(en)':'Toevoegen')+'</small>'+kcV3Icon('right')+'</button>'+
 '<button type="button" class="kc-v3-management" data-kc="editor-menu">'+kcV3Icon('more')+' Alle overige acties <small>Beheer en historie</small>'+kcV3Icon('right')+'</button></section>';
 const writeEditor=writeSheet?'<div class="kc-v3-prototype-editor kc-write-sheet">'+
 '<header class="kc-write-head">'+backAction()+'<h2 tabindex="-1">'+(selectedId?'Notitie bewerken':'Nieuwe notitie')+'</h2>'+more+
 '<button type="button" class="kc-v3-save-btn" data-kc="save">Opslaan</button></header>'+
 '<div class="kc-write-scroll" data-kc-write-scroll><div class="kc-write-meta">'+btn(writeIcon('folder')+'<span>'+esc(C.collectionPath(life,cid))+'</span>'+writeIcon('fold'),'editor-folder')+btn(kindNames[type]+writeIcon('fold'),'ws-note-type')+'</div>'+
 '<input id="kc-title" class="kc-write-title" data-kc-edit="title" aria-label="Titel optioneel" maxlength="180" placeholder="Titel (optioneel)" value="'+esc(e.title==='Naamloze notitie'&&!selectedId?'':e.title)+'">'+
 renderVisualDocument()+renderTemplateFields(e)+(isLink?'<label>Website<input type="url" id="kc-source" data-kc-edit="sourceUrl" value="'+esc(e.sourceUrl||'')+'"></label>':'')+recipeFields+
 '</div><div class="kc-write-save-state" id="kc-save-state" role="status" aria-live="polite"></div>'+writeDock():'';
 return (writeSheet?writeEditor:legacy)+
 (writeSheet?kcV3Sheet('kc-write-leave-sheet','Concept behouden?',btn('Opslaan','ws-leave-save','',true)+btn('Verder schrijven','editor-sheet-close')+btn('Niet bewaren','ws-leave-discard')):'')+
 (writeSheet?kcV3Sheet('kc-write-dictation-sheet','Dicteren','<label>Transcriptie<textarea id="kc-write-dictation" rows="6" maxlength="20000"></textarea></label>'+(root.MementoDictation?.button?.('kc-write-dictation')||'')+btn('Tekst invoegen','ws-dictate-insert','',true))+kcV3Sheet('kc-write-kind-sheet','Type','<div hidden>'+kind+'</div>'+Object.entries(kindNames).filter(([k])=>!['pdf','image'].includes(k)).map(([k,label])=>'<button type="button" class="kc-v3-sheet-item" data-kc="ws-kind-choice" data-id="'+k+'" aria-pressed="'+(type===k)+'">'+writeIcon(({link:'link',recipe:'bullet',note:'text',checklist:'checklist'})[k])+'<span>'+label+'</span>'+(type===k?writeIcon('check'):'')+'</button>').join(''))+kcV3Sheet('kc-write-templates-sheet','Sjablonen',renderTemplateLibrary('ws-template-insert'))+
 kcV3Sheet('kc-write-reference-sheet','Verwijzing','<label>Naam<input id="kc-reference-name" maxlength="180"></label><label>Webadres<input type="url" id="kc-reference-url" maxlength="2048"></label><label>Notitie<select id="kc-reference-note"><option value="">Geen</option>'+life.notes.filter(n=>!n.deletedAt&&n.id!==e.id).map(n=>'<option value="'+esc(n.id)+'">'+esc(n.title)+'</option>').join('')+'</select></label>'+btn('Verwijzing bewaren','ws-reference-save','',true)):'')+
 kcV3Sheet('kc-v3-folder-sheet','Verzameling kiezen','<p class="kc-v3-sheet-help">Kies de hoofdverzameling van dit item. Andere mapkoppelingen blijven apart.</p>'+folderChoices)+
 kcV3Sheet('kc-v3-tags-sheet','Labels beheren','<p class="kc-v3-sheet-help">Labels helpen bij zoeken en terugvinden.</p><label class="kc-v3-sheet-label">Labels, gescheiden door komma’s<input id="kc-v3-tags-input" maxlength="1000" value="'+esc(tags)+'"></label>'+btn('Labels toepassen','editor-tags-apply','',true)+(workspaceReady()?'<div class="kc-v3-tag-suggestions">'+W.suggestions(life,e).map(t=>btn('+ #'+esc(t),'ws-tag',t)).join('')+'</div>':""))+
 kcV3Sheet('kc-v3-locations-sheet','Mappen koppelen','<p class="kc-v3-sheet-help">Eén notitie, dezelfde inhoud op iedere plek.</p>'+linkedChoices+btn('Koppelingen bewaren','editor-locations-save','',true))+
 kcV3Sheet('kc-v3-followup-sheet','Nieuw vervolg','<p class="kc-v3-sheet-help">De oorspronkelijke notitie blijft bewaard. Kies wat je wilt maken.</p>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-followup-kind" data-id="task">'+kcV3Icon('task')+'<span>Vervolgtaak<small>Een concrete actie voor later</small></span></button>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-followup-kind" data-id="appointment">'+kcV3Icon('calendar')+'<span>Vervolgafspraak<small>Een nieuw moment met datum en tijd</small></span></button>'+
 '<button class="kc-v3-sheet-item" data-kc="editor-followup-kind" data-id="note">'+kcV3Icon('file')+'<span>Vervolgnotitie<small>Schrijf verder in een aparte notitie</small></span></button>')+
 kcV3Sheet('kc-v3-relations-sheet','Koppelingen',linksBody)+
 kcV3Sheet('kc-v3-manual-sheet','Passage invoeren','<p class="kc-v3-sheet-help">Neem een passage over of typ zelf een actie. De brontekst blijft staan.</p><label class="kc-v3-sheet-label">Passage<textarea id="kc-task-passage" maxlength="2500" rows="4" placeholder="Welke actie moet hieruit ontstaan?"></textarea></label>'+btn('Taakvoorstel controleren','passage-task','',true))+
 kcV3Sheet('kc-v3-block-tools-sheet','Meer tekstopmaak','<button class="kc-v3-sheet-item" data-kc="ws-block" data-id="heading">Kop toevoegen</button><button class="kc-v3-sheet-item" data-kc="ws-block" data-id="text">Tekstblok toevoegen</button><button class="kc-v3-sheet-item" data-kc="ws-block" data-id="quote">Citaat toevoegen</button><button class="kc-v3-sheet-item" data-kc="ws-block" data-id="check">Checklistpunt toevoegen</button><button class="kc-v3-sheet-item" data-kc="ws-mark" data-id="italic">Cursief</button><button class="kc-v3-sheet-item" data-kc="ws-editor-design">Blokken aanpassen en verplaatsen</button>')+
 kcV3Sheet('kc-v3-attachments-sheet','Bijlagen','<p class="kc-v3-sheet-help">PDF’s en afbeeldingen worden lokaal bewaard en meegenomen in de ZIP-back-up.</p><label class="kc-v3-sheet-label">PDF of afbeelding toevoegen<input id="kc-file-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" multiple aria-label="PDF of afbeelding toevoegen"></label><p class="kc-v3-sheet-help">Maximaal 25 MB per bestand.</p>'+attachmentsHTML(e))+
 '<dialog id="kc-editor-menu" class="kc-v3-editor-dialog kc-v3-sheet" aria-label="Meer acties voor dit kennisitem"><div class="kc-v3-sheet-handle" aria-hidden="true"></div><div class="kc-v3-sheet-head"><h3>'+(writeSheet?'Notitie':'Meer acties')+'</h3><button type="button" data-kc="editor-menu-close" aria-label="Sluiten">×</button></div>'+
 (writeSheet?writeMenu(e,originHTML):(selectedId?'<div class="kc-v3-dialog-group"><span>Notitie</span>'+btn(e.pinned?"Losmaken":"Vastzetten","pin",selectedId)+btn(e.archived?"Uit archief":"Archiveren","archive-item",selectedId)+'</div>':"")+
'<div class="kc-v3-dialog-group"><span>Weergave en geschiedenis</span>'+(e.document?btn("Tekstblokken toevoegen","editor-block-options"):"")+btn("Voorbeeld","preview")+btn("Versiegeschiedenis","versions")+'</div>') +
 '<div class="kc-v3-dialog-group kc-v3-dialog-danger"><span>Concept en gegevens</span>'+btn("Concept verwerpen","discard-draft")+(selectedId?btn("Notitie verwijderen","delete",selectedId):"")+'</div></dialog>'+
 '</div>';
}
function passageActions(includeSelection=true){return (includeSelection?btn('Taak uit selectie','selection-task'):'')+'<details class="kc-v3-passage"><summary>Passage handmatig invoeren</summary><div><label>Passage uit deze notitie<textarea id="kc-task-passage" maxlength="2500" rows="3" placeholder="Plak of typ een passage uit de notitie"></textarea></label>'+btn('Taakvoorstel controleren','passage-task')+'</div></details>';}
function renderVersions(){
 const n=read().notes.find(x=>x.id===selectedId);
 return header("Eerdere versies",true)+
 '<p class="kc-muted">Een versie herstellen overschrijft de actuele tekst niet zonder een nieuwe revisie te bewaren.</p>'+
 (n?.revisions?.length?n.revisions.map((r,i)=>'<div class="kc-version"><div><strong>'+esc(r.title)+'</strong><small>'+readable(r.savedAt)+' · Revisie '+esc(r.revision)+'</small></div>'+btn("Vergelijken",workspaceReady()?"ws-compare":"restore-version",i)+"</div>").reverse().join(""):'<div class="kc-empty"><strong>Nog geen oudere versie</strong><p>Eerdere opgeslagen teksten verschijnen hier.</p></div>');
}
function renderLink(){
 const n=read().notes.find(x=>x.id===selectedId);
 const choices=read().notes.filter(x=>!x.deletedAt&&x.id!==selectedId&&x.title.toLowerCase().includes(linkQuery.toLowerCase())).slice(0,50);
 return header("Notitie verbinden",true)+(workspaceReady()?'<div class="kc-suggested-relations"><h3>Voorgesteld · nog niet gekoppeld</h3>'+W.related(read(),n).map(x=>btn(esc(x.title)+" · koppelen","ws-related",x.id)).join("")+"</div>":"")+
 '<p class="kc-muted">Leg een verwijzing naar een andere notitie. Er wordt niets gedupliceerd.</p>'+
 '<input type="search" data-kc-input="related-search" placeholder="Zoek een andere notitie…" value="'+esc(linkQuery)+'">'+
 choices.map(x=>'<button class="kc-link-choice" type="button" data-kc="add-link" data-id="'+esc(x.id)+'">'+esc(x.title)+' <span>+</span></button>').join("")+
 (!choices.length?'<p class="kc-muted">Geen passende notities.</p>':"");
}
function renderFile(){
 const n=read().notes.find(x=>(x.attachments||[]).some(a=>a.id===fileId));
 const a=n?.attachments.find(x=>x.id===fileId);
 const link=fileUrl?'<a href="'+esc(fileUrl)+'" download="'+esc(a?.name||"bijlage")+'" class="kc-source">Download origineel</a>':"";
 return header(a?.name||"Bijlage",true)+
 '<p class="kc-muted">Bestand wordt lokaal gelezen; er wordt niets geüpload.</p>'+
 (fileRecord?.type==="application/pdf"&&fileUrl?'<iframe class="kc-pdf-frame" title="PDF-lezer" src="'+esc(fileUrl)+'#toolbar=1" loading="lazy"></iframe>'+
 '<p class="kc-muted">Werkt de PDF-lezer niet in jouw Android-browser? Gebruik ‘Open origineel’ om de ingebouwde documentviewer te openen.</p>'+
 '<a class="kc-source" href="'+esc(fileUrl)+'" target="_blank" rel="noopener noreferrer">Open origineel ↗</a>':
 fileRecord?.type?.startsWith("audio/")&&fileUrl?'<audio controls class="kc-diary-audio-player" src="'+esc(fileUrl)+'"></audio>':
  fileRecord?.type?.startsWith("image/")&&fileUrl?'<img class="kc-image" src="'+esc(fileUrl)+'" alt="'+esc(a?.name||"Bijlage")+'">':
 '<div class="kc-empty">Bestand wordt geladen of is niet beschikbaar.</div>')+link;
}
function workspaceSheetContent(){
 if(workspacePanel.startsWith('notion-'))return importPanel();
 if(workspacePanel.startsWith('smart-'))return smartPanel();
 return '';
}
function showWorkspaceSheet(sheet){
 if(!sheet)return;
 sheet.addEventListener('cancel',e=>{e.preventDefault();host.querySelector('#kc-workspace-sheet [data-kc=back]')?.click();});
 sheet.showModal();
}
function render(){
 if(!host)return;
 captureReaderFolds();
 const life=read();try{C.ensure(life)}catch(e){host.textContent=e.message;return;}
 const overlay=screen==='workspace'&&(workspacePanel.startsWith('notion-')||['smart-presets','smart-preview','smart-new','smart-link','smart-manage','smart-field-new','smart-field-edit','smart-view'].includes(workspacePanel));
 if((screen==='home'||overlay&&workspaceContext==='overview')&&root.MementoKnowledgePortal){
  workspaceContext='overview';
  root.MementoKnowledgePortal.mount(host,bridge,{recent:portalRecent(life),lastRead:recentReads[0],recentOpen:notesTrail[notesIndex]?.screen==='home'&&notesTrail[notesIndex]?.list?.recentOpen,dashboard:workspaceReady()?renderWorkspaceWidgets('overview'):''});
  if(overlay){host.insertAdjacentHTML('beforeend','<dialog class="kc-v3-sheet kc-workspace-sheet" id="kc-workspace-sheet"><div class="kc-workspace-sheet-grip"></div>'+workspaceSheetContent()+'<p data-kc-sheet-status role="status" hidden></p></dialog>');showWorkspaceSheet(host.querySelector('#kc-workspace-sheet'));}
  if(!overlay)finishKnowledgeRender(false);
  return;
 }
 let output="";
 if(screen==="home")workspaceContext="overview";else if(screen==="collection")workspaceContext=collectionId;
 if(screen==="recipe-groceries")output=renderRecipeShop();
 else if(screen==="search")output=renderCentralSearch();
 else if(screen==="home")output='<p>Kennis kon niet worden geladen. Vernieuw de app.</p>';
 else if(screen==="sort")output=renderSort();
 else if(screen==="collections")output=workspaceReady()?renderWorkspaceCollections():renderCollections();
 else if(screen==="workspace")output=workspacePanel.startsWith('notion-')?importPanel():workspacePanel.startsWith('smart-')?smartPanel():workspacePanel==="map-template"?header("Standaardsjabloon",true)+templateCards("ws-map-template-set"):workspacePanel==="widget-image"?header("Widgetafbeelding",true)+'<label>Eigen afbeelding<input id="kc-ws-widget-file" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Onderschrift<input id="kc-ws-widget-caption" maxlength="300"></label><label>Uitsnede<input id="kc-ws-widget-focus" type="range" min="0" max="100" value="50"></label>'+btn('Instellingen bewaren','ws-widget-image-settings'):renderWorkspacePanel();
 else if(screen==="collection-editor")output=renderCollectionEditor();
 else if(["collection","all","inbox","archive","trash","pinned"].includes(screen))output=renderList();
 else if(screen==="detail"||screen==='smart-detail')output=renderDetail();
 else if(screen==="edit")output=renderEditor();
 else if(screen==="versions")output=renderVersions();
 else if(screen==="link")output=renderLink();
 else if(screen==="file")output=renderFile();
 if(overlay){
  const sheet=output;
  screen='collection';try{output=renderList();}finally{screen='workspace';}
  output+='<dialog class="kc-v3-sheet kc-workspace-sheet" id="kc-workspace-sheet"><div class="kc-workspace-sheet-grip"></div>'+sheet+'<p data-kc-sheet-status role="status" hidden></p></dialog>';
 }
 root.MementoSortableUI?.clear(host);
 const prototypeEditorVisible=output.includes('class="kc-v3-prototype-editor');
 if(output.includes('data-kc="relation-open"'))output+=relationPickerHTML();
 const previousPreview=host.querySelector('.kc-inbox-row[data-open=true] .kc-stream-grid');
 const previousScroll=host.querySelector('[data-kc-write-scroll]')?.scrollTop,previousInboxScroll=host.querySelector('.kc-inbox-scroll')?.scrollTop;
 host.innerHTML='<div class="kc-app'+(journalHome?' mq-journal-v4':'')+'"><div id="kc-notice" role="status"'+(notice?"":" hidden")+">"+esc(notice)+"</div>"+(prototypeEditorVisible||journalHome||output.includes('class="kc-atlas-reader')||output.includes('class="kc-atlas-collection"')?"":breadcrumbs())+output+(!isInboxList()&&workspaceUndo&&JSON.stringify(read())===workspaceUndoAfter?btn("Ongedaan maken","ws-undo"):"")+"</div>";
 const writeScroll=host.querySelector('[data-kc-write-scroll]');
 if(writeScroll&&previousScroll!==undefined)writeScroll.scrollTop=previousScroll;
 const inboxScroll=host.querySelector('.kc-inbox-scroll');
 if(inboxScroll&&previousInboxScroll!==undefined&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const next=inboxScroll.querySelector('.kc-inbox-row[data-open=true] .kc-stream-grid');
  if(next?.id!==previousPreview?.id){
   const closed=previousPreview&&inboxScroll.querySelector('#'+CSS.escape(previousPreview.id));
   if(closed){
    closed.append(...previousPreview.childNodes);
    const animation=closed.animate([{gridTemplateRows:'1fr',opacity:1},{gridTemplateRows:'0fr',opacity:0}],{duration:220,easing:'cubic-bezier(.2,0,0,1)'});
    animation.onfinish=()=>closed.replaceChildren();
   }
   next?.animate([{gridTemplateRows:'0fr',opacity:0},{gridTemplateRows:'1fr',opacity:1}],{duration:220,easing:'cubic-bezier(.2,0,0,1)'});
  }
 }
 if(inboxScroll&&previousInboxScroll!==undefined)inboxScroll.scrollTop=previousInboxScroll;

 // Handle list search on the current field, before any parent-level listeners
 // can replace the input during bubbling. Native search clear also fires
 // a non-bubbling "search" event in some browsers.
 finishKnowledgeRender(overlay);
}
function finishKnowledgeRender(overlay){
 const sorter=root.MementoSortableUI;
 if(sorter){
  const setups=[];
  if(screen==='sort'&&sortState){
   setups.push({element:host.querySelector('.kc-sort-list'),itemSelector:'.kc-sort-row[data-sort-id]',idAttr:'data-sort-id',handleSelector:'.kc-drag-handle',injectHandle:false,onOrder:ids=>persistSort(ids)});
  }
  if(screen==='collection'&&sort==='manual'&&!query&&!kindFilter&&!tagFilter){
   const currentIds=currentItems().map(n=>n.id);
   setups.push({element:host.querySelector('.kc-item-list[data-manual-sort]'),itemSelector:'.kc-item[data-order-id]',handleSelector:'.memento-note-grip',keyboardSelector:'.kc-item',injectHandle:false,onOrder:ids=>{
    const visible=new Set(currentIds),ok=write(s=>sorter.rankByIds(s.notes.filter(n=>visible.has(n.id)),ids));
    if(ok){notice='Notitievolgorde opgeslagen.';render();}
    return ok;
   }});
  }
  if(workspaceReady()&&workspaceDesign&&['home','collection'].includes(screen))setups.push({element:host.querySelector('.kc-widget-grid'),itemSelector:'.kc-widget[data-ws-widget]',idAttr:'data-ws-widget',handleSelector:'.kc-widget-grip',injectHandle:false,onOrder:ids=>{const ok=workspaceWrite(life=>{const w=W.workspace(life),old=W.widgets(life,workspaceContext);if(ids.length!==old.length||new Set(ids).size!==old.length||ids.some(id=>!old.some(x=>x.id===id)))throw Error('Ongeldige widgetvolgorde');w.dashboards[workspaceContext]=ids.map(id=>old.find(x=>x.id===id));});if(ok)render();return ok;}});
  sorter.mountAll(host,setups);
 }
 const listSearch=host.querySelector('[data-kc-input="search"]');
 if(listSearch){
  listSearch.addEventListener("input",onInput);
  listSearch.addEventListener("search",onInput);
 }
 const stream=host.querySelector('.kc-inbox-scroll');
 if(stream){
  let swipe=null;
  stream.addEventListener('pointerdown',e=>{const btn=e.target.closest('[data-kc=inbox-toggle]');if(!btn||e.pointerType==='mouse'||inboxDraft||e.clientX<24||e.clientX>root.innerWidth-24)return;swipe={id:btn.dataset.id,x:e.clientX,y:e.clientY,p:e.pointerId,row:btn.closest('.kc-inbox-row-main')};});
  stream.addEventListener('pointermove',e=>{if(!swipe||swipe.p!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){swipe.row.style.transform='';swipe=null;}else if(dx<-12&&Math.abs(dx)>Math.abs(dy)*1.5&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches)swipe.row.style.transform='translateX('+Math.max(-30,dx*.32)+'px)';});
  stream.addEventListener('pointercancel',()=>{if(swipe)swipe.row.style.transform='';swipe=null;});
  stream.addEventListener('pointerup',e=>{const a=swipe;swipe=null;if(!a)return;a.row.style.transform='';if(a.p!==e.pointerId)return;const dx=e.clientX-a.x,dy=e.clientY-a.y;if(dx<-72&&Math.abs(dx)>Math.abs(dy)*1.5){e.preventDefault();inboxClear();inboxExpanded=a.id;if(inboxProcessing)inboxSeen.delete(a.id);inboxChoices=a.id;render();inboxFocus('inbox-options',a.id);}});
 }
 hydrateWorkspace();
 ArtUI?.hydrate(host,S);
 if(overlay)showWorkspaceSheet(host.querySelector('#kc-workspace-sheet'));
 host.classList.toggle("kc-focus-writing",focusWriting&&Boolean(editing?.journal));
 if(diaryDictating&&!diarySpeechEditor())stopDiaryDictation();
 paintDiarySpeech();growText();updateDiaryKeyboard();
 if(!journalHome)syncNotesHistory();
 const route=routeKey();
 if(route!==lastRenderedRoute){
  lastRenderedRoute=route;
  root.requestAnimationFrame?.(()=>{root.scrollTo?.({top:0,behavior:'instant'});host?.querySelector('.kc-header h2,.kc-reader-article h1')?.focus?.({preventScroll:true});});
 }
}
// Kenniscentrum Visueel workspace: the existing guarded bridge remains the only writer.
let workspaceEditorDesign=false,workspaceBusy=false,workspacePanel='',workspaceUndo=null,workspaceUndoAfter='',workspaceContext='overview',workspaceDesign=false,workspaceBlock='',workspaceConvert=null,workspacePendingImport=null,workspaceReturnToSmart=false;
const W=root.MementoKnowledgeWorkspace,KB=root.MementoKnowledgeBackup;
const ws=()=>W?.workspace(read());
function workspaceReady(){return read().knowledge?.workspace?.version===2;}
let workspaceActivation=null;
function activateWorkspace(){
 if(workspaceReady())return Promise.resolve(true);
 if(workspaceActivation)return workspaceActivation;
 if(workspaceBusy||!W||!S||!root.MementoStorageGuard?.writable)return Promise.resolve(false);
 workspaceActivation=activateWorkspaceStorage().finally(()=>{workspaceActivation=null;});
 return workspaceActivation;
}
async function activateWorkspaceStorage(){
 workspaceBusy=true;let token;
 try{
  const guard=root.MementoStorageGuard;token=guard.beginOperation();
  const before=C.clone(read()),next=C.clone(before);W.migrate(next);
  const records=await S.all(),byId=new Map(records.map(r=>[r.id,r]));
  for(const [id,meta] of W.fileReferences(before)){const r=byId.get(id);if(!r?.blob||meta.hash&&await S.sha256(r.blob)!==meta.hash)throw Error('Bestaand bestand ontbreekt of is beschadigd: '+meta.name);}
  const raw=new Blob([JSON.stringify(before)],{type:'application/json'});
  // Independent immutable old metadata + blobs are captured before activation.
  const snapshot={id:'kc-workspace-before-v2',noteId:'kc-system-snapshot',name:'Kenniscentrum voor V2',type:'application/json',size:raw.size,hash:await S.sha256(raw),blob:raw,files:[...W.fileReferences(before).keys()].map(id=>byId.get(id)),createdAt:C.timestamp()};
  await S.putRecord(snapshot,token);
  if(!write(life=>{life.knowledge=next.knowledge;W.validate(life);},token))throw Error('V2 kon niet worden geactiveerd. De eerdere gegevens blijven behouden.');
  return true;
 }catch(e){notify('Kenniscentrum niet geactiveerd: '+e.message);return false;}
 finally{if(token)root.MementoStorageGuard.endOperation(token);workspaceBusy=false;if(!host?.closest('#lifeApp')||host.closest('#lifeApp').dataset.lifeView==='notes')render();}
}
function workspaceWrite(fn,{undo=false}={}){
 const before=undo?C.clone(read()):null;
 const ok=write(life=>{fn(life);W.validate(life);});
 if(ok&&undo){workspaceUndo=before;workspaceUndoAfter=JSON.stringify(read());}
 return ok;
}

function workspaceCompact(items){return '<div class="kc-compact-list">'+items.map(n=>'<button class="kc-compact-row" type="button" data-kc="open" data-id="'+esc(n.id)+'"><strong>'+esc(n.title)+'</strong><small>'+esc(C.collectionName(read(),C.collectionOf(read(),n)))+'</small><span>›</span></button>').join('')+'</div>';}
const hqTemplates=[
 ['Ontdekken & bewaren','Boeken, podcasts en dingen om uit te zoeken','lightbulb'],
 ['Gezondheid & welzijn','Inzichten, voeding en beter slapen','heart'],
 ['Sport & training','Trainingskennis en verdieping','fitness'],
 ['Huis & spullen','Wonen, onderhoud en slimme aankopen','house'],
 ['Recepten','Koken, mealprep en inspiratie','book-open'],
 ['Werk & leren','Werkkennis en nieuwe vaardigheden','tools'],
 ['Geld & administratie','Naslag, regelzaken en geldkennis','document'],
 ['Vrije tijd & reizen','Plannen, plekken en ervaringen','travel'],
 ['AI & digitaal','Tools, ideeën en Memento','devices'],
 ['Persoonlijk & groei','Reflecties en persoonlijke ontwikkeling','person']
];
function headquarters(){
 const saved=[...rootCollections(),...legacyCollections()].sort((a,b)=>(a.order||0)-(b.order||0));
 const hasRecipes=allCollections().some(c=>String(c.name).toLocaleLowerCase('nl')==='recepten'||C.notionPageId(c.externalUrl)===C.notionPageId('https://www.notion.so/02f6147c45b14e00b240b02e69536903')&&C.notionPageId(c.externalUrl));
 return [...(hasRecipes?[]:[{id:'notion-recipes',name:'Recepten',subtitle:'Koken, mealprep en inspiratie',icon:'book-open',coverId:'recepten',externalUrl:'https://www.notion.so/02f6147c45b14e00b240b02e69536903',starter:true}]),...saved];
}


let manageMapQuery='';
function managementMatches(active,q){
 const byId=new Map(active.map(c=>[c.id,c])),visible=new Set(),expanded=new Set();
 if(!q)return null;
 for(const c of active){
  if(!pathName(c).toLocaleLowerCase('nl').includes(q))continue;
  visible.add(c.id);const visited=new Set([c.id]);let parent=byId.get(c.parentId);
  while(parent&&!visited.has(parent.id)){visited.add(parent.id);visible.add(parent.id);expanded.add(parent.id);parent=byId.get(parent.parentId);}
 }
 return {visible,expanded};
}
function renderFolderTree(parent=null,seen=new Set(),active=collections(),filter=null){
 return active.filter(c=>(c.parentId||null)===parent&&(!filter||filter.visible.has(c.id))).sort((a,b)=>(a.order||0)-(b.order||0)).map(c=>{
 if(seen.has(c.id))return '';const next=new Set([...seen,c.id]),subs=active.filter(x=>x.parentId===c.id&&(!filter||filter.visible.has(x.id))),has=subs.length>0,open=filter?filter.expanded.has(c.id)||has:ws().expanded.includes(c.id);
 const row='<div class="kc-tree-row">'+(has?'<button type="button" class="kc-tree-toggle" data-kc="ws-fold" data-id="'+esc(c.id)+'" aria-expanded="'+open+'" aria-label="Submappen van '+esc(c.name)+'"'+(filter?' disabled':'')+'>'+(open?'⌄':'›')+'</button>':'<span class="kc-tree-spacer"></span>')+'<button type="button" class="kc-tree-open" data-kc="collection" data-id="'+esc(c.id)+'">'+collectionIcon(c)+'<span><strong>'+esc(c.name)+'</strong><small>'+counts(c.id)+' notities'+(subs.length?' · '+subs.length+' '+(subs.length===1?'submap':'submappen'):'')+'</small></span></button><button type="button" class="kc-btn" data-kc="manage-options" data-id="'+esc(c.id)+'" aria-label="Opties voor '+esc(c.name)+'">'+kcV3Icon('more')+'</button></div>';
 return row+(has&&open?'<div class="kc-tree-children">'+renderFolderTree(c.id,next,active,filter)+'</div>':'');
 }).join('');
}
function renderWorkspaceCollections(){
 const active=collections(),q=manageMapQuery.trim().toLocaleLowerCase('nl'),filter=managementMatches(active,q),archived=allCollections().filter(c=>!C.activeCollection(read(),c.id)&&(!q||pathName(c).toLocaleLowerCase('nl').includes(q))),roots=active.filter(c=>!c.parentId);
 return '<div class="kc-folder-manager">'+header('Mappen beheren',true,btn('✓ Gereed','manage-done'))+'<div class="kc-manage-toolbar"><label class="kc-search">'+symbol('search')+'<input type="search" data-kc-input="manage-map-search" aria-label="Zoek map" placeholder="Zoek map" value="'+esc(manageMapQuery)+'"></label>'+btn('+ Nieuw','new-collection')+'</div><div class="kc-manage-summary"><span>Hoofdkwartieren</span><span>'+roots.length+' hoofdmappen</span></div><div class="kc-tree">'+(renderFolderTree(null,new Set(),active,filter)||'<p class="kc-muted">Geen mappen gevonden.</p>')+'</div><details class="kc-compact-fold"'+(q&&archived.length?' open':'')+'><summary>Gearchiveerde mappen · '+archived.length+'</summary>'+archived.map(c=>'<div class="kc-tree-row"><span>'+esc(pathName(c))+'</span>'+btn('Herstellen','restore-collection',c.id)+'</div>').join('')+'</details><div class="kc-workspace-shortcuts">'+btn('Inbox','inbox')+btn('Archief','archive')+btn('Volgorde wijzigen','sort-roots')+btn('Importeren en migreren','notion-import')+'</div></div>';
}
function preferenceLoad(id){const p=ws()?.preferences?.[id]||{};viewOverride=p.view||'';sort=p.sort||'recent';kindFilter=p.kind||'';tagFilter=p.tag||'';}
function preferenceSave(){if(!workspaceReady()||screen!=='collection')return;workspaceWrite(life=>{W.workspace(life).preferences[collectionId]={...W.workspace(life).preferences[collectionId],view:viewOverride||'list',sort,kind:kindFilter,tag:tagFilter};});}
function renderWorkspaceWidgets(context){
 const items=W.widgets(read(),context);return '<section class="kc-workspace-widgets"><div class="kc-section-head"><h3>'+(context==='overview'?'Mijn overzicht':'Mapdashboard')+'</h3>'+btn(workspaceDesign?'Gereed':'Aanpassen','ws-design')+'</div><div class="kc-widget-grid">'+items.map((w,i)=>{
 const actions=workspaceDesign?'<div class="kc-widget-controls"><button type="button" class="kc-widget-grip kc-btn" aria-label="Widget verplaatsen">'+writeIcon('grip')+'</button>'+btn('↑','ws-widget-up',String(i))+btn('↓','ws-widget-down',String(i))+btn(w.size==='wide'?'Compact':'Breed','ws-widget-size',w.id)+btn('Verbergen','ws-widget-hide',w.id)+ (w.source!=='knowledge'?btn(w.granted?'Toegang intrekken':'Toegang verlenen','ws-widget-permission',w.id):'')+btn('Positie','ws-widget-position',w.id)+'</div>':'';
 const title={recent:'Recent',pinned:'Vastgezet',journal:'Dagboek',image:w.name||'Afbeelding',collection:'Mapnotities',tasks:'Taken',appointments:'Afspraken',finance:'Recente transacties'}[w.type];
 const projection=W.projectWidget(read(),w,context,w.source==='finance'&&w.granted?root.MementoFinanceBridgeV9?.state?.():null);
 const content=w.source!=='knowledge'?(!w.granted?'<p>Brontoegang is ingetrokken.</p>':projection.map(r=>'<div class="kc-compact-row"><strong>'+esc(r.title)+'</strong><small>'+esc(r.date||'')+(r.amount!==undefined?' · '+esc(Number(r.amount).toLocaleString('nl-NL',{style:'currency',currency:'EUR'})):'')+'</small></div>').join('')):w.type==='image'?(w.image?'<figure><img data-kc-cover-file="'+esc(w.image.id)+'" alt="'+esc(w.name||'Eigen afbeelding')+'" style="object-position:'+(w.focus||50)+'% center"><figcaption>'+esc(w.caption||'')+'</figcaption></figure>':'<p>Kies een afbeelding via Aanpassen.</p>'):w.type==='journal'?btn('Dagboek openen','ws-journal'):workspaceCompact(projection);
 return '<div class="kc-widget '+(w.size==='wide'?'kc-widget-wide':'')+'" data-ws-widget="'+esc(w.id)+'" style="'+(w.column&&w.size!=='wide'?'grid-column:'+w.column+';':'')+(w.row?'grid-row:'+w.row+';':'')+'">'+actions+'<details'+(w.type==='image'?' open':'')+'><summary>'+esc(title)+'</summary>'+content+'</details>'+(workspaceDesign&&w.type==='image'?btn('Afbeelding kiezen','ws-widget-image',w.id):'')+'</div>';
 }).join('')+(workspaceDesign?btn('+ Widget toevoegen','ws-widget-add'):'')+'</div></section>';
}
function templateCards(mode='ws-template-use'){return W.templates(read()).map(t=>'<button type="button" class="kc-template-card" data-kc="'+mode+'" data-id="'+esc(t.id)+'"><strong>'+esc(t.name)+'</strong><small>'+t.document.blocks.filter(b=>b.type==='heading').map(b=>esc(b.text)).join(' · ')+'</small></button>').join('');}
function renderTemplateDraft(){
 if(!templateDraft)return '';
 return '<form id="kc-template-compose"><label>Naam<input name="name" maxlength="80" required value="'+esc(templateDraft.name)+'"></label><h4>Inhoud</h4>'+
 templateDraft.blocks.map((block,i)=>'<div class="kc-template-draft-row"><label>Blok<select data-template-block="'+i+'" data-template-key="type">'+[['text','Tekst'],['heading','Kop'],['check','Checklist'],['bullet','Opsomming'],['number','Nummerlijst'],['quote','Citaat']].map(([value,label])=>'<option value="'+value+'" '+(value===block.type?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Tekst<textarea data-template-block="'+i+'" data-template-key="text" maxlength="20000">'+esc(block.text)+'</textarea></label>'+btn('Verwijder blok','ws-template-draft-remove',i)+'</div>').join('')+
 btn('+ Blok','ws-template-draft-block')+'<h4>Eigenschappen</h4>'+
 templateDraft.fields.map((field,i)=>'<div class="kc-template-draft-row"><label>Naam<input maxlength="80" required data-template-field="'+i+'" data-template-key="label" value="'+esc(field.label)+'"></label><label>Type<select data-template-field="'+i+'" data-template-key="type">'+[['text','Tekst'],['number','Getal'],['date','Datum']].map(([value,label])=>'<option value="'+value+'" '+(value===field.type?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+btn('Verwijder eigenschap','ws-template-draft-field-remove',i)+'</div>').join('')+
 btn('+ Eigenschap','ws-template-draft-field')+'<footer>'+btn('Annuleren','ws-template-draft-cancel')+'<button type="submit" class="kc-primary">Sjabloon bewaren</button></footer></form>';
}
function renderTemplateLibrary(mode){
 if(templateDraft)return '<div class="kc-template-library" data-kc-template-mode="'+mode+'">'+renderTemplateDraft()+'</div>';
 const w=ws(),favorites=w.templateFavorites||[],recent=w.templateRecent||[];
 const catalog=W.templates(read()),groups=[...new Set(catalog.map(t=>t.group))];
 const filter=editorTemplateFilter,query=editorTemplateQuery.trim().toLocaleLowerCase('nl');
 const list=catalog.filter(t=>(!filter||filter==='Favorieten'&&favorites.includes(t.id)||filter==='Recent'&&recent.includes(t.id)||filter===t.group)&&[t.name,t.group,...(t.fields||[]).map(f=>f.label)].some(text=>text.toLocaleLowerCase('nl').includes(query)));
 if(filter==='Recent')list.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
 return '<div class="kc-template-library" data-kc-template-mode="'+mode+'"><label class="kc-template-search">'+symbol('search')+'<input id="kc-template-query" type="search" aria-label="Sjablonen zoeken" data-kc-input="templates" placeholder="Zoek een sjabloon" value="'+esc(editorTemplateQuery)+'"></label>'+
 '<div class="kc-write-tabs">'+['','Favorieten','Recent','Mijn sjablonen',...groups.filter(g=>g!=='Mijn sjablonen')].map(g=>btn(esc(g==='Mijn sjablonen'?'Eigen':g||'Alles'),'ws-template-filter',g,g===filter)).join('')+'</div>'+
 ((!query&&!filter?groups:[null]).map(group=>{
  const rows=list.filter(t=>!group||group===t.group);
  return rows.length?(group?'<h4>'+esc(group)+'</h4>':'')+rows.map(t=>'<div class="kc-template-row">'+
   '<button type="button" class="kc-template-expand" data-kc="ws-template-preview" data-id="'+esc(t.id)+'" aria-expanded="'+(editorTemplateOpen===t.id)+'">'+symbol('document')+'<span><strong>'+esc(t.name)+'</strong><small>'+esc(t.document.blocks.filter(b=>b.type==='heading').map(b=>b.text).join(', '))+'</small></span><span aria-hidden="true">⌄</span></button>'+
   '<button type="button" aria-label="Favoriet: '+esc(t.name)+'" aria-pressed="'+favorites.includes(t.id)+'" data-kc="ws-template-favorite" data-id="'+esc(t.id)+'">'+(favorites.includes(t.id)?'★':'☆')+'</button></div>'+
   (editorTemplateOpen===t.id?'<div class="kc-template-preview"><div class="kc-template-paper"><small>'+esc((t.fields||[]).map(f=>f.label).join(' · '))+'</small>'+renderDocumentRead(t.document,{template:true})+'</div>'+btn('Sjabloon invoegen',mode,t.id,true)+btn('Sjabloon beheren','ws-template-manage',t.id)+'</div>':'')).join(''):'';
 }).join('')||'<p class="kc-muted">Geen passende sjablonen.</p>')+
 '<footer>'+btn('+ Eigen sjabloon','ws-template-draft')+'<label class="kc-template-file">Importeren<input type="file" aria-label="Sjabloon importeren" id="kc-ws-template-file" accept=".json,application/json"></label></footer></div>';
}
function refreshTemplateLibrary(){
 const library=host.querySelector('.kc-template-library');
 if(library)library.outerHTML=renderTemplateLibrary(library.dataset.kcTemplateMode);
}
function recordTemplate(life,id){
 const w=W.workspace(life);
 w.templateRecent=[id,...(w.templateRecent||[]).filter(key=>key!==id)].slice(0,20);
}
function renderWorkspacePanel(){
 if(workspacePanel==='conflict'){let actual=null;try{actual=JSON.parse(localStorage.getItem('compass_life_preview_v1'))?.notes?.find(n=>n.id===selectedId);}catch{}return header('Bewerkingsconflict',true)+'<p>Je concept is behouden. De opgeslagen versie wordt niet overschreven.</p><div class="kc-compare"><div><h3>Jouw concept</h3><pre>'+esc(editing?.body||'')+'</pre></div><div><h3>Actueel opgeslagen</h3><pre>'+esc(actual?.body||'Niet beschikbaar')+'</pre></div></div>'+btn('Concept kopiëren','ws-copy');}
 if(workspacePanel==='templates')return header('Sjablonen',true)+renderTemplateLibrary('ws-template-use');
 if(workspacePanel==='template-preview')return header('Sjabloonvoorbeeld',true)+'<label>Toevoegen of bestaand sjabloon bijwerken<select id="kc-ws-template-target"><option value="">Nieuw sjabloon</option>'+W.templates(read()).map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label><h3>'+esc(workspacePendingImport?.template?.name)+'</h3><div class="kc-readable">'+renderDocumentRead(workspacePendingImport?.template?.document)+'</div>'+btn('Sjabloon toevoegen','ws-template-confirm','',true);
 if(workspacePanel==='conversion')return header('Visueel bewerken',true)+'<p>Je Markdown wordt als letterlijke tekst omgezet; opmaaktekens blijven zichtbaar. Gebruik de oorspronkelijke editor als je de bestaande opmaak wilt blijven bewerken.</p><p>Je oorspronkelijke tekst wordt behouden in de versiegeschiedenis. Controleer de omzetting hieronder.</p><div class="kc-compare"><pre>'+esc(editing?.body)+'</pre><div>'+renderDocumentRead(workspaceConvert)+'</div></div>'+btn('Omzetten & bewerken','ws-convert-confirm','',true)+btn('Oorspronkelijke editor','ws-original');
 if(workspacePanel==='locations'){const n=editing||read().notes.find(n=>n.id===selectedId),ids=C.memberships(read(),n);return header('Mappen koppelen',true)+'<p>Eén notitie, dezelfde inhoud op iedere plek.</p>'+['inbox',...allCollections().map(c=>c.id)].map(id=>'<label class="kc-location-check"><input type="checkbox" data-ws-location="'+esc(id)+'"'+(ids.includes(id)?' checked':'')+'>'+esc(C.collectionPath(read(),id))+'</label>').join('')+btn('Koppelingen bewaren','ws-locations-save','',true);}
 if(workspacePanel==='delete-folder'){const p=W.deletionPreview(read(),collectionId);return header('Map verwijderen — voorbeeld',true)+'<p>'+p.ids.length+' mappen en '+p.notes.length+' notities en '+p.widgets.length+' widgetverwijzingen geraakt. Notities blijven behouden; overige koppelingen blijven actief. Zonder andere map wordt Inbox gebruikt.</p><ul>'+p.notes.map(n=>'<li>'+esc(n.title)+' → '+esc(n.remaining.length?n.remaining.map(id=>C.collectionName(read(),id)).join(', '):'Inbox')+'</li>').join('')+'</ul>'+btn('Verwijderen & verplaatsen','ws-delete-confirm','',true);}
 if(workspacePanel==='process'){const notes=C.search(read(),{collectionId:'inbox'}),n=notes[0];return header('Inbox verwerken · '+notes.length,true)+(n?'<h3>'+esc(n.title)+'</h3><p>'+esc(n.body.slice(0,500))+'</p><label>Geef een plek<select id="kc-ws-destination">'+collections().map(c=>'<option value="'+esc(c.id)+'">'+esc(pathName(c))+'</option>').join('')+'</select></label><div class="kc-tag-suggestions">'+W.suggestions(read(),n).map(t=>btn('+ '+esc(t),'ws-inbox-tag',t)).join('')+'</div>'+btn('Bewaren & volgende','ws-process-next',n.id,true):'<p>Je Inbox is opgeruimd.</p>');}
 if(workspacePanel==='widget-add')return header('Widget samenstellen',true)+'<label>Inhoud<select id="kc-ws-widget-type">'+[['recent','Recent'],['pinned','Vastgezet'],['collection','Mapnotities'],['journal','Dagboek'],['image','Eigen afbeelding'],['tasks','Taken uit Leven'],['appointments','Afspraken'],['finance','Recente financiële transacties']].map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label><label>Map<select id="kc-ws-widget-map"><option value="">Huidige context</option>'+collections().map(c=>'<option value="'+esc(c.id)+'">'+esc(pathName(c))+'</option>').join('')+'</select></label><label>Formaat<select id="kc-ws-widget-size"><option value="small">Compact</option><option value="wide">Breed</option></select></label><label class="kc-location-check"><input type="checkbox" id="kc-ws-widget-consent">Deze widget mag uitsluitend de geselecteerde bron lezen</label><p>Financiën toont alleen datum, omschrijving en bedrag van drie recente transacties. Je kunt toestemming per widget intrekken.</p>'+btn('Widget toevoegen','ws-widget-confirm','',true);
 if(workspacePanel==='background')return header('Achtergrond van Overzicht',true)+'<label>Eigen afbeelding<input type="file" id="kc-ws-background-file" accept="image/png,image/jpeg,image/webp"></label><label>Donkere laag<input type="range" id="kc-ws-dim" min="55" max="90" value="'+(ws().background?.dim||75)+'"></label><label>Uitsnede<input type="range" id="kc-ws-focus" min="0" max="100" value="'+(ws().background?.focus??50)+'"></label>'+btn('Weergave bewaren','ws-background-save','',true)+btn('Standaardachtergrond','ws-background-clear');
 if(workspacePanel==='backup')return header('Kenniscentrum-back-up',true)+'<p>Alleen notities, mappen, sjablonen, dashboards en bijbehorende bestanden. Financiën en andere Leven-inhoud worden niet geëxporteerd.</p><label>Optioneel wachtwoord (minimaal 12 tekens)<input id="kc-ws-password" type="password" autocomplete="new-password"></label><label>Wachtwoord herhalen<input id="kc-ws-password-repeat" type="password" autocomplete="new-password"></label><p>Verlies je het wachtwoord, dan kan deze back-up niet worden hersteld.</p>'+btn('Exporteren','ws-export','',true)+'<label>Back-up terugzetten<input type="file" id="kc-ws-backup-file" accept=".zip,.mkc"></label><p class="kc-muted">Vul voor een versleuteld bestand eerst het wachtwoord in. Voor herstel verschijnt een voorbeeld en wordt een herstelkopie gemaakt.</p>';
 if(workspacePanel==='restore-preview')return header('Herstelvoorbeeld',true)+'<p>'+workspacePendingImport.incoming.notes.length+' notities, '+workspacePendingImport.incoming.knowledge.collections.length+' mappen en '+workspacePendingImport.files.length+' bestanden.</p><p>Je huidige Kenniscentrum wordt vervangen. Taken, agenda, fitness en financiën blijven behouden. Eerst wordt een veiligheidskopie opgeslagen.</p>'+btn('Kenniscentrum vervangen','ws-restore-confirm','',true);
 if(workspacePanel==='versions-compare'){const n=read().notes.find(n=>n.id===selectedId),r=n?.revisions?.[Number(workspaceBlock)];return header('Tekstversies vergelijken',true)+(r?'<p>Herstel verandert uitsluitend titel en inhoud. Actuele tags, mappen, receptvelden en bijlagen blijven behouden.</p><div class="kc-compare"><div><h3>Eerder: '+esc(r.title)+'</h3><pre>'+esc(r.body)+'</pre></div><div><h3>Nu: '+esc(n.title)+'</h3><pre>'+esc(n.body)+'</pre></div></div>'+btn('Herstel titel & inhoud','restore-version',workspaceBlock,true):'<p>Versie niet gevonden</p>');}
 return header('Kenniscentrum',true);
}
const markTags={bold:'strong',italic:'em',underline:'u',strike:'s',mono:'code',accent:'mark'};
function textWithMarks(block,{whole=false}={}){
 const ranges=block.ranges||[];
 const boundaries=[...new Set([0,block.text.length,...ranges.flatMap(r=>[r.from,r.to])])].sort((a,b)=>a-b);
 return boundaries.slice(0,-1).map((from,i)=>{
  const to=boundaries[i+1],marks=new Set([...(whole?block.marks||[]:[]),...ranges.filter(r=>r.from<=from&&r.to>=to).map(r=>r.mark)]);
  return [...marks].reduce((html,mark)=>Object.hasOwn(markTags,mark)?'<'+markTags[mark]+'>'+html+'</'+markTags[mark]+'>':html,esc(block.text.slice(from,to)));
 }).join('');
}
let writeSelection=null,pendingWritingMarks=new Set(),slashCommand=null;
function changeBlockText(block,next){
 const prev=block.text;
 if(prev===next)return;
 let from=0,tail=0;
 while(from<prev.length&&from<next.length&&prev[from]===next[from])from++;
 while(tail<prev.length-from&&tail<next.length-from&&prev[prev.length-1-tail]===next[next.length-1-tail])tail++;
 const oldEnd=prev.length-tail,newEnd=next.length-tail,shift=newEnd-oldEnd;
 const ranges=(block.ranges||[]).flatMap(r=>[
  ...(r.from<from?[{...r,to:Math.min(r.to,from)}]:[]),
  ...(r.to>oldEnd?[{...r,from:Math.max(r.from,oldEnd)+shift,to:r.to+shift}]:[]),
  ...(newEnd>from&&r.from<=from&&r.to>=oldEnd?[{...r,from,to:newEnd}]:[]),
 ]);
 if(newEnd>from&&workspaceBlock===block.id)for(const mark of pendingWritingMarks)ranges.push({from,to:newEnd,mark});
 const merged=[];
 for(const r of ranges.sort((a,b)=>a.mark.localeCompare(b.mark)||a.from-b.from)){
  const last=merged.at(-1);
  if(last?.mark===r.mark&&last.to>=r.from)last.to=Math.max(last.to,r.to);
  else merged.push(r);
 }
 block.text=next;
 if(merged.length)block.ranges=merged;else delete block.ranges;
}
function renderDocumentRead(doc,{template=false,readerNote=null}={}){
 if(!doc?.blocks)return '';
 const note=readerNote||editing||read().notes.find(n=>n.id===selectedId);
 return doc.blocks.map((b,index)=>{
  const text=esc(b.text);
  if(C.attachmentBlockTypes.includes(b.type)){
   const meta=note?.attachments?.find(a=>a.id===b.fileId);
   if(!meta)return '<p class="kc-missing-image">Bestand ontbreekt · '+text+'</p>';
   if(readerNote)return '<button type="button" class="kc-reader-file" data-kc="file" data-id="'+esc(meta.id)+'">'+kcV3Icon('file')+'<span><strong>'+esc(meta.name)+'</strong><small>'+Math.round(meta.size/1024)+' KB</small></span><span aria-hidden="true">›</span></button>';
   return b.type==='image'?'<figure><img class="kc-inline-image" data-kc-cover-file="'+esc(b.fileId)+'" alt="'+text+'"><figcaption>'+text+'</figcaption></figure>':btn(esc(meta.name),'file',meta.id);
  }
  if(b.type==='table')return '<div class="kc-write-table"><table><tbody>'+(b.cells||[]).map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  if(b.type==='divider')return '<hr>';
  if(b.type==='url'&&C.isDocumentURL(b.url))return '<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+text+'</a>';
  if(b.type==='note'&&b.noteId)return read().notes.some(n=>n.id===b.noteId&&!n.deletedAt)?btn(text,'open',b.noteId):'<p>'+text+' · Niet beschikbaar</p>';
  if(b.type==='toggle')return '<details><summary>'+text+'</summary><p>'+esc(b.details)+'</p></details>';
  const tag={heading:'h3',heading2:'h4',heading3:'h5',quote:'blockquote',code:'pre',callout:'aside'}[b.type]||'p';
  if(template&&!text&&b.type==='check')return '<p class="kc-template-empty-check" aria-label="Leeg checklistpunt"></p>';
  if(template&&!text&&['text','bullet','number'].includes(b.type))return '<p class="kc-template-empty-line" aria-label="Leeg tekstblok"></p>';
  const formatted=textWithMarks(b,{whole:true});
  if(readerNote&&b.type==='check')return '<label class="kc-reader-check"><input type="checkbox" aria-label="Checklistpunt" data-reader-check="'+esc(b.id)+'" data-note="'+esc(readerNote.id)+'"'+(b.checked?' checked':'')+(readerNote.deletedAt?' disabled':'')+'><span>'+formatted+'</span></label>';
  let number=1;if(readerNote&&b.type==='number')for(let i=index-1;i>=0&&doc.blocks[i].type==='number';i--)number++;
  if(readerNote&&b.type==='number')return '<p>'+number+'. '+formatted+'</p>';
  return '<'+tag+'>'+(b.type==='check'?(b.checked?'☑ ':'☐ '):b.type==='bullet'?'• ':'')+formatted+'</'+tag+'>';
 }).join('');
}
const blockCommands=[
 ['Basis',[['text','Tekst','text'],['heading','Kop','heading'],['heading2','Subkop','subheading'],['check','Checklist','checklist'],['bullet','Opsomming','bullet'],['number','Nummerlijst','number']]],
 ['Structuur',[['toggle','Uitklapblok','toggle'],['quote','Citaat','quote'],['callout','Inzicht','bulb'],['table','Tabel','table'],['divider','Scheidingslijn','divider'],['code','Codeblok','code'],['template','Sjabloon','template']]],
 ['Media',[['image','Afbeelding','image'],['pdf','Bestand / PDF','clip'],['audio','Spraaknotitie','mic'],['url','Verwijzing','link']]],
 ['Opmaak',[['bold','Vet','bold'],['italic','Cursief','italic'],['underline','Onderstrepen','under'],['strike','Doorhalen','strikeout']]],
];
let inboxHighlight='';
let editorTray='',editorBlockMenu='',editorUndo=[],editorGroup='',editorTemplateQuery='',editorTemplateFilter='',editorTemplateOpen='',editorAssetType='',editorChangeType='';
function rememberBlocks(){
 editorUndo.push(C.clone({document:editing.document,properties:editing.properties,templateId:editing.templateId,templateVersion:editing.templateVersion,templateFields:editing.templateFields}));
 if(editorUndo.length>25)editorUndo.shift();
}
const writePaths={
 "fold": "<path d=\"m6 9 6 6 6-6\"/>",
 "pin": "<path d=\"M9 3h6l-1 6 3 4v2H7v-2l3-4zM12 15v6\"/>",
 "back": "<path d=\"m14 5-7 7 7 7\"/>",
 "more": "<circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/>",
 "folder": "<path d=\"M3 7V5h6l2 2h10v13H3Z\"/>",
 "file": "<path d=\"M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 16h6\"/>",
 "clip": "<path d=\"m8 13 7-7a4 4 0 0 1 6 6l-9 9a6 6 0 0 1-8-8l9-9 M8 13a2 2 0 0 0 3 3l7-7\"/>",
 "tag": "<path d=\"M3 4h9l9 9-8 8-10-10Z\"/><circle cx=\"7\" cy=\"8\" r=\"1\"/>",
 "check": "<path d=\"m5 12 4 4 10-10\"/>",
 "plus": "<path d=\"M12 5v14M5 12h14\"/>",
 "close": "<path d=\"m6 6 12 12M18 6 6 18\"/>",
 "link": "<path d=\"m9 15 6-6 M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0\" transform=\"translate(1 1) scale(.9)\"/>",
 "text": "<path d=\"M4 5h16M12 5v14M8 19h8\"/>",
 "heading": "<path d=\"M5 4v16M19 4v16M5 12h14\"/>",
 "bullet": "<path d=\"M9 6h12M9 12h12M9 18h12\"/><circle cx=\"4\" cy=\"6\" r=\"1\"/><circle cx=\"4\" cy=\"12\" r=\"1\"/><circle cx=\"4\" cy=\"18\" r=\"1\"/>",
 "number": "<path d=\"M9 6h12M9 12h12M9 18h12M3 4h1v4M3 11q3-2 3 1l-3 3h3\"/>",
 "checklist": "<rect x=\"3\" y=\"4\" width=\"7\" height=\"7\" rx=\"2\"/><path d=\"m4 7 2 2 5-5M14 7h7M3 15h7v7H3zM14 18h7\"/>",
 "toggle": "<path d=\"m8 5 7 7-7 7\"/>",
 "down": "<path d=\"m5 9 7 7 7-7\"/>",
 "up": "<path d=\"m5 15 7-7 7 7\"/>",
 "quote": "<path d=\"M10 5H5l-2 7v5h7v-7H6M21 5h-5l-2 7v5h7v-7h-4\"/>",
 "bulb": "<path d=\"M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0l-1 2H9Z\"/>",
 "table": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M10 4v16\"/>",
 "image": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><circle cx=\"8\" cy=\"9\" r=\"2\"/><path d=\"m3 17 6-5 4 4 4-5 4 4\"/>",
 "mic": "<rect x=\"9\" y=\"3\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6\"/>",
 "code": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16\"/>",
 "divider": "<path d=\"M3 12h18\"/>",
 "bold": "<path d=\"M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z\"/>",
 "italic": "<path d=\"M10 4h8M6 20h8M14 4 10 20\"/>",
 "grip": "<circle cx=\"9\" cy=\"5\" r=\".8\"/><circle cx=\"15\" cy=\"5\" r=\".8\"/><circle cx=\"9\" cy=\"12\" r=\".8\"/><circle cx=\"15\" cy=\"12\" r=\".8\"/><circle cx=\"9\" cy=\"19\" r=\".8\"/><circle cx=\"15\" cy=\"19\" r=\".8\"/>",
 "undo": "<path d=\"M4 10h10a6 6 0 0 1 0 12M4 10l5-5M4 10l5 5\"/>",
 "copy": "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V4H4v12h4\"/>",
 "trash": "<path d=\"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7\"/>",
 "template": "<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M4 9h16M10 9v12\"/>",
 "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l4 2\"/>",
 "spark": "<path d=\"m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z\"/>",
 "subheading": "<path d=\"M4 5v14M14 5v14M4 12h10M17 13h4l-4 4h4\"/>",
 "under": "<path d=\"M6 4v7a6 6 0 0 0 12 0V4M4 21h16\"/>",
 "strikeout": "<path d=\"M18 7c-1-5-13-4-12 1q0 2 4 3m5 2q4 1 3 4c-1 4-11 4-12 0M3 12h18\"/>"
};
function writeIcon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(writePaths[key]||writePaths.file)+'</svg>';
}
function editorPicker(){
 const active=editing.document.blocks.find(b=>b.id===workspaceBlock);
 const formatting=editorTray==='format',all=blockCommands.flatMap(([,items])=>items);
 const group=formatting?'Opmaak':editorGroup||'Basis';
 const title=slashCommand?'/'+esc(slashCommand.query):editorChangeType?'Bloktype':formatting?'Tekstopmaak':'';
 const items=slashCommand?all.filter(([id,label])=>(id+' '+label).toLocaleLowerCase('nl').includes(slashCommand.query)):
  editorChangeType?all.filter(([id])=>['text','heading','heading2','bullet','number','check','toggle','quote','callout','code'].includes(id)):
  group==='Alles'?all:blockCommands.find(([name])=>name===group)[1];
 const tabs=title?'<strong>'+title+'</strong>':['Basis','Structuur','Media','Alles'].map(name=>
  '<button type="button" data-kc="ws-group" data-id="'+name+'" aria-pressed="'+(group===name)+'">'+name+'</button>').join('');
 const commands=items.map(([id,label,icon])=>{
  const pressed=C.documentMarks.includes(id)?' aria-pressed="'+Boolean(active?.marks?.includes(id)||pendingWritingMarks.has(id))+'"':'';
  return '<button type="button" data-kc="ws-command" data-id="'+id+'"'+pressed+'>'+writeIcon(icon)+'<span>'+label+'</span></button>';
 }).join('');
 return '<div class="kc-write-tray"><div class="kc-write-tabs" role="group" aria-label="Blokcategorie">'+tabs+
  '<button type="button" data-kc="ws-tray-close" aria-label="Sluiten">'+writeIcon('close')+'</button></div>'+
  '<div class="kc-write-page" role="group" aria-label="'+(title||group)+'">'+(commands||'<span role="status">Geen passende blokken</span>')+'</div></div>';
}
function writeMenu(e,origin){
 const item=(icon,label,action,id='')=>btn(writeIcon(icon)+'<span>'+label+'</span>',action,id);
 const group=(name,body)=>'<div class="kc-write-group"><strong>'+name+'</strong>'+body+'</div>';
 return group('Ordenen',item('folder','Map wijzigen','editor-folder')+item('folder','Ook tonen in','editor-linked-folders')+
  item('tag','Labels','editor-tags')+item('file','Type wijzigen','ws-note-type')+
  (selectedId?item('pin',e.pinned?'Losmaken':'Vastzetten','pin',selectedId)+item('folder',e.archived?'Uit archief':'Archiveren','archive-item',selectedId):''))+
  group('Bewerken',item('text','Titel','ws-title')+item('clip','Bijlagen','editor-attachments')+item('link','Koppelingen','editor-relations')+
  item('template','Sjablonen','ws-template-sheet')+item('mic','Dicteren','ws-dictate')+item('plus','Blok toevoegen','editor-block-options')+
  item('template','Als sjabloon bewaren','ws-template-save'))+
  group('Verder met deze notitie',item('checklist','Vervolgactie','editor-followup')+item('spark','AI Hub','ws-editor-ai')+
  item('clock','Versiegeschiedenis','versions')+item('file','Voorbeeld','preview'))+
  (aiEditMode?btn('Annuleren','cancel-ai-edit'):'')+origin+(selectedId?followupLinksForNote(e,true):'');
}
function documentEditorBlock(b,i,blocks){
 const label=blockCommands.flatMap(([,items])=>items).find(([id])=>id===b.type)?.[1]||'Tekstblok';
 const ctl='<button type="button" class="kc-write-grip" data-kc="ws-block-menu" data-id="'+esc(b.id)+'" aria-label="Blokopties" aria-expanded="'+(editorBlockMenu===b.id)+'">'+writeIcon('grip')+'</button>';
 const content=(slot,extra='')=>'<div contenteditable="plaintext-only" role="textbox" aria-label="'+esc(slot==='details'?'Details':label)+'" data-placeholder="'+(b.type==='text'&&i===0?'Schrijf je notitie…':'')+'" data-ws-block="'+esc(b.id)+'"'+(slot?' data-ws-slot="'+slot+'"':'')+extra+'>'+(slot==='details'?esc(b.details):textWithMarks(b))+'</div>';
 const control=(name,op,label,disabled=false)=>'<button type="button" data-kc="'+op+'" data-id="'+esc(b.id)+'" aria-label="'+label+'"'+(disabled?' disabled':'')+'>'+writeIcon(name)+'</button>';
 const menu=editorBlockMenu===b.id?'<div class="kc-block-tools">'+control('up','ws-block-up','Omhoog',i===0)+control('down','ws-block-down','Omlaag',i===blocks.length-1)+control('copy','ws-block-copy','Dupliceren')+
  (!['image','pdf','audio','table','url','note'].includes(b.type)?btn('Bloktype','ws-change-type',b.id):'')+
  (b.text?.trim()?btn('Taak','ws-block-task',b.id):'')+control('trash','ws-block-remove','Verwijderen')+'</div>':'';
 let body=content('');
 if(b.type==='check')body='<label class="kc-write-check-hit"><input type="checkbox" aria-label="Checklistpunt afvinken" data-ws-block-check="'+esc(b.id)+'"'+(b.checked?' checked':'')+'></label>'+body;
 if(b.type==='bullet')body='<span aria-hidden="true">•</span>'+body;
 if(b.type==='number'){
  let number=1;for(let j=i-1;j>=0&&blocks[j].type==='number';j--)number++;
  body='<span aria-hidden="true">'+number+'.</span>'+body;
 }
 if(b.type==='toggle')body='<details><summary>'+esc(b.text||'Uitklapblok')+'</summary>'+body+content('details',' data-placeholder="Details"')+'</details>';
 if(b.type==='divider')body='<hr>';
 if(b.type==='table'){
  const cells=b.cells||[['Onderwerp','Notitie'],['','']];
  body='<div class="kc-write-table"><table><tbody>'+cells.map((row,r)=>'<tr>'+row.map((cell,c)=>'<td><input aria-label="Rij '+(r+1)+', kolom '+(c+1)+'" maxlength="2000" data-ws-block="'+esc(b.id)+'" data-ws-cell="'+r+','+c+'" value="'+esc(cell)+'"></td>').join('')+'</tr>').join('')+'</tbody></table>'+btn('Rij toevoegen','ws-table-row',b.id)+'</div>';
 }
 if(C.attachmentBlockTypes.includes(b.type))body=renderDocumentRead({blocks:[b]});
 if(b.type==='url'||b.type==='note')body+=btn('Verwijzing wijzigen','ws-reference-edit',b.id);
 const marks=(b.marks||[]).filter(m=>C.documentMarks.includes(m));
 return '<div class="kc-visual-block kc-block-'+esc(b.type)+' '+marks.join(' ')+'"><div class="kc-write-block-body">'+body+'</div>'+ctl+menu+'</div>';
}
function renderVisualDocument(){
 return '<div class="kc-visual-document">'+editing.document.blocks.map(documentEditorBlock).join('')+'</div>'+btn('+ Nieuw blok','ws-blocks-end');
}
function writeDock(){
 const words=editing.body.trim().split(/\s+/).filter(Boolean).length;
 return '<div class="kc-write-dock">'+(editorTray?editorPicker():'')+'<div class="kc-write-tools" role="toolbar" aria-label="Schrijfgereedschap">'+
 '<button type="button" data-kc="ws-blocks" aria-label="Blok toevoegen" aria-expanded="'+(editorTray==='blocks')+'" class="kc-write-plus">'+writeIcon('plus')+'</button><button type="button" aria-label="Tekstopmaak" data-kc="ws-format" aria-expanded="'+(editorTray==='format')+'">Aa</button>'+
 '<button type="button" data-kc="editor-attachments" aria-label="Bijlagen">'+writeIcon('clip')+'</button><button type="button" data-kc="editor-tags" aria-label="Labels">'+writeIcon('tag')+'</button><button type="button" data-kc="ws-block-undo" aria-label="Ongedaan maken"'+(!editorUndo.length?' disabled':'')+'>'+writeIcon('undo')+'</button><small data-kc-word-count>'+words+' woorden</small></div></div>';
}
function renderTemplateFields(n){
 const t=W.templates(read()).find(t=>t.id===n.templateId),fields=n.templateFields||t?.fields||[];
 const missing=selectedId?W.missingFields(read(),selectedId):[];
 if(!fields.length&&!missing.length)return '';
 return '<details class="kc-compact-fold"><summary>Eigenschappen'+(t?' · '+esc(t.name):'')+'</summary>'+fields.filter(f=>Object.hasOwn(n.properties||{},f.key)).map(f=>'<label>'+esc(f.label)+'<input type="'+esc(f.type)+'" data-ws-property="'+esc(f.key)+'" maxlength="2000" value="'+esc(n.properties[f.key])+'"></label>').join('')+(missing.length?btn('Nieuwe velden toevoegen','ws-template-fields'):'')+'</details>';
}
let workspaceReturnToReader=false,workspaceReturnToInbox=null;
function workspacePanelOpen(panel){if(!flush())return;workspaceReturnToInbox=panel==='locations'&&['inbox','pinned','archive','all'].includes(screen)?{screen,y:host.querySelector('.kc-inbox-scroll')?.scrollTop||0}:null;workspaceReturnToReader=screen==='detail';workspaceReturnToSmart=screen==='smart-detail';workspacePanel=panel;screen='workspace';render();}
function returnToInboxLocations(){const previous=workspaceReturnToInbox;if(!previous)return false;workspaceReturnToInbox=null;workspaceReturnToSmart=false;workspaceReturnToReader=false;workspacePanel='';screen=previous.screen;render();const scroll=host.querySelector('.kc-inbox-scroll');if(scroll)scroll.scrollTop=previous.y;return true;}
function workspaceAction(op,id,el){
 if(op==='ws-conflict'){clearTimeout(timer);workspacePanel='conflict';screen='workspace';render();return true;}
 if(op==='ws-copy'){const text=editing?.body||'';if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>notify('Tekst gekopieerd')).catch(()=>notify('Selecteer en kopieer de tekst handmatig.'));return true;}
 if(!workspaceReady())return false;
 if(op==='manage-done'){manageMapQuery='';back();return true;}
 if(op==='manage-options'){const c=allCollections().find(x=>x.id===id);if(!c)return true;host.querySelector('#kc-manage-options')?.remove();const actions=btn('Map openen','collection',c.id)+btn('Bewerken / verplaatsen','edit-collection',c.id)+(c.parentId?btn('Volgorde wijzigen','sort-children',c.parentId):btn('Volgorde wijzigen','sort-roots'))+btn('Archiveren','archive-collection',c.id);host.insertAdjacentHTML('beforeend',kcV3Sheet('kc-manage-options',esc(c.name),'<div class="kc-inbox-list-menu">'+actions+'</div>'));host.querySelector('#kc-manage-options')?.showModal();return true;}
 if(op==='ws-fold'){workspaceWrite(life=>{const w=W.workspace(life);w.expanded=w.expanded.includes(id)?w.expanded.filter(x=>x!==id):[...w.expanded,id];});render();return true;}
 if(op==='ws-undo'){if(!workspaceUndo||JSON.stringify(read())!==workspaceUndoAfter){notify('Ongedaan maken kan niet na een nieuwere wijziging.');return true;}notice='';const prior=workspaceUndo,context=inboxUndoContext?.after===workspaceUndoAfter?inboxUndoContext:null;if(write(life=>{life.notes=prior.notes;life.knowledge=prior.knowledge;})){workspaceUndo=null;inboxUndoContext=null;if(context&&isInboxList()){inboxClear(true);screen=context.screen;({query,kindFilter,tagFilter,sort}=context);inboxExpanded=context.inboxExpanded;inboxProcessing=context.processing;inboxSeen=new Set(context.seen);inboxTotal=context.total;if(context.page)listPages.set('notes',context.page);}notice='Wijziging teruggedraaid.';render();if(context&&isInboxList()){const scroll=host.querySelector('.kc-inbox-scroll');if(scroll)scroll.scrollTop=context.scroll;inboxFocus('inbox-toggle',context.inboxExpanded);}}return true;}
 if(op==='ws-templates'){if(screen==='collection')workspaceContext=collectionId;workspacePanelOpen('templates');return true;}
 if(op==='ws-template-use'){const old=screen==='collection'?collectionId:workspaceContext==='overview'?'inbox':workspaceContext;newNoteReturn={screen:'collection',collectionId:old};selectedId='';editing=W.newFromTemplate(read(),id,old);editing.title='';screen='edit';workspacePanel='';dirty=true;rememberBase();render();return true;}
 if(op==='ws-template-catalog'){fetch('./assets/memento-knowledge-templates.json?v=20261101-workspace-v2').then(r=>{if(!r.ok)throw Error('Sjabloonbestand niet beschikbaar');return r.json();}).then(data=>{if(data.format!=='memento-template-catalog'||data.version!==1||!Array.isArray(data.templates)||data.templates.length>100)throw Error('Onbekende sjabloonverzameling');let count=0;workspaceWrite(life=>{for(const t of data.templates)if(!W.workspace(life).templates.some(x=>x.name===t.template?.name)){W.importTemplate(life,t);count++;}});render();notify(count+' nieuwe sjablonen toegevoegd. Bestaande sjablonen en notities zijn behouden.');}).catch(e=>notify(e.message));return true;}
 if(op==='ws-template-confirm'){const target=host.querySelector('#kc-ws-template-target')?.value||'';if(workspaceWrite(life=>W.importTemplate(life,workspacePendingImport,target))){workspacePendingImport=null;if(editing?.document){workspacePanel='';screen='edit';render();host.querySelector('#kc-write-templates-sheet')?.showModal();}else{workspacePanel='templates';notice='Sjabloon toegevoegd.';render();}}return true;}
 if(op==='ws-map-template'){workspacePanel='map-template';screen='workspace';render();return true;}
 if(op==='ws-map-template-set'){workspaceWrite(life=>{W.workspace(life).preferences[collectionId]||={};W.workspace(life).preferences[collectionId].template=id;});workspacePanel='';screen='collection';render();return true;}
 if(op==='ws-template-fields'){if(flush()&&confirm('Alleen de ontbrekende velden toevoegen? Je ingevulde waarden blijven behouden.')){workspaceWrite(life=>W.addTemplateFields(life,selectedId));startEdit(selectedId);}return true;}
 if(op==='ws-template-save'){
  const name=prompt('Naam van je sjabloon')?.trim();if(!name)return true;
  const document=editing?.document||W.document([{type:'text',text:''}]);
  const payload={format:'memento-template',version:1,template:{name,kind:editing?.kind==='recipe'?'recipe':'note',document,fields:editing?.templateId?W.templates(read()).find(t=>t.id===editing.templateId)?.fields:[]}};
  if(workspaceWrite(life=>W.importTemplate(life,payload))){refreshTemplateLibrary();notify('Sjabloon bewaard.');}return true;
 }
 if(op==='ws-convert'){startEdit(id||selectedId);workspaceConvert=W.document([{type:'text',text:editing.body}]);workspacePanel='conversion';screen='workspace';render();return true;}
 if(op==='ws-convert-confirm'){editing.document=workspaceConvert;dirty=true;screen='edit';workspacePanel='';schedule();render();return true;}
 if(op==='ws-original'){workspacePanel='';screen='edit';render();return true;}
 if(op==='ws-block'){
  if(!editing?.document||!C.documentBlockTypes.includes(id))return true;
  rememberBlocks();
  const blocks=editing.document.blocks,at=blocks.findIndex(b=>b.id===workspaceBlock);
  const block={id:C.uid(),type:id,text:'',...(id==='check'?{checked:false}:id==='table'?{cells:[['Onderwerp','Notitie'],['','']]}:{})};
  if(editorChangeType){
   const index=blocks.findIndex(b=>b.id===editorChangeType),old=blocks[index];
   if(old){block.id=old.id;block.text=old.text+(old.details&&id!=='toggle'?'\n'+old.details:'');if(old.marks)block.marks=old.marks;if(old.ranges)block.ranges=old.ranges;if(id==='toggle'&&old.details)block.details=old.details;blocks.splice(index,1,block);}
   editorChangeType='';editorBlockMenu='';
  }else blocks.splice(at<0?blocks.length:at+1,0,block);
  workspaceBlock=block.id;editing.document.version=2;editorTray='';editing.body=C.documentText(editing.document);schedule();render();return true;
 }
 if(op==='ws-mark'){
  const b=editing?.document?.blocks.find(b=>b.id===workspaceBlock)||editing?.document?.blocks[0];
  if(!b||!C.documentMarks.includes(id))return true;
  const selection=writeSelection?.id===b.id?writeSelection:null;
  if(selection&&selection.to>selection.from){
   rememberBlocks();editing.document.version=2;const {from,to}=selection;
   const ranges=b.ranges||[],covered=ranges.some(r=>r.mark===id&&r.from<=from&&r.to>=to);
   b.ranges=covered?ranges.flatMap(r=>r.mark!==id||r.to<=from||r.from>=to?[r]:[...(r.from<from?[{...r,to:from}]:[]),...(r.to>to?[{...r,from:to}]:[])]):[...ranges,{from,to,mark:id}];
   editing.body=C.documentText(editing.document);schedule();
  }else if(pendingWritingMarks.has(id))pendingWritingMarks.delete(id);
  else pendingWritingMarks.add(id);
  render();return true;
 }
 if(['ws-block-task','ws-block-copy','ws-block-up','ws-block-down','ws-block-remove'].includes(op)){
  const blocks=editing?.document?.blocks;if(!blocks)return true;
  const at=blocks.findIndex(b=>b.id===id);if(at<0)return true;
  if(op==='ws-block-task'){
   const passage=blocks[at].text?.trim();if(passage&&flush())bridge.convert?.(selectedId,'task',passage);return true;
  }
  if(op==='ws-block-copy'){
   const copy=C.clone(blocks[at]);copy.id=C.uid();
   const next=blocks.slice();next.splice(at+1,0,copy);
   try{C.validateDocument({...editing.document,blocks:next});}
   catch{notify('Dit blok past niet meer in de notitie. Maak eerst ruimte.');return true;}
   rememberBlocks();editing.document.blocks=next;workspaceBlock=copy.id;editorBlockMenu='';
  }else if(op==='ws-block-remove'){rememberBlocks();blocks.splice(at,1);editorBlockMenu='';}
  else{const to=at+(op==='ws-block-up'?-1:1);if(to>=0&&to<blocks.length){rememberBlocks();[blocks[at],blocks[to]]=[blocks[to],blocks[at]];}}
  if(!blocks.length)blocks.push({id:C.uid(),type:'text',text:''});
  editing.body=C.documentText(editing.document);schedule();render();return true;
 }
 if(op==='ws-editor-design'){workspaceEditorDesign=!workspaceEditorDesign;render();return true;}
 if(op==='ws-inline-image'||op==='ws-inline-pdf'){const wanted=op==='ws-inline-image'?'image/':'application/pdf',items=(editing.attachments||[]).filter(a=>a.type.startsWith(wanted));if(!items.length){notify('Voeg eerst een passende bijlage toe via het bestandsveld.');return true;}const input=prompt('Kies het nummer van een bijlage:\n'+items.map((a,i)=>(i+1)+'. '+a.name).join('\n'),'1'),f=items[Number(input)-1];if(!f)return true;editing.document.blocks.push({id:C.uid(),type:op==='ws-inline-image'?'image':'pdf',fileId:f.id,text:f.name});editing.body=C.documentText(editing.document);schedule();render();return true;}
 if(op==='ws-locations'){workspacePanelOpen('locations');return true;}
 if(op==='ws-locations-save'){const ids=[...host.querySelectorAll('[data-ws-location]:checked')].map(x=>x.dataset.wsLocation);if(workspaceWrite(life=>W.setLocations(life,selectedId,ids,C.collectionOf(life,life.notes.find(n=>n.id===selectedId))),{undo:true})){editing=null;workspacePanel='';notice='Mapkoppelingen bewaard.';if(!returnToInboxLocations()){screen=workspaceReturnToSmart&&ids.includes(collectionId)?'smart-detail':'detail';workspaceReturnToSmart=false;workspaceReturnToReader=false;render();}}return true;}
 if(op==='ws-delete-folder'){workspacePanelOpen('delete-folder');return true;}
 if(op==='ws-delete-confirm'){if(workspaceWrite(life=>W.deleteFolder(life,collectionId),{undo:true})){colDraft=null;workspacePanel='';screen='collections';notice='Mappen verwijderd. Notities behouden.';render();}return true;}
 if(op==='ws-process'){workspacePanelOpen('process');return true;}
 if(op==='ws-process-next'){const destination=host.querySelector('#kc-ws-destination')?.value;if(!destination){notify('Maak eerst een map aan.');return true;}if(workspaceWrite(life=>W.setLocations(life,id,[destination],destination),{undo:true}))render();return true;}
 if(op==='ws-inbox-tag'){const n=C.search(read(),{collectionId:'inbox'})[0];if(n&&workspaceWrite(life=>{const target=life.notes.find(x=>x.id===n.id);C.updateNote(life,n.id,{tags:[...new Set([...(target.tags||[]),id])]});}))render();return true;}
 if(op==='ws-tag'){if(editing){editing.tags=[...new Set([...(editing.tags||[]),id])];schedule();render();}return true;}
 if(op==='ws-related'){if(workspaceWrite(life=>{const n=life.notes.find(n=>n.id===selectedId);C.updateNote(life,n.id,{links:[...(n.links||[]),{kind:'note',id}]});})){editing=null;render();}return true;}
 if(op==='ws-design'){workspaceDesign=!workspaceDesign;render();return true;}
 if(op==='ws-widget-permission'){workspaceWrite(life=>{const widget=W.workspace(life).dashboards[workspaceContext]?.find(w=>w.id===id);if(widget){if(widget.granted)widget.granted=false;else if(confirm('Deze widget toegang tot '+widget.source+' verlenen?'))widget.granted=true;}});render();return true;}
 if(op==='ws-widget-position'){const col=Number(prompt('Desktopkolom (1 of 2)','1')),row=Number(prompt('Desktoprij (1 t/m 20)','1'));if([1,2].includes(col)&&Number.isInteger(row)&&row>=1&&row<=20){workspaceWrite(life=>{const widget=W.workspace(life).dashboards[workspaceContext]?.find(w=>w.id===id);if(widget)Object.assign(widget,{column:col,row});});render();}return true;}
 if(op==='ws-widget-add'){workspacePanelOpen('widget-add');return true;}
 if(op==='ws-widget-confirm'){if(!host.querySelector('#kc-ws-widget-consent')?.checked){notify('Bevestig toegang tot de gekozen bron.');return true;}const type=host.querySelector('#kc-ws-widget-type').value,source=['tasks','appointments','finance'].includes(type)?type:'knowledge';const widget={id:C.uid(),type,size:host.querySelector('#kc-ws-widget-size').value,source,granted:true,collectionId:source==='knowledge'?host.querySelector('#kc-ws-widget-map').value:''};if(workspaceWrite(life=>{const w=W.workspace(life);w.dashboards[workspaceContext]=[...W.widgets(life,workspaceContext),widget];})){workspacePanel='';screen=workspaceContext==='overview'?'home':'collection';render();}return true;}
 if(['ws-widget-up','ws-widget-down','ws-widget-size','ws-widget-hide'].includes(op)){workspaceWrite(life=>{const w=W.workspace(life),items=C.clone(W.widgets(life,workspaceContext));if(op==='ws-widget-up'||op==='ws-widget-down'){const at=Number(id),to=at+(op==='ws-widget-up'?-1:1);if(to>=0&&to<items.length)[items[at],items[to]]=[items[to],items[at]];}else{const at=items.findIndex(w=>w.id===id);if(at<0)return;if(op==='ws-widget-hide')items.splice(at,1);else items[at].size=items[at].size==='wide'?'small':'wide';}w.dashboards[workspaceContext]=items;});render();return true;}
 if(op==='ws-widget-image-settings'){const caption=host.querySelector('#kc-ws-widget-caption').value,focus=Number(host.querySelector('#kc-ws-widget-focus').value);workspaceWrite(life=>{const widget=W.workspace(life).dashboards[workspaceContext]?.find(w=>w.id===workspaceBlock);if(widget)Object.assign(widget,{caption,focus});});workspacePanel='';screen=workspaceContext==='overview'?'home':'collection';render();return true;}
 if(op==='ws-widget-image'){workspaceBlock=id;workspacePanelOpen('widget-image');return true;}
 if(op==='ws-background'){workspacePanelOpen('background');return true;}
 if(op==='ws-background-save'){const dim=Number(host.querySelector('#kc-ws-dim').value),focus=Number(host.querySelector('#kc-ws-focus').value);workspaceWrite(life=>{const w=W.workspace(life);if(w.background)Object.assign(w.background,{dim,focus});});screen='home';workspacePanel='';render();return true;}
 if(op==='ws-background-clear'){workspaceWrite(life=>{W.workspace(life).background=null;});screen='home';workspacePanel='';render();return true;}
 if(op==='ws-backup'){workspacePanelOpen('backup');return true;}
 if(op==='ws-export'){workspaceExport();return true;}
 if(op==='ws-restore-confirm'){workspaceRestore();return true;}
 if(op==='ws-storage'){S.storageInfo().then(info=>notify(info?'Opslag: '+Math.round(info.used/1048576)+' MB / '+Math.round(info.quota/1048576)+' MB. '+(info.quota-info.used<50*1048576?'Weinig ruimte. Maak een back-up.':'Maak regelmatig een externe back-up.'):'Opslaginformatie niet beschikbaar.'));return true;}
 if(op==='ws-journal'){const c=collections().find(c=>c.special==='journal');if(c){collectionId=c.id;openJournal(C.journalDate());}return true;}
 if(op==='ws-compare'){workspaceBlock=id;workspacePanelOpen('versions-compare');return true;}
 return false;
}
async function workspaceExport(){
 if(workspaceBusy)return;const pass=host.querySelector('#kc-ws-password')?.value||'',repeat=host.querySelector('#kc-ws-password-repeat')?.value||'';if(pass!==repeat){notify('De wachtwoorden komen niet overeen.');return;}
 workspaceBusy=true;let token;try{token=root.MementoStorageGuard.beginOperation();const result=await KB.create(C.clone(read()),S,pass);root.MementoCompleteBackup.download(result.blob,'memento-kenniscentrum-'+C.journalDate()+(pass?'.mkc':'.zip'));notify('Kenniscentrum-back-up gemaakt.');}catch(e){notify(e.message);}finally{if(token)root.MementoStorageGuard.endOperation(token);workspaceBusy=false;}
}
async function workspaceRestore(){
 if(workspaceBusy||!workspacePendingImport?.incoming)return;workspaceBusy=true;let token;const added=[];
 try{const g=root.MementoStorageGuard;token=g.beginOperation();const plan=workspacePendingImport;const old=await KB.create(C.clone(read()),S);const raw=old.blob;await S.putRecord({id:'kc-before-restore-v2',noteId:'kc-system-snapshot',name:'Kenniscentrum herstelkopie',type:'application/zip',blob:raw,size:raw.size,hash:await S.sha256(raw),createdAt:C.timestamp()},token);
 const existing=new Map((await S.all()).map(r=>[r.id,r]));for(const r of plan.files){const prev=existing.get(r.id);if(prev&&await S.sha256(prev.blob)!==r.hash)throw Error('Bestands-ID bestaat met andere inhoud. Herstel geannuleerd.');}
 for(const r of plan.files)if(!existing.has(r.id)){await S.putRecord(r,token);added.push(r.id);}
 if(!write(life=>W.replaceProjection(life,plan.incoming),token))throw Error('Herstel niet opgeslagen. De bestaande gegevens blijven behouden.');
 workspacePendingImport=null;editing=null;workspacePanel='';screen='home';notice='Kenniscentrum hersteld; overige Memento-inhoud behouden.';render();
 }catch(e){for(const id of added)try{await S.remove(id,token)}catch{}notify(e.message);}finally{if(token)root.MementoStorageGuard.endOperation(token);workspaceBusy=false;}
}
async function workspaceImage(file,target){
 if(!file||workspaceBusy)return;workspaceBusy=true;let token,meta;
 try{if(file.size>8*1024*1024||!(await S.inspect(file)).startsWith('image/'))throw Error('Kies PNG, JPG of WebP van maximaal 8 MB.');token=root.MementoStorageGuard.beginOperation();meta=await S.save('kc-workspace-image-'+C.uid(),file,token);
 if(!write(life=>{const w=W.workspace(life);if(target==='background')w.background={file:meta,dim:75,focus:50};else{const widget=w.dashboards[workspaceContext]?.find(w=>w.id===workspaceBlock);if(!widget)throw Error('Widget ontbreekt');widget.image=meta;widget.name=file.name.slice(0,80);}W.validate(life);},token))throw Error('Afbeelding niet gekoppeld.');
 render();notify('Afbeelding opgeslagen en opgenomen in de back-up.');
 }catch(e){if(meta&&token)try{await S.remove(meta.id,token)}catch{}notify(e.message);}finally{if(token)root.MementoStorageGuard.endOperation(token);workspaceBusy=false;}
}
function hydrateWorkspace(){
 if(!workspaceReady())return;
 const app=host.querySelector('.kc-app'),bg=ws().background;
 if(screen==='home'&&bg?.file){const img=document.createElement('img');img.className='kc-workspace-bg';img.dataset.kcCoverFile=bg.file.id;img.alt='';img.style.objectPosition=(bg.focus??50)+'% center';app.prepend(img);app.style.setProperty('--kc-background-opacity',String(1-(bg.dim||75)/100));}

}

const DRAFT_KEY="memento_note_draft_v1";
let editingBase="",recoveryChecked=false;
function rememberBase(){editingBase=selectedId?JSON.stringify(read().notes.find(n=>n.id===selectedId)||null):"";}
function rememberDraft(){
 if(!editing||!dirty)return;
 const draft=JSON.stringify({version:1,id:selectedId,base:editingBase,draft:editing,screen,collectionId,newNoteReturn});
 try{root.MementoStorageGuard.commit({},{extra:{[DRAFT_KEY]:draft}});return true;}
 catch{try{sessionStorage.setItem(DRAFT_KEY,draft);}catch{}return false;}
}
function forgetDraft(){
 try{root.MementoStorageGuard.commit({},{extra:{[DRAFT_KEY]:null}});}catch{}
 try{sessionStorage.removeItem(DRAFT_KEY);}catch{}
}
function recoverDraft(){
 let rec;try{rec=JSON.parse(localStorage.getItem(DRAFT_KEY)||sessionStorage.getItem(DRAFT_KEY)||"null");}catch{return;}
 if(!rec||rec.version!==1||!rec.draft||typeof rec.draft.body!=="string")return;
 if(!rec.id&&read().notes.some(n=>n.id===rec.draft.id)){forgetDraft();return;}
 const stored=rec.id&&read().notes.find(n=>n.id===rec.id);
 if(stored&&['title','body','document','collectionId','tags','sourceUrl','properties'].every(k=>JSON.stringify(stored[k])===JSON.stringify(rec.draft[k]))){forgetDraft();return;}
 if(!confirm("Er is een niet opgeslagen notitieconcept. Concept hervatten?"))return;
 newNoteReturn=rec.newNoteReturn||null;
 selectedId=rec.id||"";editing=C.clone(rec.draft);editingBase=rec.base||"";collectionId=rec.collectionId||editing.collectionId||"inbox";dirty=true;screen="edit";render();
 if(selectedId&&JSON.stringify(read().notes.find(n=>n.id===selectedId)||null)!==editingBase){notify("Deze notitie heeft inmiddels een nieuwere versie. Je concept blijft zichtbaar om te kopiëren; het overschrijft die versie niet.");setSaveIndicator("Conflict · nieuwere versie");}
}
function write(mutator,token){
 try{const ok=bridge.write(life=>{C.ensure(life);try{mutator(life);C.validate(life);if(life.knowledge?.workspace)W.validate(life);}catch(e){notify(e.message);throw e;}},token);if(!ok&&!notice)notify("Opslaan mislukt. Je invoer is behouden; sluit de melding en probeer opnieuw.");return ok;}catch(e){notify(e.message);return false;}
}
function flush(){
 if(!editing)return true;
 if(editing.journal&&host?.querySelector("[data-kc-manual-health]:invalid")){setSaveIndicator("Controleer de gezondheidswaarden");notify("Controleer de ingevulde gezondheidswaarden.");return false;}
 if(!dirty)return true;
 rememberDraft();
 if(selectedId&&editingBase&&JSON.stringify(read().notes.find(n=>n.id===selectedId)||null)!==editingBase){notify("Deze notitie is inmiddels gewijzigd. Kopieer je concept; de nieuwere versie blijft behouden.");setSaveIndicator("Conflict · nieuwere versie");return false;}
 const draft=C.clone(editing);
 setSaveIndicator("Opslaan…");
 if(!draft.title.trim())draft.title=draft.journal?draft.journal.date:String(draft.body||"").trim().split("\n")[0].slice(0,85)||"Naamloze notitie";
 if(!draft.body.trim()&&draft.title==="Naamloze notitie"&&!draft.attachments?.length&&!selectedId){dirty=false;forgetDraft();return true;}
 if(draft.sourceUrl&&!safeURL(draft.sourceUrl)){notify("Gebruik een geldige http- of https-link.");setSaveIndicator("Controleer de bronlink");return false;}
 if(draft.journal&&!C.journalHasContent(draft.body,draft.journal)){setSaveIndicator("Leeg concept · niet opgeslagen");if(!selectedId){dirty=false;forgetDraft();return true;}notify("Vul eerst iets in voordat je je dagboek leegmaakt.");return false;}
 const changed=write(state=>{
  if(draft.journal){const saved=C.saveJournal(state,{id:selectedId||undefined,date:draft.journal.date,mood:draft.journal.mood,checkin:draft.journal.checkin,audioOnly:draft.journal.audioOnly,selfCare:draft.journal.selfCare,health:draft.journal.health,manualHealth:draft.journal.manualHealth??null,title:draft.title,body:draft.body,tags:draft.tags,collectionId:draft.collectionId});draft.id=saved.id;return;}
  if(selectedId){C.updateNote(state,selectedId,{title:draft.title,body:draft.body,kind:draft.kind,collectionId:draft.collectionId,tags:draft.tags,sourceUrl:draft.sourceUrl,recipe:draft.recipe||null,...(draft.document?{document:draft.document}:{}),...(draft.properties?{properties:draft.properties}:{}),...(draft.templateId?{templateId:draft.templateId,templateVersion:draft.templateVersion,templateFields:draft.templateFields||[]}:{}),...(draft.collectionIds?{collectionIds:draft.collectionIds}:{})});}
  else {draft.revision=1;state.notes.unshift(draft);}
 });
 if(!changed){setSaveIndicator("Opslaan mislukt · invoer bewaard");return false;}
 selectedId=draft.id;editing=C.clone(read().notes.find(n=>n.id===draft.id));dirty=false;notice="";rememberBase();forgetDraft();
 setSaveIndicator("Opgeslagen");root.MementoFeedback?.success(host?.querySelector("#kc-save-state"));return true;
}
function setSaveIndicator(label){const el=host?.querySelector("#kc-save-state");if(el){el.textContent=label;if(/mislukt|nieuwere versie/i.test(label)){el.insertAdjacentHTML?.('beforeend',btn('Opnieuw proberen','save')+btn('Tekst kopiëren','ws-copy')+btn('Versies vergelijken','ws-conflict'));}}}
function visualDraft(){return Boolean(editing?.document&&!editing.journal&&!aiEditMode&&screen==='edit');}
function schedule(){dirty=true;const durable=rememberDraft();setSaveIndicator(durable?"Concept":"Concept in dit venster · opslag niet beschikbaar");clearTimeout(timer);if(!aiEditMode&&!visualDraft())timer=setTimeout(()=>flush(),850);}
function leave(next,id=""){
 stopDiaryDictation();
 clearTimeout(timer);if(!flush())return false;
 editing=null;screen=next;if(id)collectionId=id;notice="";render();return true;
}
function beginNew(cid){
 if(!inboxGuard())return;
 if(isInboxList())rememberListRoute();
 inboxClear();
 resetWriteEditor();
 if(workspaceReady()){newNoteReturn={screen,collectionId};selectedId='';editing=W.newFromTemplate(read(),ws().preferences[cid]?.template||'blank',cid||'inbox');editing.title='';dirty=false;screen='edit';rememberBase();render();return;}
 newNoteReturn={screen,collectionId};
 stopDiaryDictation();selectedId="";const state=read();editing=C.makeNote({title:"",body:"",collectionId:cid||"inbox",kind:"note"},state);dirty=false;screen="edit";rememberBase();render();
}
function resetWriteEditor(){editorTray='';editorBlockMenu='';editorUndo=[];workspaceBlock='';editorAssetType='';editorChangeType='';writeSelection=null;pendingWritingMarks.clear();slashCommand=null;}
function startEdit(id,fromAI=false){
 if(!inboxGuard())return;if(isInboxList()){rememberListRoute();inboxClear();}
 resetWriteEditor();
 aiEditMode=fromAI;stopDiaryDictation();const note=read().notes.find(x=>x.id===id);if(!note)return;
 selectedId=id;editing=C.clone(note);if(editing.document?.version===1){try{editing.document=C.upgradeDocument(editing.document);editing.body=C.documentText(editing.document);}catch(e){notify(e.message);}}editing.kind=C.typeOf(note);editing.collectionId=C.collectionOf(read(),note);
 if(!editing.tags)editing.tags=[];
 if(!editing.attachments)editing.attachments=[];
 if(!editing.recipe&&editing.kind==="recipe")editing.recipe={ingredients:[],status:"concept",rating:0,version:1,notes:""};
 dirty=false;screen="edit";rememberBase();render();
}
function cancelAIEdit(){
 if(dirty&&!confirm('Niet opgeslagen wijzigingen annuleren? De opgeslagen notitie blijft behouden.'))return;
 clearTimeout(timer);forgetDraft();dirty=false;editing=null;aiEditMode=false;screen='detail';render();
}
function back(){
 if(inboxBack())return;
 if(journalHome){if(screen==="edit"){exitQualityJournal();return;}if(!flush())return;openJournal(editing?.journal?.date||journalFilter||C.journalDate());return;}
 if(screen==="edit"&&aiEditMode){cancelAIEdit();return;}
 if(visualDraft()&&dirty){host.querySelector('#kc-write-leave-sheet')?.showModal();return;}

 if(screen==='sort'){screen=sortState.returnScreen||(sortState.parentId?'collection':'home');if(sortState.parentId)collectionId=sortState.parentId;sortState=null;render();return;}
 if(screen==='collection-editor'){cancelCollection();return;}
 if(screen==='collections'){manageMapQuery='';if(backToPreviousRoute())return;screen='home';render();return;}
 if(screen==='smart-detail'){if(backToPreviousRoute())return;screen='collection';render();return;}
 if(['search','inbox','pinned','all'].includes(screen)&&notesTrail[notesIndex-1]?.screen==='home'&&backToPreviousRoute())return;
 if(screen==='collection'&&['search',...inboxScreens].includes(notesTrail[notesIndex-1]?.screen)&&backToPreviousRoute())return;
 if(screen==='collection'){const c=allCollections().find(c=>c.id===collectionId),next=c?.parentId?'collection':'home';if(historyBackTo(next,c?.parentId))return;resetListFilters();collectionId=c?.parentId||collectionId;screen=next;render();return;}
 if(screen==="edit"){const next=selectedId?{screen:readerReturnScreen()}:editing?.journal?{screen:'collection'}:newNoteReturn||{screen:'home'};if(!leave(next.screen,next.collectionId))return;newNoteReturn=null;return}
 if(screen==="file"){if(fileUrl)URL.revokeObjectURL(fileUrl);fileUrl="";fileRecord=null;screen=readerReturnScreen();}
 else if(screen==="versions"||screen==="link")screen=readerReturnScreen();
 else if(screen==="detail"){if(backToPreviousRoute())return;const note=read().notes.find(x=>x.id===selectedId),cid=C.collectionOf(read(),note||{});collectionId=cid;screen=cid==='inbox'?'inbox':'collection';}
 else if(screen==="collection-editor")screen="collections";
 else screen="home";
 notice="";render();
}
async function attach(files){
 if(!S){notify("De bestandsopslag is niet beschikbaar.");return}
 if(!files?.length)return;
 if(!selectedId&&editing&&!editing.body.trim()){
  editing.title=!editing.title.trim()||editing.title==="Naamloze notitie"?String(files[0].name||"Bijlage").slice(0,180):editing.title;
  if(!editing.document)editing.kind=String(files[0].type).includes("pdf")?"pdf":"image";
  dirty=true;
 }
 if(!flush()){notify("Sla de notitie eerst op voordat je een bijlage toevoegt.");return}
 const guard=root.MementoStorageGuard;let token;
 try{
  if(!guard)throw Error("Veilige opslag ontbreekt. Vernieuw Memento.");
  token=guard.beginOperation();
  setSaveIndicator("Bijlagen worden opgeslagen…");
 for(const file of files){
  let saved=null;
  try{
   const inlineType=editorAssetType;
   const mime=await S.inspect(file);
   if(inlineType==='pdf'&&mime!=='application/pdf'||inlineType==='image'&&!mime.startsWith('image/')||inlineType==='audio'&&!mime.startsWith('audio/'))throw Error('Dit bestand past niet bij het gekozen blok.');
   saved=await S.save(selectedId,file,token);
   const success=write(state=>{
    const n=state.notes.find(x=>x.id===selectedId),changes={attachments:[...(n.attachments||[]),saved]};
    if(inlineType&&n.document){
     changes.document=C.upgradeDocument(n.document);
     const blocks=changes.document.blocks,index=blocks.findIndex(b=>b.id===workspaceBlock);
     blocks.splice(index<0?blocks.length:index+1,0,{id:C.uid(),type:inlineType,fileId:saved.id,text:saved.name});
    }
    C.updateNote(state,n.id,changes);
   },token);
   if(!success){await S.remove(saved.id,token);throw Error("De bijlage kon niet aan de notitie worden gekoppeld.");}
  }catch(e){notify(e.message||"Bijlage kon niet worden opgeslagen.");}
 }
  startEdit(selectedId);
 }catch(e){notify(e.message||"Bijlage kon niet worden opgeslagen.");}
 finally{if(token)guard.endOperation(token)}
}
async function openFile(id){
 if(!S){notify("Bestandsopslag ontbreekt");return}
 const record=await S.get(id);
 if(!record){notify("Bestand ontbreekt. Probeer een volledige back-up te herstellen.");return;}
 if(fileUrl)URL.revokeObjectURL(fileUrl);
 fileUrl=S.preview(record);fileRecord=record;fileId=id;screen="file";render();
}

function diaryRefresh(){
 const sum=host?.querySelector("#kc-diary-summary");
 if(sum&&editing?.journal)sum.textContent=diarySummary(editing.journal);
}
function copyDiaryAI(){
 const t=String(editing?.body||"").trim(),el=host?.querySelector("#kc-ai-status");
 if(!t){if(el)el.textContent="Schrijf eerst tekst. Audio wordt zonder transcriptiedienst niet automatisch tekst.";return;}
 const prompt="Corrigeer spelling, interpunctie en zinsopbouw van deze Nederlandse dagboektekst. Behoud mijn ik-vorm, bedoeling en feiten. Verzin niets. Geef alleen de verbeterde versie en een optionele korte titel.\n\n"+t;
 if(!navigator.clipboard?.writeText){if(el)el.textContent="Klembord niet beschikbaar.";return;}
 navigator.clipboard.writeText(prompt).then(()=>{if(el)el.textContent="Opdracht gekopieerd. Open de ChatGPT-app en plak de opdracht.";}).catch(()=>{if(el)el.textContent="Kopiëren mislukt; controleer de klembordrechten.";});
}
function writeEditorAction(op,id,el){
 const dialog=selector=>host.querySelector(selector);
 const open=selector=>dialog(selector)?.showModal();
 if(op==='ws-template-draft'||op==='ws-template-manage'){
  const t=op==='ws-template-manage'?W.templates(read()).find(t=>t.id===id):null;
  templateDraft={id:t?.id||'',name:t?.name||'',kind:t?.kind||'note',blocks:t?C.clone(t.document.blocks):[{type:'text',text:''}],fields:C.clone(t?.fields||[])};
  refreshTemplateLibrary();return true;
 }
 if(op.startsWith('ws-template-draft-')&&templateDraft){
  if(op==='ws-template-draft-block')templateDraft.blocks.push({type:'text',text:''});
  if(op==='ws-template-draft-remove')templateDraft.blocks.splice(Number(id),1);
  if(op==='ws-template-draft-field')templateDraft.fields.push({key:'field_'+C.uid().replace(/-/g,'').slice(0,20),label:'',type:'text'});
  if(op==='ws-template-draft-field-remove')templateDraft.fields.splice(Number(id),1);
  if(op==='ws-template-draft-cancel')templateDraft=null;
  refreshTemplateLibrary();return true;
 }
 if(op==='ws-template-filter'||op==='ws-template-preview'||op==='ws-template-favorite'){
  if(op==='ws-template-filter')editorTemplateFilter=id;
  if(op==='ws-template-preview')editorTemplateOpen=editorTemplateOpen===id?'':id;
  if(op==='ws-template-favorite'&&!workspaceWrite(life=>{const w=W.workspace(life),list=w.templateFavorites||[];w.templateFavorites=list.includes(id)?list.filter(x=>x!==id):[...list,id];}))return true;
  refreshTemplateLibrary();return true;
 }
 if(!editing?.document)return false;
 if(op==='ws-group'){
  editorGroup=id;render();
  host.querySelector('.kc-write-tabs [aria-pressed=true]')?.focus({preventScroll:true});return true;
 }
 if(op==='ws-title'){host.querySelector('#kc-title')?.focus();return true;}
 if(op==='ws-kind-choice'){
  const field=host.querySelector('#kc-kind');
  field.value=id;field.dispatchEvent(new Event('input',{bubbles:true}));return true;
 }
 if(op==='ws-blocks'||op==='ws-blocks-end'||op==='ws-format'||op==='editor-block-options'||op==='ws-tray-close'){
  dialog('#kc-editor-menu')?.close();
  if(op==='ws-blocks-end')workspaceBlock=editing.document.blocks.at(-1)?.id||'';
  const format=op==='ws-format';
  slashCommand=null;editorChangeType='';editorGroup='';
  editorTray=op==='ws-tray-close'||editorTray===(format?'format':'blocks')&&op!=='ws-blocks-end'?'':format?'format':'blocks';
  render();return true;
 }
 if(op==='ws-change-type'){workspaceBlock=id;editorChangeType=id;editorTray='blocks';editorGroup='';render();return true;}
 if(op==='ws-block-menu'){workspaceBlock=id;editorBlockMenu=editorBlockMenu===id?'':id;render();return true;}
 if(op==='ws-block-undo'&&editorUndo.length){const prior=editorUndo.pop();for(const key of ['document','properties','templateId','templateVersion','templateFields']){if(Object.hasOwn(prior,key))editing[key]=prior[key];else delete editing[key];}editing.body=C.documentText(editing.document);schedule();render();return true;}
 if(op==='ws-dictate'){dialog('#kc-editor-menu')?.close();open('#kc-write-dictation-sheet');return true;}
 if(op==='ws-dictate-insert'){
  const field=dialog('#kc-write-dictation');if(root.MementoDictation?.isActive(field))root.MementoDictation.stop();
  const text=field?.value.trim();
  if(text){const b={id:C.uid(),type:'text',text};rememberBlocks();editing.document.blocks.push(b);editing.body=C.documentText(editing.document);schedule();render();}return true;
 }
 if(op==='ws-note-type'){open('#kc-write-kind-sheet');return true;}
 if(op==='ws-template-sheet'||op==='ws-command'&&id==='template'){dialog('#kc-editor-menu')?.close();open('#kc-write-templates-sheet');return true;}
 if(op==='ws-template-insert'){
  try{rememberBlocks();W.applyTemplate(read(),editing,id);if(!workspaceWrite(life=>recordTemplate(life,id)))notify('Sjabloon ingevoegd. Recente sjablonen konden niet worden bijgewerkt.');schedule();render();}
  catch(e){notify(e.message);}
  return true;
 }
 if(op==='ws-editor-ai'){if(flush()&&selectedId){dialog('#kc-editor-menu')?.close();bridge.openAI(selectedId);}return true;}
 if(op==='ws-command'&&C.attachmentBlockTypes.includes(id)){
  editorAssetType=id;editorTray='';render();
  const input=host.querySelector('#kc-file-input');
  if(input){input.accept={image:'image/png,image/jpeg,image/webp',pdf:'application/pdf',audio:'audio/webm,audio/mp4'}[id];open('#kc-v3-attachments-sheet');}
  return true;
 }
 if(op==='ws-reference-edit'||op==='ws-command'&&id==='url'){
  if(op==='ws-reference-edit')workspaceBlock=id;
  const b=editing.document.blocks.find(b=>b.id===workspaceBlock);
  dialog('#kc-reference-name').value=['url','note'].includes(b?.type)?b.text:'';
  dialog('#kc-reference-url').value=b?.url||'';dialog('#kc-reference-note').value=b?.noteId||'';
  open('#kc-write-reference-sheet');return true;
 }
 if(op==='ws-reference-save'){
  const name=dialog('#kc-reference-name').value.trim(),url=dialog('#kc-reference-url').value.trim(),noteId=dialog('#kc-reference-note').value;
  if(Boolean(url)===Boolean(noteId)||url&&!C.isDocumentURL(url)){
   dialog('#kc-reference-url').setCustomValidity('Kies één notitie of geef één geldig webadres.');dialog('#kc-reference-url').reportValidity();dialog('#kc-reference-url').setCustomValidity('');return true;
  }
  rememberBlocks();
  const blocks=editing.document.blocks,at=blocks.findIndex(b=>b.id===workspaceBlock),existing=blocks[at];
  const b={id:['url','note'].includes(existing?.type)?existing.id:C.uid(),type:url?'url':'note',text:name||url||read().notes.find(n=>n.id===noteId)?.title||'Notitie',...(url?{url}:{noteId})};
  blocks.splice(at+1-(b.id===existing?.id?1:0),b.id===existing?.id?1:0,b);
  workspaceBlock=b.id;editing.document.version=2;editing.body=C.documentText(editing.document);editorTray='';schedule();render();return true;
 }
 if(op==='ws-table-row'){
  const b=editing.document.blocks.find(b=>b.id===id&&b.type==='table');
  if(b){b.cells||=[['Onderwerp','Notitie'],['','']];if(b.cells.length<50){rememberBlocks();b.cells.push(b.cells[0].map(()=>''));editing.body=C.documentText(editing.document);schedule();render();}}
  return true;
 }
 if(op==='ws-command'){
  const slash=slashCommand;slashCommand=null;
  if(slash){
   const b=editing.document.blocks.find(x=>x.id===slash.id);
   if(b){changeBlockText(b,b.text.slice(0,slash.from)+b.text.slice(slash.to));editing.body=C.documentText(editing.document);}
  }
  const result=workspaceAction(C.documentMarks.includes(id)?'ws-mark':'ws-block',id,el);
  if(slash&&result){const next=host.querySelector('[data-ws-block="'+CSS.escape(workspaceBlock)+'"][contenteditable]');next?.focus();}
  return result;
 }
 return false;
}
function click(event){
 const el=event.target.closest("[data-kc]");if(!el||!host?.contains(el))return;
 const op=el.dataset.kc,id=el.dataset.id||"";
 if(isInboxList()&&!['inbox-location-tab','inbox-primary','inbox-more-maps','inbox-save','inbox-cancel'].includes(op)&&!inboxGuard())return;
 if(op==='page-notes'){
  const state=listPages.get(id),step=Number(el.dataset.pageStep);
  if(!state||![-1,1].includes(step)||state.page+step<0||state.page+step>=state.pages)return;
  state.page+=step;
  if(isInboxList()&&id==='notes'){
   inboxClear();inboxExpanded='';
   if(inboxProcessing){
    const rows=inboxOrder(currentItems()).slice(state.page*LIST_PAGE_SIZE,(state.page+1)*LIST_PAGE_SIZE);
    inboxExpanded=(rows.find(n=>!inboxSeen.has(n.id))||rows[0])?.id||'';
    inboxSeen.delete(inboxExpanded);
   }
  }
  if(id==='smart-relation'){renderRelationRows();host.querySelector('[data-relation-results] [data-kc=relation-toggle]')?.focus();return;}render();
  root.requestAnimationFrame(()=>{
   const target=id==='smart-link'?host.querySelector('[data-kc="smart-link-note"]'):host.querySelector('.kc-smart-row>button,.kc-smart-table th button,.kc-item,.kc-inbox-row-main>button');
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});}
  });return;
 }
 if(op==='relation-open'){openRelationPicker(el);return;}
 if(op==='relation-cancel'){host.querySelector('#kc-smart-relation-sheet')?.close();return;}
 if(op==='relation-toggle'&&relationDraft){
  const d=relationDraft,life=read();
  if(d.selected.includes(id))d.selected=d.selected.filter(x=>x!==id);
  else if(life.notes.some(n=>n.id===id&&relationEligible(life,n,d))){if(d.field.multiple&&d.selected.length>=100){notify('Maximaal 100 verwijzingen per eigenschap.');return;}d.selected=d.field.multiple?[...d.selected,id]:[id];}
  renderRelationRows();host.querySelector('#kc-smart-relation-sheet [data-kc="relation-toggle"][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});return;
 }
 if(op==='relation-save'&&relationDraft){
  const d=relationDraft,value=d.field.multiple?d.selected.length?d.selected:undefined:d.selected[0],status=host.querySelector('#kc-smart-relation-sheet [data-kc-sheet-status]');if(status)status.hidden=true;
  const ok=workspaceWrite(life=>{const note=life.notes.find(n=>n.id===d.noteId),field=W.smartConfig(life,d.cid)?.fields.find(f=>f.id===d.field.id);if(!note||JSON.stringify(field)!==JSON.stringify(d.field)||JSON.stringify(note.smartValues?.[d.cid]?.[d.field.id]??null)!==d.base)throw Error('De verwijzingen zijn inmiddels gewijzigd. Sluit en open opnieuw.');W.setSmartValue(life,d.noteId,d.cid,d.field.id,value);},{undo:true});
  if(ok){relationDraft=null;notice='';render();host.querySelector('[data-kc="relation-open"][data-smart-note="'+CSS.escape(d.noteId)+'"][data-smart-field="'+CSS.escape(d.field.id)+'"]')?.focus({preventScroll:true});}else if(status?.hidden)notify('Opslaan mislukt. De selectie is behouden.');return;
 }
 if(op==="quality-journal-tool"){const key=id;if(!['prompts','health','options'].includes(key))return;const panel=host.querySelector('#j4-'+key);if(!panel)return;const open=panel.hidden;panel.hidden=!open;el.setAttribute('aria-expanded',String(open));if(open&&key==='health'){const d=panel.querySelector('details');if(d)d.open=true;}return;}
 if(op==="quality-journal-exit"){exitQualityJournal();return;}
 if(op==="quality-journal-history"){stopDiaryDictation();if(!flush())return;journalFilter=editing?.journal?.date||journalFilter;editing=null;screen="collection";render();return;}
 if(op==="quality-journal-write"){if(!flush())return;openJournal(journalFilter||C.journalDate());return;}
 if(op==='inbox-toggle'||op==='inbox-options'){
  const was=inboxExpanded===id,opts=inboxChoices===id;inboxClear();
  if(op==='inbox-toggle'){inboxExpanded=was&&!inboxProcessing?'':id;}
  else{inboxExpanded=id;inboxChoices=opts?'':id;}if(inboxProcessing)inboxSeen.delete(id);render();inboxFocus(op,id);return;
 }
 if(op==='inbox-dismiss'){notice='';workspaceUndo=null;inboxUndoContext=null;render();return;}
 if(op==='inbox-close-options'||op==='inbox-cancel'){inboxClosePanel();return;}
 if(op==='inbox-folders'){inboxClear();render();inboxFolders();return;}
 if(op==='inbox-tools'){inboxClear();render();host.querySelector('#kc-inbox-lists')?.showModal();return;}
 if(op==='inbox-filters'){const was=!!inboxFilterDraft;inboxClear();inboxFilterDraft=was?null:{kind:kindFilter,tag:tagFilter,sort,clearQuery:false};render();inboxFocus(op);return;}
 if(op==='inbox-filter-reset'&&inboxFilterDraft){inboxFilterDraft.kind='';inboxFilterDraft.tag='';inboxFilterDraft.clearQuery=true;render();inboxFocus(op);return;}
 if(op==='inbox-filter-apply'&&inboxFilterDraft){const d=inboxFilterDraft;kindFilter=d.kind;tagFilter=d.tag;sort=d.sort;if(d.clearQuery)query='';inboxClear(true);listPages.delete('notes');render();inboxFocus('inbox-filters');return;}
 if(op==='inbox-filter-remove'){if(id==='kind')kindFilter='';if(id==='tag')tagFilter='';if(id==='sort')sort='recent';inboxClear(true);listPages.delete('notes');render();inboxFocus('inbox-filters');return;}
 if(op==='inbox-process'){const was=inboxProcessing;inboxClear(true);if(!was&&screen==='inbox'){inboxProcessing=true;inboxTotal=currentItems().length;listPages.delete('notes');}render();inboxFocus(was?'inbox-process':'inbox-toggle',was?'':inboxExpanded,true);return;}
 if(op==='inbox-next'){if(inboxExpanded)inboxSeen.add(inboxExpanded);inboxClear();inboxExpanded='';render();inboxFocus(inboxProcessing?'inbox-toggle':'inbox-process',inboxProcessing?inboxExpanded:'',true);return;}
 if(op==='inbox-ai'){inboxClear();bridge.openAI(id);return;}
 if(op==='inbox-organize'){if(inboxDraft?.id===id){inboxClosePanel();return;}inboxStartDraft(id);return;}
 if(op==='inbox-location-tab'&&inboxDraft){const d=inboxDraft;d.section=d.section===id?'':id;d.query='';render();inboxFocus(op,id);return;}
 if(op==='inbox-more-maps'&&inboxDraft){inboxDraft.showAll=!inboxDraft.showAll;render();inboxFocus(op);return;}
 if(op==='inbox-primary'&&inboxDraft){const d=inboxDraft;if(id!==d.primary){d.primary=id;d.ids=[...new Set([id,...d.extraIds])];}render();inboxFocus(op,id);return;}
 if(op==='inbox-save'){inboxSaveLocations();return;}
 if(['inbox-pin','inbox-archive','inbox-trash','inbox-restore'].includes(op)){
  if(op==='inbox-trash'&&!confirm('Verplaats deze notitie naar de prullenbak?'))return;
  const context=inboxSnapshot();notice='';
  const ok=workspaceWrite(life=>{
   const n=life.notes.find(x=>x.id===id);if(!n||(op==='inbox-restore'?!n.deletedAt:!!n.deletedAt))throw Error('Notitie ontbreekt.');
   if(op==='inbox-trash'||op==='inbox-restore'){n.deletedAt=op==='inbox-trash'?C.timestamp():'';n.revision=(n.revision||0)+1;n.updatedAt=C.timestamp();}
   else C.updateNote(life,id,op==='inbox-pin'?{pinned:!n.pinned}:{archived:!n.archived});
  },{undo:true});
  if(ok){inboxRememberUndo(context);if(inboxProcessing&&['inbox-archive','inbox-trash'].includes(op))inboxSeen.add(id);inboxClear();notice=op==='inbox-trash'?'Verplaatst naar prullenbak.':op==='inbox-restore'?'Notitie hersteld.':'Wijziging bewaard.';render();inboxFocus('inbox-toggle',inboxExpanded||id,true);}return;
 }
 const editorMenu=host.querySelector("#kc-editor-menu");
 if(editorMenu?.open&&el.closest('#kc-editor-menu')&&op!=='editor-menu-close')editorMenu.close();
 const editorSheet=id=>host.querySelector('#'+id);
 const showEditorSheet=id=>{const dialog=editorSheet(id);if(dialog&&!dialog.open)dialog.showModal();};
 const closeEditorSheets=()=>host.querySelectorAll('.kc-v3-sheet[open]').forEach(dialog=>dialog.close());
 if(op==='editor-sheet-close'){el.closest('dialog')?.close();return;}
 if(op==='editor-folder'){showEditorSheet('kc-v3-folder-sheet');return;}
 if(op==='editor-folder-select'){if(!editing)return;editing.collectionId=id;schedule();render();return;}
 if(op==='editor-tags'){showEditorSheet('kc-v3-tags-sheet');return;}
 if(op==='editor-tags-apply'){
  if(!editing)return;
  const raw=host.querySelector('#kc-v3-tags-input')?.value||'';
  editing.tags=[...new Set(raw.split(',').map(t=>t.trim().replace(/^#/,'').slice(0,60)).filter(Boolean))].slice(0,30);
  schedule();render();return;
 }
 if(op==='editor-linked-folders'){if(!flush())return;showEditorSheet('kc-v3-locations-sheet');return;}
 if(op==='editor-locations-save'){
  if(!flush())return;
  const ids=[...host.querySelectorAll('[data-kc-location]:checked')].map(x=>x.dataset.kcLocation);
  const ok=workspaceWrite(life=>{
   const note=life.notes.find(n=>n.id===selectedId);
   if(!note)throw Error('Notitie niet gevonden.');
   W.setLocations(life,selectedId,ids,C.collectionOf(life,note));
  },{undo:true});
  if(ok)startEdit(selectedId);
  return;
 }
 if(op==='editor-followup'){if(!flush())return;closeEditorSheets();showEditorSheet('kc-v3-followup-sheet');return;}
 if(op==='editor-followup-kind'){
  if(!flush())return;
  closeEditorSheets();
  if(!root.MementoLifeFlow?.start?.('note',selectedId)){notify('Slim opvolgen is niet beschikbaar.');return;}
  const target=document.getElementById('followupTarget');
  if(target){target.value=id;target.dispatchEvent(new Event('change',{bubbles:true}));}
  return;
 }
 if(op==='editor-relations'){closeEditorSheets();showEditorSheet('kc-v3-relations-sheet');return;}
 if(writeEditorAction(op,id,el))return;
 if(op==='editor-block-options'){editorMenu?.close();showEditorSheet('kc-v3-block-tools-sheet');return;}
 if(op==='ws-bullets'||op==='ws-insert-link'){
  if(!editing?.document)return;
  let block=editing.document.blocks.find(b=>b.id===workspaceBlock&&!['image','pdf'].includes(b.type));
  if(!block){block={id:C.uid(),type:'text',text:''};editing.document.blocks.push(block);}
  if(op==='ws-bullets')block.text=block.text.split('\n').map(line=>'• '+line.replace(/^• /,'')).join('\n');
  else{
   const href=prompt('Link (https://)','https://');
   if(!href)return;
   const safe=safeURL(href);
   if(!safe){notify('Gebruik een geldige http- of https-link.');return;}
   block.text+=(block.text?' ':'')+safe;
  }
  editing.body=C.documentText(editing.document);workspaceBlock=block.id;schedule();render();return;
 }
 if(op==='editor-manual-passage'){closeEditorSheets();showEditorSheet('kc-v3-manual-sheet');return;}
 if(op==='editor-attachments'){editorAssetType='';if(!editing?.document&&!flush())return;closeEditorSheets();showEditorSheet('kc-v3-attachments-sheet');return;}
 if(op==='editor-link-note'){if(!flush())return;closeEditorSheets();linkQuery='';screen='link';render();return;}
 if(op==="reader-more"){host.querySelector('#kc-reader-menu')?.showModal();return;}
 if(op!=='passage-task'&&op!=='selection-task'&&el.closest('#kc-reader-menu'))el.closest('#kc-reader-menu').close();
 if(op==="editor-menu"){editorMenu?.showModal();return;}
 if(op==="editor-menu-close"){editorMenu?.close();return;}
 if(editorMenu?.open)editorMenu.close();
 if(op==='followup-start'){if(!flush())return;root.MementoLifeFlow?.start('note',id);return;}
 if(op==='followup-open'){if(!flush())return;const sep=id.indexOf('|');if(sep<0)return;const kind=id.slice(0,sep),recordId=id.slice(sep+1);
  if(kind==='note')root.MementoKnowledge?.showNote?.(recordId);
  else if(kind==='google')notify('De bronafspraak blijft in Google Agenda.');
  else bridge.openRelated?.(kind,recordId);
  return;
 }
 if(op==='recipe-add'||op==='recipe-remove'){if(!editing)return;editing.recipe||={ingredients:[],status:'concept',version:1,notes:''};if(op==='recipe-add')editing.recipe.ingredients.push({name:'',amount:'',unit:''});else editing.recipe.ingredients.splice(Number(id),1);schedule();render();return;}
 if(op==='recipe-shop'){if(!flush())return;screen='recipe-groceries';render();return;}
 if(op==='recipe-shop-confirm'){const n=read().notes.find(n=>n.id===selectedId);if(!n)return;const rows=ingredientRows(n.recipe).filter((x,i)=>host.querySelector('[data-mg-shop="'+i+'"]')?.checked);if(!rows.length){notify('Kies ten minste één ingrediënt.');return;}if(!confirm(rows.length+' ingrediënten op je boodschappenlijst zetten?'))return;if(bridge.addRecipeIngredients?.(rows)){screen='detail';notice='Ingrediënten toegevoegd.';render();}else notify('Ingrediënten niet opgeslagen. Probeer opnieuw.');return;}

 if(op==='central-type'){centralType=id;if(id!=='note')centralCollection='';render();host.querySelector('[data-kc=central-type][aria-pressed=true]')?.focus({preventScroll:true});return;}
 if(op==="central-clear"){centralQuery="";centralType="";centralCollection="";centralStatus="active";screen="search";render();root.MementoFeedback?.filter(host.querySelector(".kc-filter-status"));return;}
 if(op==="search-result"){if(!flush())return;rememberListRoute();if(el.dataset.kind==="task")bridge.openRelated?.("task",id);else{if(selectedId!==id)recipeFactor=1;selectedId=id;editing=null;screen="detail";render();}return;}
 if(["selection-task","passage-task","convert-task"].includes(op)){
  const field=host.querySelector('#kc-body'),n=editing||read().notes.find(n=>n.id===selectedId);
  const selectedBlock=writeSelection&&editing?.document?.blocks.find(b=>b.id===writeSelection.id);
  const passage=(op==='passage-task'?host.querySelector('#kc-task-passage')?.value:field?field.value.slice(field.selectionStart,field.selectionEnd):selectedBlock?selectedBlock.text.slice(writeSelection.from,writeSelection.to):window.getSelection()?.toString())?.trim()||'';
  if(!passage||(op!=="passage-task"&&!n?.body?.includes(passage))){notify("Selecteer een passage in de notitie, of typ een actie bij ‘Passage invoeren’.");field?.focus();return;}
  if(!flush())return;host.querySelector('#kc-reader-menu')?.close();closeEditorSheets();bridge.convert?.(selectedId,"task",passage);return;
 }
 if(op==="recover-draft"){recoverDraft();return;}
 if(op==="discard-draft"){if(!confirm("Niet opgeslagen concept verwerpen? Opgeslagen tekst blijft behouden."))return;clearTimeout(timer);forgetDraft();dirty=false;aiEditMode=false;editing=null;if(journalHome){openJournal(journalFilter||C.journalDate());return;}screen=selectedId?"detail":"home";render();return;}
 if(op==='ws-leave-discard'){clearTimeout(timer);forgetDraft();dirty=false;back();return;}
 if(op==="writing-mode"){focusWriting=!focusWriting;host.classList.toggle("kc-focus-writing",focusWriting);el.textContent=focusWriting?"Normaal":"Schrijfstand";return;}
 if(screen==="detail"&&dirty&&!flush())return;
 if(op.startsWith('notion-')&&NI&&workspaceReady()){
  if(op==='notion-import'){importDestination=screen==='collection'?collectionId:'inbox';importError='';routeWorkspace('notion-import');}
  if(op==='notion-history'){importError='';routeWorkspace('notion-history');}
  if(op==='notion-source'){importPlan=null;importError='';routeWorkspace('notion-import');}
  if(op==='notion-detail'&&importPlan?.items[id]){importExpanded=importExpanded===Number(id)?-1:Number(id);render();}
  if(op==='notion-select'){
   const item=importPlan?.items[id];
   if(item&&item.match.type==='new'&&!item.blocked&&!item.warnings.length){importChoices[id].action=importChoices[id].action==='create'?'skip':'create';render();host.querySelector('[data-kc="notion-select"][data-id="'+id+'"]')?.focus();}
  }
  if(op==='notion-rollback-preview'){importBatchId=id;importError='';routeWorkspace('notion-rollback');}
  if(op==='notion-confirm-rollback'&&id===importBatchId){importError='';routeWorkspace('notion-rollback-confirm');}
  if(op==='notion-commit'||op==='notion-rollback')performNotion(op);
  if(op==='notion-snapshot'){
   const batch=ws().notionImports?.batches.find(b=>b.id===id);
   S.get(batch?.snapshotId).then(record=>{
    if(!record?.blob){importError='Deze lokale herstelkopie is niet beschikbaar.';render();return;}
    root.MementoCompleteBackup.download(record.blob,'memento-voor-notion-'+id+'.zip');
   }).catch(error=>{importError=error.message;render();});
  }
  return;
 }
 if(op.startsWith('smart-')&&workspaceReady()){
  if(op==='smart-search-toggle'){
   smartSearchOpen=!smartSearchOpen;if(!smartSearchOpen)query='';render();if(smartSearchOpen)host.querySelector('[data-kc-input=search]')?.focus();return;
  }
  if(op==='smart-link'){smartLinkQuery='';listPages.delete('smart-link');routeWorkspace(op);return;}
  if(op==='smart-preset'){smartPresetChoice=id;routeWorkspace('smart-preview');return;}
  if(op==='smart-properties'){openRead(id);return;}
  if(['smart-view-edit','smart-field-edit'].includes(op)){smartDetail=id;routeWorkspace(op==='smart-view-edit'?'smart-view':op);return;}
  if(op==='smart-field-hide'||op==='smart-field-show'){
   if(workspaceWrite(life=>{const f=W.smartConfig(life,collectionId).fields.find(f=>f.id===id);f.hidden=op==='smart-field-hide';},{undo:true}))routeWorkspace('smart-manage');return;
  }
  if(op==='smart-view-copy'||op==='smart-view-delete'){
   if(op==='smart-view-delete'&&!confirm('Verwijder deze weergave? De notities en eigenschappen blijven bewaard.'))return;
   if(workspaceWrite(life=>{
    const c=W.smartConfig(life,collectionId),v=c.views.find(v=>v.id===id);
    if(op==='smart-view-copy'){c.views.push({...C.clone(v),id:C.uid(),label:(v.label+' · kopie').slice(0,80)});return;}
    if(c.views.length<2)throw Error('Behoud ten minste één weergave.');
    c.views=c.views.filter(v=>v.id!==id);if(c.defaultView===id)c.defaultView=c.views[0].id;if(c.selectedView===id)c.selectedView=c.defaultView;
   },{undo:true}))routeWorkspace('smart-manage');return;
  }
  if(op==='smart-activate'||op==='smart-detach'||op==='smart-restore'){
   const ok=workspaceWrite(life=>{if(op==='smart-activate')W.activateSmart(life,collectionId,smartPresetChoice);else W.smartConfig(life,collectionId).detached=op==='smart-detach';},{undo:true});
   if(ok){workspacePanel='';screen='collection';render();}return;
  }
  if(op==='smart-link-note'){
   const ok=workspaceWrite(life=>{const n=life.notes.find(x=>x.id===id);W.setLocations(life,id,[...C.memberships(life,n),collectionId],C.collectionOf(life,n));},{undo:true});
   if(ok){workspacePanel='';screen='collection';render();}return;
  }
  routeWorkspace(op);return;
 }
 if(workspaceAction(op,id,el))return;
 if(kc2Action(op,id,el))return;
 if(op==="quick-speech"){quickToggleSpeech();return;}
 if(op==="quick-save"){quickSave();return;}
 if(op==="quick-expand"){quickExpand();return;}
 if(op==="journal-jump"||op==="journal-date-open"||op==="journal-move"){
  stopDiaryDictation();
  const current=editing?.journal?.date||journalFilter||C.journalDate(),next=op==="journal-move"?diaryOffset(current,Number(id)):id;
  if(screen==="edit"){clearTimeout(timer);if(!flush())return;}
  journalFilter=next;if(screen==="collection"&&op!=="journal-date-open")render();else openJournal(next);return;
 }
 if(op==="journal-health-open"){clearTimeout(timer);if(!flush()){event.preventDefault();notify("Bewaar of corrigeer eerst je invoer voordat je Samsung Health opent.");}return;}
 if(op==="journal-prompt"&&editing?.journal){
  const input=host.querySelector("#kc-body");if(input){input.value+=(input.value.trim()?"\n\n":"")+id+"\n";editing.body=input.value;input.focus();schedule();}
  return;
 }
 if(op==="journal-speech"){toggleDiaryDictation();return;}
 if(op==="journal-ai-copy"){copyDiaryAI();return;}
 if(op==="purge-trash"){root.MementoLife?.openTrash?.();return}
 if(op==="back"){if(screen==="workspace"){if(workspaceBusy)return;if(returnToInboxLocations())return;workspacePanel="";if(editing){screen="edit";}else screen=workspaceReturnToSmart?'smart-detail':workspaceReturnToReader?'detail':workspaceContext==="overview"?"home":"collection";workspaceReturnToSmart=false;workspaceReturnToReader=false;render();return;}back();return}
 if(op==="clear-filters"){if(isInboxList()){inboxClear(true);listPages.delete('notes');}query="";kindFilter="";tagFilter="";filtersExpanded=false;render();host.querySelector('[data-kc-input=search]')?.focus({preventScroll:true});return;}

 if(op==="new"){const c=allCollections().find(c=>c.id===collectionId);if(screen==='collection'&&c?.special==='journal'){openJournal(C.journalDate());return;}beginNew(screen==="collection"?collectionId:"inbox");return}
 if(op==="collection"){rememberListRoute();if(el.closest('.kc-breadcrumbs')&&historyBackTo('collection',id))return;resetListFilters();journalFilter="";collectionId=id;screen="collection";if(workspaceReady())preferenceLoad(id);render();return}
 if(op==="collections"){rememberListRoute();inboxClear();screen="collections";render();return}
 if(["all","inbox","archive","trash","pinned"].includes(op)){rememberListRoute();resetListFilters();notice="";screen=op;render();return}
 if(op==="mode"){filtersExpanded=true;viewOverride=id;preferenceSave();render();return}
 if(op==="open"){openRead(id);return}
 if(op==="edit"){startEdit(id);return}
 if(op==="cancel-ai-edit"){cancelAIEdit();return}
 if(op==="save"||op==='ws-leave-save'){
  stopDiaryDictation();const journalDate=editing?.journal?.date||"",created=Boolean(newNoteReturn),id=editing?.id;
  clearTimeout(timer);
  if(flush()){
   const origin=newNoteReturn?.screen;
   aiEditMode=false;newNoteReturn=null;
   if(!journalDate&&inboxScreens.includes(origin)){
    screen=origin;editing=null;
    const index=selectedId?inboxOrder(currentItems()).findIndex(n=>n.id===selectedId):-1;
    if(index>=0){
     inboxClear(true);inboxExpanded=selectedId;
     listPage(currentItems(),'inbox');listPages.get('notes').page=Math.floor(index/LIST_PAGE_SIZE);
    }
    notice=selectedId?'Notitie opgeslagen':'';
    render();
    if(index<0){const scroll=host.querySelector('.kc-inbox-scroll');if(scroll)scroll.scrollTop=notesTrail[notesIndex]?.list?.inboxY||0;}
    inboxFocus(index>=0?'inbox-toggle':'new',index>=0?selectedId:'',true);return;
   }
   if(journalDate){screen='collection';journalFilter=journalDate;}
   else if(created&&selectedId){collectionId=C.collectionOf(read(),editing);screen=collectionId==='inbox'?'inbox':'collection';notice='Notitie opgeslagen';inboxHighlight=id;}
   else screen=selectedId?readerReturnScreen():'inbox';
   editing=null;render();
  }
  return;
 }
 if(op==="preview"){clearTimeout(timer);if(flush()){screen="detail";editing=null;render();}return}
 if(op==="versions"){if(flush()){screen="versions";render();}return}
 if(op==="restore-version"){
  if(!confirm("Deze eerdere versie herstellen? De actuele inhoud blijft beschikbaar in de geschiedenis."))return;
  if(write(s=>C.restoreRevision(s,selectedId,Number(id)))){screen=readerReturnScreen();render();}return;
 }
 if(op==="format"){
  const field=host.querySelector("#kc-body");if(!field)return;
  const a=field.selectionStart,b=field.selectionEnd,selection=field.value.slice(a,b);
  const next=id==="**"?"**"+(selection||"tekst")+"**":id.startsWith("[")?id:id+(selection||"");
  field.setRangeText(next,a,b,"end");editing.body=field.value;if(kcV3SingleTextDocument(editing)){editing.document.blocks[0].text=field.value;editing.body=C.documentText(editing.document);}field.focus();growText();schedule();return;
 }
 if(op==="file"){openFile(id).catch(e=>notify(e.message));return}
 if(op==="remove-file"){
  const note=read().notes.find(n=>n.id===selectedId),attachment=note?.attachments?.find(a=>a.id===id);if(!confirm("Bijlage “"+(attachment?.name||"Onbekende bijlage")+"” loskoppelen van “"+(note?.title||"Deze notitie")+"”? Het bestand wordt niet direct definitief gewist."))return;
  if(!flush())return;
  if(write(s=>{const n=s.notes.find(x=>x.id===selectedId);C.updateNote(s,n.id,{attachments:(n.attachments||[]).filter(a=>a.id!==id)});})){startEdit(selectedId);}return;
 }
 if(op==="pin"||op==="archive-item"||op==="delete"||op==="restore"){
  if(op==="delete"&&!confirm("Notitie naar de prullenbak verplaatsen? Je kunt haar later herstellen."))return;
  if(write(s=>{const n=s.notes.find(x=>x.id===id);if(!n)return;
   if(op==="delete")n.deletedAt=C.timestamp();
   if(op==="restore")n.deletedAt="";
   if(op==="pin")n.pinned=!n.pinned;
   if(op==="archive-item")n.archived=!n.archived;
   n.updatedAt=C.timestamp();n.revision=(n.revision||0)+1;
  })){screen=op==="delete"?"trash":"detail";render();}return;
 }
 if(op==="link"){selectedId=id;linkQuery="";screen="link";render();return}
 if(op==="add-link"){
  const noteId=selectedId;
  if(write(s=>{const n=s.notes.find(x=>x.id===noteId);if(!(n.links||[]).some(x=>x.kind==="note"&&x.id===id))C.updateNote(s,n.id,{links:[...(n.links||[]),{kind:"note",id}]});})){screen=readerReturnScreen();render();}return;
 }
 if(op==="related"){if(el.dataset.kind==="note"){openRead(id);}else bridge.openRelated?.(el.dataset.kind,id);return}
 if(op==="ai"){bridge.openAI?.(id);return}
 if(op.startsWith("convert-")){bridge.convert?.(id,op.slice(8));return}
}
function cancelCollection(){
 if(colDraft?.dirty&&!confirm('Wijzigingen aan deze verzameling annuleren?'))return;
 const id=colDraft?.id;ArtUI?.clearPending();colDraft=null;screen=collectionReturnManage?'collections':collectionReturnHome?'home':id?'collection':'home';if(id)collectionId=id;render();
}
function startSort(parentId){
 const parent=parentId||null,manage=screen==='collections',siblings=manage&&parent===null?collections().filter(c=>!c.parentId).sort((a,b)=>(a.order||0)-(b.order||0)):children(parent);
 sortState={parentId:parent,returnScreen:manage?'collections':'',ids:siblings.map(c=>c.id),manage,deferred:manage,original:siblings.map(c=>[c.id,c.order??null,c.revision??null])};
 screen='sort';render();
}
function persistSort(ids){
 if(sortState?.deferred){if(!root.MementoSortableUI.sameMembers(sortState.ids,ids))return false;sortState.ids=ids.slice();render();return true;}
 const before=children(sortState.parentId).map(c=>c.id);
 const ok=write(s=>C.reorderCollections(s,sortState.parentId,ids));
 sortState.ids=ok?ids:before;notice=ok?'Volgorde opgeslagen.':'Volgorde niet opgeslagen. De eerdere volgorde is teruggezet.';render();return ok;
}
function kc2Action(op,id,el){
 if(op==='new-hq'){openCollectionEditor();colDraft.hq=true;render();return true;}
 if(op==='hq-sort'){const cards=headquarters();sortState={parentId:null,deferred:true,cards,ids:cards.map(c=>c.id)};screen='sort';render();return true;}
 if(op==='hq-save-order'){
  if(!sortState?.deferred)return true;
  const ids=sortState.ids.slice();
  const ok=write(life=>{
   const current=headquarters().map(c=>c.id);
   if(!root.MementoSortableUI.sameMembers(current,ids))throw Error('De lijst is ondertussen gewijzigd. Annuleer en probeer opnieuw.');
   const starter=sortState.cards.find(c=>c.starter);
   if(starter){const real=C.saveCollection(life,{name:starter.name,icon:starter.icon,view:'list',parentId:null,externalUrl:starter.externalUrl,subtitle:starter.subtitle,coverId:starter.coverId});ids[ids.indexOf(starter.id)]=real.id;}
   C.reorderCollections(life,null,ids,{includeLegacyRoots:true});
  });
  if(ok){sortState=null;screen='home';notice='Volgorde opgeslagen.';render();}
  else notify('Volgorde niet opgeslagen. Je kunt opnieuw proberen of annuleren.');
  return true;
 }

 if(op==='migrate'){tryMigration();render();return true;}
 if(op==='home'){if(historyBackTo('home'))return true;screen='home';resetListFilters();journalFilter='';render();return true;}
 if(op==='new-sub'){openCollectionEditor('',id);return true;}
 if(op==='new-collection'){openCollectionEditor();return true;}
 if(op==='start-recipe-card'){openCollectionEditor();colDraft.name='Recepten';colDraft.icon='book-open';colDraft.externalUrl='https://www.notion.so/02f6147c45b14e00b240b02e69536903';ArtUI?.start({name:'Recepten',coverId:'recepten'});render();return true;}
 if(op==='edit-collection'){openCollectionEditor(id);return true;}
 if(colDraft&&ArtUI?.interact(op,id,colDraft,host,render,notify))return true;
 if(op==='choose-icon'&&colDraft){colDraft.icon=id;colDraft.dirty=true;const current=host.querySelector('#kc-col-name');if(current)colDraft.name=current.value;render();host.querySelector('[data-kc="choose-icon"][data-id="'+id+'"]')?.focus();return true;}
 if(op==='cancel-collection'){cancelCollection();return true;}
 if(op==='save-collection'){
  if(!colDraft)return true;
  if(colDraft.hq&&!C.notionPageId(colDraft.externalUrl)){notify('Plak een geldige Notion-paginalink.');return true;}
  if(colDraft.externalUrl&&!/^https:\/\/[^\s/?#]+/i.test(colDraft.externalUrl)){notify('Gebruik een volledige https://-URL.');return true;}
  if(ArtUI)ArtUI.save(colDraft,{store:S,core:C,guard:root.MementoStorageGuard,write,onSaved:id=>{collectionId=id;colDraft=null;screen=collectionReturnManage?'collections':collectionReturnHome?'home':'collection';notice='Kaart en illustratie opgeslagen.';render();},notify});
  else {let id=colDraft.id;if(write(state=>{id=C.saveCollection(state,colDraft).id;})){collectionId=id;colDraft=null;screen=collectionReturnManage?'collections':collectionReturnHome?'home':'collection';render();}}
  return true;
 }
 if(op==='archive-collection'||op==='restore-collection'){
  if(op==='archive-collection'&&!confirm('Verzameling archiveren? Notities en subverzamelingen blijven bewaard. Je kunt de verzameling later herstellen.'))return true;
  if(write(s=>C.setCollectionArchived(s,id,op==='archive-collection'))){colDraft=null;screen='collections';notice=op==='archive-collection'?'Verzameling gearchiveerd.':'Verzameling hersteld.';render();}return true;
 }
 if(op==='sort-roots'){startSort(null);return true;}
 if(op==='sort-children'){startSort(id);return true;}
 if(op==='manage-save-order'){
  if(!sortState?.manage)return true;
  const {parentId,ids,original}=sortState;
  const ok=write(life=>{
   const siblings=life.knowledge.collections.filter(c=>(parentId===null?!c.parentId:c.parentId===parentId)&&C.activeCollection(life,c.id)).sort((a,b)=>(a.order||0)-(b.order||0));
   if(JSON.stringify(siblings.map(c=>[c.id,c.order??null,c.revision??null]))!==JSON.stringify(original))throw Error('De mappen zijn ondertussen gewijzigd. Annuleer en probeer opnieuw.');
   C.reorderCollections(life,parentId,ids,{includeLegacyRoots:parentId===null});
  });
  if(ok){notice='Volgorde opgeslagen.';back();}else notify('Volgorde niet opgeslagen. Je kunt opnieuw proberen of annuleren.');
  return true;
 }
 if(op==='sort-done'){back();return true;}
 if(op==='sort-up'||op==='sort-down'){
  const ids=[...sortState.ids],index=ids.indexOf(id),target=index+(op==='sort-up'?-1:1);if(index<0||target<0||target>=ids.length)return true;
  [ids[index],ids[target]]=[ids[target],ids[index]];persistSort(ids);
  host.querySelector('[data-kc="'+op+'"][data-id="'+id+'"]')?.focus();return true;
 }
 if(op==='journal-today'){collectionId=id;journalFilter=C.journalDate();openJournal(C.journalDate());return true;}
 if(op==='journal-open'){const n=read().notes.find(n=>n.id===id);if(n){journalFilter=n.journal.date;collectionId=C.collectionOf(read(),n);startEdit(id);}return true;}
 if(op==='journal-filter'){journalFilter=journalFilter?'':host.querySelector('#kc-journal-picker')?.value||'';render();return true;}
 if(op==='cancel-journal'){
  stopDiaryDictation();if(!flush())return true;

  if(dirty&&!confirm('Niet opgeslagen wijzigingen sluiten? Reeds automatisch opgeslagen tekst blijft bewaard.'))return true;
  clearTimeout(timer);editing=null;dirty=false;screen='collection';render();return true;
 }
 return false;
}
// SortableJS replaces the former pointer handler; Up/Down buttons still work.

document.addEventListener('submit',e=>{
 if(host?.contains(e.target)&&e.target.id==='kc-template-compose'&&templateDraft){
  e.preventDefault();const draft=templateDraft;
  const payload={format:'memento-template',version:1,template:{name:draft.name.trim(),kind:draft.kind,fields:draft.fields,document:W.document(draft.blocks)}};
  if(workspaceWrite(life=>W.importTemplate(life,payload,draft.id))){templateDraft=null;refreshTemplateLibrary();}return;
 }
 if(host?.contains(e.target)&&['kc-smart-new','kc-smart-field','kc-smart-view','kc-smart-configure'].includes(e.target.id)){
  e.preventDefault();const data=new FormData(e.target),id=e.target.id;
  const ok=workspaceWrite(life=>{
   const config=W.smartConfig(life,collectionId);
   if(id==='kc-smart-new'){const n=W.newSmartNote(life,collectionId,data.get('title'));inboxHighlight=n.id;return;}
   if(id==='kc-smart-field'){
    if(workspacePanel==='smart-field-edit'){config.fields.find(f=>f.id===smartDetail).label=data.get('label').trim();return;}
    const type=data.get('type'),label=data.get('label').trim(),options=data.get('options').split(',').map(x=>x.trim()).filter(Boolean);
    const f={id:C.uid(),label,type};
    if(type==='rating')f.max=5;
    if(['status','select'].includes(type))f.options=options.map(label=>({id:C.uid(),label}));
    if(type==='relation'){if(data.get('target'))f.target=data.get('target');f.multiple=data.has('multiple');}
    if(type==='formula')Object.assign(f,{op:data.get('formula-op'),left:data.get('left'),right:data.get('right')});
    if(type==='rollup')Object.assign(f,{op:data.get('rollup-op'),relation:data.get('relation'),field:data.get('rollup-field')});
    config.fields.push(f);return;
   }
   if(id==='kc-smart-view'){config.views.push({id:C.uid(),type:data.get('type'),label:data.get('label').trim(),sort:'recent'});return;}
   const v=config.views.find(x=>x.id===smartDetail);
   v.label=data.get('label').trim();v.sort=data.get('sort');v.type=data.get('type');v.logic=data.get('logic');v.direction=data.get('direction');v.visible=data.getAll('visible');
   for(const key of ['sortField','group','date','metric']){const value=data.get(key);if(value)v[key]=value;else delete v[key];}
   if(data.has('default'))config.defaultView=v.id;
   v.filters=[];delete v.filter;
   for(let i=0;data.has('field-'+i);i++){
    const field=config.fields.find(f=>f.id===data.get('field-'+i));if(!field)continue;
    const op=data.get('operation-'+i),raw=data.get('value-'+i).trim();
    if(['missing','present'].includes(op)){v.filters.push({field:field.id,op});continue;}
    let value=raw;
    if(field.options)value=field.options.find(o=>o.id===raw||o.label===raw)?.id;
    if(['number','rating'].includes(field.type))value=raw===''?undefined:Number(raw);
    if(field.type==='checkbox')value=['true','ja'].includes(raw.toLowerCase())?true:['false','nee'].includes(raw.toLowerCase())?false:undefined;
    if(field.type==='price'){
     const m=/^(-?\d+(?:[.,]\d{1,2})?) (EUR|USD|GBP)$/.exec(raw);
     value=m?{minor:Math.round(Number(m[1].replace(',','.'))*100),currency:m[2]}:undefined;
    }
    if(value===undefined)throw Error('Controleer de filterwaarde voor '+field.label+'.');
    v.filters.push({field:field.id,op,value});
   }
  },{undo:true});
  if(ok){if(id==='kc-smart-new'){workspacePanel='';screen='collection';notice='Item toegevoegd';}else workspacePanel='smart-manage';render();}
  return;
 }

 if(!host?.contains(e.target))return;
 if(e.target.id==='kc-capture-form'){e.preventDefault();quickSave();}
 if(e.target.id==='kc-journal-date-form'){e.preventDefault();const picker=host.querySelector('#kc-journal-picker');if(picker.checkValidity())openJournal(picker.value);}
 if(e.target.id==='kc-collection-form'){e.preventDefault();kc2Action('save-collection','',e.target);}
});

function growText(){
 for(const field of host?.querySelectorAll('textarea[data-kc-edit="body"]')||[]){
  field.style.height="auto";
  const keyboard=field.id==="kc-body"&&editing?.journal&&document.activeElement===field&&document.body.classList.contains("memento-diary-keyboard");
  const limit=keyboard?Math.max(165,Math.floor((root.visualViewport?.height||root.innerHeight)*.48)):Infinity;
  const isJournalV4=!!field.closest('.mq-journal-v4');
  field.style.height=Math.min(Math.max(isJournalV4?176:220,field.scrollHeight+2),limit)+"px";
  if(isJournalV4){const count=host.querySelector('#j4-wordcount');if(count)count.textContent=String(field.value||'').trim().split(/\s+/).filter(Boolean).length+' woorden';}
  field.style.overflowY=keyboard?"auto":"hidden";
 }
}
function updateDiaryKeyboard(){
 const field=host?.querySelector("#kc-body");
 const focused=Boolean(field&&editing?.journal&&document.activeElement===field&&root.innerWidth<=800);
 const viewport=root.visualViewport?.height||root.innerHeight;
 const visible=focused&&diaryKeyboardBase-viewport>120;
 const changed=document.body.classList.contains("memento-diary-keyboard")!==visible;
 document.body.classList.toggle("memento-diary-keyboard",visible);
 if(changed){growText();if(visible)root.requestAnimationFrame(()=>{if(document.activeElement===field)field.scrollIntoView({block:"nearest",behavior:"instant"});});}
}

function onInput(event){
 const field=event.target,change=field.dataset.kcEdit;
 if(templateDraft&&field.closest?.('#kc-template-compose')){
  if(field.name==='name')templateDraft.name=field.value;
  if(field.dataset.templateField!==undefined)templateDraft.fields[Number(field.dataset.templateField)][field.dataset.templateKey]=field.value;
  if(field.dataset.templateBlock!==undefined)templateDraft.blocks[Number(field.dataset.templateBlock)][field.dataset.templateKey]=field.value;
  return;
 }
 if(field.dataset.kcHqTemplate!==undefined&&colDraft){const t=hqTemplates[Number(field.value)];if(field.value!==''&&t){colDraft.name=t[0];colDraft.subtitle=t[1];colDraft.icon=t[2];colDraft.dirty=true;render();}return;}
 if(field.dataset.kcInput==='templates'){editorTemplateQuery=field.value;const cursor=field.selectionStart;refreshTemplateLibrary();const next=host.querySelector('[data-kc-input=templates]');next?.focus();next?.setSelectionRange(cursor,cursor);return;}
 if(field.dataset.wsProperty&&editing){editing.properties||={};editing.properties[field.dataset.wsProperty]=field.value;schedule();return;}
 if(field.dataset.wsBlock&&editing?.document){
  const block=editing.document.blocks.find(b=>b.id===field.dataset.wsBlock);
  if(block){
   if(field.dataset.wsCell){const [row,col]=field.dataset.wsCell.split(',').map(Number);block.cells||=[['Onderwerp','Notitie'],['','']];block.cells[row][col]=field.value;}
   else if(field.dataset.wsSlot==='details')block.details=field.innerText.replace(/\r/g,'');
   else changeBlockText(block,field.innerText.replace(/\r/g,''));
   editing.body=C.documentText(editing.document);workspaceBlock=block.id;schedule();
   if(field.isContentEditable&&!field.dataset.wsSlot&&block.type!=='code'&&!event.isComposing){
    const sel=root.getSelection();
    if(sel?.isCollapsed&&sel.rangeCount&&field.contains(sel.anchorNode)){
     const prefix=document.createRange();prefix.selectNodeContents(field);prefix.setEnd(sel.anchorNode,sel.anchorOffset);
     const text=prefix.toString(),match=/(?:^|\s)\/([^\s/]{0,20})$/.exec(text);
     if(match||slashCommand){
      slashCommand=match?{id:block.id,query:match[1].toLocaleLowerCase('nl'),from:text.length-match[1].length-1,to:text.length}:null;
      editorTray=match?'blocks':'';editorGroup='';
      const dock=host.querySelector('.kc-write-dock');if(dock)dock.outerHTML=writeDock();

     }
    }
   }
   const count=host.querySelector('[data-kc-word-count]');if(count)count.textContent=editing.body.trim().split(/\s+/).filter(Boolean).length+' woorden';
  }
  return;
 }
 if(field.dataset.kcInput==='manage-map-search'){manageMapQuery=field.value;const cursor=field.selectionStart;render();const next=host.querySelector('[data-kc-input=manage-map-search]');next?.focus({preventScroll:true});next?.setSelectionRange(cursor,cursor);return;}
 if(field.dataset.kcInput==='journal-search'){journalSearch=field.value;const cursor=field.selectionStart;render();const next=host.querySelector('[data-kc-input="journal-search"]');next?.focus();next?.setSelectionRange(cursor,cursor);return;}
 if(field.dataset.mgIngredient!==undefined&&editing){const row=editing.recipe?.ingredients[Number(field.dataset.mgIngredient)];if(row){row[field.dataset.key]=field.value;const raw=host.querySelector('[data-kc-edit="ingredients"]');if(raw)raw.value=editing.recipe.ingredients.map(x=>[x.name,x.amount,x.unit].join(' | ')).join('\n');schedule();}return;}

 if(field.dataset.kcInput==="central-search"){centralQuery=field.value;screen="search";const cursor=field.selectionStart;render();const input=host.querySelector('[data-kc-input="central-search"]');input?.focus();input?.setSelectionRange(cursor,cursor);return;}
 if(field.dataset.kcInput==="quick"){quickDraft=field.value;return;}
 if(field.dataset.kcInput==='inbox-map-search'&&inboxDraft){inboxDraft.query=field.value;const list=host.querySelector('.kc-stream-map-list');if(list)list.innerHTML=inboxLocations();return;}
 if(field.dataset.kcInput==="search"){if(!host?.contains(field))return;if(isInboxList()){if(!inboxGuard()){field.value=query;return;}inboxClear(true);listPages.delete('notes');}query=field.value;filtersExpanded=false;const cursor=field.selectionStart;render();const input=host.querySelector('[data-kc-input="search"]');if(input){input.focus();input.setSelectionRange(cursor,cursor);}return;}
 if(field.dataset.kcInput==='relation-search'&&relationDraft){relationDraft.query=field.value;renderRelationRows();return;}
 if(field.dataset.kcInput==='smart-link-search'){smartLinkQuery=field.value;const cursor=field.selectionStart;render();const next=host.querySelector('[data-kc-input="smart-link-search"]');next?.focus({preventScroll:true});next?.setSelectionRange(cursor,cursor);return;}
 if(field.dataset.kcInput==="related-search"){linkQuery=field.value;render();host.querySelector('[data-kc-input="related-search"]')?.focus();return}
 if(colDraft&&ArtUI?.changed(field,host))return;
 if(field.dataset.kcCol&&colDraft){colDraft[field.dataset.kcCol]=field.value;colDraft.dirty=true;return;}
 if(field.dataset.kcManualHealth&&editing?.journal){
  const controls=[...host.querySelectorAll("[data-kc-manual-health]")];
  if(controls.some(el=>!el.validity.valid)){setSaveIndicator("Controleer de gezondheidswaarden");return;}
  const get=key=>controls.find(el=>el.dataset.kcManualHealth===key)?.value??"";
  const manual={version:1};
  const hours=get("sleepHours"),minutes=get("sleepRestMinutes");
  if(hours!==""||minutes!=="")manual.sleepMinutes=Number(hours||0)*60+Number(minutes||0);
  for(const key of ["steps","sleepScore","restingHeartRateBpm","exerciseMinutes"]){
   const value=get(key);if(value!=="")manual[key]=Number(value);
  }
  if(Object.keys(manual).length>1)editing.journal.manualHealth=manual;
  else delete editing.journal.manualHealth;
  diaryRefresh();schedule();return;
 }
 if(field.dataset.kcJournal&&editing?.journal){if(field.dataset.kcJournal==='date'&&editing.title===editing.journal.date)editing.title=field.value;editing.journal[field.dataset.kcJournal]=field.value;schedule();return;}
 if(!editing||!change)return;
 if(change==="tags")editing.tags=[...new Set(field.value.split(",").map(x=>x.trim().slice(0,60)).filter(Boolean))].slice(0,30);
 else if(change==="recipeStatus"||change==="ingredients"||change==="recipeNotes"){
  editing.recipe ||= {ingredients:[],status:"concept",rating:0,version:1,notes:""};
  if(change==="recipeStatus")editing.recipe.status=field.value;
  if(change==="recipeNotes")editing.recipe.notes=field.value;
  if(change==="ingredients")editing.recipe.ingredients=field.value.split(/\r?\n/).filter(s=>s.trim()).map(s=>{
    const [name="",amount="",unit=""]=s.split("|").map(x=>x.trim());
    return {name:name.slice(0,120),amount:amount.slice(0,40),unit:unit.slice(0,40)};
  });
 }else editing[change]=field.value;
 if(change==="body"){if(kcV3SingleTextDocument(editing)){editing.document.blocks[0].text=field.value;editing.body=C.documentText(editing.document);workspaceBlock=editing.document.blocks[0].id;}if(diaryDictating&&!event.mementoDictation)stopDiaryDictation("Transcriptie gestopt om te typen.",false);if(host.querySelector("#kc-title")?.value==="")editing.title="";growText();}
 if(change==="kind"){
  if(field.value==="recipe"&&!editing.recipe)editing.recipe={ingredients:[],status:"concept",rating:0,version:1,notes:""};
  schedule();render();return;
 }
 schedule();
}
function onChange(event){
 const el=event.target;
 if(el.dataset.inboxFilter&&inboxFilterDraft){inboxFilterDraft[el.dataset.inboxFilter]=el.value;return;}
 if(el.dataset.inboxLocation&&inboxDraft){const d=inboxDraft,id=el.dataset.inboxLocation;if(id!==d.primary){d.extraIds=el.checked?[...new Set([...d.extraIds,id])]:d.extraIds.filter(x=>x!==id);d.ids=[...new Set([d.primary,...d.extraIds])];render();root.requestAnimationFrame(()=>host.querySelector('[data-inbox-location="'+CSS.escape(id)+'"]')?.focus({preventScroll:true}));}return;}
 if(el.id==='kc-notion-import-file'){loadNotion(el.files?.[0]);return;}
 if(el.id==='kc-notion-destination'){importDestination=el.value;render();return;}
 if(el.id==='kc-notion-preserve'){importPreserve=el.checked;render();return;}
 if(el.dataset.notionFolder!==undefined){importFolderChoices[el.dataset.notionFolder]=el.value;render();return;}
 if(el.dataset.notionChoice!==undefined||el.dataset.notionWarning!==undefined){
  const i=el.dataset.notionChoice??el.dataset.notionWarning;importChoices[i]||={};
  if(el.dataset.notionChoice!==undefined)importChoices[i].action=el.value;else importChoices[i].acceptWarning=el.checked;render();return;
 }
 if(el.id==='kc-smart-view'){
  if(workspaceWrite(life=>{W.smartConfig(life,collectionId).selectedView=el.value;}))render();return;
 }
 if(el.dataset.smartCurrency!==undefined){el.parentElement.querySelector('[data-smart-value]').dispatchEvent(new Event('change',{bubbles:true}));return;}
 if(el.dataset.smartValue){
  if(!el.validity.valid)return;
  const {smartNote,smartCid,smartValue}=el.dataset,c=W.smartConfig(read(),smartCid),field=c?.fields.find(f=>f.id===smartValue);
  if(!field)return;
  const raw=el.value,value=field.type==='relation'&&field.multiple?[...el.selectedOptions].map(x=>x.value):raw===''?undefined:field.type==='price'?{minor:Math.round(Number(raw)*100),currency:el.parentElement.querySelector('select').value}:['number','rating'].includes(field.type)?Number(raw):field.type==='checkbox'?raw==='true':raw;
  if(workspaceWrite(life=>W.setSmartValue(life,smartNote,smartCid,smartValue,value),{undo:true}))render();return;
 }
 if(el.dataset.readerCheck){const checked=el.checked;const ok=write(life=>{const n=life.notes.find(x=>x.id===el.dataset.note&&!x.deletedAt);if(!n?.document)throw Error('Notitie niet beschikbaar');const doc=C.clone(n.document),b=doc.blocks.find(x=>x.id===el.dataset.readerCheck&&x.type==='check');if(!b)throw Error('Checklistpunt niet beschikbaar');b.checked=checked;C.updateNote(life,n.id,{document:doc});});if(ok)render();else el.checked=!checked;return;}
 if(el.dataset.wsBlockCheck&&editing?.document){const block=editing.document.blocks.find(b=>b.id===el.dataset.wsBlockCheck);if(block){block.checked=el.checked;schedule();}return;}
 if(el.id==='kc-ws-template-file'){const file=el.files?.[0];if(file){if(file.size>1024*1024){notify('Sjabloonbestand te groot');return;}file.text().then(text=>{const parsed=JSON.parse(text),trial=C.clone(read());W.importTemplate(trial,parsed);workspacePendingImport=parsed;workspacePanel='template-preview';screen='workspace';render();}).catch(e=>notify(e.message));}return;}
 if(el.id==='kc-ws-background-file'||el.id==='kc-ws-widget-file'){workspaceImage(el.files?.[0],el.id==='kc-ws-background-file'?'background':'widget');return;}
 if(el.id==='kc-ws-backup-file'){const file=el.files?.[0],pass=host.querySelector('#kc-ws-password')?.value||'';if(file)KB.prepare(file,S,pass).then(plan=>{workspacePendingImport=plan;workspacePanel='restore-preview';render();}).catch(e=>notify(e.message));return;}
 if(el.hasAttribute('data-mg-recipe-scale')){recipeFactor=Number(el.value)||1;render();return;}
 if(el.dataset.mgCook!==undefined){const checked=recipeChecks.get(selectedId)||new Set();if(el.checked)checked.add(Number(el.dataset.mgCook));else checked.delete(Number(el.dataset.mgCook));recipeChecks.set(selectedId,checked);return;}
 if(el.dataset.kcCentral){if(el.dataset.kcCentral==="status")centralStatus=el.value;if(el.dataset.kcCentral==="collection"){centralCollection=el.value;if(centralCollection)centralType="note";}screen="search";render();root.MementoFeedback?.filter(host.querySelector(".kc-filter-status"));return;}
 if(el.dataset.kcCol||el.dataset.kcJournal||el.dataset.kcManualHealth){onInput(event);return;}
 if(el.dataset.kcChange){filtersExpanded=true;const val=el.value;if(el.dataset.kcChange==="kind")kindFilter=val;if(el.dataset.kcChange==="sort")sort=val;if(el.dataset.kcChange==="tag")tagFilter=val;preferenceSave();render();return}
 if(el.dataset.kcCheck){
  if(write(s=>C.toggleItem(s,el.dataset.note,el.dataset.kcCheck)))render();else el.checked=!el.checked;
  return;
 }
 if(el.id==="kc-file-input"){attach(Array.from(el.files||[]));}
 if(el.id==="kc-cover-file-input"&&colDraft)ArtUI?.fileChanged(el.files?.[0],colDraft,S,render,notify);
}
function prefillShared({title="",text="",url=""}={}){
 if(!inboxGuard())return false;
 if(quickDraft.trim()){notify("Bewaar of werk je snelle notitie eerst uit.");return;}
 const destination="inbox",website=safeURL(url)||safeURL(text.trim());
 selectedId="";editing=C.makeNote({title:String(title||"").slice(0,180),body:String(text||"").slice(0,20000),collectionId:destination,kind:website?"link":"note"},read());
 if(website)editing.sourceUrl=website;
 screen="edit";dirty=true;notice="Gedeeld item staat als concept klaar. Controleer en sla op.";render();
 setSaveIndicator("Nog niet opgeslagen");
}


function journalV4Icon(name){
 const paths={back:'M19 12H5m7-7-7 7 7 7',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zm-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-3 0h6',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',heart:'M20 5c-3-3-6 0-8 2-2-2-5-5-8-2-5 5 2 10 8 15 6-5 13-10 8-15',more:'M5 12h.01M12 12h.01M19 12h.01',book:'M12 5v16M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 1-3-2-6-2-9-1z'};
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
function journalV4Header(history){
 return '<header class="j4-header"><button type="button" class="j4-back" data-kc="quality-journal-exit">'+journalV4Icon('back')+'<span>Levenskwaliteit</span></button><div class="j4-titleline"><h1>Dagboek</h1><div class="j4-switch" role="group" aria-label="Dagboekweergave"><button type="button" data-kc="quality-journal-write" aria-pressed="'+!history+'">Schrijven</button><button type="button" data-kc="quality-journal-history" aria-pressed="'+history+'">Historie</button></div></div></header>';
}
function journalV4Tool(key,label,symbol){return '<button class="j4-tool" type="button" data-kc="quality-journal-tool" data-id="'+key+'" aria-controls="j4-'+key+'" aria-expanded="false">'+journalV4Icon(symbol)+'<span>'+label+'</span></button>';}
function renderQualityJournalEditor(){
 const e=editing,j=e.journal,words=String(e.body||'').trim().split(/\s+/).filter(Boolean).length;
 return journalV4Header(false)+
 '<div class="j4-date"><div><p>'+(j.date===C.journalDate()?'VANDAAG':'GEKOZEN DAG')+'</p><h2>'+esc(journalLabel(j.date))+'</h2></div><div class="j4-date-actions"><button type="button" data-kc="journal-move" data-id="-7" aria-label="Vorige week">'+journalV4Icon('left')+'</button><button type="button" data-kc="journal-move" data-id="7" aria-label="Volgende week">'+journalV4Icon('right')+'</button></div></div>'+
 diaryWeek(j.date)+(j.date!==C.journalDate()?'<button type="button" class="j4-today" data-kc="journal-jump" data-id="'+C.journalDate()+'">Terug naar vandaag</button>':'')+
 '<section class="kc-diary-write j4-canvas"><div class="j4-canvas-head"><span>Mijn verhaal</span><button type="button" class="j4-focus" data-kc="writing-mode">'+(focusWriting?'Normaal':'Schrijfstand')+'</button></div>'+
 '<label for="kc-body" class="kc-sr">Dagboektekst</label><textarea id="kc-body" data-kc-edit="body" maxlength="20000" rows="6" placeholder="Schrijf wat je bezighoudt. Het hoeft niet perfect te zijn.">'+esc(e.body)+'</textarea>'+
 '<div class="j4-editor-status"><span id="j4-wordcount">'+words+' woorden</span><p id="kc-save-state" class="kc-save-state" role="status">'+(dirty?'Niet opgeslagen':selectedId?'Opgeslagen':'Klaar om te schrijven')+'</p></div>'+
 '<div class="j4-tools" role="group" aria-label="Schrijfhulpmiddelen">'+diaryDictationUI()+journalV4Tool('prompts','Reflectie','spark')+journalV4Tool('health','Welzijn','heart')+journalV4Tool('options','Meer','more')+'</div></section>'+
 '<div id="j4-prompts" class="j4-extra" hidden>'+diaryPrompts(j.date)+'</div><div id="j4-health" class="j4-extra" hidden>'+diaryHealth(j)+'</div>'+
 '<div id="j4-options" class="j4-extra" hidden><h3>Extra opties</h3><label>Titel · optioneel<input id="kc-title" data-kc-edit="title" maxlength="180" value="'+esc(e.title===j.date?'':e.title)+'" placeholder="Titel van deze dag"></label><label>Tags · optioneel<input data-kc-edit="tags" maxlength="1000" value="'+esc((e.tags||[]).join(', '))+'"></label><label>PDF of afbeelding toevoegen<input id="kc-file-input" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" multiple></label><small>Schrijf eerst iets voordat je een bijlage toevoegt.</small>'+attachmentsHTML(e)+btn('Versiegeschiedenis','versions')+diaryAI()+btn('Concept verwerpen','discard-draft')+'</div>';
}
function qualityJournalHistory(){
 const days=read().notes.filter(n=>!n.deletedAt&&!n.archived&&n.journal&&(!journalSearch||[n.title,n.body,(n.tags||[]).join(' '),n.journal.date].join(' ').toLocaleLowerCase('nl-NL').includes(journalSearch.toLocaleLowerCase('nl-NL')))).sort((a,b)=>b.journal.date.localeCompare(a.journal.date));
 return journalV4Header(true)+'<div class="j4-history-intro"><h2>Jouw verhaal, dag voor dag.</h2><p>'+days.length+' '+(days.length===1?'dag':'dagen')+' gevonden</p></div><label class="kc-journal-search"><span class="kc-sr">Zoek in mijn dagboek</span><input type="search" data-kc-input="journal-search" value="'+esc(journalSearch)+'" placeholder="Zoek in mijn dagboek…"></label><div class="kc-diary-history j4-history">'+(days.map(n=>'<button type="button" data-kc="journal-open" data-id="'+esc(n.id)+'"><span><small>'+esc(journalLabel(n.journal.date))+'</small><strong>'+esc(n.title===n.journal.date?'Mijn verhaal':n.title)+'</strong><span>'+esc(n.body.slice(0,120)||diarySummary(n.journal))+'</span></span>'+journalV4Icon('right')+'</button>').join('')||'<p class="kc-diary-empty">'+(journalSearch?'Geen passende dagen gevonden.':'Je bewaarde dagboekdagen verschijnen hier.')+'</p>')+'</div>';
}
function detachQualityJournal(){
 if(!journalHome)return true;
 stopDiaryDictation();clearTimeout(timer);if(!flush())return false;
 journalHome=null;editing=null;dirty=false;screen='home';focusWriting=false;host?.classList.remove('kc-focus-writing');return true;
}
function exitQualityJournal(){const cb=journalHome;if(!detachQualityJournal())return false;cb?.();return true;}
function mountQualityJournal(container,b,day,onExit){
 if(!flush())return false;host=container;bridge=b;journalHome=onExit;focusWriting=false;screen='collection';tryMigration();journalFilter=day||C.journalDate();
 const c=collections().find(x=>x.special==='journal');if(!c){host.textContent='Dagboekverzameling ontbreekt.';journalHome=null;return false;}
 collectionId=c.id;openJournal(journalFilter);return true;
}

let knowledgeMountGeneration=0;
function mount(container,b){
 if(journalHome&&!detachQualityJournal())return;
 if(root.MementoKnowledgePortal?.hasPending?.()&&container.querySelector('#mm-screen'))return;
 host=container;bridge=b;
 const generation=++knowledgeMountGeneration;
 if(!bridge?.read||!bridge?.write){host.innerHTML='<p>Notities kan niet met Leven verbinden.</p>';return;}
 if(editing&&dirty&&screen==="edit"&&host.querySelector("#kc-body"))return;
 if(W&&S)activateWorkspace();else tryMigration();
 const guard=root.MementoStorageGuard;
 if((!read().knowledge?.hierarchyVersion||!workspaceReady())&&guard?.ready)guard.ready.then(()=>{if(generation===knowledgeMountGeneration&&host===container&&container.isConnected&&(!container.closest('#lifeApp')||container.closest('#lifeApp').dataset.lifeView==='notes')&&!journalHome&&!editing&&!colDraft){if(W&&S)activateWorkspace();else tryMigration();render();}});
 render();
 if(!recoveryChecked){recoveryChecked=true;recoverDraft();}
 if(workspaceReady()&&NI&&ws().notionImports?.pending&&guard?.ready)guard.ready.then(()=>{if(!workspaceBusy&&guard.writable){workspaceBusy=true;NI.recover(bridge,S,guard).catch(error=>notify(error.message)).finally(()=>{workspaceBusy=false;});}});
}
function hasPending(){return Boolean(root.MementoKnowledgePortal?.hasPending?.()||workspaceBusy||editing&&dirty||colDraft?.dirty||ArtUI?.hasDraft()||quickDraft.trim()||quickListening||diaryDictating||inboxChanged());}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){quickStop();stopDiaryDictation();if(visualDraft()||aiEditMode)rememberDraft();else if(hasPending())flush();}});
window.addEventListener("beforeunload",e=>{if(inboxChanged()||colDraft?.dirty||quickDraft.trim()||hasPending()&&!(visualDraft()||aiEditMode?rememberDraft():flush())){e.preventDefault();e.returnValue="";}});
document.addEventListener("toggle",e=>{if(e.target.id==="kc-filter-drawer")filtersExpanded=e.target.open;},true);
document.addEventListener('keydown',e=>{
 const field=e.target;
 if(e.key==='Escape'&&isInboxList()&&host?.contains(field)&&!host.querySelector('dialog[open]')&&inboxBack()){e.preventDefault();return;}
 if(e.key==='Enter'&&slashCommand&&field?.isContentEditable&&host?.contains(field)){const first=host.querySelector('.kc-write-page button');if(first){e.preventDefault();first.click();return;}}
 if(e.key!=='Enter'||e.shiftKey||e.isComposing||!field?.isContentEditable||!host?.contains(field)||field.dataset.wsSlot||!editing?.document)return;
 const blocks=editing.document.blocks,index=blocks.findIndex(b=>b.id===field.dataset.wsBlock),block=blocks[index];
 if(!block||!['check','bullet','number'].includes(block.type))return;
 const selection=root.getSelection();
 if(!selection?.rangeCount||!field.contains(selection.anchorNode)||!field.contains(selection.focusNode))return;
 e.preventDefault();rememberBlocks();
 const active=selection.getRangeAt(0),head=document.createRange(),tail=document.createRange();
 head.selectNodeContents(field);tail.selectNodeContents(field);head.setEnd(active.startContainer,active.startOffset);tail.setStart(active.endContainer,active.endOffset);
 const boundary=head.toString().length,tailStart=block.text.length-tail.toString().length,originalRanges=block.ranges||[];
 block.text=head.toString();block.ranges=originalRanges.filter(r=>r.from<boundary).map(r=>({...r,to:Math.min(r.to,boundary)}));
 const b={id:C.uid(),type:block.type,text:tail.toString(),...(block.type==='check'?{checked:false}:{})};
 b.ranges=originalRanges.filter(r=>r.to>tailStart).map(r=>({...r,from:Math.max(r.from,tailStart)-tailStart,to:r.to-tailStart}));
 blocks.splice(index+1,0,b);editing.body=C.documentText(editing.document);schedule();render();
 const next=host.querySelector('[data-ws-block="'+b.id+'"]');next?.focus();
 if(next){const cursor=document.createRange();cursor.selectNodeContents(next);cursor.collapse(true);selection.removeAllRanges();selection.addRange(cursor);}
});
document.addEventListener('paste',e=>{if(host?.contains(e.target)&&e.target.matches('[data-ws-block]')){e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));}});
document.addEventListener('selectionchange',()=>{
 const field=document.activeElement,sel=root.getSelection?.();
 if(!field?.isContentEditable||!host?.contains(field)||!field.dataset.wsBlock||!sel?.rangeCount||!field.contains(sel.anchorNode)||!field.contains(sel.focusNode))return;
 const active=sel.getRangeAt(0),start=document.createRange(),end=document.createRange();
 start.selectNodeContents(field);end.selectNodeContents(field);
 start.setEnd(active.startContainer,active.startOffset);end.setEnd(active.endContainer,active.endOffset);
 writeSelection={id:field.dataset.wsBlock,from:start.toString().length,to:end.toString().length};
});
document.addEventListener("focusin",e=>{
 if(e.target?.dataset.wsBlock){if(workspaceBlock!==e.target.dataset.wsBlock){pendingWritingMarks.clear();writeSelection=null;}workspaceBlock=e.target.dataset.wsBlock;}
 if(e.target?.id!=="kc-body"||!editing?.journal||!host?.contains(e.target))return;
 if(diaryDictating)stopDiaryDictation("Transcriptie gestopt om te typen.",false);
 diaryKeyboardBase=Math.max(root.visualViewport?.height||0,root.innerHeight);
 updateDiaryKeyboard();
});
document.addEventListener("focusout",e=>{if(e.target?.id!=="kc-body")return;root.setTimeout(()=>{if(document.activeElement!==e.target){diaryKeyboardBase=0;updateDiaryKeyboard();}},0);});
root.visualViewport?.addEventListener("resize",updateDiaryKeyboard);
document.addEventListener("click",e=>{if(host?.contains(e.target))click(e);});

document.addEventListener("click",e=>{
 const dialog=e.target?.closest?.(".kc-v3-sheet");
 if(dialog&&e.target===dialog&&dialog.open){if(dialog.id==='kc-workspace-sheet')dialog.querySelector('[data-kc=back]')?.click();else dialog.close();}
});

document.addEventListener("input",e=>{if(host?.contains(e.target)&&e.target.dataset.kcInput!=="search")onInput(e);});
document.addEventListener("change",e=>{if(host?.contains(e.target))onChange(e);});
function openRoute(next,id=''){
 if(!inboxGuard())return false;
 if(!['inbox','search','pinned','collections','collection'].includes(next)||!flush())return false;
 rememberListRoute();resetListFilters();editing=null;notice='';screen=next;
 if(next==='collection'){collectionId=id;preferenceLoad(id);}
 render();if(next==='search')host.querySelector('[data-kc-input="central-search"]')?.focus();return true;
}
root.MementoKnowledge={openImport:()=>{if(!inboxGuard()||!workspaceReady()||!flush())return false;importDestination='inbox';routeWorkspace('notion-import');return true;},openRoute,mount,mountQualityJournal,detachQualityJournal,hasPending,editNote:id=>{if(!inboxGuard()||!flush())return false;const n=read().notes.find(x=>x.id===id);if(n?.journal&&!n.deletedAt&&!n.archived&&!journalHome&&bridge?.openJournalInQuality)return bridge.openJournalInQuality(n.journal.date);startEdit(id,true);return true;},prefillShared,open:()=>{if(hasPending()){notify("Sla eerst je concept op of annuleer het.");return;}screen="home";editing=null;notice="";render();},newNote:()=>{if(!inboxGuard()||!flush())return false;if(!workspaceReady()&&W&&S&&root.MementoStorageGuard?.writable){const mounted=host;activateWorkspace().then(()=>{if(host===mounted&&host?.closest('#lifeApp')?.dataset.lifeView==='notes'&&!editing)beginNew('inbox');});return true;}beginNew('inbox');return true;},showJournal:day=>{if(!inboxGuard()||!flush())return;tryMigration();openJournal(day);},showNote:id=>{if(!inboxGuard()||!flush())return;const n=read().notes.find(x=>x.id===id);if(n?.journal&&!n.deletedAt&&!n.archived&&!journalHome&&bridge?.openJournalInQuality)return bridge.openJournalInQuality(n.journal.date);if(selectedId!==id)recipeFactor=1;selectedId=id;editing=null;screen="detail";render();}};
})(window);

