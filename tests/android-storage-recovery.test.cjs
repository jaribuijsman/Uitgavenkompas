const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,KEYS,JOURNAL}=require('../assets/memento-storage-guard.js');
const life=n=>JSON.stringify({version:1,tasks:[{id:'t',title:n}],notes:[],groceries:[],wishes:[]});
const finance=n=>JSON.stringify({version:3,transactions:[],categories:[],test:n});
const a=life('old'),b=life('new'),f=finance(1),g=finance(2);
const journal=entries=>JSON.stringify({format:'memento-pending-write',version:1,entries});
const entries=[{key:KEYS.life,domain:'life',before:a,after:b},{key:KEYS.finance,domain:'finance',before:f,after:g}];
function host(initial,available=true){
 const m=new Map(Object.entries(initial));let reloads=0,now=Date.UTC(2026,11,18);
 const h={isSecureContext:true,Date:{now:()=>now},localStorage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},navigator:{locks:{request:(_n,_o,cb)=>Promise.resolve().then(()=>cb(available?{}:null))}},location:{reload:()=>{reloads++}}};
 return {h,m,reloads:()=>reloads,advance:days=>{now+=days*86400000}};
}
test('fully committed interrupted write is finalized without replacing data',async()=>{
 const x=host({[KEYS.life]:b,[KEYS.finance]:g,[JOURNAL]:journal(entries)});
 const guard=create(x.h);assert.equal(await guard.ready,true);assert.equal(x.m.has(JOURNAL),false);assert.equal(guard.snapshot('life'),b);assert.equal(guard.snapshot('finance'),g);guard.close();
});
test('mixed interrupted write rolls back and never allows stale in-memory state to write',async()=>{
 const x=host({[KEYS.life]:b,[KEYS.finance]:f,[JOURNAL]:journal(entries)});
 const guard=create(x.h);assert.equal(await guard.ready,false);assert.equal(x.m.get(KEYS.life),a);assert.equal(x.m.get(KEYS.finance),f);assert.equal(x.m.has(JOURNAL),false);assert.equal(guard.writable,false);assert.equal(x.reloads(),1);
 assert.throws(()=>guard.commit({life:b}));
 const next=create(x.h);assert.equal(await next.ready,true);assert.equal(next.snapshot('life'),a);next.close();
});
test('unexpected third value or illegal journal key blocks recovery, retaining the journal',async()=>{
 for(const es of [entries,[...entries,{key:'memento_pin',before:null,after:'bad'}]]){
  const x=host({[KEYS.life]:life('unrelated'),[KEYS.finance]:f,[JOURNAL]:journal(es)});
  const guard=create(x.h);assert.equal(await guard.ready,false);assert.equal(x.m.get(KEYS.life),life('unrelated'));assert.equal(x.m.get(JOURNAL),journal(es));assert.equal(x.reloads(),0);
 }
});
test('no write lock means the interrupted data is not touched',async()=>{
 const x=host({[KEYS.life]:b,[KEYS.finance]:f,[JOURNAL]:journal(entries)},false);
 const guard=create(x.h);assert.equal(await guard.ready,false);assert.equal(x.m.get(KEYS.life),b);assert.equal(x.m.get(JOURNAL),journal(entries));assert.equal(x.reloads(),0);
});
test('daily recovery history is bounded, leaves latest local copy intact and expires',async()=>{
 const x=host({[KEYS.life]:a,[KEYS.finance]:f});const guard=create(x.h);assert.equal(await guard.ready,true);
 guard.commit({life:b});guard.commit({life:life('same-day')});assert.equal(guard.history('life').length,1);assert.equal(guard.history('life')[0].raw,a);assert.equal(x.m.get(KEYS.life+'_vorige'),b);
 for(let i=1;i<=3;i++){x.advance(1);guard.commit({life:life('day '+i)});}
 assert.equal(guard.history('life').length,3);assert.equal(guard.history('finance').length,0);
 x.advance(8);assert.equal(guard.history('life').length,0);guard.close();
});
test('history quota failure cannot turn a successful save into a failed write',async()=>{
 const x=host({[KEYS.life]:a});const guard=create(x.h);assert.equal(await guard.ready,true);
 const put=x.h.localStorage.setItem;x.h.localStorage.setItem=(k,v)=>{if(k.startsWith('memento_recovery_history_'))throw Error('quota');put(k,v);};
 assert.equal(guard.commit({life:b}),true);assert.equal(x.m.get(KEYS.life),b);assert.equal(x.m.get(KEYS.life+'_vorige'),a);guard.close();
});
test('failed rollback preserves the pending journal and blocks all writes',async()=>{
 const x=host({[KEYS.life]:b,[KEYS.finance]:f,[JOURNAL]:journal(entries)});
 x.h.localStorage.setItem=()=>{throw Error('quota')};const guard=create(x.h);
 assert.equal(await guard.ready,false);assert.equal(x.m.get(JOURNAL),journal(entries));assert.equal(guard.writable,false);assert.equal(x.reloads(),0);
});
