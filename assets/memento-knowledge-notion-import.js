/* Local Notion exports. The existing Knowledge file store and Life guard own writes. */
(function(root,factory){
 const api=typeof module==='object'&&module.exports?factory(require('./memento-knowledge-core.js'),require('./memento-knowledge-workspace.js'),require('./memento-backup.js')):factory(root.MementoKnowledgeCore,root.MementoKnowledgeWorkspace,root.MementoCompleteBackup);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.MementoKnowledgeNotionImport=api;
})(globalThis,(C,W,ZIP)=>{
 'use strict';
 const utf8=new TextDecoder('utf-8',{fatal:true}),encode=new TextEncoder();
 const itemLimit=500,textLimit=20_000,entryLimit=1000,attachmentLimit=25*1024*1024;
 const hashPattern=/^[a-f0-9]{64}$/;
 const sourceIdPattern=/^[a-f0-9]{32}$/;
 const pathOK=path=>typeof path==='string'&&path.length>0&&path.length<=512&&!/[\\:\u0000-\u001f\u007f]/.test(path)&&!path.split('/').some(s=>!s||s==='.'||s==='..');
 const str=(bytes)=>utf8.decode(bytes).replace(/^\uFEFF/,'');
 const basename=path=>path.split('/').at(-1);
 function pathName(path){
  const normalized=path.normalize('NFC');
  if(!pathOK(normalized))throw Error('Onveilige of te lange bestandsnaam in ZIP.');
  return normalized;
 }
 async function deflate(bytes,expected){
  if(!globalThis.DecompressionStream)throw Error('Deze WebView ondersteunt gecomprimeerde Notion-ZIP’s nog niet.');
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const output=new Uint8Array(expected);let pos=0;
  try{
   while(true){
    const {value,done}=await reader.read();if(done)break;
    if(pos+value.length>expected)throw Error('Uitgepakte grootte overschrijdt de ZIP-index.');
    output.set(value,pos);pos+=value.length;
   }
  }finally{await reader.cancel();reader.releaseLock();}
  if(pos!==expected)throw Error('ZIP-bestand is onvolledig.');
  return output;
 }
 async function extract(file){
  if(file.size<22||file.size>ZIP.LIMIT)throw Error('Ongeldige ZIP of groter dan 180 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
  let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}
  if(end<0||u16(end+4)!==0||u16(end+6)!==0||u16(end+8)!==u16(end+10))throw Error('Ongeldige of gesplitste ZIP.');
  const total=u16(end+10),start=u32(end+16),size=u32(end+12);
  if(total>entryLimit||start+size!==end)throw Error('Ongeldige ZIP-index.');
  let p=start,sum=0;
  const entries=[],names=new Set(),ranges=[];
  for(let i=0;i<total;i++){
   if(p+46>end||u32(p)!==0x02014b50)throw Error('Beschadigde ZIP-index.');
   const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),length=u32(p+20),plain=u32(p+24),nameLength=u16(p+28),extra=u16(p+30),comment=u16(p+32),loc=u32(p+42),kind=(u32(p+38)>>>16)&0xf000;
   if((flags&~0x080e)!==0||![0,8].includes(method)||p+46+nameLength+extra+comment>end||u16(p+34)!==0||![0,0x4000,0x8000].includes(kind))throw Error('Niet-ondersteund of onveilig ZIP-item.');
   const rawName=bytes.subarray(p+46,p+46+nameLength),name=str(rawName),directory=name.endsWith('/'),path=pathName(directory?name.slice(0,-1):name),key=path.toLowerCase();
   if(names.has(key)||directory&&plain!==0||!directory&&kind===0x4000)throw Error('Dubbel of ongeldig ZIP-pad.');names.add(key);
   if(loc+30>start||u32(loc)!==0x04034b50||u16(loc+6)!==flags||u16(loc+8)!==method||u16(loc+26)!==nameLength)throw Error('Ongeldige ZIP-bestandskop.');
   if(!(flags&8)&&(u32(loc+14)!==crc||u32(loc+18)!==length||u32(loc+22)!==plain))throw Error('ZIP-bestandskop wijkt af van index.');
   const from=loc+30+nameLength+u16(loc+28),to=from+length;
   if(to>start||!rawName.every((value,index)=>bytes[loc+30+index]===value)||method===0&&length!==plain)throw Error('Onvolledig of afwijkend ZIP-bestand.');
   if(plain>attachmentLimit||(sum+=plain)>ZIP.LIMIT)throw Error('Uitgepakte ZIP overschrijdt de limiet.');
   ranges.push([loc,to]);if(!directory)entries.push({path,crc,plain,method,from,to});
   p+=46+nameLength+extra+comment;
  }
  ranges.sort((a,b)=>a[0]-b[0]);
  if(p!==end||ranges.some((r,i)=>i>0&&r[0]<ranges[i-1][1]))throw Error('ZIP-index bevat overlappende of onverwachte bytes.');
  const out=new Map();
  for(const entry of entries){
   const chunk=bytes.subarray(entry.from,entry.to),data=entry.method===8?await deflate(chunk,entry.plain):chunk;
   if(ZIP.crc32(data)!==entry.crc)throw Error('Onjuist controlegetal: '+entry.path);
   out.set(entry.path,data);
  }
  return out;
 }
 function csv(text){
  if(text.includes('\0'))throw Error('CSV bevat ongeldige tekst.');
  const rows=[];let row=[],cell='',quoted=false,closed=false;
  function push(){if(cell.length>textLimit||row.length>=100)throw Error('CSV-cel of kolomtelling overschrijdt de limiet.');row.push(cell);cell='';closed=false;}
  function end(){push();rows.push(row);row=[];if(rows.length>itemLimit+1)throw Error('CSV heeft meer dan 500 rijen.');}
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"'){quoted=false;closed=true;}else cell+=c;continue;}
   if(c===','){push();continue;}
   if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;end();continue;}
   if(closed||c==='"'&&cell!=='')throw Error('Ongeldige CSV-aanhalingstekens.');
   if(c==='"')quoted=true;else cell+=c;
  }
  if(quoted)throw Error('CSV bevat een onafgesloten tekstveld.');
  if(row.length||cell||closed)end();
  const header=rows.shift();
  if(!header?.length||header.some(h=>!h.trim())||new Set(header).size!==header.length||rows.some(r=>r.length!==header.length))throw Error('CSV-kolommen ontbreken of komen niet overeen.');
  return {header,rows};
 }
 function relativePath(origin,target){
  try{
   const raw=decodeURIComponent(target.split(/[?#]/,1)[0]);
   if(!pathOK(raw))return '';
   const prefix=origin.split('/').slice(0,-1).join('/');
   return pathName(prefix?prefix+'/'+raw:raw);
  }catch{return '';}
 }
 function markdown(path,text){
  const title=(/^#\s+([^\n]+)/.exec(text)?.[1]||basename(path).replace(/(?: [\da-f]{32})?\.md$/i,'')).trim();
  const attachments=[],warnings=[];
  const references=/(?:(!?)\[[^\]\n]*\]\()([^\n)]+)\)/g;
  for(const ref of text.matchAll(references)){
   const target=ref[2].trim().replace(/^<|>$/g,'');
   if(/^(?:https?:|mailto:|#)/i.test(target)){if(ref[1])warnings.push('Externe afbeelding blijft een tekstverwijzing.');continue;}
   if(/\.(?:png|jpe?g|webp|pdf|webm|m4a|mp4)(?:[#?]|$)/i.test(target)){
    const local=relativePath(path,target);if(local)attachments.push(local);else warnings.push('Ongeldig pad naar bijlage: '+target.slice(0,150));
   }else warnings.push('Niet omgezette verwijzing: '+target.slice(0,150));
  }
  if(/<\/?(?:script|iframe|object|embed|img|svg)\b/i.test(text))warnings.push('HTML blijft gewone tekst.');
  if(text.includes('\0'))throw Error('Markdown bevat ongeldige tekst.');
  return {title,body:text,attachments:[...new Set(attachments)],warnings};
 }
 const originalId=path=>basename(path).match(/(?:^|\s)([a-f0-9]{32})(?:\.md|\.csv)$/i)?.[1]?.toLowerCase()||'';
 async function fileMeta(path,bytes,store){
  const name=basename(path),audio=/\.webm$/i.test(name)?'audio/webm':/\.(m4a|mp4)$/i.test(name)?'audio/mp4':'';
  const input=new Blob([bytes],{type:audio});
  const type=await store.inspect(input),blob=new Blob([bytes],{type});
  return {name,blob,type,size:blob.size,hash:await store.sha256(blob)};
 }
 function classify(life,item){
  const matches=life.notes.filter(n=>n.notionImport?.identity===item.identity&&!n.deletedAt);
  if(matches.some(n=>n.notionImport.hash===item.hash))return {type:'duplicate'};
  if(matches.length===1&&(!item.csvRow||item.notionId)){
   const n=matches[0],revision=n.revision||1,batch=importTrail(life)?.batches.find(b=>b.id===n.notionImport.batchId),record=batch?.records.find(r=>r.id===n.id);
   // Without a matching last-import revision, local content cannot be proven unchanged.
   const updateAllowed=Boolean(record&&record.revision===revision&&!n.archived&&!n.journal&&!n.recipe);
   return {type:'conflict',id:n.id,revision,updateAllowed};
  }
  if(matches.length>=1)return {type:'ambiguous'};
  return {type:'new'};
 }
 async function prepare(file,life,store){
  const name=pathName(file.name||'Notion.zip');
  if(!file.size||file.size>ZIP.LIMIT)throw Error('Kies een export van maximaal 180 MB.');
  const entries=/\.zip$/i.test(name)?await extract(file):new Map([[name,new Uint8Array(await file.arrayBuffer())]]);
  const items=[],files=new Map(),ignored=[];
  for(const [path,bytes] of entries){
   if(!/\.(md|csv)$/i.test(path))continue;
   if(bytes.byteLength>8*1024*1024){ignored.push(path+' · tekstbestand te groot');continue;}
   const content=str(bytes),notionId=originalId(path),base=notionId?'notion:'+notionId:'path:'+path;
   if(/\.md$/i.test(path)){
    const item=markdown(path,content);items.push({...item,path,notionId,identity:base,hash:await store.sha256(new Blob([bytes]))});
   }else{
    try{
     const {header,rows}=csv(content),keys=new Set();
     for(const [index,values] of rows.entries()){
      if(values.every(v=>!v))continue;
      const pageColumn=header.findIndex(h=>/^(notion[- ]?id|page[- ]?id)$/i.test(h));
      const pageId=pageColumn<0?'':values[pageColumn].trim().replace(/-/g,'').toLowerCase();
      const proven=sourceIdPattern.test(pageId)?pageId:'';
      const identity=proven?'notion:'+proven:base+'#'+(index+2);
      if(keys.has(identity))throw Error('CSV bevat dubbele bron-ID’s.');keys.add(identity);
      const specialColumn=header.some((column,i)=>values[i].trim()&&/\b(relaties?|relations?|rollups?|formules?|formulas?|attachments?|bijlagen?|files|bestanden)\b/i.test(column));
      const unsafe=specialColumn||values.some(v=>/^\s*[=+@]/.test(v)||/^\s*-(?!\d)/.test(v)||/\(https?:\/\/[^\s]+notion|\.(pdf|png|jpg|webp)\b/i.test(v));
      const titleIndex=Math.max(0,header.findIndex(h=>/^(name|naam|title|titel)$/i.test(h)));
      const body=header.map((h,i)=>h+': '+values[i]).join('\n');
      items.push({path,notionId:proven,csvRow:true,identity,title:values[titleIndex].trim()||basename(path),body,attachments:[],warnings:unsafe?['Mogelijke formule, relatie of bijlage blijft ongewijzigde tekst.']:[],hash:await store.sha256(new Blob([encode.encode(JSON.stringify([header,values]))]))});
     }
    }catch(error){ignored.push(path+' · '+error.message);for(let i=items.length-1;i>=0;i--)if(items[i].path===path)items.splice(i,1);}
   }
   if(items.length>itemLimit)throw Error('Deze export bevat meer dan 500 notities.');
  }
  const identities=new Set();
  for(const item of items){
   if(!item.title||item.title.length>180||item.body.length>textLimit){item.blocked='Titel of inhoud overschrijdt de notitielimiet.';}
   if(identities.has(item.identity))item.blocked='Dubbele bron-ID in dezelfde export.';else identities.add(item.identity);
   if(item.attachments.length>50)item.blocked='Meer dan 50 bijlagen bij één notitie.';
   for(const path of item.attachments){
    if(!entries.has(path)){item.warnings.push('Bijlage ontbreekt: '+path);continue;}
    if(!files.has(path)){
     try{if(basename(path).length>200)throw Error('Bestandsnaam te lang');files.set(path,await fileMeta(path,entries.get(path),store));}
     catch(error){item.warnings.push(path+' · '+error.message);}
    }
   }
   item.match=classify(life,item);
  }
  const recognized=new Set([...items.map(item=>item.path),...files.keys()]);
  for(const path of entries.keys())if(!recognized.has(path)&&!ignored.some(x=>x.startsWith(path+' ·')))ignored.push(path+' · geen ondersteunde notitie of bijlage');
  if(!items.length&&!ignored.length)throw Error('Geen Markdown- of CSV-bestanden gevonden.');
  return {id:C.uid(),name,items,files,ignored};
 }
 function importTrail(life){return W.workspace(life).notionImports;}
 const protectedFiles=(life)=>W.fileReferences(life);
 async function recover(bridge,store,guard,heldToken){
  const pending=importTrail(bridge.read())?.pending;
  if(!pending)return;
  const token=heldToken||guard.beginOperation();
  try{
   const referenced=protectedFiles(bridge.read());
   for(const id of pending.files){
    if(referenced.has(id))continue;
    const record=await store.get(id);
    if(record?.importTransaction===pending.id)await store.remove(id,token);
   }
   if(!bridge.write(life=>{const data=importTrail(life);if(data.pending?.id!==pending.id)throw Error('Importjournaal gewijzigd');delete data.pending;},token))throw Error('Importherstel is nog niet opgeslagen.');
  }finally{if(!heldToken)guard.endOperation(token);}
 }
 async function commit(plan,selection,destination,{bridge,store,guard,backup}){
  const token=guard.beginOperation();
  try{
   await recover(bridge,store,guard,token);
   const before=bridge.read(),previous=importTrail(before)?.batches.find(b=>b.id===plan.id);
   if(previous)return previous;
   if(!C.activeCollection(before,destination))throw Error('Bestemmingsmap is niet beschikbaar.');
   const selected=[];
   for(const [index,item] of plan.items.entries()){
    const choice=selection[index];if(!choice?.action||choice.action==='skip')continue;
    if(item.blocked||item.warnings.length&&!choice.acceptWarning)throw Error('Controleer eerst de waarschuwing voor '+item.title+'.');
    const match=classify(before,item);
    if(JSON.stringify(match)!==JSON.stringify(item.match))throw Error('De notities zijn gewijzigd. Bekijk de export opnieuw.');
    if(choice.action==='update'&&match.type==='conflict'&&!match.updateAllowed)throw Error('Lokale wijzigingen zijn beschermd. Behoud de notitie of importeer een nieuwe kopie.');
    const allowed=match.type==='new'?['create']:['copy',...(match.type==='conflict'&&match.updateAllowed?['update']:[])];
    if(!allowed.includes(choice.action))throw Error('Ongeldige keuze voor een bestaande bron.');
    selected.push({item,choice,match});
   }
   if(!selected.length)throw Error('Selecteer minstens één notitie.');
   const snapshot=(await backup.create(C.clone(before),store)).blob;
   const stage=[],changes=[];
   for(const {item,choice,match} of selected){
    const target=choice.action==='update'?before.notes.find(n=>n.id===match.id):null;
    if(target?.journal||target?.recipe)throw Error('Dit item kan alleen als nieuwe kopie worden geïmporteerd.');
    const id=target?.id||C.uid(),attachments=[];
    for(const path of item.attachments){
     const f=plan.files.get(path);if(!f)continue;
     const {blob,...meta}=f,record={...meta,id:C.uid(),noteId:id,createdAt:C.timestamp(),importTransaction:plan.id};
     const {importTransaction,...linked}=record;attachments.push(linked);stage.push({...record,blob});
    }
    changes.push({id,target,item,attachments});
   }
   const sizes=[...protectedFiles(before).values()].reduce((sum,f)=>sum+f.size,0)+stage.reduce((sum,f)=>sum+f.size,0);
   if(sizes>ZIP.LIMIT)throw Error('De bijlagen overschrijden samen de back-uplimiet van 180 MB.');
   const snapshotId='notion-before-'+plan.id;
   const snapshotRecord={id:snapshotId,noteId:'kc-system-snapshot',name:'Kenniscentrum vóór Notion-import',type:'application/zip',blob:snapshot,size:snapshot.size,hash:await store.sha256(snapshot),createdAt:C.timestamp(),importTransaction:plan.id};
   if(!bridge.write(life=>{const w=W.workspace(life);w.notionImports||={version:1,batches:[]};if(w.notionImports.batches.length>=100)throw Error('Importgeschiedenis is vol.');w.notionImports.pending={id:plan.id,phase:'stage',files:stage.map(r=>r.id).concat(snapshotId)};},token))throw Error('Importjournaal niet opgeslagen.');
   await store.putMany([snapshotRecord,...stage],token);
   for(const rec of [snapshotRecord,...stage]){const stored=await store.get(rec.id);if(!stored||stored.size!==rec.size||await store.sha256(stored.blob)!==rec.hash)throw Error('Tijdelijke opslag kon niet worden gecontroleerd.');}
   const batch={id:plan.id,name:plan.name,date:C.timestamp(),destination,snapshotId,records:[],skipped:plan.items.length-selected.length,warnings:plan.ignored.concat(selected.flatMap(({item})=>item.warnings))};
   const ok=bridge.write(life=>{
    const trail=importTrail(life);if(trail.pending?.id!==plan.id)throw Error('Importjournaal is gewijzigd.');
    for(const {id,target,item,attachments} of changes){
     const provenance={version:1,identity:item.identity,notionId:item.notionId,hash:item.hash,path:item.path,batchId:plan.id};
     let note;
     if(target){
      const current=life.notes.find(n=>n.id===id);
      if(!current||JSON.stringify(current)!==JSON.stringify(target))throw Error('De doelnotitie is gewijzigd.');
      note=C.updateNote(life,id,{title:item.title,body:item.body,document:null,attachments:[...(target.attachments||[]),...attachments]});
      if(!note.revisions.some(r=>r.revision===target.revision)){note.revisions=note.revisions.slice(-11);note.revisions.push({revision:target.revision,savedAt:target.updatedAt,title:target.title,body:target.body,kind:C.typeOf(target),...(target.document?{document:target.document}:{}),collectionId:C.collectionOf(life,target),tags:target.tags||[]});}
     }else{
      note=C.makeNote({title:item.title,body:item.body,collectionId:destination},life);note.id=id;note.attachments=attachments;life.notes.unshift(note);
     }
     note.notionImport=provenance;
     batch.records.push({id,revision:note.revision,operation:target?'update':'create',fileIds:attachments.map(a=>a.id)});
    }
    trail.batches.unshift(batch);delete trail.pending;W.validate(life);
   },token);
   if(!ok)throw Error('Import niet opgeslagen. De vorige notities zijn behouden.');
   return batch;
  }finally{guard.endOperation(token);}
 }
 function usage(life,id){
  return life.notes.some(n=>n.id!==id&&(n.links?.some(l=>l.kind==='note'&&l.id===id)||n.document?.blocks?.some(b=>b.noteId===id)||Object.values(n.smartValues||{}).some(values=>Object.values(values).some(value=>value===id||Array.isArray(value)&&value.includes(id)))))||
   ['tasks','appointments','wishes'].some(k=>life[k]?.some(n=>n.mementoFlow?.origin?.id===id||n.noteId===id||n.sourceNoteId===id||n.links?.some(l=>l.kind==='note'&&l.id===id)));
 }
 function rollbackPreview(life,id){
  const batch=importTrail(life)?.batches.find(b=>b.id===id);if(!batch)throw Error('Importbatch ontbreekt.');
  return batch.records.map(row=>{const n=life.notes.find(x=>x.id===row.id),eligible=row.operation==='create'&&n&&!n.deletedAt&&n.revision===row.revision&&n.notionImport?.batchId===id&&C.memberships(life,n).length===1&&!usage(life,n.id);return {...row,title:n?.title||'Niet beschikbaar',eligible:Boolean(eligible)};});
 }
 async function rollback(id,{bridge,store,guard}){
  const token=guard.beginOperation();
  try{
   await recover(bridge,store,guard,token);
   const rows=rollbackPreview(bridge.read(),id),eligible=rows.filter(r=>r.eligible),ids=new Set(eligible.map(r=>r.id));
   if(!ids.size)return {removed:0,retained:rows.length};
   const ok=bridge.write(life=>{
    if(rollbackPreview(life,id).some(r=>ids.has(r.id)&&!r.eligible))throw Error('Een item is inmiddels gewijzigd.');
    const data=importTrail(life),batch=data.batches.find(b=>b.id===id);
    life.notes=life.notes.filter(n=>!ids.has(n.id));
    batch.rolledBackAt=C.timestamp();batch.removed=eligible.map(r=>r.id);
    data.pending={id,phase:'cleanup',files:eligible.flatMap(r=>r.fileIds)};
    W.validate(life);
   },token);
   if(!ok)throw Error('Terugdraaien niet opgeslagen.');
   await recover(bridge,store,guard,token);
   return {removed:eligible.length,retained:rows.length-eligible.length};
  }finally{guard.endOperation(token);}
 }
 return {csv,extract,prepare,commit,recover,rollback,rollbackPreview};
});
