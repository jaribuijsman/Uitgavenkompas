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
  await page.locator("#lifeQuickForm").waitFor({state:"attached"});
  // Dagboek remains reachable through Notities, but was deliberately removed
  // from the quick-entry card in the approved Notitie / Afspraak / Taak design.
  assert.equal(await page.locator(".memento-diary-shortcut").count(),0);
  assert.deepEqual(await page.locator("[data-life-quick-kind]").allTextContents(),["Notitie","Afspraak","Taak"]);
  if(!await page.locator('#lifeQuickForm').isVisible())await page.locator('[data-d4-capture]').click();
  const rects=await page.evaluate(()=>({
   widths:[...document.querySelectorAll(".memento-capture-kinds button")].map(b=>b.getBoundingClientRect().width),
   scroll:document.documentElement.scrollWidth,inner:innerWidth
  }));
  assert(rects.widths.every(w=>w>=44),"Quick-entry touch targets must remain usable: "+JSON.stringify(rects));
  assert(rects.scroll<=rects.inner+1,"Horizontal overflow: "+JSON.stringify(rects));
  const openDiary=async()=>{
   await page.locator('[data-memento-menu="open"]').click();
   await page.locator('#mementoMenuGrid [data-memento-dest="life:notes"]').click();
   await page.evaluate(()=>window.MementoKnowledge.showJournal(window.MementoKnowledgeCore.journalDate()));
   await page.locator("#kc-body").waitFor();
  };
  await openDiary();
  assert.equal(await page.locator(".kc-diary-selfcare").count(),0,"No personal-care card should appear");
  assert.equal(await page.locator("[data-kc-self-care]").count(),0);
  assert.equal(await page.locator('[data-kc="journal-selfcare-done"]').count(),0);
  assert.equal(await page.locator(".kc-diary-checkin").count(),0);
  assert.equal(await page.locator("[data-kc-checkin]").count(),0);
  assert.equal(await page.locator('[data-kc="journal-mood"]').count(),0);
  assert.match(await page.locator(".kc-diary-health>summary").innerText(),/Gezondheid & welzijn/);
  assert.equal(await page.locator(".kc-diary-health-body>p").count(),0);
  assert.equal(await page.locator(".kc-diary-health").count(),1);
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("compass_life_preview_v1")));
  assert.equal(await page.locator('.mq-journal-v4').count(),1);
  assert.equal(await page.locator('.j4-switch [aria-pressed="true"]').innerText(),'Schrijven');
  assert.equal(await page.locator('.j4-tools .j4-tool').count(),3);
  assert.equal(await page.locator('#j4-health').isVisible(),false);
  const layout=await page.evaluate(()=>({header:document.querySelector('.life-page-head').getBoundingClientRect().height,background:getComputedStyle(document.getElementById('lifeApp')).backgroundImage,active:getComputedStyle(document.querySelector('.j4-switch [aria-pressed="true"]')).backgroundColor}));
  assert.equal(layout.header,0,'No duplicate Life heading in the editor');assert.equal(layout.background,'none');assert.equal(layout.active,'rgb(199, 227, 188)');
  await page.locator("#kc-body").fill("Dagboek zonder persoonlijke verzorging");
  await page.waitForFunction(()=>{const life=JSON.parse(localStorage.getItem("compass_life_preview_v1")||"{}");return life.notes?.some(n=>n.body==="Dagboek zonder persoonlijke verzorging"&&!n.journal?.selfCare);});
  await page.reload({waitUntil:"domcontentloaded"});
  await require("./helpers/enter-app.cjs")(page,true);
  await page.locator("#lifeQuickForm").waitFor({state:"attached"});
  await openDiary();
  assert.equal(await page.locator(".kc-diary-selfcare").count(),0);
  assert.equal(await page.locator("#kc-body").inputValue(),"Dagboek zonder persoonlijke verzorging");
  // Het dagboek van 28 oktober krijgt de slaap van 27 op 28 oktober.
  await page.evaluate(()=>window.MementoKnowledge.showJournal("2026-10-28"));
  await page.locator("#kc-body").waitFor();
  await page.locator('[data-kc="quality-journal-tool"][data-id="health"]').click();
  assert.equal(await page.locator(".kc-diary-health").getAttribute("open"),"");
  const healthLink=page.locator(".kc-diary-health-link");
  assert.match(await healthLink.innerText(),/Open Samsung Health/);
  const launchURL=await healthLink.getAttribute("href");
  assert.match(launchURL,/^intent:\/\/shealth\.samsung\.com\/deepLink\?sc_id=app\.main#Intent;scheme=https;/);
  assert(!launchURL.includes("play.google.com"),"An installed Samsung Health app must not redirect to Play Store");
  
  await page.locator('[data-kc-manual-health="sleepHours"]').fill("5");
  await page.locator('[data-kc-manual-health="sleepRestMinutes"]').fill("20");
  await page.locator('[data-kc-manual-health="steps"]').fill("12000");
  await page.locator('[data-kc-manual-health="sleepScore"]').fill("72");
  await page.locator('[data-kc-manual-health="restingHeartRateBpm"]').fill("58");
  await page.locator('[data-kc-manual-health="exerciseMinutes"]').fill("30");
  await page.waitForFunction(()=>{
   const life=JSON.parse(localStorage.getItem("compass_life_preview_v1")||"{}");
   const n=life.notes?.find(n=>n.journal?.date==="2026-10-28");
   return n?.journal?.manualHealth?.steps===12000&&n.journal.manualHealth.sleepMinutes===320&&!n.journal.checkin;
  });
  const healthNote=(await stored()).notes.find(n=>n.journal?.date==="2026-10-28");
  assert.deepEqual(healthNote.journal.manualHealth,{version:1,sleepMinutes:320,steps:12000,sleepScore:72,restingHeartRateBpm:58,exerciseMinutes:30});
  assert.equal(healthNote.journal.checkin,undefined);
  assert.equal(healthNote.journal.health,undefined);
  assert.equal(healthNote.body,"");
  let viewport=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,inner:innerWidth}));
  assert(viewport.scroll<=viewport.inner+1,"Health editor horizontal overflow: "+JSON.stringify(viewport));
  await page.reload({waitUntil:"domcontentloaded"});
  await require("./helpers/enter-app.cjs")(page,true);
  // De notitiemodule wordt pas gemount nadat de Leven-weergave is geopend.
  await page.locator("#lifeQuickForm").waitFor({state:"attached"});
  await openDiary();
  await page.evaluate(()=>window.MementoKnowledge.showJournal("2026-10-28"));
  await page.locator('[data-kc="quality-journal-tool"][data-id="health"]').click();
  assert.equal(await page.locator(".kc-diary-health").getAttribute("open"),"");
  assert.equal(await page.locator('[data-kc-manual-health="sleepHours"]').inputValue(),"5");
  assert.equal(await page.locator('[data-kc-manual-health="steps"]').inputValue(),"12000");
  await page.locator('[data-kc-manual-health="steps"]').fill("");
  await page.waitForFunction(()=>{
   const life=JSON.parse(localStorage.getItem("compass_life_preview_v1")||"{}");
   const m=life.notes?.find(n=>n.journal?.date==="2026-10-28")?.journal?.manualHealth;
   return m?.sleepMinutes===320&&m.steps===undefined;
  });
  // Invalid invoer mag het formulier niet sluiten of de getypte tekst weggooien.
  await page.locator('[data-kc-manual-health="steps"]').fill("-1");
  await page.locator('[data-kc="quality-journal-exit"]').click();
  assert.equal(await page.locator('[data-kc-manual-health="steps"]').inputValue(),"-1");
  await page.locator('[data-kc-manual-health="steps"]').fill("13456");
  await page.waitForFunction(()=>{
   const life=JSON.parse(localStorage.getItem("compass_life_preview_v1")||"{}");
   return life.notes?.find(n=>n.journal?.date==="2026-10-28")?.journal?.manualHealth?.steps===13456;
  });
  // Exit must flush a just-edited body without waiting for the debounce timer.
  await page.locator('#kc-body').fill('Direct afsluiten bewaart mijn tekst');
  await page.locator('[data-kc="quality-journal-exit"]').click();
  assert.equal(await page.locator('#lifeApp').getAttribute('data-life-view'),'quality');
  assert.equal(await page.locator('.mq-home').count(),1);
  assert.equal((await stored()).notes.find(n=>n.journal?.date==='2026-10-28').body,'Direct afsluiten bewaart mijn tekst');
  await page.locator('[data-mq="sub:diary"]').click();
  await page.locator('[data-kc="quality-journal-history"]').click();
  await page.locator('[data-kc-input="journal-search"]').fill('Direct afsluiten bewaart mijn tekst');
  assert.equal(await page.locator('[data-kc="journal-open"]').count(),1);
  await page.locator('[data-kc="journal-open"]').click();
  assert.equal(await page.locator('#kc-body').inputValue(),'Direct afsluiten bewaart mijn tekst');
  assert.deepEqual(errors,[]);

  const dir=process.env.JOURNAL_SHOT_DIR;
  if(dir){fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,"health-no-selfcare-"+width+".png"),fullPage:true,animations:"disabled"});}
  console.log("JOURNAL_HEALTH_NO_SELFCARE_BROWSER_PASS "+JSON.stringify({width,rects}));
  await context.close();
 }catch(e){console.error("JOURNAL_SELFCARE_BROWSER_FAIL "+JSON.stringify({width,errors,error:String(e),stack:e.stack}));process.exitCode=1;}
 finally{if(browser)await browser.close();server.close();}
})();
