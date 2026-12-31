'use strict';
const assert=require('node:assert/strict'),{tab,emptyLife,locks}=require('./helpers/storage-fixture.cjs'),C=require('../assets/memento-grocery-import.js');
const clone=v=>JSON.parse(JSON.stringify(v)),KEY='compass_life_preview_v1';
(async()=>{
 const ordinary={id:'ordinary-tomato',title:'Tomaat',quantity:'6',category:'Eigen categorie',list:'groceries',favorite:true,needed:true,bought:false,deletedAt:'',notes:'Bewaar dit merk',stock:[{id:'stock-original',unit:'stuks',location:'fridge',amount:2,openedAt:'',frozenAt:'',expiresAt:'',notes:''}]};
 const items=C.makeItems({id:'batch',title:'Fictieve maaltijd',sourceUrl:'',rows:C.parse('2 Tomaat\nZout naar smaak').map(r=>({...r,category:'Groente & fruit'}))},(()=>{let n=0;return()=>`recipe-${++n}`})());
 const initial={...emptyLife(),groceries:[ordinary,...items]},storage=new Map([[KEY,JSON.stringify(initial)]]),s=await tab(storage,locks(),{shopping:true});
 assert.equal(s.life.blocked,false);assert.equal(s.life.save(),true);assert.deepEqual(clone(s.life.validate(clone(initial)).groceries),initial.groceries);
 for(const view of ['saved','favorites','trash']){s.life.groceryTab=view;assert.deepEqual(clone(s.life.shoppingItems()),[ordinary]);}
 s.life.groceryTab='list';assert.equal(s.life.shoppingItems().length,3);
 assert.equal(s.life.changeShoppingItem(items[0].id,'favorite'),false);assert.equal(s.life.changeShoppingItem(items[0].id,'move'),false);
 const start=storage.get(KEY);assert.equal(s.life.changeShoppingItem(items[0].id,'bought',true),true);assert.equal(storage.get(KEY),start);assert.equal(s.life.tripDone().length,1);s.life.openTripFinish();assert.equal(s.life.saveTripFinish(),true);assert.equal(s.life.state.groceries.length,2);assert.deepEqual(clone(s.life.state.groceries[0]),ordinary);assert(!JSON.parse(storage.get(KEY)).groceries.some(g=>g.id===items[0].id));
 // The real click handler restores the last transaction, and later writes invalidate it.
 const click=dataset=>s.get('lifeApp').listeners.click[0]({target:{closest:selector=>selector==='[data-shopping-import]'?null:{dataset}}});
 click({lifeAction:'undo'});assert.equal(s.life.state.groceries.length,3);
 const before=storage.get(KEY),setItem=s.localStorage.setItem;s.localStorage.setItem=(key,value)=>{if(key===KEY)throw Error('Storage unavailable fixture');return setItem(key,value)};
 assert.equal(s.life.changeShoppingItem(items[0].id,'bought',true),true);s.life.openTripFinish();assert.equal(s.life.saveTripFinish(),false);assert.equal(storage.get(KEY),before);assert.equal(s.life.state.groceries.length,3);s.localStorage.setItem=setItem;
 assert.equal(s.life.saveTripFinish(),true);
 assert.equal(s.life.mutate(()=>{s.life.state.groceries[0].quantity='7'}),true);click({lifeAction:'undo'});assert.equal(s.life.state.groceries[0].quantity,'7');assert.equal(s.life.state.groceries.length,2);
 const reloaded=await tab(new Map([[KEY,storage.get(KEY)]]),locks(),{shopping:true});assert.equal(reloaded.life.blocked,false);assert.equal(reloaded.life.state.groceries[1].category,'Groente & fruit');
 const bad=clone(initial);bad.groceries[1].favorite=true;assert.throws(()=>s.life.validate(bad));
 assert.equal(reloaded.life.changeShoppingItem(ordinary.id,'bought',true),true);reloaded.life.openTripFinish();reloaded.get('shoppingTripFinishForm').querySelectorAll=()=>[{value:ordinary.id}];assert.equal(reloaded.life.saveTripFinish(),true);let g=JSON.parse(reloaded.storage.get(KEY)).groceries.find(g=>g.id===ordinary.id);assert.equal(g.stock[0].id,'stock-original');assert.equal(g.stock[0].amount,3);assert.equal(g.needed,false);
 assert.equal(reloaded.life.stepStock(ordinary.id,'stock-original',-1),true);assert.equal(reloaded.life.stepStock(ordinary.id,'stock-original',-1),true);const one=reloaded.storage.get(KEY);assert.equal(reloaded.life.stepStock(ordinary.id,'stock-original',-1),true);assert.equal(reloaded.storage.get(KEY),one);assert.equal(reloaded.life.finishLastStock(true),true);g=JSON.parse(reloaded.storage.get(KEY)).groceries.find(g=>g.id===ordinary.id);assert.equal(g.stock.length,0);assert.equal(g.needed,true);
 console.log('PASS real guard: transient selection, atomic finish, storage error rollback, undo invalidation, stock IDs, last stock confirmation');
})().catch(e=>{console.error(e);process.exitCode=1});
