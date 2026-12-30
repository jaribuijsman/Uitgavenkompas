'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const C=require('../assets/memento-knowledge-core.js');
const W=require('../assets/memento-knowledge-workspace.js');
const I=require('../assets/memento-knowledge-notion-import.js');
const S=require('../assets/memento-knowledge-store.js');
const B=require('../assets/memento-knowledge-backup.js');
const ZIP=require('../assets/memento-backup.js');
const fresh=()=>{const life={notes:[],tasks:[]};W.migrate(life);return life;};

test('v1 document upgrade retains block IDs and checked state; v2 body is canonical',()=>{
 const life=fresh();
 const prior={version:1,blocks:[{id:'one',type:'text',text:'Fictief'},{id:'two',type:'check',text:'Voorbeeld',checked:true}]};
 const doc=C.upgradeDocument(prior);
 assert.deepEqual(doc.blocks,prior.blocks);
 assert.equal(prior.version,1);
 assert.throws(()=>C.upgradeDocument({version:1,blocks:[{id:'a',type:'unknown',text:'Bewaren'}]}));
 assert.throws(()=>C.validateDocument({version:2,blocks:[{id:'a',type:'url',text:'Link',url:'javascript:void(0)'}]}));
 const n=C.makeNote({body:'Fictief'},life);life.notes.push(n);
 C.updateNote(life,n.id,{document:doc,body:'Verkeerde projectie'});
 assert.equal(n.body,'Fictief\n\nVoorbeeld');
 assert.equal(n.id,life.notes[0].id);
 W.validate(life);
});

test('24 stable library IDs, unique block instances and preserved existing text',()=>{
 const life=fresh(),all=W.templates(life);
 assert.equal(all.length,24);
 for(const id of ['blank','recipe','project','reflection'])assert.equal(all.filter(t=>t.id===id).length,1);
 const a=W.newFromTemplate(life,'recipe'),b=W.newFromTemplate(life,'recipe');
 assert.notEqual(a.id,b.id);assert.notEqual(a.document.blocks[0].id,b.document.blocks[0].id);
 const n=C.makeNote({body:'Een bestaande tekst'},life);
 W.applyTemplate(life,n,'comparison');
 assert.equal(n.document.blocks[0].text,'Een bestaande tekst');
 assert.equal(n.document.blocks.some(b=>b.type==='table'),true);
 C.validateNote(life,n);
});

test('check-in drafts persist per date, refuse field conflict, preserve old scales and journal identity',()=>{
 const life=fresh(),date='2026-12-29',collectionId=life.knowledge.collections.find(c=>c.special==='journal').id;
 const n=C.saveJournal(life,{date,body:'Fictief fragment',collectionId,checkin:{energy:2}});
 n.journal.quality={version:1,energy:7,pain:0};n.journal.health={version:1,source:'health-connect',importedAt:'2026-12-29T08:00:00.000Z',measuredDate:date,sleepMinutes:390};
 C.stageRitual(life,date,'energy',{scale:'ritual-ordinal-5',value:4,note:'Fictieve toelichting'});
 C.stageRitual(life,date,'sleepQuality',{scale:'ritual-ordinal-5',note:'Zonder score'});
 assert.equal(C.ritualMetric(n.journal,'energy').value,7);
 const recovered=C.clone(life);C.commitRitual(recovered,date);
 const saved=C.findJournal(recovered,date);
 assert.equal(saved.id,n.id);assert.equal(saved.body,n.body);
 assert.equal(saved.journal.quality.energy,7);assert.equal(saved.journal.checkin.energy,2);
 assert.equal(C.ritualMetric(saved.journal,'energy').value,4);assert.equal(C.ritualComparable(saved.journal,'energy'),undefined);
 assert.equal(C.ritualMetric(saved.journal,'sleepQuality').value,undefined);
 assert.equal(C.ritualMetric(saved.journal,'sleepQuality').note,'Zonder score');
 assert.equal(C.ritualMetric(saved.journal,'sleepMinutes').value,390);
 assert.equal(C.ritualComparable(saved.journal,'pain'),0);
 n.journal.quality.energy=5;const before=C.clone(life);
 assert.throws(()=>C.commitRitual(life,date),/Energie is gewijzigd/);assert.deepEqual(life,before);
 W.validate(recovered);
});

test('local portal mapping never infers an ID from the card title',()=>{
 const life=fresh(),card={id:1,name:'Onderzoek',link:'',subtitle:'',cover:0,hidden:false};
 assert.equal(C.portalCollection(life,card),null);
 const linked=C.mapPortalCard(life,card,'research');
 assert.equal(C.portalCollection(life,linked),'research');
 assert.throws(()=>C.mapPortalCard(life,card,'missing'));
 assert.equal(C.portalCollection(life,C.mapPortalCard(life,linked,null)),null);
});

test('smart collection detach keeps values, stable IDs and safe relations',()=>{
 const life=fresh(),c=W.activateSmart(life,'research','ideas');
 c.fields.push({id:'related',type:'relation',label:'Verwante notitie'});
 const n=W.newSmartNote(life,'research','Fictief idee');
 const other=C.makeNote({title:'Fictieve bron'},life);life.notes.push(other);
 W.setSmartValue(life,n.id,'research','related',other.id);
 assert.deepEqual(W.smartBacklinks(life,other.id).map(r=>r.id),[n.id]);
 assert.throws(()=>W.setSmartValue(life,n.id,'research','related',n.id));
 assert.throws(()=>W.setSmartValue(life,n.id,'research','rating',0));
 W.setSmartValue(life,n.id,'research','rating',4);
 const before=C.clone(n.smartValues);c.detached=true;
 assert.deepEqual(W.smartBacklinks(life,other.id),[]);
 assert.deepEqual(n.smartValues,before);
 c.detached=false;W.validate(life);
 assert.equal(life.notes.filter(x=>x.id===n.id).length,1);
 assert.equal(W.smartBacklinks(life,other.id)[0].id,n.id);
});

function importFixture(){
 let life=fresh(),failCommit=false;
 const blobs=new Map();
 const bridge={read:()=>life,write(fn){const next=C.clone(life);fn(next);if(failCommit&&next.knowledge.workspace.notionImports?.batches.length&&!next.knowledge.workspace.notionImports?.pending)return false;life=next;return true;}};
 const store={inspect:S.inspect,sha256:S.sha256,get:async id=>blobs.get(id),all:async()=>[...blobs.values()],remove:async id=>blobs.delete(id),putMany:async records=>{for(const r of records)blobs.set(r.id,r);}};
 const guard={beginOperation:()=>({}),endOperation:()=>{}};
 return {bridge,store,guard,backup:B,blobs,fail(value){failCommit=value;}};
}
const text=(name,body)=>new File([body],name);
const markdown='# Voorbeeld\n\nFictieve notitie.';

test('selective local import retries after a staged failure, detects duplicates and retains edited records',async()=>{
 const fixture=importFixture();
 const file=text('Voorbeeld aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.md',markdown);
 const plan=await I.prepare(file,fixture.bridge.read(),fixture.store),selected={0:{action:'create'}};
 assert.equal(plan.items[0].match.type,'new');
 fixture.fail(true);
 await assert.rejects(()=>I.commit(plan,selected,'research',fixture),/Import niet opgeslagen/);
 assert.equal(fixture.bridge.read().notes.length,0);
 assert.equal(fixture.bridge.read().knowledge.workspace.notionImports.pending.phase,'stage');
 fixture.fail(false);
 const batch=await I.commit(plan,selected,'research',fixture);
 assert.equal(fixture.blobs.size,1,'Recovery removes the failed staging snapshot');
 assert.equal((await I.commit(plan,selected,'research',fixture)).id,batch.id);
 assert.equal(fixture.bridge.read().notes.length,1);
 const restored=await B.prepare((await B.create(fixture.bridge.read(),fixture.store)).blob,fixture.store);
 assert.equal(restored.incoming.notes[0].notionImport.hash,plan.items[0].hash);
 assert.equal((await I.prepare(file,fixture.bridge.read(),fixture.store)).items[0].match.type,'duplicate');
 const changed=await I.prepare(text(file.name,markdown+' Extra.'),fixture.bridge.read(),fixture.store);
 assert.equal(changed.items[0].match.type,'conflict');
 fixture.bridge.write(life=>C.updateNote(life,life.notes[0].id,{title:'Later gewijzigd'}));
 assert.deepEqual(await I.rollback(batch.id,fixture),{removed:0,retained:1});
});

test('ZIP verifies attachment bytes and safe rollback retains externally used notes',async()=>{
 const fixture=importFixture(),enc=new TextEncoder();
 const zip=ZIP.zip([{name:'Export/Page.md',bytes:enc.encode(markdown+'\n![Fictieve bijlage](beeld.png)')},
  {name:'Export/beeld.png',bytes:new Uint8Array([137,80,78,71,13,10,26,10,1])}]);
 const plan=await I.prepare(new File([zip],'Notion.zip'),fixture.bridge.read(),fixture.store);
 assert.equal(plan.files.size,1);
 const batch=await I.commit(plan,{0:{action:'create'}},'research',fixture);
 const saved=fixture.bridge.read().notes[0];assert.equal(saved.attachments.length,1);
 const archive=await B.create(fixture.bridge.read(),fixture.store);
 assert.equal((await B.prepare(archive.blob,fixture.store)).files[0].id,saved.attachments[0].id);
 fixture.bridge.write(life=>{const n=C.makeNote({title:'Verwijzende bron'},life);n.links=[{kind:'note',id:saved.id}];life.notes.push(n);});
 assert.equal((await I.rollback(batch.id,fixture)).retained,1);
 fixture.bridge.write(life=>{life.notes.find(n=>n.title==='Verwijzende bron').links=[];});
 assert.equal((await I.rollback(batch.id,fixture)).removed,1);
 assert.equal(await fixture.store.get(saved.attachments[0].id),undefined);
});

test('invalid CSV and unsupported references are visible in staging and unsafe ZIP names fail closed',async()=>{
 const fixture=importFixture();
 assert.deepEqual(I.csv('Naam,Tekst\r\n"A","Een, twee\nregels"').rows,[['A','Een, twee\nregels']]);
 assert.throws(()=>I.csv('Naam,Tekst\nA,"open'),/onafgesloten/);
 const plan=await I.prepare(text('Voorbeeld.md',markdown+'\n![Ontbreekt](beeld.png)'),fixture.bridge.read(),fixture.store);
 assert.match(plan.items[0].warnings[0],/ontbreekt/);
 await assert.rejects(()=>I.commit(plan,{0:{action:'create'}},'inbox',fixture),/waarschuwing/);
 const related=await I.prepare(text('Boeken.csv','Titel,Relaties\r\nVoorbeeld,Andere notitie'),fixture.bridge.read(),fixture.store);
 assert.match(related.items[0].warnings[0],/relatie/);
 await assert.rejects(()=>I.commit(related,{0:{action:'create'}},'inbox',fixture),/waarschuwing/);
 const zip=ZIP.zip([{name:'C:/voorbeeld.md',bytes:new TextEncoder().encode(markdown)}]);
 await assert.rejects(()=>I.prepare(new File([zip],'Notion.zip'),fixture.bridge.read(),fixture.store),/Onveilig/);
 assert.equal(fixture.bridge.read().notes.length,0);
});

test('declarative calculations reject cycles and keep mixed currencies separate',()=>{
 const life=fresh(),books=W.activateSmart(life,'research','reading'),wishlist=W.activateSmart(life,'home','wishlist');
 const book=W.newSmartNote(life,'research','Fictief boek');
 W.setSmartValue(life,book.id,'research','page',10);W.setSmartValue(life,book.id,'research','pages',40);
 assert.equal(W.smartResult(life,book,'research','progress'),25);
 const readView=books.views.find(view=>view.id==='status-te-lezen');
 assert(W.smartFilter(life,book,'research',readView));
 W.setSmartValue(life,book.id,'research','status','bezig');
 assert(!W.smartFilter(life,book,'research',readView));
 assert.deepEqual(wishlist.fields.map(field=>field.id),['status','price','shop','link','priority']);
 books.fields.push({id:'references',label:'Wensen',type:'relation',target:'home',multiple:true});
 books.fields.push({id:'total',label:'Kosten',type:'rollup',op:'sum',relation:'references',field:'price'});
 const a=W.newSmartNote(life,'home','Voorbeeldwens A'),b=W.newSmartNote(life,'home','Voorbeeldwens B');
 W.setSmartValue(life,a.id,'home','link','https://example.com/product');
 assert.throws(()=>W.setSmartValue(life,a.id,'home','link','javascript:alert(1)'),/Ongeldige waarde/);
 W.setSmartValue(life,a.id,'home','price',{minor:1000,currency:'EUR'});
 W.setSmartValue(life,b.id,'home','price',{minor:500,currency:'EUR'});
 W.setSmartValue(life,book.id,'research','references',[a.id,b.id]);
 assert.deepEqual(W.smartResult(life,book,'research','total'),{minor:1500,currency:'EUR'});
 W.setSmartValue(life,b.id,'home','price',{minor:500,currency:'GBP'});
 assert.equal(W.smartResult(life,book,'research','total'),undefined);
 W.validate(life);
 const progress=books.fields.find(f=>f.id==='progress');progress.left='progress';
 assert.throws(()=>W.validate(life),/Kringverwijzing/);
 assert.equal(wishlist.preset,'wishlist');
});

test('retaining unavailable relations does not permit newly selecting an archived target',()=>{
 const life=fresh(),config=W.activateSmart(life,'research','reading');
 config.fields.push({id:'related',label:'Verwijzingen',type:'relation',multiple:true});
 const book=W.newSmartNote(life,'research','Fictief boek');
 const old=C.makeNote({title:'Oude bron'},life),next=C.makeNote({title:'Nieuwe bron'},life);
 life.notes.push(old,next);
 W.setSmartValue(life,book.id,'research','related',[old.id]);
 old.archived=true;
 W.setSmartValue(life,book.id,'research','related',[old.id,next.id]);
 assert.deepEqual(book.smartValues.research.related,[old.id,next.id]);
 W.setSmartValue(life,book.id,'research','related',[next.id]);
 assert.throws(()=>W.setSmartValue(life,book.id,'research','related',[old.id,next.id]),/Kies een andere bestaande notitie/);
 W.validate(life);
});

test('Notion updates require proven unchanged local revision and explicit copy preserves local edits',async()=>{
 const f=importFixture(),file=name=>text('Fictief aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.md','# Fictief\n\n'+name);
 const plan=await I.prepare(file('Origineel'),f.bridge.read(),f.store);
 const batch=await I.commit(plan,{0:{action:'create'}},'research',f),id=batch.records[0].id;
 const changed=await I.prepare(file('Nieuw uit Notion'),f.bridge.read(),f.store);
 assert.equal(changed.items[0].match.updateAllowed,true);
 await I.commit(changed,{0:{action:'update'}},'research',f);
 assert.equal(f.bridge.read().notes.length,1);
 assert.equal(f.bridge.read().notes[0].id,id);
 const newer=file('Nieuwe bron'),before=await I.prepare(newer,f.bridge.read(),f.store);
 f.bridge.write(life=>C.updateNote(life,id,{body:'Lokale wijziging'}));
 await assert.rejects(()=>I.commit(before,{0:{action:'update'}},'research',f),/notities zijn gewijzigd/);
 const conflict=await I.prepare(newer,f.bridge.read(),f.store);
 assert.equal(conflict.items[0].match.updateAllowed,false);
 const protectedLife=C.clone(f.bridge.read()),protectedFiles=f.blobs.size;
 await assert.rejects(()=>I.commit(conflict,{0:{action:'update'}},'research',f),/Lokale wijzigingen zijn beschermd/);
 assert.deepEqual(f.bridge.read(),protectedLife);
 assert.equal(f.blobs.size,protectedFiles);
 await I.commit(conflict,{0:{action:'copy'}},'research',f);
 assert.equal(f.bridge.read().notes.length,2);
 assert.equal(f.bridge.read().notes.find(n=>n.id===id).body,'Lokale wijziging');
 assert.equal((await I.prepare(newer,f.bridge.read(),f.store)).items[0].match.type,'duplicate');
 W.validate(f.bridge.read());
});

test('Notion missing import history prevents unproven overwrite without a migration',async()=>{
 const f=importFixture(),file=text('Fictief aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.md',markdown);
 const plan=await I.prepare(file,f.bridge.read(),f.store);
 await I.commit(plan,{0:{action:'create'}},'research',f);
 f.bridge.write(life=>{life.knowledge.workspace.notionImports.batches=[];});
 const conflict=await I.prepare(text(file.name,markdown+' Extra.'),f.bridge.read(),f.store);
 assert.equal(conflict.items[0].match.updateAllowed,false);
 await assert.rejects(()=>I.commit(conflict,{0:{action:'update'}},'research',f),/Lokale wijzigingen zijn beschermd/);
 W.validate(f.bridge.read());
});

test('Notion nested export creates separate local maps, preserves proven source IDs and reuses them on explicit reimport',async()=>{
 const f=importFixture(),enc=new TextEncoder(),source='Project aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',sub='Bronnen bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
 f.bridge.write(life=>C.saveCollection(life,{name:'Project',icon:'folder',view:'list',parentId:'research'}));
 const file=new File([ZIP.zip([{name:source+'.md',bytes:enc.encode('# Project\n\nInhoud')},{name:source+'/'+sub+'/Notitie cccccccccccccccccccccccccccccccc.md',bytes:enc.encode('# Notitie\n\nInhoud')}])],'Notion.zip');
 const plan=await I.prepare(file,f.bridge.read(),f.store),selection={0:{action:'create'},1:{action:'create'}};
 const original=C.clone(f.bridge.read());
 const preview=I.hierarchyPreview(original,plan,selection,'research');
 assert.deepEqual(preview.errors,[]);
 assert.equal(preview.folders.length,2);
 assert.equal(preview.folders[0].name,'Project · import 2');
 assert.deepEqual(f.bridge.read(),original);
 const batch=await I.commit(plan,selection,'research',{...f,hierarchy:{expected:preview.signature}});
 const life=f.bridge.read(),parent=life.knowledge.collections.find(c=>c.id===batch.folderMappings[0].collectionId),child=life.knowledge.collections.find(c=>c.id===batch.folderMappings[1].collectionId);
 assert.equal(parent.parentId,'research');assert.equal(child.parentId,parent.id);
 assert.equal(C.notionPageId(parent.externalUrl),'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
 assert.equal(life.notes.find(n=>n.title==='Project').collectionId,parent.id);
 assert.equal(life.notes.find(n=>n.title==='Notitie').collectionId,child.id);
 assert.equal(life.knowledge.collections.find(c=>c.name==='Project').id,original.knowledge.collections.find(c=>c.name==='Project').id);
 const restored=await B.prepare((await B.create(life,f.store)).blob,f.store);
 assert.deepEqual(restored.incoming.knowledge.workspace.notionImports.batches[0].folderMappings,batch.folderMappings);
 const newFile=new File([ZIP.zip([{name:source+'/'+sub+'/Nieuw dddddddddddddddddddddddddddddddd.md',bytes:enc.encode('# Nieuw\n\nNieuwe inhoud')}])],'Notion.zip');
 const again=await I.prepare(newFile,life,f.store),second={0:{action:'create'}},reuse=I.hierarchyPreview(life,again,second,'research');
 assert.deepEqual(reuse.folders.map(r=>r.operation),['reuse','reuse']);
 await I.commit(again,second,'research',{...f,hierarchy:{expected:reuse.signature}});
 assert.equal(f.bridge.read().knowledge.collections.length,life.knowledge.collections.length);
 assert.equal(f.bridge.read().notes.find(n=>n.title==='Nieuw').collectionId,child.id);
 W.validate(f.bridge.read());
});
test('Notion map depth, stale preview and explicit placement are guarded before writes',async()=>{
 const f=importFixture(),enc=new TextEncoder();
 const file=new File([ZIP.zip([{name:'A/B/C/D/Notitie.md',bytes:enc.encode(markdown)}])],'Notion.zip');
 const plan=await I.prepare(file,f.bridge.read(),f.store),selected={0:{action:'create'}};
 const initial=C.clone(f.bridge.read());
 assert(I.hierarchyPreview(initial,plan,selected,'research').errors.length);
 await assert.rejects(()=>I.commit(plan,selected,'research',f),/drie mapniveaus/);
 assert.deepEqual(f.bridge.read(),initial);assert.equal(f.blobs.size,0);
 const choices={'A':'map:research','A/B':'map:research','A/B/C':'map:research','A/B/C/D':'map:research'};
 const preview=I.hierarchyPreview(initial,plan,selected,'research',{choices});
 assert.deepEqual(preview.errors,[]);
 f.bridge.write(life=>C.saveCollection(life,{...life.knowledge.collections.find(c=>c.id==='research'),name:'Gewijzigd onderzoek'}));
 await assert.rejects(()=>I.commit(plan,selected,'research',{...f,hierarchy:{choices,expected:preview.signature}}),/Mapstructuur is gewijzigd/);
 assert.equal(f.blobs.size,0);assert.equal(f.bridge.read().notes.length,0);
 const direct=I.hierarchyPreview(f.bridge.read(),plan,selected,'research',{preserve:false});
 await I.commit(plan,selected,'research',{...f,hierarchy:{preserve:false,expected:direct.signature}});
 assert.equal(f.bridge.read().notes[0].collectionId,'research');
 assert.equal(f.bridge.read().notes[0].notionImport.path,'A/B/C/D/Notitie.md');
 W.validate(f.bridge.read());
});
