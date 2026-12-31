'use strict';
// Isolated local app only. Screenshots and measurements exercise the real dialog.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{emptyLife}=require('./helpers/storage-fixture.cjs'),enter=require('./helpers/enter-app.cjs');
const root=path.resolve(__dirname,'..'),out='/tmp/memento-grocery-import/after',KEY='compass_life_preview_v1';fs.mkdirSync(out,{recursive:true});
const ordinary={id:'ordinary-tomato',title:'Tomaat',quantity:'6 stuks',category:'Eigen categorie',list:'groceries',favorite:true,needed:true,bought:false,deletedAt:'',notes:'Fictief bewaarproduct'};
const initial={...emptyLife(),groceries:[ordinary]},text='2 Tomaat\n1,5 liter bouillon\nZout naar smaak\n**Optioneel**\n100 ml room';
const report={checks:[],geometry:[],errors:[]};
const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname;if(name==='/__seed__'){res.end('<!doctype html><title>Isolated fixture</title>');return}const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});
async function nav(page,view){if(page.viewportSize().width>800){await page.locator('#lifeNavigation [data-life-view="'+view+'"]').click();return}await page.locator('[data-memento-menu="open"]').click();await page.locator('#mementoMenuGrid [data-memento-dest="life:'+view+'"]').click();}
async function geometry(page,width,state){
 const result=await page.evaluate(()=>{const panel=document.querySelector('#lifeDialogPanel'),box=panel.getBoundingClientRect(),footer=panel.querySelector('.life-dialog-footer').getBoundingClientRect(),dialog=document.querySelector('#lifeDialog');return {width:innerWidth,height:innerHeight,visualHeight:visualViewport?.height,documentWidth:document.documentElement.scrollWidth,dialog:{top:dialog.getBoundingClientRect().top,bottom:dialog.getBoundingClientRect().bottom,scrollTop:dialog.scrollTop},panel:{left:box.left,right:box.right,bottom:box.bottom,maxHeight:getComputedStyle(panel).maxHeight},footer:{top:footer.top,bottom:footer.bottom},buttons:[...panel.querySelectorAll('.life-dialog-footer button,.life-close')].map(b=>{const r=b.getBoundingClientRect();return {text:b.textContent,width:r.width,height:r.height}})};});
 assert(result.documentWidth<=width+1,JSON.stringify(result));assert(result.panel.left>=-1&&result.panel.right<=width+1);assert(result.footer.bottom<=result.height+1,JSON.stringify({state,...result}));assert(result.buttons.every(b=>b.width>=44&&b.height>=44));report.geometry.push({state,...result});
 await page.screenshot({path:path.join(out,`${width}-${state}.png`),animations:'disabled'});
 if(process.env.MEMENTO_GROCERY_INLINE==='1'&&width===393&&['review','keyboard-height','storage-error'].includes(state)){
  const b64=(await page.screenshot({type:'jpeg',quality:70,animations:'disabled'})).toString('base64'),count=Math.ceil(b64.length/6000);
  for(let i=0;i<count;i++)console.log(`GROCERY_VISUAL_IMAGE ${width} ${state} ${i}/${count} ${b64.slice(i*6000,(i+1)*6000)}`);
 }
}
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const width of [360,393,412,1280]){
  const context=await browser.newContext({viewport:{width,height:852},hasTouch:true,locale:'nl-NL',reducedMotion:'reduce'});await context.route('https://**/*',r=>r.abort());const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(url+'/__seed__');await page.evaluate(({initial,KEY})=>localStorage.setItem(KEY,JSON.stringify(initial)),{initial,KEY});await page.goto(url,{waitUntil:'domcontentloaded'});await enter(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);await nav(page,'groceries');
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  await page.locator('.shopping-list-menu>summary').click();
  await page.locator('[data-shopping-import]').click();await page.locator('#recipeImportText').fill('https://notion.so/private');await page.locator('#recipeImportConfirm').click();assert.match(await page.locator('#recipeImportError').innerText(),/Plak/);assert.deepEqual((await stored()).groceries,[ordinary]);
  await page.locator('#recipeImportText').fill(text);await page.locator('#recipeImportTitle').fill('Fictieve soep');await geometry(page,width,'input');await page.locator('#recipeImportConfirm').click();assert.equal(await page.locator('.shopping-import-row').count(),4);assert.equal(await page.locator('#recipeImportConfirm').innerText(),'Voeg 3 toe');assert.equal(await page.locator('[data-import-row="3"][data-import-field=selected]').isChecked(),false);
  await page.locator('#recipeImportFactor').selectOption('2');assert.equal(await page.locator('#recipeAmount1').inputValue(),'3 liter');assert.match(await page.locator('.shopping-import-row').nth(2).innerText(),/Niet meegeschaald/);
  await page.locator('#recipeCategory0').selectOption('Groente & fruit');await geometry(page,width,'review');
  await page.locator('.shopping-import-source summary').last().click();await page.locator('.shopping-import-source').last().scrollIntoViewIfNeeded();await geometry(page,width,'review-end');
  if(width===393){await page.setViewportSize({width,height:460});await page.locator('#recipeName3').focus();await page.waitForFunction(()=>{const field=document.activeElement,b=field.closest('.life-dialog-body').getBoundingClientRect(),r=field.getBoundingClientRect(),footer=document.querySelector('#lifeDialog .life-dialog-footer').getBoundingClientRect();return r.top>=b.top&&r.bottom<=b.bottom&&footer.bottom<=innerHeight+1});await geometry(page,width,'keyboard-height');await page.setViewportSize({width,height:852});}
  await page.locator('#recipeAmount0').fill('5 stuks');await page.locator('#recipeCategory0').selectOption('Overig');
  await page.locator('[data-recipe-import-back]').click();assert.equal(await page.locator('#recipeImportText').inputValue(),text);await page.locator('#recipeImportConfirm').click();assert.equal(await page.locator('#recipeAmount0').inputValue(),'5 stuks');assert.equal(await page.locator('#recipeCategory0').inputValue(),'Overig');await page.locator('#recipeAmount0').fill('4');await page.locator('#recipeImportFactor').selectOption('2');
  // A real quota error must preserve the whole review without writing a subset.
  if(width===393){await page.evaluate(()=>{window.fixtureSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='compass_life_preview_v1')throw Error('Quota fixture');return window.fixtureSetItem.call(this,k,v)}});await page.locator('#recipeImportConfirm').click();assert.match(await page.locator('#recipeImportError').innerText(),/Niet opgeslagen/);assert.deepEqual((await stored()).groceries,[ordinary]);await geometry(page,width,'storage-error');await page.evaluate(()=>{Storage.prototype.setItem=window.fixtureSetItem});}
  await page.locator('#recipeImportConfirm').click();await page.locator('#lifeDialog').waitFor({state:'hidden'});let state=await stored();assert.equal(state.groceries.length,4);assert.deepEqual(state.groceries.find(g=>g.id===ordinary.id),ordinary);const item=state.groceries.find(g=>g.origin==='notion-recipe'&&g.title==='Tomaat');assert(item);assert.equal(item.quantity,'4');
  await page.locator('.shopping-modebar [data-shopping-mode=shop]').click();assert.equal(await page.locator('.shopping-row[data-order-id="'+item.id+'"]').count(),1);await page.locator('[data-life-grocery-edit="'+item.id+'"]').first().click();await page.locator('#lifeProductCategory').selectOption('Overig');await page.locator('[form=lifeGroceryForm]').click();state=await stored();assert.equal(state.groceries.find(g=>g.id===item.id).category,'Overig');assert.deepEqual(state.groceries.find(g=>g.id===ordinary.id),ordinary);
  await page.reload({waitUntil:'domcontentloaded'});await enter(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);await nav(page,'groceries');assert((await stored()).groceries.some(g=>g.id===item.id));
  const finish=async()=>{const before=await stored();await page.locator('[data-life-bought="'+item.id+'"]').click();assert.deepEqual(await stored(),before);await page.locator('[data-trip-finish]:visible').click();await page.locator('[form=shoppingTripFinishForm]').click();await page.locator('#lifeDialog').waitFor({state:'hidden'});assert(!(await stored()).groceries.some(g=>g.id===item.id));};
  await finish();assert.deepEqual((await stored()).groceries.find(g=>g.id===ordinary.id),ordinary);
  await page.locator('[data-life-action=undo]').click();assert((await stored()).groceries.some(g=>g.id===item.id));await finish();
  await page.locator('[data-shopping-section=saved]').click();const remainingImports=(await stored()).groceries.filter(g=>g.origin==='notion-recipe');for(const row of remainingImports)assert.equal(await page.locator('.shopping-row[data-order-id="'+row.id+'"]').count(),0);assert.equal(await page.locator('.shopping-row[data-order-id="'+ordinary.id+'"]').count(),1);
  await page.locator('[data-shopping-section=list]').click();await page.locator('#lifeShoppingInput').fill('Tomaat');assert.equal(await page.locator('#shoppingSuggestions button').count(),1);await page.locator('#lifeShoppingInput').fill('');
  await page.locator('.shopping-list-menu>summary').click();
  await page.locator('[data-shopping-import]').click();await page.locator('#recipeImportText').fill('2 Tomaat');await page.locator('#recipeImportConfirm').click();await page.locator('#recipeImportConfirm').click();assert.equal((await stored()).groceries.filter(g=>g.origin==='notion-recipe'&&g.title==='Tomaat').length,1);
  // Stock is optional metadata on ordinary catalogue products; one-off recipe rows stay independent.
  await page.locator('[data-shopping-section=stock]').click();
  assert.match(await page.locator('#lifeGroceryResults').innerText(),/Je voorraad is nog leeg/);
  await page.locator('#lifeShoppingForm [data-stock-new]').click();
  await page.locator('#lifeStockTitle').fill('Fictieve pesto');
  await page.locator('#lifeStockAmount').fill('2.5');
  await page.locator('#lifeStockUnit').selectOption('potten');
  await page.locator('#lifeStockLocation').selectOption('fridge');
  await page.locator('#lifeStockOpened').fill('2026-11-01');
  await page.locator('#lifeStockExpiry').fill('2026-11-08');
  await page.locator('#lifeStockNotes').fill('Geopende testpot');
  if(width===393)await geometry(page,width,'stock-editor');
  await page.locator('[form=lifeStockForm]').click();
  await page.locator('#lifeDialog').waitFor({state:'hidden'});
  let stocked=(await stored()).groceries.find(g=>g.title==='Fictieve pesto');
  assert(stocked&&stocked.stock?.length===1);
  assert.equal(stocked.stock[0].amount,2.5);
  assert.equal(stocked.stock[0].openedAt,'2026-11-01');
  assert.deepEqual((await stored()).groceries.find(g=>g.id===ordinary.id),ordinary);
  assert.equal(await page.locator('.shopping-stock-row').count(),1);
  await page.locator('[data-stock-filter=freezer]').click();
  assert.equal(await page.locator('.shopping-stock-row').count(),0);
  await page.locator('[data-stock-filter=all]').click();
  await page.locator('.shopping-stock-product-head [data-stock-add]').click();
  await page.locator('#lifeStockAmount').fill('1');
  await page.locator('#lifeStockLocation').selectOption('pantry');
  await page.locator('#lifeStockOpened').fill('');
  await page.locator('[form=lifeStockForm]').click();
  await page.locator('#lifeDialog').waitFor({state:'hidden'});
  stocked=(await stored()).groceries.find(g=>g.title==='Fictieve pesto');
  assert.equal(stocked.stock.length,2,'Two lots must be independently stored');
  await page.locator('[data-stock-filter=fridge]').click();
  assert.equal(await page.locator('.shopping-stock-row').count(),1);
  await page.locator('.shopping-stock-row summary').click();
  await page.locator('[data-stock-use]').click();
  await page.locator('#lifeStockUsed').fill('1.5');
  await page.locator('[form=lifeStockUseForm]').click();
  await page.locator('#lifeDialog').waitFor({state:'hidden'});
  stocked=(await stored()).groceries.find(g=>g.title==='Fictieve pesto');
  assert(stocked.stock.some(r=>r.amount===1&&r.location==='fridge'));
  assert(stocked.stock.some(r=>r.amount===1&&r.location==='pantry'));
  await page.reload({waitUntil:'domcontentloaded'});await enter(page);await nav(page,'groceries');
  await page.locator('[data-shopping-section=stock]').click();
  assert.equal(await page.locator('.shopping-stock-row').count(),2);
  assert.deepEqual((await stored()).groceries.find(g=>g.id===ordinary.id),ordinary);
  // The existing product editor must not silently convert stocked groceries to purchases.
  await page.locator('[data-shopping-section=saved]').click();
  await page.locator('[data-life-grocery-edit="'+stocked.id+'"]').first().click();
  await page.locator('#lifeProductList').selectOption('purchases');
  await page.locator('[form=lifeGroceryForm]').click();
  assert.equal((await stored()).groceries.find(g=>g.id===stocked.id).list,'groceries');
  await page.locator('[data-life-close]').first().click();
  await page.locator('[data-shopping-section=stock]').click();
  assert.equal(await page.locator('.shopping-stock-row').count(),2);
  // The receiver is unchanged; URL-only shares remain editable link concepts.
  await page.goto(url+'/?memento-share=1&text='+encodeURIComponent('https://example.test/recept'),{waitUntil:'domcontentloaded'});await enter(page);await page.waitForFunction(()=>window.MementoKnowledge?.hasPending());assert(!(await stored()).groceries.some(g=>g.title.includes('https://example.test')));
  report.checks.push({width,pasteReviewScale:true,oneOffCheckbox:true,ordinaryProductPreserved:true,categoryAndReload:true,catalogueExcluded:true,repeatedImport:true,sharedLinkRegression:true});await context.close();
 }
 assert.deepEqual(report.errors,[]);console.log('PASS recipe import journeys at 360/393/412/1280px, editable aisle, quota rollback, reload, independent checkbox and undo');
 }catch(e){report.failure=String(e);console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();server.close();}})();
