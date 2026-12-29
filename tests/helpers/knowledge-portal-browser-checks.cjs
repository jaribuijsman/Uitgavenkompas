'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,navigate,shot,context,url,width,checks)=>{
 await navigate(page,'life','notes');await page.locator('#memento-hq-preview').waitFor();
 await page.waitForFunction(()=>window.MementoKnowledgeBridge.read().knowledge?.workspace?.version===2);
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')));
 const touchTarget=async locator=>{
  const box=await locator.boundingBox();assert(box&&box.width>=44&&box.height>=44,'Touch target must be at least 44px: '+JSON.stringify(box));
 };
 const original=await read(),notes=JSON.stringify(original.notes),finance=await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1'));
 assert.equal(await page.locator('.kc-local-tabs,.kc-workspace-shortcuts,.kc-workspace-widgets,.kc-capture,.kc-compact-fold').count(),0,'No retired Notes UI');
 const transparent=await page.locator('#memento-hq-preview,.mm-phone').evaluateAll(xs=>xs.every(x=>getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'));assert(transparent,'Portal containers must expose the shared forest background');
 const titles=await page.locator('.mm-open strong').allTextContents();assert.equal(titles.length,10);assert.equal(titles[0],'Ontdekken & bewaren');assert.equal(titles[9],'Persoonlijk & groei');
 const manage=()=>page.locator('.mm-edit-mode[data-action=manage]');
 const openNotion=async id=>{await page.locator('button[data-atlas-destination="'+id+'"]').click();return page.locator('a.mm-external');};
 assert.equal(await page.locator('[data-action=inbox]').count(),1);
 assert.equal(await page.locator('[data-action=new-note]').count(),1);
 await page.locator('[data-open="1"]').click();
 await page.locator('#mm-mapping').waitFor();
 assert.equal(await page.locator('#mm-form').count(),0,'An unmapped card opens the explicit mapping preview');
 assert.deepEqual(await read(),original,'Opening a mapping preview does not write');
 await page.locator('[data-action=home]').click();await manage().click();await page.locator('[data-action=home]').click();await shot(page,'portal-overview');
 const cards=await page.locator('.mm-hq').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,image:getComputedStyle(el).backgroundImage};}));
 assert(Math.abs(cards[0].y-cards[1].y)<2&&cards[1].x>cards[0].x,'Atlas has two columns');
 assert(cards.every(card=>card.h>=88&&card.image.includes('data:image/')),'All cards retain their original illustration');
 assert.equal(await page.locator('.mm-hq .mm-art').count(),0,'Default fixture has no generated overlays');
 await touchTarget(page.locator('[data-action=new-note]'));
 checks.push('Atlas: ten cards with original artwork, two columns, explicit local mapping preview without writes');
 for(const testWidth of [360,412,1280]){await page.setViewportSize({width:testWidth,height:852});await shot(page,'portal-width-'+testWidth,false);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}await page.setViewportSize({width,height:852});
 await manage().click();const ids=()=>page.locator('[data-order-id]').evaluateAll(xs=>xs.map(x=>x.dataset.orderId));const before=await ids();
 const a=await page.locator('.mm-drag').first().boundingBox(),b=await page.locator('[data-order-id]').nth(2).boundingBox(),touch=await context.newCDPSession(page);
 try{await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2,id:1}]});for(let step=1;step<=12;step++){await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2+(b.y+b.height-5-a.y-a.height/2)*step/12,id:1}]});await page.waitForTimeout(20);}await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}finally{await touch.detach();}
 assert.notDeepEqual(await ids(),before,'Trusted touch drag moves a card');assert.deepEqual(await read(),original,'Draft drag never writes');await page.locator('[data-action=home]').click();await manage().click();assert.deepEqual(await ids(),before);
 await page.locator('.mm-drag').first().press('ArrowDown');assert.notDeepEqual(await ids(),before);assert.deepEqual(await read(),original,'Draft sort never writes');await shot(page,'portal-sort');await page.locator('[data-action=home]').click();
 await manage().click();assert.deepEqual(await ids(),before);await page.locator('.mm-drag').first().press('ArrowDown');const ordered=await ids();await page.locator('[data-action=save-order]').click();assert.deepEqual((await read()).knowledge.portal.cards.map(c=>String(c.id)),ordered);
 await manage().click();await page.locator('[data-edit="1"]').click();await shot(page,'portal-edit');
 assert.equal(await page.locator('#mm-form select[name=cover],.kc-cover-modes,.kc-cover-library').count(),0,'Only the original custom pixel art workflow, no preset selection');
 await touchTarget(page.locator('.kc-cover-ai summary'));
 await touchTarget(page.locator('#kc-cover-focus'));
 await page.locator('.kc-cover-ai summary').click();
 const originalPrompt=await page.locator('#kc-cover-prompt').inputValue();
 assert(originalPrompt.includes('pixel-artachtergrond')&&originalPrompt.includes('3:1'),'Original pixel art prompt is available');
 await page.locator('[data-kc="cover-variant"]').click();
 const variantPrompt=await page.locator('#kc-cover-prompt').inputValue();assert.notEqual(variantPrompt,originalPrompt,'Existing style variant action is functional');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l0kAAAAASUVORK5CYII=','base64');
 await page.locator('#kc-cover-file-input').setInputFiles({name:'fictieve-pixelart.png',mimeType:'image/png',buffer:png});
 await page.locator('.kc-cover-pending').waitFor();
 assert.equal((await read()).knowledge.portal.cards.find(c=>c.id===1)?.coverFile,undefined,'Pending pixel art is not written prematurely');
 await shot(page,'portal-pixelart',false);
 await page.locator('[name=link]').fill('https://app.notion.com/p/Recepten-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa?source=copy_link');await page.locator('#mm-form [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#mm-form')===null);assert.equal(await (await openNotion(1)).getAttribute('href'),'https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa?source=copy_link');await page.locator('[data-action=home]').click();
 const savedBanner=(await read()).knowledge.portal.cards.find(c=>c.id===1);assert.equal(savedBanner.coverFile?.type,'image/png');assert.equal(savedBanner.coverFile?.name,'fictieve-pixelart.png');
 await page.waitForFunction(()=>document.querySelector('.mm-hq .kc-cover-custom[data-kc-cover-file]')?.src.startsWith('blob:'));
 assert.equal(await page.locator('.mm-hq .mm-art').count(),1,'Only the explicitly saved custom image overlays the original');
 assert.equal(await page.locator('.mm-hq .kc-cover-custom').getAttribute('data-kc-cover-file'),savedBanner.coverFile.id);
 await manage().click();await page.locator('[data-edit="1"]').click();assert.equal(await page.locator('.kc-cover-file-label .kc-muted').count(),0);assert.equal(await page.locator('.kc-cover-preview .kc-cover-custom').count(),1);await page.locator('#kc-cover-file-input').setInputFiles({name:'vervanging.png',mimeType:'image/png',buffer:png});await page.locator('.kc-cover-pending').waitFor();await page.locator('[data-action=home]').click();assert.equal((await read()).knowledge.portal.cards.find(c=>c.id===1).coverFile.id,savedBanner.coverFile.id,'Cancel keeps previously saved pixel art');
 await page.locator('[data-action=new-note]').click();
 await page.locator('.kc-write-sheet [data-ws-block]').first().fill('Fictieve snelle inboxnotitie');
 await page.locator('.kc-write-sheet [data-kc=save]').click();
 assert((await read()).notes.some(n=>n.body==='Fictieve snelle inboxnotitie'));
 await page.locator('.kc-inbox-screen [data-kc=back]').click();
 await page.reload();await require('./enter-app.cjs')(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);await navigate(page,'life','notes');assert.equal((await read()).knowledge.portal.cards[0].id,Number(ordered[0]));
 await page.waitForFunction(()=>document.querySelector('.mm-hq .kc-cover-custom')?.src.startsWith('blob:'));
 const final=await read();assert.equal(final.knowledge.portal.cards.find(c=>c.id===1).coverFile.id,savedBanner.coverFile.id,'Banner survives restart');assert.equal(JSON.stringify(final.notes.filter(n=>n.body!=='Fictieve snelle inboxnotitie')),notes);assert.equal(await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1')),finance);assert.deepEqual(final.knowledge.collections,original.knowledge.collections,'Legacy artwork and collections are untouched');await page.evaluate(()=>window.MementoKnowledgeBridge.write(life=>{const card=life.knowledge.portal.cards.find(c=>c.name==='Recepten');card.link='https://www.notion.so/02f6147c45b14e00b240b02e69536903';}));await page.reload();await require('./enter-app.cjs')(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);await navigate(page,'life','notes');assert.equal(await (await openNotion(5)).getAttribute('href'),'https://www.notion.so/40d8bc13d1af817db914f03400ef8c07','Old built-in destination is replaced');await page.locator('[data-action=home]').click();assert.equal(await (await openNotion(1)).getAttribute('href'),'https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa?source=copy_link','Custom destination is preserved');await page.locator('[data-action=home]').click();checks.push('Portal: isolated config, staged order, cancel/save/restart, real Notion href, Inbox persistence and legacy data preservation');

 // Preserve the former collection-cover ZIP/IndexedDB contract on the current portal.
 const coverRoundtrip=await page.evaluate(async id=>{
  const life=JSON.parse(localStorage.getItem("compass_life_preview_v1"));
  const finance=JSON.parse(localStorage.getItem("uitgavenkompas_v1"));
  const store=window.MementoKnowledgeStore,backup=window.MementoCompleteBackup;
  const stored=await store.get(id);
  const archive=await backup.createArchive({life,finance},store);
  const restored=await backup.prepareArchive(archive.blob,store);
  const record=restored.files.find(f=>f.id===id);
  return {storedSize:stored?.blob?.size,restoredSize:record?.blob?.size,
   restoredHash:record?.hash,restoredCover:restored.life.knowledge.portal.cards.find(c=>c.id===1)?.coverFile?.id,
   sameLife:JSON.stringify(restored.life)===JSON.stringify(life),
   sameFinance:JSON.stringify(restored.finance)===JSON.stringify(finance)};
 },savedBanner.coverFile.id);
 assert.equal(coverRoundtrip.storedSize,png.length,"Portal cover bytes must be in IndexedDB");
 assert.equal(coverRoundtrip.restoredSize,png.length,"ZIP must restore the original image bytes");
 assert.equal(coverRoundtrip.restoredHash,savedBanner.coverFile.hash);
 assert.equal(coverRoundtrip.restoredCover,savedBanner.coverFile.id);
 assert(coverRoundtrip.sameLife&&coverRoundtrip.sameFinance,"Archive roundtrip preserves Life and Finance");
 checks.push("Current portal cover survives complete ZIP roundtrip with exact attachment ID and integrity");
 // Exercise existing note/recipe detail routes on the actual generated bundle, not portal mock markup.
 const beforeDetails=await read();
 await page.evaluate(()=>window.MementoKnowledge.showNote('visual-note'));
 const directEditor=page.locator('.kc-direct-editor');
 await directEditor.waitFor({state:'visible'});
 await touchTarget(page.locator('.kc-v3-passage>summary'));
 const optional=directEditor.locator(':scope>details.mg-fold');
 assert.equal(await optional.count(),1);
 assert.equal(await optional.locator('summary').innerText(),'Titel en tags · optioneel');
 assert.equal(await directEditor.locator('#kc-title').count(),1);
 assert.equal(await optional.locator('#kc-title').isVisible(),false);
 await optional.locator('summary').click();
 assert.equal(await optional.locator('#kc-title').inputValue(),'Ruimte voor een rustige week');
 await shot(page,'legacy-note-optional');
 await optional.locator('summary').click();
 assert.equal(await optional.locator('#kc-title').isVisible(),false);
 await page.evaluate(()=>window.MementoKnowledge.showNote('visual-recipe'));
 const cooking=page.locator('.kc-recipe [data-mg-cooking]'),readable=page.locator('.kc-readable');
 await cooking.waitFor({state:'visible'});
 assert.equal(await cooking.count(),1);
 assert.equal(await page.locator('.kc-recipe [data-mg-cook]').count(),3);
 for(const row of await page.locator('.kc-recipe .mg-recipe-check').all())await touchTarget(row);
 await touchTarget(page.locator('.kc-v3-passage>summary'));
 await cooking.click();
 assert.equal(await cooking.innerText(),'Normale weergave');
 assert.equal(await readable.evaluate(e=>e.classList.contains('mg-cooking')),true);
 await readable.locator('[data-mg-next-step]').click();
 assert.equal(await readable.locator('.mg-current-step').count(),1);
 await shot(page,'legacy-recipe-cooking');
 await cooking.click();
 assert.equal(await readable.evaluate(e=>e.classList.contains('mg-cooking')),false);
 await page.locator('[data-mg-recipe-scale]').selectOption('2');
 assert.equal(await cooking.count(),1);
 assert.equal((await page.locator('.mg-recipe-check').first().innerText()).trim(),'Aardappels · 1.200 g','Double the original 600 g with Dutch number formatting');
 await page.locator('[data-mg-recipe-scale]').selectOption('1');
 assert.deepEqual((await read()).notes,beforeDetails.notes,'Reading notes and cooking mode do not alter saved notes');
 assert.deepEqual((await read()).groceries,beforeDetails.groceries,'No grocery writes before explicit confirmation');
 assert.equal(await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1')),finance);
 await page.evaluate(()=>window.MementoKnowledge.open());
 await page.locator('#memento-hq-preview').waitFor();
 checks.push('Direct legacy optional title and recipe cooking interactions preserve data');
 const androidHref=await page.evaluate(()=>{
   const originalUserAgent=Object.getOwnPropertyDescriptor(navigator,'userAgent');
   const originalHasPending=window.MementoKnowledgePortal.hasPending;
   const existing=document.getElementById('memento-hq-preview');
   const parent=existing?.parentNode, next=existing?.nextSibling;
   existing?.remove(); // Avoid duplicate portal IDs while testing a standalone render.
   const sandbox=document.createElement('div');document.body.append(sandbox);
   try{
     Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/132 Mobile Safari/537.36'});
     const card={id:1,name:'Fictief hoofdkwartier',subtitle:'Test',cover:0,hidden:false,link:'https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'};
     const state={notes:[],knowledge:{collections:[],portal:{version:1,cards:[card]}}};
     window.MementoKnowledgePortal.mount(sandbox,{read:()=>state,write:()=>true});
     sandbox.querySelector('[data-atlas-destination="1"]').click();
     return sandbox.querySelector('a.mm-external')?.getAttribute('href');
   }finally{
     sandbox.remove();
     if(parent)parent.insertBefore(existing,next);
     if(originalUserAgent)Object.defineProperty(navigator,'userAgent',originalUserAgent);
     else delete navigator.userAgent;
     window.MementoKnowledgePortal.hasPending=originalHasPending;
   }
 });
 assert.equal(androidHref,'intent://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa#Intent;scheme=https;package=notion.id;S.browser_fallback_url='+encodeURIComponent('https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')+';end','Android headquarters must offer native Notion app with web fallback');
 checks.push('Android Notion intent anchor is rendered from a user-tappable headquarters card (physical-device handoff not covered)');
};
