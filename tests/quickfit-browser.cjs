"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),width=Number(process.env.MEMENTO_TEST_WIDTH||393),checks=[],errors=[];
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost"),name=url.pathname==="/"?"/index.html":url.pathname,file=path.resolve(root,"."+name);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader("Content-Type",({".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png",".webp":"image/webp",".json":"application/json"})[path.extname(file)]||"application/octet-stream");
 res.end(fs.readFileSync(file));
});
(async()=>{let browser;
 try{
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok)});
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const context=await browser.newContext({viewport:{width,height:830},locale:"nl-NL",timezoneId:"Europe/Amsterdam",hasTouch:true,reducedMotion:"reduce"});
  await context.route("https://**/*",r=>r.abort());
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
  const url="http://127.0.0.1:"+server.address().port;
  await page.goto(url,{waitUntil:"domcontentloaded"});
 await require('./helpers/enter-app.cjs')(page,true);
  await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("compass_life_preview_v1")));
  const nav=async(dest)=>{await page.locator('[data-memento-menu="open"]').click();await page.locator('#mementoMenuGrid [data-memento-dest="life:'+dest+'"]').click()};
  await nav("fitness");
  await page.locator('#mementoFitness .ft-tabs [data-id=plan]').click();
  const rid=(await stored()).fitness.performance.routineIds[0];
  await page.locator('[data-fit="perf-start-standard"][data-id="'+rid+'"]').click();
  await page.locator("#fitnessDialog button[type=submit]").click();
  assert.equal(await page.locator("#mementoFitness .ft-session-track[role=progressbar]").getAttribute("aria-valuenow"),"0");
  await page.locator('#mementoFitness [data-fit="next-open-set"]').click();
  const next=page.locator('.ft-next-set [data-fit="toggle-set"]');
  await page.waitForFunction(()=>{const b=document.querySelector('.ft-next-set [data-fit="toggle-set"]'),r=b?.getBoundingClientRect();return r&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
  assert.equal(await next.getAttribute('data-ex'),(await stored()).fitness.active.exercises[0].id);
  const active=(await stored()).fitness.active,eid=active.exercises[0].id;
  await page.locator('[data-ex="'+eid+'"][data-field="weight"]').first().fill("40");
  await page.locator('[data-ex="'+eid+'"][data-field="reps"]').first().fill("12");
  await page.locator('[data-fit="toggle-set"][data-ex="'+eid+'"]').first().click();
  assert.equal(await page.locator(".ft-session-track").getAttribute("aria-valuenow"),"1");
  assert.equal((await stored()).fitness.active.exercises[0].logs[0].done,true);
  checks.push("Fitness progressbar, next unfinished set, and original completed-set persistence");
  await page.locator('#mementoFitness [data-fit="finish"]').first().click();
  await page.locator('#mementoFitness .ft-tabs [data-fit="tab"][data-id="plan"]').click();
  await page.locator('#mementoFitness [data-fit="perf-start-standard"][data-id="'+rid+'"]').click();
  await page.locator("#fitnessDialog button[type=submit]").click();
  assert.match(await page.locator(".ft-set-reference").first().innerText(),/40 kg × 12/);
  assert.equal((await stored()).fitness.active.exercises[0].logs[0].weight,null);
  assert.equal((await stored()).fitness.active.exercises[0].logs[0].reps,null);
  assert.equal((await stored()).fitness.sessions[0].exercises[0].logs[0].weight,40);
  await page.locator('[data-ex="'+eid+'"][data-field="weight"]').first().fill("41");
  await page.locator('[data-ex="'+eid+'"][data-field="reps"]').first().fill("12");
  await page.locator('[data-fit="toggle-set"][data-ex="'+eid+'"]').first().click();
  await page.locator('#mementoFitness [data-fit="finish"]').first().click();
  await page.locator('#mementoFitness .ft-tabs [data-fit="tab"][data-id="progress"]').click();
  assert.match(await page.locator(".ft-change").first().innerText(),/1 kg/);
  assert.equal((await stored()).fitness.sessions.length,2);
  checks.push("Prior worksets and actual previous-session difference, unchanged history");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  if(process.env.MEMENTO_SCREENSHOT_DIR){fs.mkdirSync(process.env.MEMENTO_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.MEMENTO_SCREENSHOT_DIR,"fitness-"+width+".png"),fullPage:true,animations:"disabled"});}
  assert.deepEqual(errors,[]);
  checks.push("Fitness-only journey completes without browser errors or horizontal overflow");
  console.log(JSON.stringify({width,checks,errors}));
  await context.close();
 }catch(e){console.error(JSON.stringify({width,checks,errors,error:String(e),stack:e.stack}));process.exitCode=1;}
 finally{if(browser)await browser.close();server.close();}
})();