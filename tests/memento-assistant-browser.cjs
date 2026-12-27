/* Focused mobile smoke: assistant export, preview, batch apply and undo. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{task}=require('./helpers/storage-fixture.cjs');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/__seed__'){res.end('<!doctype html><title>Fixture</title>');return;}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 res.end(fs.readFileSync(file));
});
(async()=>{
 fs.mkdirSync('settings-qa',{recursive:true});
 let browser;
 try{
  await new Promise((done,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',done);});
  browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
  const fixture=await require('./helpers/visual-fixture.cjs').fixture();
  fixture.life.tasks=[{...task('assistant-t1','Kattenbak schoonmaken'),category:'Persoonlijk',room:'Hele huis',kind:'task',repeat:'none',repeatDays:4,date:'2026-10-30',priority:false}];
  const port=server.address().port,origin='http://127.0.0.1:'+port;
  for(const width of [360,393,412]){
   const context=await browser.newContext({viewport:{width,height:800},acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(origin+'/__seed__');
   await page.evaluate(data=>{localStorage.setItem('compass_life_preview_v1',JSON.stringify(data.life));localStorage.setItem('uitgavenkompas_v1',JSON.stringify(data.finance));},fixture);
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
   // Navigate through the same mobile controls used by the user.
   await page.locator('#ms-continue').click();
   await page.locator('[data-memento-menu="open"]').click();
   if(await page.evaluate(()=>document.body.dataset.compassArea)!=='life')
    await page.locator('[data-memento-switch="life"]').click();
   await page.locator('#mementoMenuSettings[data-memento-dest="life:backup"]').click();
   const diagnostic=await page.evaluate(()=>({
    area:document.body.dataset.compassArea,
    view:document.querySelector('#lifeApp')?.dataset.lifeView,
    pinLocked:document.body.classList.contains('pin-locked'),
    portalVisible:document.querySelector('#pinLock')?.classList.contains('visible'),
    display:getComputedStyle(document.querySelector('#lifeApp')).display,
    visibility:getComputedStyle(document.querySelector('#lifeApp')).visibility
   }));
   assert.equal(diagnostic.area,'life',JSON.stringify(diagnostic));
   assert.equal(diagnostic.view,'backup',JSON.stringify(diagnostic));
   assert.equal(diagnostic.pinLocked,false,JSON.stringify(diagnostic));
   const shot=async name=>{await page.screenshot({path:'settings-qa/'+width+'-'+name+'.png',animations:'disabled'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');};
   if(width===393){
    await shot('settings-home');
    for(const id of ['appearance','backup','privacy','trash']){
     await page.locator('#mementoSettingsLife [data-ms-target="'+id+'"]').click();await shot('life-'+id);if(id==='appearance'){const positions=await page.locator('#mementoSettingsLife [data-ms-theme]').evaluateAll(nodes=>nodes.map(x=>Math.round(x.getBoundingClientRect().top)));assert.equal(new Set(positions).size,1,'theme choices must share one row');}
     await page.locator('#mementoSettingsLife [data-ms-page="'+id+'"] [data-ms-back]').click();
    }
   }
   await page.locator("#mementoSettingsLife [data-ms-target=assistant]").click();
   await shot('assistant-home');
   const assistant=page.locator('#mementoAssistant');
   await assistant.waitFor({state:'visible'});
   assert.equal(await assistant.count(),1);
   await page.locator('[data-ma-purpose="Weekreflectie"]').click();
   assert.equal(await page.locator('[data-ma-part="journal"]').isChecked(),false);
   if(width===393)await shot('assistant-selection');
   await page.locator('[data-ma="preview"]').click();
   if(width===393)await shot('assistant-preview');
   await page.locator('[data-ma="export"]').click();
   assert.match(await page.locator('#ma-status').innerText(),/Bevestig eerst/);
   await page.locator('#ma-consent').check();
   const download=page.waitForEvent('download');
   await page.locator('[data-ma="export"]').click();
   const file=await download;
   assert.match(file.suggestedFilename(),/memento-analyse/);
   const payload=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
   assert.ok(payload.instruction);
   assert.ok(!Object.hasOwn(payload.data||{},'journal'));
   await page.locator('[data-ma-view="preview"] [data-ma-open="compose"]').first().click();
   await page.locator('[data-ma-view="compose"] [data-ma-open="home"]').click();
   await page.locator('[data-ma-open="import"]').click();
   const proposal={format:'memento-life-assistant-proposal',version:1,changes:[{type:'task',id:'assistant-t1',set:{category:'Huishouden',kind:'routine',repeat:'weekly'},expected:{category:'Persoonlijk',kind:'task',repeat:'none'},reason:'Regelmatig onderhoud'}]};
   await page.locator('#ma-file').setInputFiles({name:'advies.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(proposal))});
   await page.getByRole('button',{name:/Geselecteerde wijzigingen verwerken/}).click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks[0].category==='Huishouden');
   assert.equal(await page.locator('#mementoAssistant').count(),1);
   if(await page.locator('[data-ma-view="import"]').isVisible())await page.locator('[data-ma-view="import"] [data-ma-open="home"]').click();
   await page.locator('#ma-undo').click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks[0].category==='Persoonlijk');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await shot('assistant-restored');
   if(width===393){
    await page.locator('#mementoSettingsLife [data-ms-page=assistant] [data-ms-back]').click();
    await page.locator('#mementoSettingsLife [data-ms-target=personal]').click();
    await page.locator('#mementoSettingsFinance [data-ms-page=personal]:not([hidden])').waitFor();
    await shot('personal');
    await page.locator('#mementoSettingsFinance [data-ms-page=personal] [data-ms-back]').click();
    for(const id of ['finance','salary']){
     await page.locator('#mementoSettingsFinance [data-ms-target="'+id+'"]').click();await page.waitForTimeout(100);await shot(id);assert(await page.locator('#mementoSettingsFinance [data-ms-page="'+id+'"] h2').evaluate(el=>el.getBoundingClientRect().top>=0),'settings heading must be visible');
     await page.locator('#mementoSettingsFinance [data-ms-page="'+id+'"] [data-ms-back]').click();
    }
   }
   assert.equal(errors.length,0,'browser errors: '+errors.join('; '));
   await context.close();
   console.log('PASS assistant at '+width+'px');
  }
 }finally{await browser?.close();await new Promise(done=>server.close(done));}
})().catch(e=>{console.error(e);process.exitCode=1;});
