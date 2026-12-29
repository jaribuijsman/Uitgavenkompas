const test=require('node:test');
const assert=require('node:assert/strict');
const {taskOccurrence,project,assessAction,withReceipt}=require('../assets/memento-android-integration-core.js');
const now=Date.parse('2026-12-18T10:00:00+01:00');
const task={id:'a',title:'Taak',kind:'routine',repeat:'daily',date:'2026-12-18',daySlot:{date:'2026-12-18',time:'11:00'},lastDone:'',history:[],notes:'secret',steps:[{text:'secret'}]};
const life={tasks:[task],notes:[{body:'secret'}],checklists:[{id:'r',title:'Routine',days:{'2026-12-18':['x']},steps:[{id:'x',text:'Done'},{id:'y',text:'Open'}]}],pin:'secret'};
const context={now,validUntil:now+86400000,generation:'g1',revision:'rev1',day:'2026-12-18',zone:'Europe/Amsterdam'};
const input={...context,life,appointments:[{id:'event',occurrence:'2026-12-18',title:'Afspraak',at:now+3600000,description:'secret'}],checklistDay:()=>context.day,checkin:{energy:7,privateText:'secret'},finance:{remaining:486.2,accountNumber:'secret'},windows:[]};
const action={id:'action-1',generation:'g1',kind:'taskDone',target:'a',occurrence:'',createdAt:now};
const fresh=()=>({...action,occurrence:taskOccurrence(task)});
const meta={generation:'g1',receipts:[]};
test('snapshot copies only approved display fields, not private records or attachments',()=>{
 const s=project(input);assert.equal(s.tasks[0].title,'Taak');assert.equal(s.routines[0].steps[0].done,true);assert.equal(s.checkin.energy,7);assert.equal(s.finance.remaining,486.2);assert.equal(JSON.stringify(s).includes('secret'),false);
});
test('unreadable or invalid projection cannot be treated as valid or current',()=>{
 assert.throws(()=>project({...input,validUntil:now-1}));assert.throws(()=>project({...input,life:{}}));assert.throws(()=>project({...input,life:{...life,tasks:[task,task]}}));
});
test('task completion uses an explicit occurrence and never toggles a completed task',()=>{
 assert.equal(assessAction({action:fresh(),life,meta,now}).status,'apply');
 assert.equal(assessAction({action:fresh(),life:{...life,tasks:[{...task,done:true}]},meta,now}).status,'alreadyDone');
 assert.equal(assessAction({action:fresh(),life:{...life,tasks:[{...task,date:'2026-12-19',history:[{date:'2026-12-18'}]}]},meta,now}).status,'rejected');
});
test('active timer and deleted records cannot be completed by an old native command',()=>{
 for(const patch of [{deletedAt:'2026-12-18'},{archived:true},{timing:{session:{}}}]){
  const current={...task,...patch};const a={...fresh(),occurrence:taskOccurrence(current)};
  assert.equal(assessAction({action:a,life:{...life,tasks:[current]},meta,now}).status,'rejected');
 }
});
test('native actions are deferred while storage or PIN is locked',()=>{
 assert.equal(assessAction({action:fresh(),life,meta,now,locked:true}).status,'deferred');
 assert.equal(assessAction({action:fresh(),life,meta,now,writable:false}).status,'deferred');
});
test('a restored generation or expired command cannot affect current data',()=>{
 assert.equal(assessAction({action:fresh(),life,meta:{...meta,generation:'g2'},now}).status,'rejected');
 assert.equal(assessAction({action:fresh(),life,meta,now:now+8*86400000}).status,'rejected');
});
test('a durable receipt allows retry after commit without performing the same action again',()=>{
 const next=withReceipt(meta,fresh(),'applied',now);
 assert.equal(assessAction({action:fresh(),life,meta:next,now}).status,'acknowledge');
 assert.equal(next.receipts[0].status,'applied');assert.equal(meta.receipts.length,0);
});
test('receipt does not acknowledge a different command using the same id',()=>{
 const next=withReceipt(meta,fresh(),'applied',now);
 assert.equal(assessAction({action:{...fresh(),target:'b'},life,meta:next,now}).status,'rejected');
});
test('checklist completion is bound to the exact cycle day and never reopens a step',()=>{
 const s=project(input);const a={...action,kind:'stepDone',target:'r',step:'x',occurrence:s.routines[0].occurrence,day:context.day};
 assert.equal(assessAction({action:a,life,meta,now,checklistDay:input.checklistDay}).status,'alreadyDone');
 assert.equal(assessAction({action:{...a,step:'y'},life,meta,now,checklistDay:input.checklistDay}).status,'apply');
 assert.equal(assessAction({action:a,life,meta,now,checklistDay:()=> '2026-12-19'}).status,'rejected');
});
test('receipts remain bounded without evicting valid recent commands',()=>{
 let next=meta;for(let i=0;i<256;i++)next=withReceipt(next,{...fresh(),id:'a'+i},'applied',now);
 assert.throws(()=>withReceipt(next,{...fresh(),id:'overflow'},'applied',now));
 assert.equal(withReceipt(next,{...fresh(),id:'new',createdAt:now+8*86400000},'applied',now+8*86400000).receipts.length,1);
});

test('moving a timer-aware task invalidates its old native occurrence',()=>{const t={...task,timing:{occurrenceId:'fixed'}};const a={...fresh(),occurrence:taskOccurrence(t)};assert.equal(assessAction({action:a,life:{...life,tasks:[{...t,daySlot:{...t.daySlot,time:'12:00'}}]},meta,now}).status,'rejected');});

test('widget projects the original ordinal scale without private text',()=>{
 const {project}=require('../assets/memento-android-integration-core.js');
 const value=project({now:1000,validUntil:2000,generation:'g',revision:'r',day:'2026-12-29',zone:'Europe/Amsterdam',life:{tasks:[],checklists:[]},
  checkin:{energy:4,pain:0,sleepQuality:9,note:'Privétekst'},checkinScales:{energy:'ritual-ordinal-5',pain:'intensity-10',sleepQuality:'ritual-ordinal-5'}});
 assert.deepEqual(value.checkin,{energy:4,pain:0});
 assert.deepEqual(value.checkinScales,{energy:'ritual-ordinal-5',pain:'intensity-10'});
 assert(!JSON.stringify(value).includes('Privétekst'));
});
