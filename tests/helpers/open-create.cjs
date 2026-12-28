'use strict';
// Browser tests follow the current user-visible creation route.
// Android never falls back to hidden legacy controls: missing Plus is a regression.
const assert=require('node:assert/strict');
const legacy={task:'#lifeAdd',appointment:'[data-memento-new-event]',transaction:'#addTransaction'};
module.exports=async function openCreate(page,kind){
 const android=await page.evaluate(()=>typeof window.MementoAndroidVersion==='string');
 if(android){
  const fab=page.locator('#mementoPlusButton');
  await fab.waitFor({state:'visible'});
  await fab.click();
  await page.waitForFunction(()=>document.getElementById('mementoPlusButton')?.getAttribute('aria-expanded')==='true');
  await page.locator('[data-memento-create="'+kind+'"]').click();
  return;
 }
 assert(Object.hasOwn(legacy,kind),'No web creation route for '+kind);
 await page.locator(legacy[kind]).click();
};
