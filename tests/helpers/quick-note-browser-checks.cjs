'use strict';
const assert = require('node:assert/strict');

module.exports = async function checkInputSafety(page) {
 const go = async view => {
  await page.locator('[data-memento-menu="open"]').click();
  await page.locator('#mementoMenuGrid [data-memento-dest="life:'+view+'"]').click();
 };
 const life = () => page.evaluate(() => JSON.parse(localStorage.getItem('compass_life_preview_v1')));
 const finance = await page.evaluate(() => localStorage.getItem('uitgavenkompas_v1'));
 await go('tasks');
 await require('./open-create.cjs')(page,'task');
 await page.evaluate(() => {
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
   start() {
    this.onstart?.();
    this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'Herinner me aan de afspraak'}],{isFinal:true})]});
   }
   stop() { this.onend?.(); }
  };
 });
 const beforeDictation = await life();
 await page.locator('#lifeTaskTitle').fill('Fictieve gesproken taak');
 const mic = page.locator('[data-memento-dictate="lifeTaskTitle"]');
 await mic.click();
 await page.waitForFunction(() => document.getElementById('lifeTaskTitle').value.includes('Herinner me aan de afspraak'));
 if (await mic.getAttribute('aria-pressed') === 'true') await mic.click();
 assert.deepEqual(await life(),beforeDictation,'Dictation stays in the editor draft');
 await page.locator('.life-dialog-footer [data-life-close]').click();
 assert.deepEqual(await life(),beforeDictation,'Cancelling discards the dictated draft only');

 await go('notes');
 await page.locator('[data-action=create]').click();await page.locator('#mm-create[open] [data-action=new-note]').click();
 const field=page.locator('.kc-write-sheet [contenteditable][data-ws-block]').first();
 const submit=page.locator('.kc-write-head [data-kc=save]');
 const body='Fictieve notitie in Inbox';
 await field.fill(body);
 const beforeQuota=await life();
 await page.evaluate(() => {
  window.__quickNoteSetItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key==='compass_life_preview_v1')throw Error('Simulated quota');
   return window.__quickNoteSetItem.call(this,key,value);
  };
 });
 try {
  await submit.click();
  assert.equal(await field.innerText(),body);
  assert.deepEqual(await life(),beforeQuota,'Rejected write preserves all stored Life data');
 } finally {
  await page.evaluate(()=>{Storage.prototype.setItem=window.__quickNoteSetItem;delete window.__quickNoteSetItem;});
 }
 await submit.click();
 const matching=(await life()).notes.filter(note=>note.body===body);
 assert.equal(matching.length,1,'Explicit retry saves exactly one note');
 assert.equal(matching[0].collectionId,'inbox');
 assert(!await field.count(),'Successful save returns to the Inbox');
 const inbox=page.locator('.kc-inbox-row').filter({hasText:body});
 await inbox.locator('[data-kc=inbox-toggle]').click();
 await inbox.locator('[data-kc=edit]').click();
 assert.equal(await field.innerText(),body);
 const count=(await life()).notes.length;
 const updated=body+' en verder uitwerken';
 await field.fill(updated);
 await submit.click();
 await page.waitForFunction(({id,body})=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).notes.find(note=>note.id===id)?.body===body,{id:matching[0].id,body:updated});
 assert.equal((await life()).notes.length,count,'Editing keeps the saved note identity');
 await page.reload();
 await require('./enter-app.cjs')(page);
 await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
 assert.equal((await life()).notes.find(note=>note.id===matching[0].id).body,updated);
 assert.equal(await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1')),finance);
 console.log('PASS task dictation stays a draft and Inbox preserves notes on quota, retry, edit and restart');
};
