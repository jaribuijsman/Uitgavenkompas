/* Memento Kenniscentrum — compatible, local-first rules. No external services. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.MementoKnowledgeCore=api;})(globalThis,()=>{
"use strict";
const clone=x=>JSON.parse(JSON.stringify(x));
const uid=()=>globalThis.crypto?.randomUUID?.()||"kc-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
const timestamp=()=>new Date().toISOString();
const builtins=[
 ["recipes","eLiquid Recepten","flask-conical","list"],
 ["inspiration","Inspiratie","sparkles","gallery"],
 ["documents","Documenten","file-text","list"],
 ["projects","Projecten","panels-top-left","list"],
 ["home","Huis & Leven","house","list"],
 ["research","Onderzoek","book-open","list"]
];
const nameKey=s=>String(s||"").trim().toLocaleLowerCase("nl");
function defaultCollection([id,name,icon,view]){return {id,name,icon,view,pinned:false,archived:false,createdAt:timestamp(),updatedAt:timestamp(),revision:1};}
function ensure(life){
 if(!life||!Array.isArray(life.notes))throw Error("Ongeldige Leven-opslag");
 if(life.knowledge!==undefined&&(!life.knowledge||typeof life.knowledge!=="object"))throw Error("Ongeldige kenniscentrummetadata");
 if(!life.knowledge){life.knowledge={version:1,deviceId:uid(),collections:builtins.map(defaultCollection),updatedAt:timestamp()};}
 const k=life.knowledge;
 if(k.version!==1||!Array.isArray(k.collections)||typeof k.deviceId!=="string")throw Error("Ongeldige kenniscentrummetadata");
 const existing=new Set(k.collections.map(c=>nameKey(c.name)));
 for(const note of life.notes){
  if(note.collectionId&&k.collections.some(c=>c.id===note.collectionId))continue;
  const category=String(note.category||"Persoonlijk").trim();
  if(!category||nameKey(category)==="inbox"||existing.has(nameKey(category)))continue;
  const id="category-"+uid();
  k.collections.push({id,name:category,icon:"folder",view:"list",pinned:false,archived:false,createdAt:timestamp(),updatedAt:timestamp(),revision:1});
  existing.add(nameKey(category));
 }
 return k;
}
const validKind=new Set(["note","link","recipe","checklist","pdf","image"]);
function typeOf(n){return validKind.has(n?.kind)?n.kind:n?.isChecklist?"checklist":"note";}
function collectionOf(life,n){
 const name=nameKey(n.category);
 if(n.collectionId==="inbox")return "inbox";
 const k=life.knowledge;
 if(n.collectionId&&k?.collections.some(c=>c.id===n.collectionId))return n.collectionId;
 if(name==="inbox")return "inbox";
 return k?.collections.find(c=>nameKey(c.name)===name)?.id||"inbox";
}
function collectionName(life,id){
 if(id==="inbox")return "Inbox";
 return life.knowledge?.collections.find(c=>c.id===id)?.name||"Inbox";
}
function checklistItems(n){
 if(Array.isArray(n.items))return clone(n.items);
 return String(n.body||"").split(/\r?\n/).map((text,i)=>({id:"legacy-"+n.id+"-"+i,text,done:(n.checkedLines||[]).includes(i)})).filter(x=>x.text.trim());
}
function reconcileItems(old,body){
 const prev=checklistItems(old),used=new Set();
 return String(body||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map((text,i)=>{
  let ix=prev.findIndex((p,j)=>!used.has(j)&&p.text===text);
  if(ix<0&&prev[i]&&!used.has(i))ix=i;
  if(ix<0)return {id:uid(),text,done:false};
  used.add(ix);return {...prev[ix],text};
 });
}
function makeNote(input,life){
 const k=ensure(life),collectionId=input.collectionId||"inbox";
 if(collectionId!=="inbox"&&!k.collections.some(c=>c.id===collectionId&&!c.archived))throw Error("Onbekende verzameling");
 const kind=validKind.has(input.kind)?input.kind:"note",now=timestamp();
 const title=String(input.title||"").trim()||String(input.body||"").trim().split(/\r?\n/)[0].slice(0,85)||"Naamloze notitie";
 const n={id:uid(),title:title.slice(0,180),body:String(input.body||"").slice(0,20000),kind,collectionId,category:collectionName(life,collectionId),tags:[],attachments:[],links:[],revisions:[],revision:1,sourceUrl:"",createdAt:now,updatedAt:now,deletedAt:"",archived:false,pinned:false};
 if(kind==="checklist"){n.isChecklist=true;n.items=reconcileItems({id:n.id,body:""},n.body);}
 if(kind==="recipe")n.recipe={ingredients:[],status:"concept",rating:0,version:1,notes:""};
 return n;
}
function updateNote(life,id,changes){
 ensure(life);const n=life.notes.find(x=>x.id===id);if(!n||n.deletedAt)throw Error("Notitie niet beschikbaar");
 const now=timestamp(),before=clone(n);
 const accepted=["title","body","kind","collectionId","tags","sourceUrl","recipe","pinned","archived","links","attachments","journal","collectionIds","document","properties","templateId","templateVersion","templateFields"];
 for(const key of accepted)if(Object.prototype.hasOwnProperty.call(changes,key))n[key]=clone(changes[key]);
 if(n.document?.version===2)n.body=documentText(n.document);
 if(changes.collectionId!==undefined&&changes.collectionId!==before.collectionId&&!Object.hasOwn(changes,'collectionIds'))n.collectionIds=[changes.collectionId,...memberships(life,before).filter(id=>id!==before.collectionId&&id!==changes.collectionId)];
 if(n.collectionIds&&!n.collectionIds.includes(n.collectionId))n.collectionIds.unshift(n.collectionId);
 if(n.collectionId!==undefined)n.category=collectionName(life,n.collectionId);
 if(n.kind==="checklist"){n.isChecklist=true;if(before.body!==n.body||!Array.isArray(n.items))n.items=reconcileItems(before,n.body);}
 else n.isChecklist=false;
 n.revisions=Array.isArray(before.revisions)?before.revisions.slice(-11):[];
 // Autosave coalesces nearby edits; keep a useful older snapshot without filling Life storage.
 const last=n.revisions.at(-1);
 if(!last||Date.now()-Date.parse(last.savedAt||"")>5*60*1000||before.kind!==n.kind){
  n.revisions.push({revision:Number(before.revision)||1,savedAt:before.updatedAt||before.createdAt||now,title:before.title,body:before.body,kind:typeOf(before),...(before.document?{document:clone(before.document)}:{}),collectionId:collectionOf(life,before),tags:clone(before.tags||[]),recipe:clone(before.recipe||null),items:clone(before.items||null),...(before.journal?{journal:clone(before.journal)}:{})});
 }
 n.revision=(Number(before.revision)||1)+1;n.updatedAt=now;
 validateNote(life,n);
 return n;
}
function restoreRevision(life,id,index){
 const n=life.notes.find(x=>x.id===id),rev=n?.revisions?.[index];
 if(!rev)throw Error("Versie niet gevonden");
 // Content-only restore: current recipe, diary data, attachments, tags and locations survive.
 return updateNote(life,id,{title:rev.title,body:rev.body,document:rev.document||null});
}
function memberships(life,n){return Array.isArray(n.collectionIds)?n.collectionIds:[collectionOf(life,n)];}
function descendants(life,id){const out=new Set([id]);for(let i=0;i<life.knowledge.collections.length;i++)for(const c of life.knowledge.collections)if(out.has(c.parentId))out.add(c.id);return out;}
function activeCollection(life,id){if(id==='inbox')return true;const seen=new Set();while(id){if(seen.has(id))return false;seen.add(id);const c=life.knowledge.collections.find(c=>c.id===id);if(!c||c.archived)return false;id=c.parentId;}return true;}
function touch(life,n){n.revision=(Number(n.revision)||0)+1;n.updatedAt=timestamp();life.knowledge.updatedAt=n.updatedAt;}
function toggleItem(life,id,itemId){
 const n=life.notes.find(x=>x.id===id);if(!n||n.deletedAt)throw Error("Notitie niet gevonden");
 n.items=checklistItems(n);const item=n.items.find(x=>x.id===itemId);if(!item)throw Error("Lijstitem niet gevonden");
 item.done=!item.done;touch(life,n);return item.done;
}
function addCollection(life,name,icon="folder",view="list"){
 const k=ensure(life),clean=String(name||"").trim();
 if(!clean||clean.length>80)throw Error("Geef een verzamelingsnaam van maximaal 80 tekens");
 if(k.collections.some(c=>nameKey(c.name)===nameKey(clean)&&!c.archived))throw Error("Deze verzameling bestaat al");
 const c={id:uid(),name:clean,icon,view,pinned:false,archived:false,createdAt:timestamp(),updatedAt:timestamp(),revision:1};
 k.collections.push(c);k.updatedAt=timestamp();return c;
}
function renameCollection(life,id,name){
 const k=ensure(life),c=k.collections.find(x=>x.id===id);
 if(!c)throw Error("Verzameling niet gevonden");
 const clean=String(name||"").trim();if(!clean||clean.length>80)throw Error("Ongeldige naam");
 if(k.collections.some(x=>x.id!==id&&!x.archived&&nameKey(x.name)===nameKey(clean)))throw Error("Naam bestaat al");
 const moved=life.notes.filter(n=>collectionOf(life,n)===id);
 c.name=clean;c.revision++;c.updatedAt=timestamp();k.updatedAt=c.updatedAt;
 for(const note of moved){note.category=clean;note.collectionId=id;}
 return c;
}
const documentBlockTypes = Object.freeze([
 'text','heading','heading2','heading3','bullet','number','check','toggle','quote','callout',
 'table','image','pdf','audio','dictate','note','url','code','divider',
]);
const documentMarks = Object.freeze(['bold','italic','underline','strike','mono','accent']);
const attachmentBlockTypes = Object.freeze(['image','pdf','audio']);
function isDocumentURL(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}
}
function validateDocument(doc){
 if(!doc||![1,2].includes(doc.version)||!Array.isArray(doc.blocks)||doc.blocks.length>1000)throw Error('Ongeldig visueel document');
 const types=doc.version===1?['text','heading','quote','check','image','pdf']:documentBlockTypes;
 const ids=new Set();
 for(const b of doc.blocks){
  if(!b||!types.includes(b.type)||typeof b.id!=='string'||typeof b.text!=='string'||b.text.length>20000)throw Error('Ongeldig inhoudsblok');
  if(ids.has(b.id))throw Error('Dubbele blok-ID');
  ids.add(b.id);
  if(b.fileId!==undefined&&(typeof b.fileId!=='string'||doc.version===2&&!attachmentBlockTypes.includes(b.type)))throw Error('Ongeldige bestandsverwijzing');
  if(b.marks!==undefined&&(!Array.isArray(b.marks)||b.marks.some(m=>!(doc.version===1?['bold','italic']:documentMarks).includes(m))))throw Error('Ongeldige tekstopmaak');
  if(doc.version===1)continue;
  if(!b.id||b.id.length>120||b.checked!==undefined&&(b.type!=='check'||typeof b.checked!=='boolean'))throw Error('Ongeldig checklistpunt');
  if(b.url!==undefined&&(b.type!=='url'||!isDocumentURL(b.url)))throw Error('Ongeldige weblink');
  if(b.ranges!==undefined&&(!Array.isArray(b.ranges)||b.ranges.length>500||b.ranges.some(r=>!r||!Number.isInteger(r.from)||!Number.isInteger(r.to)||r.from<0||r.to<=r.from||r.to>b.text.length||!documentMarks.includes(r.mark))))throw Error('Ongeldige geselecteerde opmaak');
  if(b.noteId!==undefined&&(b.type!=='note'||typeof b.noteId!=='string'||!b.noteId||b.noteId.length>180))throw Error('Ongeldige notitieverwijzing');
  if(b.details!==undefined&&(b.type!=='toggle'||typeof b.details!=='string'||b.details.length>20000))throw Error('Ongeldige details');
  if(b.cells!==undefined&&(b.type!=='table'||!Array.isArray(b.cells)||!b.cells.length||b.cells.length>50||b.cells.some(row=>!Array.isArray(row)||!row.length||row.length>10||row.length!==b.cells[0].length||row.some(cell=>typeof cell!=='string'||cell.length>2000))))throw Error('Ongeldige tabel');
 }
 if(documentText(doc).length>20000)throw Error('Maximaal 20.000 tekens per notitie');
}
function upgradeDocument(doc){
 validateDocument(doc);
 const next=clone(doc);
 next.version=2;
 validateDocument(next);
 return next;
}
function documentText(doc){
 return doc.blocks.map(b=>doc.version===1?b.text:[b.text,b.details,b.cells?.map(row=>row.join('\t')).join('\n'),b.url&&b.url!==b.text?b.url:undefined].filter(Boolean).join('\n')).join('\n\n');
}
function validateNote(life,n,checkDuplicates=true){
 if(!n||!n.id||typeof n.title!=="string"||n.title.length>180||!n.title.trim()||typeof n.body!=="string"||n.body.length>20000)throw Error("Ongeldige kennisnotitie");
 if(n.kind!==undefined&&!validKind.has(n.kind))throw Error("Onbekend itemtype");
 if(n.collectionId!==undefined&&n.collectionId!=="inbox"&&!life.knowledge?.collections.some(c=>c.id===n.collectionId))throw Error("Verzameling ontbreekt");
 for(const key of ["tags","attachments","links","revisions"]){if(n[key]!==undefined&&!Array.isArray(n[key]))throw Error("Ongeldige notitievelden");}
 if(n.tags&&(!n.tags.every(t=>typeof t==="string"&&t.length<=60)||n.tags.length>30))throw Error("Ongeldige tags");
 if(n.attachments&&(n.attachments.length>50||n.attachments.some(a=>!a||typeof a.id!=="string"||typeof a.name!=="string"||a.name.length>200||!Number.isFinite(a.size)||a.size<0)))throw Error("Ongeldige bijlage");
 if(n.collectionIds!==undefined&&(!Array.isArray(n.collectionIds)||!n.collectionIds.length||new Set(n.collectionIds).size!==n.collectionIds.length||!n.collectionIds.includes(n.collectionId)||n.collectionIds.some(id=>id!=='inbox'&&!life.knowledge.collections.some(c=>c.id===id))))throw Error('Ongeldige mapkoppelingen');
 if(n.document!==undefined&&n.document!==null){
  validateDocument(n.document);
  if(n.document.version===2&&n.body!==documentText(n.document))throw Error('Notitietekst komt niet overeen met het document');
 }
 if(n.journal!==undefined)validateJournal(life,n,checkDuplicates);
 if(n.revisions&&n.revisions.length>12)throw Error("Te veel versies");
 if(n.links&&n.links.some(l=>!l||typeof l.kind!=="string"||typeof l.id!=="string"))throw Error("Ongeldige koppeling");
 return true;
}
function validCoverFileMeta(f){return !!f&&typeof f==='object'&&/^[a-z0-9-]{8,120}$/i.test(f.id||'')&&typeof f.name==='string'&&f.name.length<=200&&Number.isFinite(f.size)&&f.size>0&&f.size<=8*1024*1024&&['image/jpeg','image/png','image/webp'].includes(f.type)&&typeof f.hash==='string'&&/^[a-f0-9]{64}$/.test(f.hash);}
function mapPortalCard(life,card,collectionId){
 if(collectionId===null)return {...card,collectionId:null,mappingVersion:1};
 if(!collectionId||collectionId==='inbox'||!activeCollection(life,collectionId))throw Error('Kies een bestaande lokale map');
 return {...card,collectionId,mappingVersion:1};
}
function portalCollection(life,card){
 if(card.mappingVersion===1)return card.collectionId&&activeCollection(life,card.collectionId)?card.collectionId:null;
 const notionId=notionPageId(card.link);
 if(!notionId)return null;
 const matches=life.knowledge.collections.filter(c=>c.id!=='inbox'&&activeCollection(life,c.id)&&notionPageId(c.externalUrl)===notionId);
 return matches.length===1?matches[0].id:null;
}
function validate(life){
 const k=ensure(life),ids=new Set();
 validateHierarchy(life);
 if(k.portal!==undefined){
  const p=k.portal;if(!p||p.version!==1||!Array.isArray(p.cards)||p.cards.length>200)throw Error('Ongeldig kennisportaal');
  const seen=new Set(),pages=new Set();for(const card of p.cards){
   if(!card||!Number.isSafeInteger(card.id)||card.id<1||seen.has(card.id)||typeof card.name!=='string'||!card.name.trim()||card.name.length>60||typeof card.subtitle!=='string'||card.subtitle.length>100||!Number.isInteger(card.cover)||card.cover<0||card.cover>9||typeof card.hidden!=='boolean'||typeof card.link!=='string'||card.link&&!notionPageId(card.link))throw Error('Ongeldige hoofdkwartierkaart');
   if(card.mappingVersion!==undefined&&(card.mappingVersion!==1||card.collectionId!==null&&(typeof card.collectionId!=='string'||!k.collections.some(c=>c.id===card.collectionId))))throw Error('Ongeldige lokale hoofdkwartierkoppeling');
   if(card.coverFile!==undefined&&card.coverFile!==null&&!validCoverFileMeta(card.coverFile))throw Error('Ongeldige hoofdkwartierafbeelding');
    if(card.coverFocus!==undefined&&(!Number.isInteger(card.coverFocus)||card.coverFocus<0||card.coverFocus>100))throw Error('Ongeldige hoofdkwartieruitsnede');
    seen.add(card.id);if(card.link){const page=notionPageId(card.link);if(pages.has(page))throw Error('Dubbele Notion-bestemming');pages.add(page);}
  }
 }
 for(const c of k.collections){if(typeof c.id!=="string"||!c.id||c.id==="inbox"||ids.has(c.id)||typeof c.name!=="string"||!c.name.trim()||c.name.length>80||!["list","gallery","table"].includes(c.view))throw Error("Ongeldige verzameling");ids.add(c.id);}
 if(k.ritualDrafts!==undefined){
  if(!k.ritualDrafts||typeof k.ritualDrafts!=='object'||Array.isArray(k.ritualDrafts)||Object.keys(k.ritualDrafts).length>366)throw Error('Ongeldige check-inconcepten');
  for(const [date,draft] of Object.entries(k.ritualDrafts)){
   if(!validDate(date)||draft?.version!==1||!draft.base||typeof draft.base!=='object')throw Error('Ongeldig check-inconcept');
   validateRitualRows(draft.metrics);
   if(Object.keys(draft.metrics).some(key=>typeof draft.base[key]!=='string'||draft.base[key].length>5000))throw Error('Ongeldige basis voor check-inconcept');
  }
 }
 const noteIds=new Set();const dates=new Set();for(const n of life.notes){if(noteIds.has(n.id))throw Error('Dubbele notitie-ID');noteIds.add(n.id);validateNote(life,n,false);if(n.journal&&!n.deletedAt){if(dates.has(n.journal.date))throw Error('Voor deze datum bestaat al een dagboeknotitie');dates.add(n.journal.date);}}
 return true;
}
function search(life,{collectionId="",query="",kind="",status="active",sort="recent",tag=""}={}){
 const q=nameKey(query);
 return life.notes.filter(n=>{
  // Select the lifecycle state first; apply the same query, collection, kind
  // and tag filters to active, archived and deleted notes.
  if(status==="trash"){if(!n.deletedAt)return false;}
  else{
   if(n.deletedAt)return false;
   if(status==="archive"){if(!n.archived)return false;}
   else if(n.archived)return false;
   if(status==="pinned"&&!n.pinned)return false;
  }
  if(collectionId&&!memberships(life,n).includes(collectionId))return false;
  if(kind&&typeOf(n)!==kind)return false;
  if(tag&&!(n.tags||[]).includes(tag))return false;
  return !q||[n.title,n.body,...memberships(life,n).map(id=>collectionPath(life,id)),n.category,n.sourceUrl,n.journal?.date,n.journal?.mood,...(n.tags||[])].join(" ").toLocaleLowerCase("nl").includes(q);
 }).sort((a,b)=>sort==="manual"?(Number.isInteger(a.manualOrder)?a.manualOrder:Number.MAX_SAFE_INTEGER)-(Number.isInteger(b.manualOrder)?b.manualOrder:Number.MAX_SAFE_INTEGER)||a.title.localeCompare(b.title,"nl"):sort==="title"?a.title.localeCompare(b.title,"nl"):sort==="old"?String(a.updatedAt||a.createdAt||"").localeCompare(String(b.updatedAt||b.createdAt||"")):Number(!!b.pinned)-Number(!!a.pinned)||String(b.updatedAt||b.createdAt||"").localeCompare(String(a.updatedAt||a.createdAt||"")));
}

function collectionCounts(life,id){
 const k=ensure(life),scope=new Set([id]);let changed=true;
 while(changed){changed=false;for(const c of k.collections)if(!c.archived&&scope.has(c.parentId)&&!scope.has(c.id)){scope.add(c.id);changed=true;}}
 const active=life.notes.filter(n=>!n.deletedAt&&!n.archived);
 return {direct:active.filter(n=>memberships(life,n).includes(id)).length,total:active.filter(n=>memberships(life,n).some(id=>scope.has(id))).length};
}
function collectionPath(life,id){const names=[],seen=new Set();while(id&&id!=='inbox'&&!seen.has(id)){seen.add(id);const c=life.knowledge?.collections.find(c=>c.id===id);if(!c)break;names.unshift(c.name);id=c.parentId;}return names.join(' / ')||'Inbox';}
function centralSearch(life,{query='',type='',collectionId='',status='active'}={}){
 const q=nameKey(query),excerpt=text=>{text=String(text||'');const at=nameKey(text).indexOf(q),start=Math.max(0,at-45);return (start?'…':'')+text.slice(start,start+170)+(text.length>start+170?'…':'');};
 const rows=[];
 if(type!=='task')for(const n of life.notes){
  if(n.deletedAt||status==='done'||(status==='archive'&&!n.archived)||(status==='active'&&n.archived))continue;
  const cid=collectionOf(life,n);if(collectionId&&!memberships(life,n).includes(collectionId))continue;
  const text=[n.title,n.body,...memberships(life,n).map(id=>collectionPath(life,id)),...(n.tags||[])].join(' ');if(q&&!nameKey(text).includes(q))continue;
  rows.push({id:n.id,type:'note',title:n.title,context:collectionPath(life,cid)+(n.archived?' · Archief':''),snippet:excerpt(n.body),status:n.archived?'archived':'active'});
 }
 if(type!=='note'&&!collectionId)for(const t of life.tasks||[]){
  if(t.deletedAt||status==='archive'&&!t.archived||status==='done'&&(!t.done||t.archived)||status==='active'&&(t.done||t.archived))continue;
  const text=[t.title,t.notes,...(t.steps||[]).map(s=>s.text)].join(' ');if(q&&!nameKey(text).includes(q))continue;
  rows.push({id:t.id,type:'task',title:t.title,context:[t.category,t.date,t.archived?'Archief':t.done?'Afgerond':'Open'].filter(Boolean).join(' · '),snippet:excerpt(t.notes||(t.steps||[]).map(s=>s.text).join(' · ')),status:t.archived?'archived':t.done?'done':'open'});
 }
 return rows;
}
// Versioned, additive migration. Caller must use the existing guarded Life write.
// Legacy collections and notes are never renamed, moved, archived or deleted here.
const hierarchyDefaults=[
 ['levenspad','Levenspad','route',[['dagboek','Dagboek','journal'],['reflecties','Reflecties & inzichten','heart'],['leren','Leren & ontwikkeling','book-open'],['reizen','Reizen & ervaringen','travel'],['naslag','Persoonlijke naslag','document']]],
 ['huis-wonen','Huis & wonen','house',[['apparaten','Apparaten & handleidingen','devices'],['onderhoud','Onderhoud & oplossingen','tools'],['woning','Woning & inrichting','house'],['huisdieren','Huisdieren','pet']]],
 ['recepten-creaties','Recepten & creaties','book-open',[['koken','Koken & maaltijden','recipe'],['dranken','Dranken & cocktails','drink'],['zelfmaken','Zelf maken & mengen','leaf']]],
 ['projecten-onderzoek','Projecten & onderzoek','folder-kanban',[['dossiers','Projectdossiers','folder'],['producten','Productonderzoek','search'],['bronnen','Uitzoekwerk & bronnen','document']]],
 ['ideeen-inspiratie','Ideeën & inspiratie','lightbulb',[['ideeen','Ideeënbank','lightbulb'],['visueel','Visuele inspiratie','camera'],['later','Later bekijken','book-open']]]
];
const iconIds=new Set(['folder','route','journal','house','book-open','heart','person','lightbulb','folder-kanban','tools','devices','pet','recipe','drink','travel','document','search','music','camera','fitness','leaf','flask-conical','sparkles','file-text','panels-top-left','lantern','compass','archive','sofa','chef','herbs','project','scroll','reference','palette','notebook','books','sun','tasks','agenda','groceries','star','image']);
function migrateHierarchy(life){
 const k=ensure(life);
 if(k.hierarchyVersion===1)return false;
 if(k.hierarchyVersion!==undefined)throw Error('Onbekende hiërarchieversie');
 // Reserved IDs must never absorb a pre-existing personal collection.
 const proposed=[];
 for(const [key,name,icon,children] of hierarchyDefaults){
  const id='kc2-'+key;
  proposed.push({...defaultCollection([id,name,icon,'list']),parentId:null,order:proposed.filter(c=>c.parentId===null).length});
  children.forEach(([child,label,symbol],order)=>proposed.push({...defaultCollection([id+'-'+child,label,symbol,'list']),parentId:id,order,...(child==='dagboek'?{special:'journal'}:{})}));
 }
 if(proposed.some(c=>k.collections.some(old=>old.id===c.id)))throw Error('Verzamelings-ID bestaat al; automatische indeling gestopt');
 k.collections.push(...proposed);k.hierarchyVersion=1;k.updatedAt=timestamp();validateHierarchy(life);return true;
}
function validateHierarchy(life){
 const k=life.knowledge;if(!k)return;
 const ids=new Set(k.collections.map(c=>c.id));
 for(const c of k.collections){
  if(c.parentId!==undefined&&c.parentId!==null){
   const parent=k.collections.find(p=>p.id===c.parentId);
   if(!parent||parent===c)throw Error('Ongeldige bovenliggende verzameling');
   const visited=new Set([c.id]);let current=parent,depth=1;while(current){if(visited.has(current.id)||++depth>3)throw Error('Maximaal drie mapniveaus; kringverwijzingen zijn niet toegestaan');visited.add(current.id);current=current.parentId?k.collections.find(p=>p.id===current.parentId):null;}
  }
  if(c.parentId!==undefined&&!iconIds.has(c.icon))throw Error('Ongeldig pictogram');
  if(c.order!==undefined&&(!Number.isSafeInteger(c.order)||c.order<0))throw Error('Ongeldige volgorde');
  if(c.special!==undefined&&c.special!=='journal')throw Error('Onbekende speciale verzameling');
  if(c.coverId!==undefined&&(typeof c.coverId!=='string'||!/^(?:|[a-z][a-z0-9-]{0,40})$/.test(c.coverId)))throw Error('Ongeldige illustratie-ID');
  if(c.coverFocus!==undefined&&(!Number.isInteger(c.coverFocus)||c.coverFocus<0||c.coverFocus>100))throw Error('Ongeldige afbeeldingsuitsnede');
   if(c.coverFile!==undefined&&c.coverFile!==null&&!validCoverFileMeta(c.coverFile))throw Error('Ongeldige categorieafbeelding');

 }
 if(ids.size!==k.collections.length)throw Error('Dubbele verzamelings-ID');
 const names=new Set();for(const c of k.collections){if(c.parentId===undefined)continue;const key=String(c.parentId)+'\0'+nameKey(c.name);if(names.has(key))throw Error('Dubbele verzamelingsnaam');names.add(key)}
 if(k.hierarchyVersion!==undefined&&k.hierarchyVersion!==1)throw Error('Onbekende hiërarchieversie');
}
function notionPageId(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!(u.hostname==='app.notion.com'||['notion.so','notion.site'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))))return '';const match=decodeURIComponent(u.pathname).replace(/-/g,'').match(/([a-f0-9]{32})\/?$/i);return match?match[1].toLowerCase():'';}catch{return '';}
}
function notionURL(value){const id=notionPageId(value);if(!id)return '';const u=new URL(value);return u.hostname==='app.notion.com'?'https://www.notion.so/'+id+u.search+u.hash:u.href;}
// Android PWA links need an explicit app intent; retain the exact HTTPS page as fallback.
function notionOpenURL(value,android=false){const web=notionURL(value);if(!web)return '';if(!android)return web;return 'intent://www.notion.so/'+notionPageId(web)+'#Intent;scheme=https;package=notion.id;S.browser_fallback_url='+encodeURIComponent(web)+';end';}
function saveCollection(life,input){
 const k=ensure(life),old=input.id?k.collections.find(c=>c.id===input.id):null;
 if(input.id&&!old)throw Error('Verzameling ontbreekt');
 const name=String(input.name||'').trim(),parentId=input.parentId||null;
 const externalUrl=String(input.externalUrl||'').trim();
 if(externalUrl){let parsed;try{parsed=new URL(externalUrl);}catch{throw Error('Gebruik een volledige https://-URL');}if(parsed.protocol!=='https:'||!parsed.hostname||parsed.username||parsed.password)throw Error('Gebruik een veilige https://-URL');}
 const pageId=notionPageId(externalUrl);
 const duplicate=pageId&&k.collections.find(c=>c.id!==input.id&&notionPageId(c.externalUrl)===pageId);
 if(duplicate)throw Error(duplicate.archived?'Deze Notion-pagina is al gekoppeld aan een gearchiveerde kaart. Herstel die kaart via Mappen.':'Deze Notion-pagina is al gekoppeld aan '+duplicate.name);
 if(input.subtitle!==undefined&&(typeof input.subtitle!=='string'||input.subtitle.length>100))throw Error('Gebruik een omschrijving van maximaal 100 tekens');

 if(!name||name.length>80)throw Error('Geef een naam van maximaal 80 tekens');
 if(!iconIds.has(input.icon)||!['list','gallery','table'].includes(input.view))throw Error('Ongeldig pictogram of weergave');
 const parent=parentId?k.collections.find(c=>c.id===parentId&&!c.archived):null;
 if(parentId&&(!parent||parentId===input.id||old&&descendants(life,old.id).has(parentId)))throw Error('Kies een geldige bovenliggende map');
 const preview=clone(life);const pc=old?preview.knowledge.collections.find(c=>c.id===old.id):{id:'new-map-validation',name,icon:input.icon,view:input.view};if(!old)preview.knowledge.collections.push(pc);pc.parentId=parentId;validateHierarchy(preview);
 if(k.collections.some(c=>c.id!==input.id&&(c.parentId||null)===parentId&&nameKey(c.name)===nameKey(name)))throw Error('Naam bestaat al onder deze verzameling');
 const c=old||defaultCollection([uid(),name,input.icon,input.view]);
 // Bind legacy name-only notes before a rename; links and note IDs remain intact.
 const previousParent=old?.parentId||null;
 const notes=old?life.notes.filter(n=>collectionOf(life,n)===old.id):[];
 Object.assign(c,{name,icon:input.icon,view:input.view,parentId,externalUrl,updatedAt:timestamp(),revision:(old?.revision||0)+1});
 if(input.subtitle!==undefined)c.subtitle=input.subtitle.trim();
 if(Object.prototype.hasOwnProperty.call(input,'coverId'))c.coverId=input.coverId||'';
 if(Object.prototype.hasOwnProperty.call(input,'coverFocus'))c.coverFocus=input.coverFocus;
 if(Object.prototype.hasOwnProperty.call(input,'coverFile'))c.coverFile=input.coverFile||null;
 if(!old||parentId!==previousParent||c.order===undefined)c.order=Math.max(-1,...k.collections.filter(x=>x.id!==c.id&&(x.parentId||null)===parentId).map(x=>x.order||0))+1;
 if(!old)k.collections.push(c);
 for(const n of notes){n.collectionId=c.id;n.category=name;}
 k.updatedAt=c.updatedAt;validateHierarchy(life);return c;
}
function reorderCollections(life,parentId,orderedIds,{includeLegacyRoots=false}={}){
 const k=ensure(life),scope=parentId||null;
 const siblings=k.collections.filter(c=>!c.archived&&(scope===null?(c.parentId===null||includeLegacyRoots&&c.parentId===undefined):c.parentId===scope));
 if(!Array.isArray(orderedIds)||orderedIds.length!==siblings.length||new Set(orderedIds).size!==orderedIds.length||orderedIds.some(id=>!siblings.some(c=>c.id===id)))throw Error('Ongeldige sorteervolgorde');
 orderedIds.forEach((id,order)=>{const c=siblings.find(c=>c.id===id);c.order=order;c.revision=(c.revision||0)+1;c.updatedAt=timestamp()});k.updatedAt=timestamp();
}
function setCollectionArchived(life,id,archived){
 const k=ensure(life),c=k.collections.find(c=>c.id===id);if(!c)throw Error('Verzameling ontbreekt');
 if(!archived&&c.parentId&&k.collections.find(p=>p.id===c.parentId)?.archived)throw Error('Herstel eerst de hoofdverzameling');
 c.archived=Boolean(archived);c.revision=(c.revision||0)+1;c.updatedAt=timestamp();k.updatedAt=c.updatedAt;
}
function journalDate(date=new Date()){
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date),get=k=>p.find(x=>x.type===k).value;
 return get('year')+'-'+get('month')+'-'+get('day');
}
function validDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
function journalCheckinValid(c){
 if(c===undefined)return true;
 if(!c||typeof c!=="object"||Array.isArray(c))throw Error("Ongeldige dagelijkse check-in");
 for(const key of ["energy","stress"]){
  const v=c[key];if(v!==undefined&&v!==null&&(!Number.isInteger(v)||v<1||v>5))throw Error("Kies "+key+" op een schaal van 1 tot 5");
 }
 const pattern=/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/;
 function checkDateTime(v){if(v===undefined||v===null||v==="")return; if(typeof v!=="string"||!pattern.test(v))throw Error("Ongeldige slaapdatum");
  const d=new Date(v),parts=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  if(!Number.isFinite(d.getTime())||parts!==v)throw Error("Ongeldige slaapdatum");
 }
 for(const key of ["sleepStart","sleepEnd"])checkDateTime(c[key]);
 for(const key of ["latency","awake","nap"]){
  const v=c[key];if(v!==undefined&&v!==null&&(!Number.isInteger(v)||v<0||v>1440))throw Error("Ongeldige slaapminuten");
 }
 if(c.sleepStart&&c.sleepEnd){
  const span=(new Date(c.sleepEnd).getTime()-new Date(c.sleepStart).getTime())/60000;
  if(span<=0||span>36*60)throw Error("De slaap moet na de begintijd eindigen (maximaal 36 uur)");
  if((c.latency||0)+(c.awake||0)>span)throw Error("Wakker gelegen minuten zijn meer dan je bedtijd");
 }
 return true;
}
// Optional self-care and external health summaries belong to the existing dated journal.
const selfCareKeys=["face","beard","appearance"];
function journalSelfCareValid(c){
 if(c===undefined)return true;
 if(!c||typeof c!=="object"||Array.isArray(c)||c.version!==1||typeof c.completed!=="boolean"||typeof c.note!=="string"||c.note.length>500||!c.checks||typeof c.checks!=="object"||Array.isArray(c.checks))throw Error("Ongeldige zelfzorg-check-in");
 if(Object.keys(c.checks).some(k=>!selfCareKeys.includes(k)||typeof c.checks[k]!=="boolean"))throw Error("Ongeldige zelfzorgpunten");
 if(c.completedAt!==undefined&&(typeof c.completedAt!=="string"||!Number.isFinite(Date.parse(c.completedAt))||new Date(c.completedAt).toISOString()!==c.completedAt))throw Error("Ongeldige zelfzorgdatum");
 if(c.completed&&!c.completedAt)throw Error("Afgeronde zelfzorg mist een tijdstip");
 if(!c.completed&&c.completedAt!==undefined)throw Error("Niet-afgeronde zelfzorg heeft een afrondtijd");
 return true;
}
// Handmatig ingevoerde waarden staan los van toekomstige gezondheidsimports.
// De slaapduur hoort bij de dagboekdatum waarop de gebruiker wakker werd.
function journalManualHealthValid(h){
 if(h===undefined)return true;
 if(!h||typeof h!=="object"||Array.isArray(h)||h.version!==1)throw Error("Ongeldige handmatige gezondheidsgegevens");
 const limits={sleepMinutes:[0,2160],steps:[0,200000],sleepScore:[0,100],restingHeartRateBpm:[20,250],exerciseMinutes:[0,1440]};
 if(Object.keys(h).some(k=>k!=="version"&&!Object.hasOwn(limits,k)))throw Error("Onbekend handmatig gezondheidsveld");
 if(!Object.keys(limits).some(k=>h[k]!==undefined))throw Error("Lege handmatige gezondheidsgegevens");
 for(const [key,[min,max]] of Object.entries(limits)){
  if(h[key]!==undefined&&(!Number.isInteger(h[key])||h[key]<min||h[key]>max))throw Error("Ongeldige gezondheidswaarde: "+key);
 }
 return true;
}
// Future import data is read-only and never overwrites a manually entered check-in.
function journalHealthValid(h,date){
 if(h===undefined)return true;
 if(!h||typeof h!=="object"||Array.isArray(h)||h.version!==1||!["samsung-health","health-connect","sleep-api"].includes(h.source)||!validDate(h.measuredDate)||h.measuredDate!==date||typeof h.importedAt!=="string"||!Number.isFinite(Date.parse(h.importedAt))||new Date(h.importedAt).toISOString()!==h.importedAt)throw Error("Ongeldige gezondheidsimport");
 const limits={steps:[0,200000],sleepMinutes:[0,2160],restingHeartRateBpm:[20,250],exerciseMinutes:[0,1440],deepSleepMinutes:[0,2160],remSleepMinutes:[0,2160],weightGrams:[1000,500000]};
 if(Object.keys(h).some(k=>!["version","source","measuredDate","importedAt","sleepSource","sleepStartMs","sleepEndMs",...Object.keys(limits)].includes(k)))throw Error("Onbekend gezondheidsveld");
 if(!Object.keys(limits).some(k=>h[k]!==undefined))throw Error("Lege gezondheidsimport");
 if(h.sleepSource!==undefined&&(!["health-connect","sleep-api"].includes(h.sleepSource)||h.sleepMinutes===undefined))throw Error("Ongeldige slaapbron");
 if(h.sleepStartMs!==undefined||h.sleepEndMs!==undefined){if(!Number.isSafeInteger(h.sleepStartMs)||!Number.isSafeInteger(h.sleepEndMs)||h.sleepStartMs<=0||h.sleepEndMs<=h.sleepStartMs||h.sleepEndMs-h.sleepStartMs>36*3600000||h.sleepMinutes===undefined||journalDate(new Date(h.sleepEndMs))!==date)throw Error("Ongeldige slaaptijden");}
 for(const [k,[min,max]] of Object.entries(limits))if(h[k]!==undefined&&(!Number.isInteger(h[k])||h[k]<min||h[k]>max))throw Error("Ongeldige gezondheidswaarde: "+k);
 return true;
}
function qualityCheckinValid(q){
 if(q===undefined)return true;
 if(!q||q.version!==1||Array.isArray(q))throw Error('Ongeldige welzijnsregistratie');
 const scores=['energy','sleepQuality','vitality','pain','mood','stress','curiosity','calm'];
 for(const [k,v] of Object.entries(q)){if(k==='version')continue;if(scores.includes(k)){if(!Number.isInteger(v)||v<0||v>10)throw Error('Ongeldige welzijnsscore');}else if(['medication','note'].includes(k)){if(typeof v!=='string'||v.length>2000)throw Error('Ongeldige welzijnsnotitie');}else if(k==='care'){if(!['yes','partial','no'].includes(v))throw Error('Ongeldige zelfzorgbeoordeling');}else throw Error('Onbekend welzijnsveld');}return true;
}
const ritualMetrics=Object.freeze({
 energy:{label:'Energie',question:'Hoeveel energie heb je op dit moment?',anchors:['Uitgeput','Weinig energie','Voldoende energie','Energiek','Vol energie']},
 mood:{label:'Stemming',question:'Hoe voelt je stemming op dit moment?',anchors:['Zeer somber','Somber','Neutraal','Positief','Zeer positief']},
 vitality:{label:'Levenslust',question:'Hoeveel zin ervaar je om te leven en dingen te beleven?',anchors:['Nauwelijks zin','Weinig zin','Enige zin','Veel zin','Heel veel zin']},
 stress:{label:'Stress',question:'Hoeveel spanning ervaar je op dit moment?',max:10,ends:['Geen spanning','Uiterste spanning']},
 curiosity:{label:'Nieuwsgierigheid',question:'Hoe open voel je je voor ontdekken en leren?',anchors:['Gesloten','Weinig ruimte','Enige interesse','Nieuwsgierig','Vol nieuwsgierigheid']},
 calm:{label:'Mentale rust',question:'Hoe rustig voelt het in je hoofd?',anchors:['Zeer onrustig','Onrustig','Neutraal','Rustig','Zeer rustig']},
 sleepQuality:{label:'Slaapkwaliteit',question:'Hoe was je slaap bij het laatste ontwaken?',anchors:['Niet herstellend','Weinig herstellend','Redelijk herstellend','Goed herstellend','Zeer herstellend']},
 pain:{label:'Lichamelijke pijn',question:'Hoeveel lichamelijke pijn ervaar je nu?',max:10,ends:['Geen pijn','Ergst denkbare pijn']},
 sleepMinutes:{label:'Slaapduur',question:'Hoe lang heb je geslapen?',max:2160},
 medication:{label:'Medicatie',question:'Wat wil je vastleggen over medicatie?',text:true},
 care:{label:'Aandacht voor mezelf',question:'Had je aandacht voor jezelf?',options:{no:'Nee',partial:'Gedeeltelijk',yes:'Ja'}},
 note:{label:'Vrije notitie',question:'Wat wil je nog kwijt?',text:true},
});
function ritualScale(key){
 const m=ritualMetrics[key];
 return m.anchors?'ritual-ordinal-5':m.max===10?'intensity-10':key==='sleepMinutes'?'minutes':m.text?'text':'care-3';
}
function validateRitualEntry(key,row){
 if(!Object.hasOwn(ritualMetrics,key)||!row||Array.isArray(row)||row.scale!==ritualScale(key)||Object.keys(row).some(k=>!['scale','value','note','clear'].includes(k)))throw Error('Ongeldige check-inmeting');
 const m=ritualMetrics[key],v=row.value;
 if(row.note!==undefined&&(typeof row.note!=='string'||row.note.length>2000)||row.clear!==undefined&&typeof row.clear!=='boolean'||row.clear&&v!==undefined)throw Error('Ongeldige check-intoelichting');
 if(v!==undefined){
  const valid=m.text?typeof v==='string'&&v.length<=2000:m.options?Object.hasOwn(m.options,v):Number.isInteger(v)&&v>=(m.anchors?1:0)&&v<=(m.anchors?5:m.max);
  if(!valid)throw Error('Ongeldige waarde voor '+m.label);
 }
 return row;
}
function validateRitualRows(rows){
 if(!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Ongeldige check-in');
 for(const [key,row] of Object.entries(rows))validateRitualEntry(key,row);
}
function ritualMetric(journal,key){
 const row=journal?.ritual?.metrics?.[key];
 if(key==='sleepMinutes'){
  const manual=journal?.manualHealth?.sleepMinutes,imported=journal?.health?.sleepMinutes;
  return {...row,scale:'minutes',value:manual??imported,source:manual!==undefined?'manual':imported!==undefined?'import':undefined};
 }
 if(row?.value!==undefined||row?.clear)return row;
 const old=journal?.quality?.[key];
 if(old!==undefined)return {...row,value:old,scale:typeof old==='number'?'legacy-10':ritualScale(key)};
 const legacy=['energy','stress'].includes(key)?journal?.checkin?.[key]:undefined;
 if(legacy!==undefined&&legacy!==null)return {...row,value:legacy,scale:'legacy-5'};
 return row||{scale:ritualScale(key)};
}
function ritualComparable(journal,key){
 const {value,scale}=ritualMetric(journal,key);
 return ['legacy-10','intensity-10'].includes(scale)?value:undefined;
}
function ritualDescription(journal,key){
 const row=ritualMetric(journal,key),m=ritualMetrics[key],v=row.value;
 if(v===undefined)return '—';
 if(row.scale==='ritual-ordinal-5')return m.anchors[v-1];
 if(row.scale==='minutes')return Math.floor(v/60)+' u '+v%60+' min';
 if(row.scale==='care-3')return m.options[v];
 if(row.scale==='legacy-5')return v+'/5 · historisch';
 if(row.scale==='legacy-10'||row.scale==='intensity-10')return v+'/10';
 return v;
}
function ritualBase(life,date,key){
 const j=findJournal(life,date)?.journal;
 return JSON.stringify([ritualMetric(j,key),key==='sleepMinutes'?j?.manualHealth?.sleepMinutes??null:null]);
}
function stageRitual(life,date,key,row,base){
 if(!validDate(date))throw Error('Ongeldige check-indatum');
 validateRitualEntry(key,row);
 const knowledge=ensure(life);knowledge.ritualDrafts||={};
 const draft=knowledge.ritualDrafts[date]||={version:1,metrics:{},base:{}};
 if(!Object.hasOwn(draft.base,key))draft.base[key]=base??ritualBase(life,date,key);
 draft.metrics[key]=clone(row);
 return draft;
}
function commitRitual(life,date,only){
 const drafts=ensure(life).ritualDrafts,draft=drafts?.[date];
 if(!draft)return null;
 const keys=Object.keys(draft.metrics).filter(key=>!only||only.includes(key));
 if(!keys.length)return null;
 for(const key of keys)if(draft.base[key]!==ritualBase(life,date,key))throw Error(ritualMetrics[key].label+' is gewijzigd. Controleer het concept voordat je opnieuw opslaat.');
 let n=findJournal(life,date);
 const journal=clone(n?.journal||{version:1,date,mood:''});
 const ritual=journal.ritual||{version:1,metrics:{},history:[]};
 const prior={};
 for(const key of keys){
  const row=clone(draft.metrics[key]),before=ritualMetric(journal,key);
  if(before.value!==undefined||before.note)prior[key]=before;
  if(key==='sleepMinutes'){
   const manual={...journal.manualHealth,version:1};
   if(row.clear)delete manual.sleepMinutes;
   else if(row.value!==undefined)manual.sleepMinutes=row.value;
   if(Object.keys(manual).length===1)delete journal.manualHealth;
   else journal.manualHealth=manual;
   delete row.value;
  }
  ritual.metrics[key]=row;
 }
 if(Object.keys(prior).length)ritual.history=[...ritual.history.slice(-39),{savedAt:timestamp(),metrics:prior}];
 journal.ritual=ritual;
 if(n)n=updateNote(life,n.id,{journal});
 else if(journalHasContent('',journal)){
  migrateHierarchy(life);
  const col=life.knowledge.collections.find(c=>c.special==='journal'&&!c.archived);
  if(!col)throw Error('Dagboekverzameling ontbreekt');
  n=makeNote({title:date,body:'',collectionId:col.id},life);n.journal=journal;validateNote(life,n);life.notes.unshift(n);
 }
 for(const key of keys){delete draft.metrics[key];delete draft.base[key];}
 if(!Object.keys(draft.metrics).length)delete drafts[date];
 return n;
}
function validateRitual(journal){
 const r=journal.ritual;
 if(r===undefined)return;
 if(!r||r.version!==1||!Array.isArray(r.history)||r.history.length>40)throw Error('Ongeldige check-ingeschiedenis');
 validateRitualRows(r.metrics);
 for(const entry of r.history){
  if(!entry||!Number.isFinite(Date.parse(entry.savedAt))||!entry.metrics||typeof entry.metrics!=='object'||Array.isArray(entry.metrics))throw Error('Ongeldige historische check-in');
  for(const [key,row] of Object.entries(entry.metrics)){
   if(row.scale==='legacy-5'||row.scale==='legacy-10'){
    const max=row.scale==='legacy-5'?5:10;
    if(!Object.hasOwn(ritualMetrics,key)||!Number.isInteger(row.value)||row.value<(max===5?1:0)||row.value>max)throw Error('Ongeldige historische score');
   }else{const {source,...value}=row;validateRitualEntry(key,value);}
  }
 }
}
function journalHasContent(body,j){
 const c=j?.checkin||{},s=j?.selfCare,h=j?.health,m=j?.manualHealth;
 return Boolean(Object.values(j?.ritual?.metrics||{}).some(r=>r.value!==undefined||r.note)|| (j?.quality&&Object.keys(j.quality).length>1)||String(body||"").trim()||j?.mood||j?.audioOnly||c.energy||c.stress||c.sleepStart||c.sleepEnd||c.nap||c.latency||c.awake||
  (s&&(s.completed||s.note?.trim()||Object.values(s.checks||{}).some(Boolean)))||
  (h&&["steps","sleepMinutes","restingHeartRateBpm","exerciseMinutes","deepSleepMinutes","remSleepMinutes","weightGrams"].some(k=>h[k]!==undefined))||
  (m&&["steps","sleepMinutes","sleepScore","restingHeartRateBpm","exerciseMinutes"].some(k=>m[k]!==undefined)));
}
function validateJournal(life,n,checkDuplicates=true){
 const j=n.journal;
 if(!j||j.version!==1||!validDate(j.date)||(j.mood!==undefined&&typeof j.mood!=="string")||!["","Goed","Prima","Neutraal","Minder","Moeilijk"].includes(j.mood||""))throw Error("Ongeldige dagboekmetadata");
 if(j.audioOnly!==undefined&&typeof j.audioOnly!=="boolean")throw Error("Ongeldige opnamegegevens");
 qualityCheckinValid(j.quality);
 validateRitual(j);
 journalCheckinValid(j.checkin);
 journalSelfCareValid(j.selfCare);
 journalHealthValid(j.health,j.date);
 journalManualHealthValid(j.manualHealth);
 // Archived days retain their reservation; deleted days are recoverable separately.
 if(checkDuplicates&&!n.deletedAt&&life.notes.some(x=>x.id!==n.id&&!x.deletedAt&&x.journal?.date===j.date))throw Error("Voor deze datum bestaat al een dagboeknotitie");
}
function findJournal(life,date){return life.notes.find(n=>!n.deletedAt&&n.journal?.version===1&&n.journal.date===date)||null;}
function saveJournal(life,{id,date,title='',body='',mood='',tags=[],collectionId,checkin,audioOnly,selfCare,health,manualHealth}){
 if(!validDate(date))throw Error('Kies een geldige datum');
 const existing=findJournal(life,date);
 if(existing&&existing.id!==id)throw Error('Open de bestaande dagboeknotitie voor deze datum');
 const previous=id?life.notes.find(n=>n.id===id)?.journal:null;
 const quality=previous?.quality;
 if(selfCare===undefined)selfCare=previous?.selfCare;
 if(health===undefined)health=previous?.health;
 if(manualHealth===undefined)manualHealth=previous?.manualHealth;
 if(!journalHasContent(body,{mood,checkin,audioOnly,selfCare,health,manualHealth,quality}))throw Error('Schrijf iets of vul je dagelijkse check-in in');
 if(String(body).length>20000||String(title).length>180)throw Error('Dagboektekst is te lang');
 const journal={version:1,date,mood};if(previous?.ritual)journal.ritual=clone(previous.ritual);if(quality!==undefined)journal.quality=clone(quality);if(checkin!==undefined)journal.checkin=clone(checkin);if(audioOnly!==undefined)journal.audioOnly=Boolean(audioOnly);if(selfCare!==undefined)journal.selfCare=clone(selfCare);if(health!==undefined)journal.health=clone(health);if(manualHealth!==undefined&&manualHealth!==null)journal.manualHealth=clone(manualHealth);
 if(id){const old=life.notes.find(n=>n.id===id);if(old?.journal){if(checkin===undefined&&old.journal.checkin!==undefined)journal.checkin=clone(old.journal.checkin);if(audioOnly===undefined&&old.journal.audioOnly!==undefined)journal.audioOnly=old.journal.audioOnly;}}
 if(id){const old=life.notes.find(n=>n.id===id);if(!old?.journal)throw Error('Geen bestaande dagboeknotitie');return updateNote(life,id,{title:title.trim()||date,body,tags,journal});}
 const n=makeNote({title:title.trim()||date,body,collectionId},life);n.journal=journal;n.tags=clone(tags);validateNote(life,n);life.notes.push(n);return n;
}

return {ritualMetrics,ritualScale,ritualMetric,ritualComparable,ritualDescription,ritualBase,stageRitual,commitRitual,mapPortalCard,portalCollection,notionURL,notionOpenURL,notionPageId,memberships,descendants,activeCollection,validateDocument,upgradeDocument,documentBlockTypes,documentMarks,attachmentBlockTypes,isDocumentURL,documentText,collectionCounts,collectionPath,centralSearch,migrateHierarchy,saveCollection,reorderCollections,setCollectionArchived,journalDate,saveJournal,findJournal,journalCheckinValid,journalSelfCareValid,journalHealthValid,journalManualHealthValid,journalHasContent,iconIds,clone,uid,timestamp,builtins,ensure,validKind,typeOf,collectionOf,collectionName,checklistItems,reconcileItems,makeNote,updateNote,restoreRevision,toggleItem,addCollection,renameCollection,validate,validateNote,search};
});
