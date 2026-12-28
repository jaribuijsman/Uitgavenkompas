"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const base=path.resolve(__dirname,".."),width=Number(process.env.JOURNAL_WIDTH||393),errors=[];
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,"http://localhost").pathname),file=path.resolve(base,"."+(name==="/"?"/index.html":name));
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader("Content-Type",({".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".png":"image/png",".json":"application/json"})[path.extname(file)]||"application/octet-stream");
 res.end(fs.readFileSync(file));
});
(async()=>{let browser;
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  browser=await chromium.launch({headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const context=await browser.newContext({viewport:{width,height:860},locale:"nl-NL",timezoneId:"Europe/Amsterdam",hasTouch:true,reducedMotion:"reduce",userAgent:"Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"});
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  await page.goto("http://127.0.0.1:"+server.address().port,{waitUntil:"domcontentloaded"});
  await require("./helpers/enter-app.cjs")(page,true);
  await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
  await page.locator("#lifeDayTrack").waitFor({state:"attached"});
  assert.equal(await page.locator(".memento-diary-shortcut,#lifeQuickForm,[data-d4-capture]").count(),0);
  const rects=await page.evaluate(()=>({
   widths:[...document.querySelectorAll(".dl-day-hero button")].map(button=>button.getBoundingClientRect().width),
   scroll:document.documentElement.scrollWidth,inner:innerWidth
  }));
  assert(rects.widths.length&&rects.widths.every(width=>width>=44),"Daglijn touch targets must remain usable");
  assert(rects.scroll<=rects.inner+1,"Horizontal overflow: "+JSON.stringify(rects));
  const manualHealth={version:1,sleepMinutes:320,steps:12000,sleepScore:72,restingHeartRateBpm:58,exerciseMinutes:30};
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')));
  // The current journal writes fragments. Existing journal notes and health
  // history must survive both new entries and searches without conversion.
  await page.evaluate(manualHealth=>{
   const core=window.MementoKnowledgeCore;
   if(!window.MementoKnowledgeBridge.write(life=>{
    core.migrateHierarchy(life);
    const collectionId=life.knowledge.collections.find(item=>item.special==='journal').id;
    core.saveJournal(life,{date:'2026-10-28',body:'',collectionId,manualHealth});
   }))throw Error('Could not save legacy journal fixture');
  },manualHealth);
  const legacy=life=>life.notes.find(n=>n.journal?.date==='2026-10-28');
  const before=legacy(await stored());
  assert.deepEqual(before.journal.manualHealth,manualHealth);
  assert.equal(before.journal.checkin,undefined);
  assert.equal(before.journal.selfCare,undefined);
  const openDiary=async()=>{
   await page.locator('#mementoQuickNav [data-memento-dest="life:quality"]').click();
   await page.locator('[data-mq="sub:journal-home"]').click();
   await page.locator('[data-mq="journal-mode:day"]').click();
   assert.equal(await page.locator('#lifeApp').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
   assert.equal(await page.locator('.kc-diary-selfcare,[data-kc-self-care],.kc-diary-checkin,[data-kc-checkin]').count(),0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  await openDiary();
  await page.locator('[data-mq="journal-compose:journal"]').click();
  const text='Dagboek zonder persoonlijke verzorging';
  await page.locator('[data-mq-form="observation"] textarea').fill(text);
  await page.locator('[data-mq-form="observation"] button[type=submit]').click();
  assert((await stored()).quality.observations.some(o=>o.text===text&&o.kind==='journal'));
  await page.reload({waitUntil:'domcontentloaded'});
  await require('./helpers/enter-app.cjs')(page,true);
  await openDiary();
  await page.locator('.mq-search-drawer summary').click();
  await page.locator('[data-journal-search]').fill(text);
  await page.getByText(text,{exact:true}).waitFor();
  assert.deepEqual(legacy(await stored()),before);
  assert.deepEqual(errors,[]);

  const dir=process.env.JOURNAL_SHOT_DIR;
  if(dir){fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,"health-no-selfcare-"+width+".png"),fullPage:true,animations:"disabled"});}
  console.log("JOURNAL_HEALTH_NO_SELFCARE_BROWSER_PASS "+JSON.stringify({width,rects}));
  await context.close();
 }catch(e){console.error("JOURNAL_SELFCARE_BROWSER_FAIL "+JSON.stringify({width,errors,error:String(e),stack:e.stack}));process.exitCode=1;}
 finally{if(browser)await browser.close();server.close();}
})();
