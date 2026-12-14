"use strict";
const assert=require("node:assert/strict");
module.exports=async function verify(page,navigate,width,checks,shot){
  async function onScreen(selector){await page.waitForFunction(selector=>{const n=document.querySelector(selector),r=n?.getBoundingClientRect();return !!r&&r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1},selector,{timeout:3000});const r=await page.locator(selector).first().boundingBox();const size=page.viewportSize();assert(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,selector+" must fit visible viewport: "+JSON.stringify(r));}
  async function targets(selector){const sizes=await page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return {text:n.getAttribute('aria-label')||n.textContent.slice(0,40),w:r.width,h:r.height}}));assert(sizes.length,selector);for(const n of sizes)assert(n.w>=43.9&&n.h>=43.9,selector+" target "+JSON.stringify(n));}
  await navigate(page,"life","today");
  // The approved start carousel replaced the legacy quote on Mijn dag.
  // Keep an actual layout assertion: appointments precede the tasks caption.
  const layout=await page.evaluate(()=>{
   const today=document.querySelector('#lifeContent .life-day-column');
   const appointments=today?.querySelector('.memento-day-appointments');
   const tasks=today?.querySelector('.memento-day-task-label');
   const quote=document.querySelector('#lifeContent .flow-home,#lifeContent .flow-hero');
   const startThought=document.querySelector('#mementoStart .ms-thought');
   return {today:!!today,appointments:!!appointments,tasks:!!tasks,
    appointmentsFirst:!!appointments&&!!tasks&&Boolean(appointments.compareDocumentPosition(tasks)&Node.DOCUMENT_POSITION_FOLLOWING),
    noLegacyQuote:!quote,startThought:!!startThought};
  });
  assert(layout.today&&layout.appointments&&layout.tasks&&layout.appointmentsFirst&&layout.noLegacyQuote&&layout.startThought,"Today's appointments must precede tasks; thought belongs only to the start carousel: "+JSON.stringify(layout));
  await targets("#compassAreaBar button");if(width<=800)await targets("#mementoQuickNav button");
  checks.push("Today's appointments precede tasks; thought only in start carousel; navigation targets >=44px");
  await navigate(page,"life","groceries");await targets(".shopping-check,.shopping-icon-button,.shopping-row-title");
  await navigate(page,"life","agenda");assert(await page.locator('.memento-agenda-month-layout').isVisible());await targets("button.memento-cal-day");await shot(page,'agenda-month',false);checks.push("Shopping controls and seven-column calendar targets >=44px");
  await navigate(page,"finance","transactions");
  await onScreen('#txList .tx-card-title');
  const firstTitle=await page.locator('#txList .tx-card-title').first().boundingBox(),bottomNav=await page.locator('#mementoQuickNav').boundingBox();if(width<=800)assert(firstTitle.y+firstTitle.height<=bottomNav.y,"First transaction title stays above bottom navigation");
  const before=await page.evaluate(()=>localStorage.getItem("uitgavenkompas_v1"));
  await page.locator('#txSearch').fill('geen-uitslag-fictief');await page.locator('.tx-list-empty').waitFor();await shot(page,'transactions-empty',false);await page.locator('#txSearch').fill('');
  await require('./reveal.cjs')(page,'#toggleMoreTxFilters');await page.locator('#toggleMoreTxFilters').click();await page.locator('#txMoreFilters').waitFor({state:'visible'});await shot(page,'transaction-filters',false);await page.locator('#toggleMoreTxFilters').click();
  await page.locator('#addTransaction').click();await page.waitForTimeout(70);await onScreen('#modalContent .modal-footer');
  await page.setViewportSize({width,height:width>800?560:430});await onScreen('#modalContent .modal-footer');
  await page.locator('#txDescription').fill('Fictieve invoer om te annuleren');await page.keyboard.press('Escape');assert.equal(await page.locator('#modalBackdrop.open').count(),0);assert(await page.locator('#addTransaction').evaluate(n=>n===document.activeElement));
  assert.equal(await page.evaluate(()=>localStorage.getItem("uitgavenkompas_v1")),before);checks.push("Finance modal actions fit short viewport; Escape cancels and returns focus without saving");
  await page.setViewportSize({width,height:width>800?900:852});await page.locator('#addTransaction').click();await page.waitForTimeout(70);
  const submit=page.locator('[type=submit][form=txForm]');await submit.click();assert.equal(await page.evaluate(()=>localStorage.getItem("uitgavenkompas_v1")),before);assert(await page.locator('#txDescription').evaluate(n=>!n.checkValidity()));
  await page.locator('#txDescription').fill('Fictieve ergonomische regressietest');await page.locator('#txAmount').fill('12.34');await page.locator('#txDate').fill('2026-10-27');
  await submit.focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'closeModal');await page.keyboard.press('Shift+Tab');assert(await submit.evaluate(n=>n===document.activeElement));
  await submit.click();await page.locator('#modalBackdrop.open').waitFor({state:'hidden'});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("uitgavenkompas_v1")).transactions.find(t=>t.description==='Fictieve ergonomische regressietest'));assert.equal(saved.amount,12.34);
  await page.locator('#txSearch').fill('Fictieve ergonomische');await page.locator(`#txList .tx-card-title [data-edit-tx="${saved.id}"]`).click();await page.locator('#txAmount').fill('13.45');await submit.click();
  try{await page.waitForFunction(id=>JSON.parse(localStorage.getItem('uitgavenkompas_v1')).transactions.find(t=>t.id===id)?.amount===13.45,saved.id,{timeout:3000});}catch(e){console.error('TRANSACTION_EDIT_DIAGNOSTIC',await page.evaluate(()=>({open:document.getElementById('modalBackdrop').classList.contains('open'),fields:[...document.querySelectorAll('#txForm input,#txForm select,#txForm textarea')].map(n=>({id:n.id,value:n.value,valid:n.checkValidity(),message:n.validationMessage})),status:document.getElementById('saveStatus').textContent,toasts:document.getElementById('toastWrap').textContent})));throw e;}
  assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem("uitgavenkompas_v1")).transactions.find(t=>t.id===id).amount,saved.id),13.45);checks.push("Finance required validation, trapped focus, save, search and edit retain guarded persistence");
  await navigate(page,'life','today');if(!await page.locator('#lifeQuickForm').isVisible())await page.locator('[data-d4-capture]').click();await page.locator('[data-life-quick-kind=task]').click();await page.locator('#lifeQuickTitle').fill('Fictieve taak voor touchtest');await page.locator('#lifeQuickForm [type=submit]').click();
  const task=await page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks.find(t=>t.title==='Fictieve taak voor touchtest'));assert(task);
  await navigate(page,'life','tasks');await require('./expand-task-group.cjs')(page,`[data-order-id="${task.id}"]`);
  await page.locator(`[data-order-id="${task.id}"] .life-task-menu>summary`).click();await page.locator(`[data-order-id="${task.id}"] [data-life-edit-task="${task.id}"]`).click();await page.locator('#lifeTaskTitle').fill('Gewijzigde fictieve taak');await page.locator('[type=submit][form=lifeTaskForm]').click();
  assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks.find(t=>t.id===id).title,task.id),'Gewijzigde fictieve taak');
  await require('./expand-task-group.cjs')(page,`[data-order-id="${task.id}"]`);await page.locator(`[data-life-complete="${task.id}"]`).click();assert(await page.evaluate(id=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks.find(t=>t.id===id).done,task.id));checks.push("Life quick-add on Mijn dag, task menu edit and completion work through existing handlers");
  await navigate(page,'life','notes');await page.locator('[data-action=inbox]').first().click();await page.locator('#kc-quick-text').fill('Fictieve lange notitie\n'+'Lange tekst met een rustig ritme.\n'.repeat(100));
  await page.setViewportSize({width,height:width>800?560:430});await page.locator('#mm-note-form button').scrollIntoViewIfNeeded();await onScreen('#mm-note-form button');await shot(page,'inbox-long-short',false);await page.locator('#mm-note-form button').click();
  await page.waitForFunction(()=>!window.MementoKnowledge.hasPending());assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).notes.some(n=>n.title==='Fictieve lange notitie'&&n.body.length>2500)));checks.push('Long Inbox note persists; Save remains reachable in short viewport');
  await page.setViewportSize({width,height:width>800?900:852});await navigate(page,'life','tasks');await require('./expand-task-group.cjs')(page,'.life-task');await page.locator('.life-task-menu>summary').first().click();
  await page.waitForFunction(()=>{const r=document.querySelector('.life-task-menu[open] .life-task-actions')?.getBoundingClientRect();return r&&r.left>=0&&r.right<=innerWidth+1},null,{timeout:3000});const menu=await page.locator('.life-task-menu[open] .life-task-actions').first().boundingBox();assert(menu.x>=0&&menu.x+menu.width<=width+1);await shot(page,'task-menu',false);await page.locator('.life-task-menu[open]>summary').click();checks.push("Task disclosure stays within viewport");
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>navigator.serviceWorker.controller);await page.context().setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.MementoStorageGuard?.writable);assert(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--m-surface').trim()==='#1b3024'));await page.context().setOffline(false);checks.push("Updated UI assets load offline and native writer protection remains active");
};
