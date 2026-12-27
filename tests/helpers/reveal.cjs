'use strict';
// Use the real disclosure controls before interacting with a folded native field.
module.exports=async function reveal(page,selector){
 const target=(typeof selector==='string'?page.locator(selector):selector).first();
 // The task and transaction renderers now emit their final markup directly.
 // No legacy Glass marker is expected. Other view decorations can still be
 // scheduled at the next frame; reveal their actual interactive ancestors.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 for(const node of (await target.locator('xpath=ancestor::*[self::details[not(@open)] or @hidden and contains(concat(" ",normalize-space(@class)," ")," ml-panel ")]').all()).reverse()){
  if(await node.evaluate(e=>e.tagName==='DETAILS'))await node.locator(':scope > summary').click();
  else await page.locator('[aria-controls="'+await node.getAttribute('id')+'"]').click();
 }
};
