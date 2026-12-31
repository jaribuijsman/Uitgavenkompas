'use strict';
// Contract: docs/product/01_MASTERPLAN.md and current decisions in docs/product/03_BESLUITEN_EN_ROADMAP.md. Isolated data, no production accounts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const androidBundle=process.argv.includes('--android-bundle');
const root=path.resolve(__dirname,'..',androidBundle?'www':'.'),out=androidBundle?'day-qa/android-bundle':'/tmp/memento-day-v3';fs.mkdirSync(out,{recursive:true});
const reports=[];
(async()=>{
 const {fixture:makeFixture,seedBrowser}=require('./helpers/visual-fixture.cjs');
 const fixture=await makeFixture();
 const {task}=require('./helpers/storage-fixture.cjs');
 const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [width,count] of (androidBundle?[[393,3],[393,0],[393,43]]:[[360,3],[393,3],[412,3],[1280,3],[393,0],[393,43]])){
  const ctx=await browser.newContext({viewport:{width,height:852},isMobile:width<800,hasTouch:width<800,locale:'nl-NL',timezoneId:'Europe/Amsterdam',reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('https://**/*',route=>{
   const u=new URL(route.request().url());if(u.hostname!=='memento.test')return route.abort();
   const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
   return route.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json'})[path.extname(file)]||'application/octet-stream'});
  });
  await ctx.addInitScript(()=>{const D=Date,t=D.parse('2026-10-31T13:30:00+01:00');window.Date=class extends D{constructor(...a){super(...(a.length?a:[t]));}static now(){return t;}};});
  const data=structuredClone(fixture);
  data.life.tasks=Array.from({length:count},(_,i)=>({...task('v3-task-'+i,i===0?'Een lange taaknaam om de compacte indeling en de volledige tekst in het detail te controleren':'Fictieve taak '+i),date:'2026-10-31',notes:i===0?'Fictieve taaknotitie':'',focusDate:''}));
  data.life.appointments=count?[{...fixture.life.appointments[0],id:'v3-event',title:'Fictieve afspraak met notitie',date:'2026-10-31',time:'12:00',endTime:'13:00',notes:'Dit is een geïsoleerde notitie.',location:''}]:[];
  data.life.googleAppointments=[];data.life.appointmentChecks={};
  if(count){data.life.tasks.push({...task('v3-tomorrow','Fictieve taak voor morgen'),date:'2026-11-01'});}
  if(count===3){data.life.tasks.push({...task('v3-overdue','Fictieve taak die te laat is'),date:'2026-10-30'});
   // Reproduce offscreen absolutely positioned completion counters leaking into the document.
   for(const [i,date] of [[1,'2026-11-01'],[2,'2026-11-02']])data.life.tasks.push({...task('v3-completed-future-'+i,'Fictief afgerond '+i),date,lastDone:date,done:true});
  }
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  const tag=width+'-'+count;
  const shot=label=>page.screenshot({path:path.join(out,tag+'-'+label+'.png'),animations:'disabled'});
  try{
   await page.goto('https://memento.test/manifest.json');
   await seedBrowser(page,data,{includePin:false});
   await page.goto('https://memento.test/');if(androidBundle)assert.equal(await page.evaluate(()=>window.MementoAndroidVersion),require('../package.json').version);
   // The welcome portal must not inherit the height of the hidden, populated day.
   if(width<800){
    await page.waitForFunction(()=>window.MementoStart);
    if(!await page.evaluate(()=>window.MementoStart.isLocked())){
     await page.locator('#ms-continue').waitFor({state:'visible'});
     const containedStart=async()=>{
      await page.waitForFunction(()=>{
       const d=document.documentElement,lock=document.querySelector('#pinLock'),shell=document.querySelector('#mementoStart .ms-shell'),footer=document.querySelector('#ms-continue'),slider=document.querySelector('#ms-weather-slider');
       if(!lock||!shell||!footer||!slider)return false;
       const f=footer.getBoundingClientRect(),r=slider.getBoundingClientRect();
       return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1&&getComputedStyle(lock).overflowY==='hidden'&&getComputedStyle(shell).overflowY==='auto'&&f.left>=-1&&f.right<=d.clientWidth+1&&f.bottom<=d.clientHeight+1&&r.left>=-1&&r.right<=d.clientWidth+1&&[...slider.children].every(p=>Math.abs(p.getBoundingClientRect().width-r.width)<=1);
      });
     };
     await containedStart();
     if(width===393&&count===3){
      await page.locator('[data-ms-weather-page="1"]').click();
      await page.waitForFunction(()=>{const s=document.querySelector('#ms-weather-slider');return Math.abs(s.scrollLeft-s.clientWidth)<=1});
      await containedStart();
      await page.locator('[data-ms-weather-page="0"]').click();
      await page.waitForFunction(()=>document.querySelector('#ms-weather-slider').scrollLeft<=1);
      await page.setViewportSize({width,height:480});
      await containedStart();
      await page.setViewportSize({width,height:852});
      await containedStart();
     }
    }
   }
   await require('./helpers/enter-app.cjs')(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
   const goToday=async()=>{
    if(width<800)await page.locator('#mementoQuickNav [data-memento-dest="life:today"]').click();
    else await page.locator('#lifeNavigation [data-life-view="today"]').click();
   };
   await goToday();
   if(count===3){
    const overdue=page.locator('[data-life-day="2026-10-31"] .life-overdue-group');
    assert(await overdue.isVisible(),'Overdue tasks retain a visible place on Mijn dag');
    assert.match(await overdue.innerText(),/Nog open/);
    assert(await overdue.locator('[data-life-edit-task="v3-overdue"]').count(),'Overdue task remains actionable');
   }
   const stored=()=>page.evaluate(()=>({life:JSON.parse(localStorage.getItem('compass_life_preview_v1')),finance:localStorage.getItem('uitgavenkompas_v1')}));
   const original=await stored();
   const measure=()=>page.evaluate(()=>{
    const track=document.querySelector('#lifeDayTrack'),r=track.getBoundingClientRect(),card=track.querySelector('.memento-v3-card');
    return {viewport:document.documentElement.clientWidth,innerWidth,visualWidth:window.visualViewport?.width,nav:document.querySelector('#mementoQuickNav')?.getBoundingClientRect().toJSON(),scrollWidth:document.documentElement.scrollWidth,overflow:getComputedStyle(track).overflowX,verticalOverflow:getComputedStyle(track).overflowY,track:r.toJSON(),scrollLeft:track.scrollLeft,slideWidths:[...track.children].map(n=>n.getBoundingClientRect().width),card:card?.getBoundingClientRect().toJSON(),zones:card?[...card.children].map(n=>n.getBoundingClientRect().toJSON()):[]};
   });
   async function contained(label){
    const m=await measure();reports.push({tag,label,...m});
    assert(m.scrollWidth<=m.viewport+1,label+' page overflow: '+JSON.stringify(m));
    if(width<800){
     assert(Math.abs(m.viewport-width)<=1&&m.innerWidth<=width+1&&Math.abs(m.visualWidth-width)<=1,label+' expanded mobile viewport: '+JSON.stringify(m));
     if(m.nav?.height>0)assert(m.nav.left>=-1&&m.nav.right<=width+1&&Math.abs(m.nav.width-width)<=1,label+' mobile navigation escaped viewport: '+JSON.stringify(m));
    }
    assert(['auto','scroll'].includes(m.overflow),label+' lost carousel scroll containment');
    assert.equal(m.verticalOverflow,'hidden',label+' must not introduce a nested vertical scroll area');
    assert(m.slideWidths.every(w=>Math.abs(w-m.track.width)<2),label+' day widths changed');
   }
   await contained('closed');
   if(count===3){
    for(const i of [1,2]){
     await page.locator('[data-life-day-slide="'+i+'"]').click();
     await page.waitForFunction(i=>{const t=document.querySelector('#lifeDayTrack');return Math.abs(t.scrollLeft-i*t.clientWidth)<2},i);
     const group=page.locator('#lifeDayTrack>.life-day-column').nth(i).locator('.memento-day-completed');
     assert.equal(await group.locator('[data-memento-done-count]').textContent(),'1');
     assert(await group.isVisible(),'Completed group must remain present on the selected day');
     await contained('completed-offscreen-'+i);
     await group.locator(':scope > summary').click();
     assert(await group.locator('[data-order-id="v3-completed-future-'+i+'"]').isVisible());
     await contained('completed-open-'+i);
     await group.locator(':scope > summary').click();
     await contained('completed-closed-'+i);
    }
    await page.locator('[data-life-day-slide="0"]').click();
    await page.waitForFunction(()=>document.querySelector('#lifeDayTrack').scrollLeft<2);
    await page.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
    await contained('today-after-completed-future');
    assert.deepEqual(await stored(),original,'Visiting and opening completed groups does not mutate stored tasks');
   }
   // A screen-coordinate transform must not be used as the intrinsic layout height.
   if(width===393&&count===3){
    const sameHeight=()=>page.waitForFunction(()=>{const t=document.querySelector('#lifeDayTrack'),i=[...document.querySelectorAll('[data-life-day-slide]')].findIndex(x=>x.getAttribute('aria-pressed')==='true');return t&&i>=0&&Math.abs(t.clientHeight-t.children[i].offsetHeight)<=1});
    await sameHeight();
    await page.evaluate(()=>{
     const t=document.querySelector('#lifeDayTrack'),i=[...document.querySelectorAll('[data-life-day-slide]')].findIndex(x=>x.getAttribute('aria-pressed')==='true');
     const probe=document.createElement('div');probe.id='qa-day-height-probe';probe.style.height='40px';t.style.transform='scale(1.7)';t.style.transformOrigin='top left';t.children[i].append(probe);
    });
    try{await sameHeight()}finally{
     await page.evaluate(()=>{const t=document.querySelector('#lifeDayTrack');document.querySelector('#qa-day-height-probe')?.remove();t.style.removeProperty('transform');t.style.removeProperty('transform-origin')});
    }
    await sameHeight();await contained('after-layout-height-probe');
   }
   if(count===3){
    const card=page.locator('[data-order-id="v3-task-1"]');
    const geometry=await card.evaluate(el=>{
     const bounds=el.getBoundingClientRect();
     const targets=[...el.querySelectorAll('.life-complete,.life-task-title,.d5-time-action,summary')].map(control=>control.getBoundingClientRect().toJSON());
     return {height:bounds.height,targets};
    });
    reports.push({tag,label:'daglijn-free-row',...geometry});
    assert(geometry.height<=88,'Short task row stays compact');
    assert(geometry.targets.every(target=>target.width>=44&&target.height>=44),'Task actions must remain touchable');
    assert(geometry.targets.every((target,index)=>!index||target.left>=geometry.targets[index-1].right-1),'Task controls do not overlap');
    assert.equal(await card.locator('.d5-time-action').count(),1);
    assert.deepEqual(await stored(),original,'Rendering Daglijn does not write task data');
   }
   if(count===3){const late=page.locator('[data-order-id="v3-overdue"]');await late.locator('.d4-plan').click();await page.locator('#drPlanTime').fill('16:00');await page.locator('[form="drPlanForm"]').click();await page.locator('#lifeDialog').waitFor({state:'hidden'});const planned=await stored();assert.equal(planned.life.tasks.find(t=>t.id==='v3-overdue').date,'2026-10-30');assert.equal(planned.life.tasks.find(t=>t.id==='v3-overdue').daySlot.date,'2026-10-31');assert.equal(await page.locator('[data-order-id="v3-overdue"]').count(),1);await page.locator('.dr-timeline [data-order-id="v3-overdue"] .d4-plan').click();await page.locator('[data-dr-unplan="v3-overdue"]').click();await page.locator('#lifeDialog').waitFor({state:'hidden'});assert.deepEqual((await stored()).life.tasks,original.life.tasks);}
   assert.equal(await page.locator('#lifeQuickForm,[data-d4-capture],.memento-day-quick').count(),0,'Mijn dag has no duplicate quick entry');
   assert.equal(await page.locator('.mg-day-head [data-life-journal],.memento-duty-badge').count(),0,'Display the day context only once');
   assert.equal(await page.locator('.memento-day-add-menu,[data-dr-free],.dr-move').count(),0,'No duplicate timeline controls');
   for(const selector of ['[data-d4-search]','[data-d4-sort]','[data-life-day-slide="0"]']){
    const bounds=await page.locator(selector).boundingBox();assert(bounds.width>=44&&bounds.height>=44,selector+' touch target');
   }
   await shot('day');
   if(!count){assert.equal(await page.locator('.memento-v3-card').count(),0);continue;}
   const event=page.locator('[data-life-day="2026-10-31"] .memento-v3-card').filter({has:page.locator('[data-memento-edit-event="v3-event"]')});
   const zones=await event.evaluate(el=>[...el.children].map(n=>n.getBoundingClientRect().toJSON()));
   assert.equal(zones.length,4,'Scheduled appointment has a rail, checkbox, details and options');
   for(let i=0;i<zones.length-1;i++)assert(zones[i].right<=zones[i+1].left+1,'Appointment zones must not overlap');
   const actions=await event.locator('.memento-event-actions').evaluate(el=>[...el.children].map(n=>n.className));
   assert.deepEqual(actions,['life-task-menu memento-v3-menu'],'Appointment options use the same right-hand slot as tasks');
   assert.equal(await event.locator('.memento-v3-bottom .memento-day-note').count(),1,'Appointment notes remain accessible inside the details column');
   const shared=await page.evaluate(()=>{
    const day=document.querySelector('[data-life-day="2026-10-31"]');
    const appointment=day.querySelector('.memento-appointment-card'),task=day.querySelector('.life-list>.life-task.memento-v3-card');
    if(!appointment||!task)return null;
    const offset=(card,selector)=>card.querySelector(selector).getBoundingClientRect().left-card.getBoundingClientRect().left;
    const trailing=(card,selector)=>card.getBoundingClientRect().right-card.querySelector(selector).getBoundingClientRect().right;
    return {
     appointment:[offset(appointment,'.memento-event-complete'),offset(appointment,'.memento-unified-info')],
     task:[offset(task,'.life-complete'),offset(task,'.life-task-body')],
     trailing:[trailing(appointment,'.memento-event-actions'),trailing(task,'.memento-event-actions')]
    };
   });
   assert(shared,'Both appointment and task cards must exist');
   shared.appointment.forEach((x,i)=>assert(Math.abs(x-shared.task[i]-61)<=3,'Time rail offsets the leading columns: '+JSON.stringify(shared)));
   assert(Math.abs(shared.trailing[0]-shared.trailing[1])<=3,'Menu right inset must match across card containers');
   const time=event.locator('.dl-time-rail');
   assert.equal(await time.innerText(),'12:00');
   const timeBox=await time.boundingBox(),titleBox=await event.locator('.memento-v3-title').boundingBox();
   assert(timeBox.x+timeBox.width<=titleBox.x,'Appointment time lives on the leading rail');
   assert.equal(await page.locator('[data-order-id="v3-task-0"] .dl-time-rail').count(),0,'Unscheduled task has no time rail');
   for(const selector of ['.memento-event-complete','.memento-v3-menu>summary','.memento-day-note>summary']){
    const b=await event.locator(selector).boundingBox();assert(b.width>=44&&b.height>=44,'Touch target '+selector);
   }
   if(count===43){
    await page.locator('[data-life-day="2026-10-31"] .life-task').last().scrollIntoViewIfNeeded();await contained('43-tasks');
    await page.locator('[data-life-day-slide="1"]').click();await page.waitForFunction(()=>document.querySelector('#lifeDayTrack').getBoundingClientRect().height<500);
    await contained('short-day-after-43-tasks');continue;
   }
   await event.locator('.memento-v3-menu>summary').click();
   await page.waitForFunction(()=>!!document.querySelector('#lifeDayTrack.mg-menu-ancestor'));
   await contained('appointment-menu-open');await shot('menu');
   const popup=event.locator('.life-task-actions');const b=await popup.boundingBox();assert(b.x>=0&&b.x+b.width<=width+1);
   assert.deepEqual(await popup.locator('button, a').allTextContents(),['Bewerken','Slim opvolgen','Verwijderen']);
   await popup.getByRole('button',{name:'Bewerken',exact:true}).click();
   await page.locator('#mementoAppointmentForm').waitFor();
   assert.equal(await page.locator('.life-task-menu[open]').count(),0,'Editing closes the background menu');
   assert.equal(await page.locator('#mementoEventTitle').inputValue(),'Fictieve afspraak met notitie');
   const form=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON();
    return {start:rect('#mementoEventTime'),end:rect('#mementoEventEnd'),check:rect('#mementoEventAllDay'),label:rect('label:has(>#mementoEventAllDay)'),title:rect('#mementoEventTitle'),mic:rect('[data-memento-dictate="mementoEventTitle"]')};
   });
   assert(Math.abs(form.start.y-form.end.y)<2,'Times must share a row');assert(form.start.right<=form.end.x+1);
   assert(form.check.width>=36&&form.check.width<=40&&form.check.height>=20&&form.check.height<=24,'V26 switch visual dimensions');assert(form.label.height>=44,'Switch label retains its full touch target');assert(form.title.height>=48,'Appointment title retains accessible input height');
   assert(Math.abs(form.title.y+form.title.height/2-form.mic.y-form.mic.height/2)<2&&form.mic.width>=44&&form.title.right<=form.mic.left,'Title and real dictation share one row');
   assert.equal(await page.locator('.life-dialog-footer [data-memento-delete-event]').count(),0);
   assert.equal(await page.locator('.life-dialog-footer [data-life-close]').innerText(),'Annuleren');
   await shot('editor');
   if(width===393&&count===3){
    const baseline=await stored(),field=page.locator('#mementoEventTime'),before=await field.inputValue();
    await field.tap();const picker=page.locator('.dl-picker-dialog[open]');assert(await picker.isVisible(),'Memento clock opens instead of system time picker');
    assert.equal(await picker.locator('[data-dl-pick="empty"]').count(),0,'Appointment start is required');
    await picker.locator('[data-dl-clock="Uur"]').fill('24');await picker.locator('[data-dl-pick="save"]').tap();
    assert(await picker.locator('.dl-pick-error').isVisible());assert.equal(await field.inputValue(),before);
    await picker.locator('[data-dl-pick="cancel"]').tap();assert.equal(await field.inputValue(),before);assert.deepEqual(await stored(),baseline);
    await field.tap();await picker.locator('[data-dl-clock="Uur"]').fill('12');await picker.locator('[data-dl-clock="Minuut"]').fill('15');
    await picker.locator('[data-dl-pick="save"]').tap();assert.equal(await field.inputValue(),'12:15');assert.deepEqual(await stored(),baseline,'Picker confirmation only updates draft');
    const date=page.locator('#mementoEventDate'),previous=await date.inputValue();await date.tap();assert.equal(await picker.locator('.dl-date-days button').count(),7);
    const weekDays=picker.locator('.dl-date-days button');
    const verifyRoster=async()=>{
     const cells=await weekDays.evaluateAll(nodes=>nodes.map(b=>({date:b.dataset.dlDay,free:b.dataset.dlFree,expected:window.MementoFitnessCore.duty(b.dataset.dlDay).code==='V',label:b.getAttribute('aria-label'),selected:b.getAttribute('aria-pressed')==='true',background:getComputedStyle(b).backgroundColor})));
     assert.equal(cells.length,7);
     assert(cells.some(b=>b.expected)&&cells.some(b=>!b.expected),'Both work and free days in every roster week');
     for(const b of cells){
      assert.equal(b.free,String(b.expected),'Roster status for '+b.date);
      assert.equal(b.label.endsWith(', vrije dag'),b.expected);
      if(b.selected)assert.equal(b.background,'rgb(215, 197, 140)','Selection remains gold');
      else if(b.expected)assert.equal(b.background,'rgb(169, 196, 155)','Free day receives light green background');
      else assert.equal(b.background,'rgb(22, 56, 42)','Work day receives dark green background');
     }
     return cells.map(b=>b.date);
    };
    const originalWeek=await verifyRoster();
    await picker.locator('[data-dl-pick="next"]').tap();assert.notDeepEqual(await verifyRoster(),originalWeek);
    await picker.locator('[data-dl-pick="prev"]').tap();assert.deepEqual(await verifyRoster(),originalWeek);
    await picker.locator('.dl-date-days button[data-dl-free=true]').first().tap();await verifyRoster();
    assert.equal(await date.inputValue(),previous,'Free day selection does not commit draft');
    assert.deepEqual(await stored(),baseline,'Roster is read-only');
    await shot('free-days');
    await picker.locator('[data-dl-pick="exact"]').tap();await picker.locator('[data-dl-exact]').fill('31-02-2027');await picker.locator('[data-dl-pick="save"]').tap();
    assert(await picker.locator('.dl-pick-error').isVisible());assert.equal(await date.inputValue(),previous);
    await picker.locator('[data-dl-pick="cancel"]').last().tap();assert.equal(await date.inputValue(),previous);assert.deepEqual(await stored(),baseline);
   }
   await page.locator('#mementoEventTime').fill('12:15');await page.locator('#mementoEventEnd').fill('13:15');
   await page.locator('#mementoEventAllDay').check();assert.equal(await page.locator('#mementoEventTime').isEnabled(),false);
   await page.locator('#mementoEventAllDay').uncheck();assert.equal(await page.locator('#mementoEventTime').inputValue(),'12:15');
   const notes='Fictieve lange notitie. '.repeat(300);await page.locator('[data-dl-text-summary="mementoEventNotes"]>summary').click();await page.locator('#mementoEventNotes').fill(notes);
   await page.locator('[data-memento-expand-notes]').click();assert.equal(await page.locator('#mementoEventNotes').inputValue(),notes);
   await page.locator('[data-memento-expand-notes]').click();
   await page.setViewportSize({width,height:430});await shot('editor-short');
   const footer=await page.locator('.life-dialog-footer').boundingBox();assert(footer.y>=0&&footer.y+footer.height<=430,'Footer reachable at keyboard-like height');
   await page.setViewportSize({width,height:852});
   await page.locator('#mementoEventEnd').fill('11:00');await page.locator('[form=mementoAppointmentForm]').click();
   assert(await page.locator('#mementoAppointmentError').isVisible());assert.equal(await page.locator('#mementoEventNotes').inputValue(),notes);
   assert.deepEqual(await stored(),original,'Invalid save is read-only');
   await page.locator('#mementoEventEnd').fill('13:15');
   // An actual localStorage failure must preserve the open editor and every draft field.
   await page.evaluate(()=>{const native=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=native};Storage.prototype.setItem=function(k,v){if(k==='compass_life_preview_v1')throw new DOMException('Fixture quota','QuotaExceededError');return native.call(this,k,v)};});
   await page.locator('[form=mementoAppointmentForm]').click();assert(await page.locator('#mementoAppointmentForm').isVisible());
   assert.equal(await page.locator('#mementoEventNotes').inputValue(),notes);assert.deepEqual(await stored(),original);
   await page.evaluate(()=>window.__restoreStorage());
   await page.locator('[form=mementoAppointmentForm]').click();await page.locator('#lifeDialog').waitFor({state:'hidden'});
   const saved=await stored(),updated=saved.life.appointments.find(a=>a.id==='v3-event');
   assert.equal(updated.time,'12:15');assert.equal(updated.notes,notes.trim());assert.equal(saved.finance,original.finance);
   for(const key of ['tasks','notes','googleAppointments','appointmentChecks'])assert.deepEqual(saved.life[key],original.life[key],key+' preserved');
   await event.locator('.memento-day-note>summary').click();
   await page.waitForFunction(()=>{const p=document.querySelector('.memento-day-note[open]>.memento-day-note-content');return p?.style.top&&p.getBoundingClientRect().top>=0&&p.getBoundingClientRect().bottom<=innerHeight;});
   await page.waitForFunction(()=>!document.querySelector('#lifeMessage').textContent);
   await contained('note-open');await shot('note');
   const nb=await event.locator('.memento-day-note-content').boundingBox();assert(nb.x>=0&&nb.x+nb.width<=width+1);
   const hit=await event.locator('.memento-day-note-content').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+10,r.y+10));});assert(hit,'Note preview must not be clipped by its carousel');
   await page.keyboard.press('Escape');
   const taskCard=page.locator('[data-life-day="2026-10-31"] [data-order-id="v3-task-0"]');await taskCard.locator('.memento-v3-menu>summary').click();await contained('task-menu-open');
   const taskMenu=taskCard.locator('.life-task-actions');
   assert.deepEqual(await taskMenu.locator('button').allTextContents(),['Notitie bekijken','Bewerken','Tijd inplannen','Slim opvolgen','Verwijderen']);
   await taskMenu.locator('[data-d7-task-note]').click();await page.locator('#lifeDialog').waitFor({state:'visible'});
   assert.equal(await page.locator('.d7-note-preview p').innerText(),'Fictieve taaknotitie');
   await page.keyboard.press('Escape');await page.locator('#lifeDialog').waitFor({state:'hidden'});
   await taskCard.locator('.memento-v3-menu>summary').click();
   const taskOptions=await taskMenu.locator('button').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().toJSON()));
   assert(taskOptions.every((box,i)=>box.height>=44&&(!i||box.y>=taskOptions[i-1].bottom-1)),'Menu actions stay touchable and stack vertically');
   await page.locator('#lifeDayTrack').evaluate(el=>el.scrollTo({left:el.clientWidth,behavior:'instant'}));await page.waitForFunction(()=>{const t=document.querySelector('#lifeDayTrack');return Math.abs(t.scrollLeft-t.clientWidth)<2});
   await page.waitForFunction(()=>document.querySelectorAll('.life-task-menu[open]').length===0,null,{timeout:3000});
    assert.equal(await page.locator('.life-task-menu[open]').count(),0);await contained('after-menu-and-swipe');await page.evaluate(()=>scrollTo(0,0));await shot('tomorrow');
   await page.locator('[data-life-day-slide="0"]').click();await page.waitForFunction(()=>document.querySelector('#lifeDayTrack').scrollLeft<2);
   await event.locator('.memento-event-complete').click();
   await page.locator('[data-life-day="2026-10-31"] .memento-day-completed>summary').click();
   await page.locator('.memento-event-complete[data-memento-complete-event="v3-event"]').click();assert.equal((await stored()).life.appointments.find(a=>a.id==='v3-event').done,false);
   await event.locator('.memento-v3-title').click();await page.locator('.memento-appt-manage>summary').click();
   await page.locator('.dl-manage-delete>summary').click();await page.locator('[data-dl-cancel-delete]').click();
   assert(await page.locator('#mementoAppointmentForm').isVisible());assert((await stored()).life.appointments.some(a=>a.id==='v3-event'));
   await page.locator('.dl-manage-delete>summary').click();await page.locator('[data-memento-delete-event]').click();assert.equal((await stored()).life.appointments.length,0);
   await page.locator('[data-life-action="undo"]').click();assert((await stored()).life.appointments.some(a=>a.id==='v3-event'));
   await page.reload();await require('./helpers/enter-app.cjs')(page);await goToday();assert.equal((await stored()).life.appointments.find(a=>a.id==='v3-event').notes,notes.trim());

   if(width===393&&count===3){
    const baseline=await stored();
    const go=async view=>{await page.locator('[data-memento-menu="open"]').click();await page.locator('#mementoMenuGrid [data-memento-dest="life:'+view+'"]').click();};
    await go('tasks');
    await require('./helpers/open-create.cjs')(page,'task');
    assert.equal(await page.locator('#lifeTaskStepCount').innerText(),'0 stappen');
    assert.equal(await page.locator('#lifeTaskForm .dl-duration-unit').isVisible(),false);
    assert.equal(await page.locator('#lifeTaskForm .life-footnote').count(),0);
    assert.equal(await page.locator('#lifeTaskPropertiesSummary').innerText(),'Persoonlijk');
    assert(await page.locator('#lifeTaskForm').evaluate(form=>{const panel=form.closest('.life-dialog-panel'),head=panel.querySelector('.life-dialog-head').getBoundingClientRect(),body=panel.querySelector('.life-dialog-body'),foot=panel.querySelector('.life-dialog-footer').getBoundingClientRect(),r=body.getBoundingClientRect();return head.bottom<=r.top+1&&r.bottom<=foot.top+1&&body.scrollWidth<=body.clientWidth+1;}),'Editor regions must not overlap or overflow');
    await page.locator('#lifeTaskTitle').fill('Fictieve taak zonder datum');
    await page.locator('[data-mg-task-properties]>summary').click();
    await page.locator('#lifeTaskCategory').selectOption('Huishouden');
    await page.locator('#lifeTaskRoom').selectOption('Keuken');
    await page.locator('#lifeTaskPriority').selectOption('high');
    await page.locator('[form="lifeTaskForm"]').click();
    const unscheduled=(await stored()).life.tasks.find(task=>task.title==='Fictieve taak zonder datum');
    assert(unscheduled&&unscheduled.category==='Huishouden'&&unscheduled.room==='Keuken'&&unscheduled.priority&&unscheduled.date===''&&!unscheduled.daySlot,'The task editor preserves properties and supports no date');
    await require('./helpers/open-create.cjs')(page,'task');
    await page.locator('#lifeTaskTitle').fill('Fictieve taak met tijd');
    await page.locator('#lifeTaskDate').fill('2026-10-31');
    await page.locator('#lifeTaskTime').fill('15:30');
    await page.locator('[form="lifeTaskForm"]').click();
    const createdTimedTask=(await stored()).life.tasks.find(task=>task.title==='Fictieve taak met tijd');
    assert.equal(createdTimedTask.date,'2026-10-31');
    assert.deepEqual(createdTimedTask.daySlot,{date:'2026-10-31',time:'15:30',minutes:30});
    await goToday();assert(await page.locator('.dr-timeline [data-order-id="'+createdTimedTask.id+'"]').isVisible());
    await go('agenda');
    const beforeAppointment=await stored();
    await page.locator('[data-memento-new-event]').click();
    await page.locator('#mementoEventTitle').fill('Geannuleerde afspraak');
    await page.locator('.life-dialog-footer [data-life-close]').click();
    assert.deepEqual(await stored(),beforeAppointment,'Cancelling a draft does not create an appointment');
    await page.locator('[data-memento-new-event]').click();
    await page.locator('#mementoEventTitle').fill('Fictieve nieuwe afspraak');
    await page.locator('#mementoEventDate').fill('2026-10-31');
    await page.locator('#mementoEventTime').fill('14:30');
    await page.locator('#mementoEventEnd').fill('15:00');
    await page.locator('[form="mementoAppointmentForm"]').click();
    await page.locator('#lifeDialog').waitFor({state:'hidden'});
    const afterAppointment=await stored(),entry=afterAppointment.life.appointments.find(a=>a.title==='Fictieve nieuwe afspraak');
    assert(entry&&entry.time==='14:30'&&entry.endTime==='15:00');
    assert.equal(afterAppointment.finance,baseline.finance);
    assert.equal(afterAppointment.life.notes.length,baseline.life.notes.length);
    assert.equal(afterAppointment.life.tasks.length,baseline.life.tasks.length+2);
    assert.equal(afterAppointment.life.appointments.length,baseline.life.appointments.length+1);
    await goToday();
    const focusTask=page.locator('[data-order-id="v3-task-0"]');
    await focusTask.locator('[data-life-detail]').tap();
    await focusTask.locator('.dl-focus-add input').fill('Fictieve uitvoerstap');
    await focusTask.locator('.dl-focus-add button').tap();
    const focusStep=focusTask.locator('.dl-focus-step').filter({hasText:'Fictieve uitvoerstap'}).locator('input');
    await focusStep.check();
    assert((await stored()).life.tasks.find(task=>task.id==='v3-task-0').steps.some(step=>step.text==='Fictieve uitvoerstap'&&step.done));
    await shot('task-detail');
    await focusTask.locator('[data-life-detail]').tap();
    // No free-slot buttons; scheduling remains available in the task submenu.
     assert.equal(await page.locator('[data-dr-free],.dr-move').count(),0);
     const taskSelector='[data-life-day="2026-10-31"] .life-task[data-order-id="v3-task-0"]';
     await page.locator(taskSelector+' .memento-v3-menu>summary').click();
     await page.locator('.life-task-menu[open] [data-dr-plan="v3-task-0"]').click();
     assert(await page.locator('#drPlanDate').isVisible(),'Execution date is directly available in v24 planning');
     const beforeSuggestion=await stored(),suggestion=page.locator('[data-d4-slot]').first();
     const suggestedTime=await suggestion.getAttribute('data-d4-slot');
     await suggestion.tap();assert.equal(await page.locator('#drPlanTime').inputValue(),suggestedTime);
     assert.equal(await suggestion.getAttribute('aria-pressed'),'true');assert.deepEqual(await stored(),beforeSuggestion);
     await page.locator('.life-dialog-footer [data-life-close]').tap();assert.deepEqual(await stored(),beforeSuggestion);
     await page.locator(taskSelector+' .memento-v3-menu>summary').click();await page.locator('.life-task-menu[open] [data-dr-plan="v3-task-0"]').click();
     await page.locator('#drPlanDate').fill('2026-10-31');
     await page.locator('#drPlanTime').fill('11:00');
     await page.locator('#drPlanMinutes').fill('30');
     const durationSlider=page.locator('#drPlanForm [data-dl-range]');
     assert.equal(await durationSlider.inputValue(),'30');
     await durationSlider.focus();await durationSlider.press('ArrowRight');
     assert.equal(await page.locator('#drPlanMinutes').inputValue(),'31','Slider changes the exact execution duration');
     await durationSlider.press('ArrowLeft');
     assert.equal(await page.locator('#drPlanMinutes').inputValue(),'30');
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot,undefined,'Duration draft does not write before submit');
     await page.locator('[form="drPlanForm"]').click();
     assert.deepEqual((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot,{date:'2026-10-31',time:'11:00',minutes:30});
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').date,'2026-10-31');
     assert.equal(await page.locator('[data-dr-free],.dr-move').count(),0);
     const timedTask='[data-life-day="2026-10-31"] .dr-timeline .life-task[data-order-id="v3-task-0"]';
     assert(await page.locator(timedTask).isVisible(),'Planned task uses normal compact card in timeline');
     assert.equal(await page.locator(timedTask+' .dl-time-rail').innerText(),'11:00');
     await page.locator(timedTask+' .memento-v3-menu>summary').click();
     await page.locator('.life-task-menu[open] [data-dr-plan="v3-task-0"]').click();
     await page.locator('#drPlanTime').fill('12:00');
     await page.locator('[form="drPlanForm"]').click();
     assert.match(await page.locator('#drPlanError').innerText(),/overlapt/);
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot.time,'11:00');
     await page.locator('[data-dr-unplan="v3-task-0"]').click();
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot,undefined);
     await page.locator(taskSelector+' .memento-v3-menu>summary').click();
     await page.locator('[data-life-edit-task="v3-task-0"]').click();
     assert(await page.locator('#lifeTaskTime').isVisible(),'Task editor exposes time');
     assert.equal(await page.locator('#lifeTaskDate').inputValue(),'2026-10-31');
     await page.locator('#lifeTaskTime').fill('16:30');
     await page.locator('[form="lifeTaskForm"]').click();
     assert.deepEqual((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot,{date:'2026-10-31',time:'16:30',minutes:30});
     await page.locator(timedTask+' .life-task-title').click();
     const inlineDate=page.locator(timedTask+' [data-dl-task-deadline]');
     await inlineDate.tap();await page.locator('.dl-picker-dialog[open] [data-dl-pick="day"]').filter({hasText:'Morgen'}).tap();
     await page.locator('.dl-picker-dialog[open] [data-dl-pick="save"]').tap();
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').date,'2026-11-01');
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot.date,'2026-10-31');
     await inlineDate.tap();await page.locator('.dl-picker-dialog[open] [data-dl-pick="day"]').filter({hasText:'Vandaag'}).tap();
     await page.locator('.dl-picker-dialog[open] [data-dl-pick="save"]').tap();
     await page.locator(timedTask+' .dl-focus-schedule [data-dr-plan]').tap();
     assert.equal(await page.locator('#drPlanTime').inputValue(),'16:30');
     await page.locator('#drPlanTime').fill('17:00');
     await page.locator('[form="drPlanForm"]').click();
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot.time,'17:00');
     await page.locator(timedTask+' .dl-focus-schedule [data-dr-plan]').tap();
     await page.locator('[data-dr-unplan="v3-task-0"]').tap();
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').daySlot,undefined,'Removing time leaves the task and deadline');
     await page.locator(taskSelector+' .memento-v3-menu>summary').click();
     await page.locator(taskSelector+' [data-life-task-delete]').click();
     assert((await stored()).life.tasks.find(t=>t.id==='v3-task-0').deletedAt,'Delete still uses the task trash');
     await page.locator('[data-life-action="undo"]').click();
     assert.equal((await stored()).life.tasks.find(t=>t.id==='v3-task-0').deletedAt,'','Undo restores the same task');
    // New checklists now belong to tasks; the legacy manager is for existing lists.
    const checklistBefore=await stored();
    await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
    await page.locator('#mementoMenuPanel [data-memento-dest="life:tasks"]').click();
    await page.locator('#mementoMenuLayer').waitFor({state:'hidden'});
    await require('./helpers/open-create.cjs')(page,'task');
    await page.locator('#lifeTaskTitle').fill('Fictieve avondzorg');
    await page.locator('#lifeTaskForm .mx-task-checklist>summary').click();
    await require('./helpers/task-editor-steps.cjs')(page,['Water drinken','Tanden poetsen']);
    await shot('task-checklist-editor');
    await page.locator('[form="lifeTaskForm"]').click();
    await page.locator('#lifeDialog').waitFor({state:'hidden'});
    const checklistSaved=await stored(),checklistTask=checklistSaved.life.tasks.find(t=>t.title==='Fictieve avondzorg');
    assert(checklistTask,'Task with checklist was saved');
    assert.deepEqual(checklistTask.steps.map(s=>({text:s.text,done:s.done})),[{text:'Water drinken',done:false},{text:'Tanden poetsen',done:false}]);
    assert.deepEqual(checklistSaved.life.checklists,checklistBefore.life.checklists,'Legacy checklists and history are untouched');
    assert.equal(checklistSaved.finance,checklistBefore.finance,'Checklist task does not change finance');
    await page.reload();await require('./helpers/enter-app.cjs')(page);
    const persistedChecklist=await stored();
    assert.deepEqual(persistedChecklist.life.tasks.find(t=>t.id===checklistTask.id),checklistTask,'New checklist task survives reload');
    assert.deepEqual(persistedChecklist.life.checklists,checklistBefore.life.checklists);
    await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
    await page.locator('#mementoMenuPanel [data-memento-dest="life:tasks"]').click();
    await page.locator('#mementoMenuLayer').waitFor({state:'hidden'});
    await page.locator('.memento-task-overview-menu>summary').click();
    await page.locator('.memento-task-overview-items [data-life-view="checklists"]').click();
    // Manual/daily legacy checklists are migrated at bootstrap; originals remain in legacy trash.
    const sourceChecklist=data.life.checklists.find(c=>c.id==='visual-checklist-routine');
    assert(sourceChecklist&&sourceChecklist.repeat==='manual','Fixture exercises supported legacy migration');
    const migratedId='legacy-checklist-'+sourceChecklist.id;
    const migrated=persistedChecklist.life.tasks.filter(t=>t.id===migratedId);
    assert.equal(migrated.length,1,'Legacy checklist migration must be idempotent on reload');
    assert.equal(migrated[0].title,sourceChecklist.title);
    assert.deepEqual(migrated[0].steps.map(s=>({text:s.text,done:s.done})),sourceChecklist.steps.map(s=>({text:s.text,done:false})));
    const archived=persistedChecklist.life.checklists.find(c=>c.id===sourceChecklist.id);
    assert(archived?.deletedAt,'Original migrated checklist remains in legacy trash');
    assert.deepEqual({...archived,deletedAt:sourceChecklist.deletedAt},sourceChecklist,'Original checklist content and history are retained');
    await page.locator('.dr-manager').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-dr-new]').count(),0,'No obsolete standalone checklist creation button');
    await page.locator('.dr-manager [data-dr-trash]').click();
    const archivedCard=page.locator('.dr-manager .dr-list-card').filter({has:page.locator('[data-dr-restore="visual-checklist-routine"]')});
    await archivedCard.waitFor({state:'visible'});
    assert.equal(await archivedCard.locator('strong').innerText(),sourceChecklist.title,'Migrated original is accessible in legacy trash');
    assert(await archivedCard.locator('[data-dr-restore]').isVisible(),'Existing restore control is reachable');
    assert.deepEqual((await stored()).life.checklists,checklistBefore.life.checklists,'Browsing legacy trash does not mutate data');
    await shot('checklists');
    // The shared Kompas register owns wish management. Retain the original
    // status, budget, note/link, cancel, trash/restore and accounting invariants.
    await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
    await page.locator('#mementoMenuPanel [data-memento-dest="life:wishes"]').click();
    await page.locator('#mementoMenuLayer').waitFor({state:'hidden'});
    const wishesBefore=await stored();
    const wish=page.locator('#lifeWishResults [data-order-id="headphones"]');
    await wish.waitFor({state:'visible'});
    assert.equal(await wish.locator('.kompas-row-body small').innerText(),'Uitzoeken');
    assert.match(await wish.locator('.kompas-money').innerText(),/180/);
    await wish.locator('[data-kompas-action="open"]').click();
    const detail=page.locator('.kompas-detail-head');
    assert.equal(await detail.locator('h1').innerText(),'Comfortabele koptelefoon voor onderweg');
    const props=page.locator('[data-kompas-section="gegevens"]');
    assert(await props.locator(':scope>.kompas-section-body').isVisible());
    assert.match(await props.innerText(),/vervangbare batterij/);
    assert.equal(await props.locator('a').getAttribute('href'),'https://example.com/fictief');
    const actions=page.locator('.kompas-main-actions');
    assert(await actions.locator('[data-kompas-action="research"]').isVisible());
    assert.deepEqual(await stored(),wishesBefore,'Opening a wish does not mutate data');
    await shot('wish-expanded');
    await actions.locator('[data-kompas-action="edit"]').click();
    const properties=page.locator('#lifeWishForm');
    await properties.waitFor({state:'visible'});
    assert.equal(await properties.count(),1);
    assert.equal(await properties.locator('#lifeWishBudget').isVisible(),false);
    await properties.locator('[data-wish-property="status"]').click();
    assert(await properties.locator('#lifeWishStatus').isVisible());
    assert.equal(await properties.locator('#lifeWishStatus').inputValue(),'research');
    await properties.locator('[data-wish-property="budget"]').click();
    assert(await properties.locator('#lifeWishBudget').isVisible());
    assert.equal(await properties.locator('#lifeWishBudget').inputValue(),'180');
    await properties.locator('#lifeWishBudget').fill('199');
    await shot('wish-editor');
    await page.locator('#lifeDialog [data-life-close]').last().click();
    await page.locator('#lifeDialog').waitFor({state:'hidden'});
    assert.deepEqual((await stored()).life.wishes,wishesBefore.life.wishes,'Cancel does not modify the wish');
    await page.locator('.kompas-detail-nav [data-kompas-action="item-menu"]').click();
    page.once('dialog',d=>d.accept());
    await page.locator('#lifeDialog [data-kompas-action="delete"]').click();
    assert((await stored()).life.wishes.find(w=>w.id==='headphones').deletedAt);
    await page.locator('.kompas-top [data-kompas-action="menu"]').click();
    await page.locator('#lifeDialog [data-kompas-action="trash"]').click();
    await wish.waitFor({state:'visible'});
    await wish.locator('[data-kompas-action="open"]').click();
    assert.equal(await page.locator('#lifeContent [data-kompas-action="edit"]').count(),0);
    await page.locator('#lifeContent [data-kompas-action="restore"]').click();
    await wish.waitFor({state:'visible'});
    assert.equal(await page.locator('[data-life-wish-tab="active"]').getAttribute('aria-pressed'),'true');
    assert.deepEqual((await stored()).life.wishes,wishesBefore.life.wishes,'Restore retains all original wish data');
    assert.equal((await stored()).finance,wishesBefore.finance,'Wish management does not register expenses');
    await page.evaluate(()=>window.MementoStart.showWelcome());
    assert.equal(await page.locator('#mementoStart .ms-day').count(),0,'Start no longer contains daily rhythm');
    assert.equal(await page.locator('#mementoStart .ms-quote').count(),1,'Start shows the standalone daily quote');
    await shot('start-quote');
   }
   if(width===393&&count===3){
    // Real UI regression: completing a timed weekly routine must remove the old day card.
    const weekly={...original.life.tasks[0],id:'v3-weekly-timed',title:'Fictieve wekelijkse schoonmaak',kind:'routine',repeat:'weekly',repeatDays:4,date:'2026-10-31',focusDate:'',lastDone:'',done:false,history:[],daySlot:{date:'2026-10-31',time:'10:00',minutes:30}};
    await page.evaluate(t=>{const s=JSON.parse(localStorage.getItem('compass_life_preview_v1'));s.tasks.push(t);localStorage.setItem('compass_life_preview_v1',JSON.stringify(s))},weekly);
    await page.reload();await require('./helpers/enter-app.cjs')(page);await goToday();
    const selector='[data-life-day="2026-10-31"] [data-order-id="v3-weekly-timed"]';
    assert.equal(await page.locator(selector).count(),1,'Recurring timed task initially appears once');
    await page.locator(selector+' [data-life-complete]').click();
    const completed=(await stored()).life.tasks.find(t=>t.id===weekly.id);
    assert.equal(completed.date,'2026-11-07');assert.deepEqual(completed.daySlot,{date:'2026-11-07',time:'10:00',minutes:30});
    assert.equal(completed.history.at(-1).date,'2026-10-31');
    assert.equal(await page.locator(selector).count(),0,'Completed weekly task leaves the old timeline');
    await page.reload();await require('./helpers/enter-app.cjs')(page);await goToday();
    assert.equal(await page.locator(selector).count(),0,'Completed task stays gone after restart');
    // A custom four-day recurrence retains its configured interval and its planned time.
    const fourDay={...weekly,id:'v6-four-day-timed',title:'Fictieve vierdaagse routine',repeat:'custom',repeatDays:4,daySlot:{date:'2026-10-31',time:'11:00',minutes:25}};
    await page.evaluate(t=>{const s=JSON.parse(localStorage.getItem('compass_life_preview_v1'));s.tasks.push(t);localStorage.setItem('compass_life_preview_v1',JSON.stringify(s))},fourDay);
    await page.reload();await require('./helpers/enter-app.cjs')(page);await goToday();
    const fourSelector='[data-life-day="2026-10-31"] [data-order-id="v6-four-day-timed"]';
    assert.equal(await page.locator(fourSelector).count(),1);
    assert.equal(await page.locator(fourSelector+' .d5-time-action').innerText(),'11:00');
    await page.locator(fourSelector+' [data-life-complete]').click();
    const nextFour=(await stored()).life.tasks.find(t=>t.id===fourDay.id);
    assert.equal(nextFour.date,'2026-11-04');assert.equal(nextFour.repeat,'custom');assert.equal(nextFour.repeatDays,4);
    assert.deepEqual(nextFour.daySlot,{date:'2026-11-04',time:'11:00',minutes:25});
    assert.equal(nextFour.done,false);assert.equal(await page.locator(fourSelector).count(),0);
    // Previous release: completion was saved but the stale daySlot still points to today.
    await page.evaluate(id=>{const s=JSON.parse(localStorage.getItem('compass_life_preview_v1'));s.tasks.find(t=>t.id===id).daySlot.date='2026-10-31';localStorage.setItem('compass_life_preview_v1',JSON.stringify(s))},weekly.id);
    await page.reload();await require('./helpers/enter-app.cjs')(page);await goToday();
    assert.equal(await page.locator(selector).count(),0,'Legacy stale occurrence no longer reappears');
    assert.equal((await stored()).life.tasks.find(t=>t.id===weekly.id).daySlot.date,'2026-10-31','Legacy recovery must not alter saved data');
   }
   if(width===393&&count===3)await require('./helpers/quick-note-browser-checks.cjs')(page);
   assert.deepEqual(errors,[]);console.log('PASS V3 design, menu/edit/close/swipe, V2 validation, draft retention and undo at '+width+'px');
  }catch(e){await shot('FAIL').catch(()=>{});throw e;}
  finally{await ctx.close();}
 }
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(reports,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
