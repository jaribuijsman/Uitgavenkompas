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
  const context=await browser.newContext({viewport:{width,height:860},locale:"nl-NL",timezoneId:"Europe/Amsterdam",hasTouch:true,reducedMotion:"reduce",permissions:["clipboard-read","clipboard-write"],userAgent:"Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"});
  // Deterministic speech adapter; the real editor and storage are exercised.
  await context.addInitScript(()=>{
   window.__diarySpeech=[];
   window.SpeechRecognition=class {
    start(){window.__diarySpeech.push(this);this.onstart?.();}
    stop(){this.onend?.();}
    emit(final,...phrases){this.onresult?.({resultIndex:0,results:phrases.map(text=>({0:{transcript:text},isFinal:final}))});}
    end(){this.onend?.();}
   };
   window.webkitSpeechRecognition=window.SpeechRecognition;
  });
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
  const openDiary=async()=>{
   await page.locator('[data-memento-menu="open"]').click();
   await page.locator('#mementoMenuGrid [data-memento-dest="life:quality"]').click();
   await page.locator('[data-mq="sub:diary"]').click();
   await page.getByRole("textbox",{name:"Dagboektekst"}).waitFor();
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
  await page.locator("#lifeDayTrack").waitFor({state:"attached"});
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
  await page.locator("#lifeDayTrack").waitFor({state:"attached"});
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

  // Preserve the still-current diary contracts from the retired V1 journey.
  const diaryText=page.getByRole("textbox",{name:"Dagboektekst"});
  const speech=page.locator('[data-kc="journal-speech"]');
  await diaryText.fill("Fictieve dagboektekst");
  await page.evaluate(()=>navigator.clipboard.writeText("Fictieve eerdere clipboardwaarde"));
  await page.locator('[data-kc="quality-journal-tool"][data-id="options"]').click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),"Fictieve eerdere clipboardwaarde","Opening options must not share diary text");
  await page.locator('[data-kc="journal-ai-copy"]').click();
  await page.waitForFunction(()=>document.querySelector("#kc-ai-status")?.textContent.includes("Opdracht gekopieerd"));
  const prompt=await page.evaluate(()=>navigator.clipboard.readText());
  assert.match(prompt,/Fictieve dagboektekst/);
  assert.match(prompt,/Verzin niets/);
  assert.match(await page.locator(".kc-diary-ai a").getAttribute("href"),/package=com.openai.chatgpt/);
  await page.locator('[data-kc="quality-journal-tool"][data-id="options"]').click();
  await speech.click();
  await page.waitForFunction(()=>window.__diarySpeech.length===1);
  assert.equal(await speech.getAttribute("aria-pressed"),"true");
  assert.equal(await page.evaluate(()=>window.__diarySpeech[0].continuous),false);
  await page.evaluate(()=>window.__diarySpeech[0].emit(false,"Ik","Ik was","Ik was bij mijn werk"));
  assert.equal(await diaryText.inputValue(),"Fictieve dagboektekst Ik was bij mijn werk");
  await page.evaluate(()=>window.__diarySpeech[0].emit(true,"Ik","Ik was","Ik was bij mijn werk"));
  assert.equal(await diaryText.inputValue(),"Fictieve dagboektekst Ik was bij mijn werk");
  await page.evaluate(()=>window.__diarySpeech[0].end());
  await page.waitForFunction(()=>window.__diarySpeech.length===2);
  await page.evaluate(()=>window.__diarySpeech[1].emit(true,"en daarna naar huis"));
  assert.match(await diaryText.inputValue(),/Ik was bij mijn werk en daarna naar huis$/);
  await speech.click();
  assert.equal(await speech.getAttribute("aria-pressed"),"false");
  await speech.click();
  await page.waitForFunction(()=>window.__diarySpeech.length===3);
  await page.evaluate(()=>window.__diarySpeech[2].emit(false,"Tot","Tot slot nog wat"));
  await speech.click();
  assert.match(await diaryText.inputValue(),/Tot slot nog wat$/);
  await speech.click();
  await page.waitForFunction(()=>window.__diarySpeech.length===4);
  await page.evaluate(()=>window.__diarySpeech[3].emit(false,"Niet","Niet bewaren"));
  await diaryText.fill("Mijn handmatige dagboekcorrectie");
  assert.equal(await diaryText.inputValue(),"Mijn handmatige dagboekcorrectie");
  assert.equal(await speech.getAttribute("aria-pressed"),"false");
  // A short viewport approximates an IME, not a physical Android keyboard.
  await diaryText.focus();
  await page.setViewportSize({width,height:460});
  await page.waitForFunction(()=>document.body.classList.contains("memento-diary-keyboard"));
  assert.equal(await page.locator("#mementoQuickNav").evaluate(el=>getComputedStyle(el).display),"none");
  assert(await diaryText.evaluate(el=>el.getBoundingClientRect().height<300));
  await page.setViewportSize({width,height:860});
  await diaryText.blur();
  await page.waitForFunction(()=>!document.body.classList.contains("memento-diary-keyboard"));
  await page.locator('[data-kc="quality-journal-exit"]').click();
  const diaryRecords=(await stored()).notes.filter(n=>n.journal?.date==="2026-10-28");
  assert.equal(diaryRecords.length,1,"Dictation and manual editing must not duplicate the day");
  assert.equal(diaryRecords[0].id,healthNote.id);
  assert.equal(diaryRecords[0].body,"Mijn handmatige dagboekcorrectie");
  assert.equal(diaryRecords[0].journal.manualHealth.sleepMinutes,320);
  assert.equal(diaryRecords[0].journal.manualHealth.steps,13456);
  await page.locator('[data-mq="sub:diary"]').click();
  await page.locator('[data-kc="quality-journal-history"]').click();
  await page.locator('[data-kc-input="journal-search"]').fill("Mijn handmatige dagboekcorrectie");
  await page.locator('[data-kc="journal-open"]').click();
  assert.equal(await diaryText.inputValue(),"Mijn handmatige dagboekcorrectie");
  assert.deepEqual(errors,[]);

  const dir=process.env.JOURNAL_SHOT_DIR;
  if(dir){fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,"health-no-selfcare-"+width+".png"),fullPage:true,animations:"disabled"});}
  console.log("JOURNAL_HEALTH_NO_SELFCARE_BROWSER_PASS "+JSON.stringify({width,rects}));
  await context.close();
 }catch(e){console.error("JOURNAL_SELFCARE_BROWSER_FAIL "+JSON.stringify({width,errors,error:String(e),stack:e.stack}));process.exitCode=1;}
 finally{if(browser)await browser.close();server.close();}
})();
