const {test,expect}=require('@playwright/test');
const {life,finance,themes}=require('../scripts/android-qa-matrix.cjs');
test('mobile navigation and visual smoke audit',async({page},info)=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
 await page.goto('/');
 await page.waitForFunction(()=>!!window.MementoNavigation&&!!window.MementoSyncNav);
 const start=page.locator('#ms-continue');
 if(await start.isVisible()){await page.screenshot({path:info.outputPath('start.png')});await start.click()}
 await expect(page.locator('#mementoQuickNav')).toBeVisible();
 await page.evaluate(()=>{window.__lifeNavAudit=[...document.querySelectorAll('#lifeNavigation button')]});
 for(const [area,views] of [['life',life],['finance',finance]]){
  for(const view of views){
   await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
   const switcher=page.locator('#mementoMenuLayer [data-memento-switch='+area+']');
   if(await switcher.getAttribute('aria-pressed')!=='true')await switcher.click();
   await page.locator('#mementoMenuPanel [data-memento-dest="'+area+':'+view+'"]').click();
   await expect(page.locator('#mementoMenuLayer')).toBeHidden();
   const unifiedPurchase=area==='finance'&&view==='smartbuy';
   await expect(page.locator('body')).toHaveAttribute('data-compass-area',unifiedPurchase?'life':area);
   if(unifiedPurchase){await expect(page.locator('#lifeApp')).toHaveAttribute('data-life-view','wishes');await expect(page.locator('.kompas-top h1')).toHaveText('Slim Kopen');await expect(page.locator('#view-smartbuy')).toBeHidden();}else if(area==='life'){
    await expect(page.locator('#lifeApp')).toHaveAttribute('data-life-view',view);
    await expect(page.locator('#lifeMobileView')).toHaveValue(view);
    await expect(page.locator('#lifeNavigation [aria-current=page]')).toHaveAttribute('data-life-view',view);
   }else await expect(page.locator('#view-'+view)).toBeVisible();
   expect(await page.evaluate(()=>{
    const current=[...document.querySelectorAll('#lifeNavigation button')];
    return current.length===window.__lifeNavAudit.length&&current.every((node,i)=>node===window.__lifeNavAudit[i]);
   }),area+':'+view+' Life destinations remain mounted').toBe(true);
   const favorite=(area==='life'?['today','tasks','agenda','quality']:['dashboard','transactions','analysis','budgets']).includes(view);
   await expect(page.locator('#mementoQuickNav [data-memento-menu=open]')).toHaveAttribute('data-current-section',String(!favorite));
   if(favorite)await expect(page.locator('#mementoQuickNav [aria-current=page]')).toHaveAttribute('data-memento-dest',area+':'+view);
   else await expect(page.locator('#mementoQuickNav [aria-current=page]')).toHaveCount(0);
   if(area==='finance'&&!unifiedPurchase){
    await expect(page.locator('#globalPeriodMode option[value=salary]')).toHaveText('Loon');
    await expect(page.locator('#globalMonth')).toHaveAttribute('title',/.+/);
     await expect(page.locator('#globalMonth')).toBeHidden();
     await expect(page.locator('#globalPeriodMode')).toBeHidden();
     await expect(page.locator('.app .topbar')).toHaveCount(0);
   }
   if(area==='finance'&&view==='budgets'){
    const stats=page.locator('#budgetStats'),more=stats.locator(':scope>details[data-ml-fold="budget-numbers"]');
    await expect(stats.locator(':scope>.budget-signature-hero .fin-hero-top>span')).toHaveText('Totaalbudget');
    await expect(more).toHaveCount(1);
    await expect(more.locator('.stat-card')).toHaveCount(3);
    await expect(more.locator('.stat-top>span:first-child')).toHaveText(['Totaal uitgegeven','Categorie-budgetten','Totaalbudget']);
    await expect(more.locator('.stat-card').first()).toBeHidden();
    const before=await readFinance(page);
    await more.locator('summary').click();
    await expect(more.locator('.stat-card').first()).toBeVisible();
    await more.locator('summary').click();
    const scope=page.locator('#budgetScope'),initial=await scope.inputValue(),next=initial==='joint'?'all':'joint';
    await page.locator('[data-budget-scope="'+next+'"]').click();
    await expect(scope).toHaveValue(next);
    await expect(page.locator('[data-budget-scope="'+next+'"]')).toHaveAttribute('aria-pressed','true');
    await expect(stats.locator(':scope>.budget-signature-hero')).toHaveCount(1);
    await expect(more).toHaveCount(1);
    await expect(more.locator('.stat-card')).toHaveCount(3);
    await page.locator('[data-budget-scope="'+initial+'"]').click();
    await expect(scope).toHaveValue(initial);
    await stats.locator('[data-budget-limit]').click();
    await expect(page.locator('#totalBudgetInput')).toBeVisible();
    await page.locator('#budgetLimitEditor>summary').click();
    expect(await readFinance(page)).toEqual(before);
   }
   // Layout is the single interactive step owner; no legacy Glass step strip.
   if(area==='finance'&&view==='receipts'){
    const key='receipts',ids=['input','check','link'];
    const host=page.locator('#view-'+view),tabs=host.locator('#ml-'+key);
    await expect(tabs).toHaveCount(1);
    await expect(tabs.locator('[data-ml-tab]')).toHaveCount(ids.length);
    await expect(host.locator('.mg-research-steps,.mg-receipt-steps')).toHaveCount(0);
    const form='#receiptForm';
    await expect(host.locator(form)).toHaveCount(1);
    const initial=await tabs.locator('[aria-pressed=true]').getAttribute('data-ml-tab');
    const before=await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1'));
    for(const id of ids){
     await tabs.locator('[data-ml-tab="'+id+'"]').click();
     await expect(host.locator('#ml-'+key+'-'+id)).toBeVisible();
     for(const other of ids.filter(x=>x!==id))await expect(host.locator('#ml-'+key+'-'+other)).toBeHidden();
    }
    await tabs.locator('[data-ml-tab="'+initial+'"]').click();
    await expect(host.locator(form)).toHaveCount(1);
    expect(await page.evaluate(()=>localStorage.getItem('uitgavenkompas_v1'))).toBe(before);
   }
   await page.screenshot({path:info.outputPath(area+'-'+view+'.png'),animations:'disabled'});
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
   expect.soft(overflow,area+':'+view+' horizontal overflow').toBe(false);
  }
 }
 expect(errors).toEqual([]);
});

async function boot(page){
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/');
 await page.waitForFunction(()=>!!window.MementoNavigation&&!!window.MementoSyncNav);
 if(await page.locator('#ms-continue').isVisible())await page.locator('#ms-continue').click();
 await expect(page.locator('#mementoQuickNav')).toBeVisible();
}
async function go(page,area,view){
 await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
 const sw=page.locator('#mementoMenuLayer [data-memento-switch='+area+']');
 if(await sw.getAttribute('aria-pressed')!=='true')await sw.click();
 await page.locator('#mementoMenuPanel [data-memento-dest="'+area+':'+view+'"]').click();
 await expect(page.locator('#mementoMenuLayer')).toBeHidden();
}
const openPlus=require('./helpers/open-create.cjs');
const readLife=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}'));
const readFinance=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('uitgavenkompas_v1')||'{}'));
async function save(page,form){await page.locator('button[type=submit][form='+form+']').click()}
test('task, appointment and checklist survive reload',async({page},info)=>{
 await boot(page);await go(page,'life','tasks');
 await openPlus(page,'task');
 await expect(page.locator('#lifeTaskTitle')).toBeVisible();
 expect((await page.locator('#lifeTaskTitle').boundingBox()).height).toBeGreaterThanOrEqual(48);
 await expect(page.locator('#lifeTaskTitle')).toHaveAccessibleName('Omschrijving');
 await page.locator('#lifeTaskTitle').fill('QA fictieve taak');
 const taskForm=page.locator('#lifeTaskForm'),properties=taskForm.locator('[data-mg-task-properties]');
 await expect(properties).toHaveCount(1);
 await expect(taskForm.locator('#lifeTaskRepeat')).toBeHidden();
 await expect(taskForm.locator('#lifeTaskDate')).toBeVisible();
 await expect(taskForm.locator('#lifeTaskTime')).toBeVisible();
 await expect(taskForm.locator('#lifeTaskEstimate')).toBeVisible();
 await properties.locator('summary').click();
 await taskForm.locator('#lifeTaskRepeat').selectOption('custom');
 await expect(taskForm.locator('#lifeTaskRepeatDays')).toBeVisible();
 await expect(taskForm.locator('#lifeTaskRepeatDays')).toHaveAttribute('required','');
 await taskForm.locator('#lifeTaskRepeatDays').fill('5');
 // In v25 the closed summary shows the category; the expanded row must display the actual recurrence.
 const repeatOutput=taskForm.locator('.dl-choice-row:has(#lifeTaskRepeat) output');
 await expect(repeatOutput).toBeVisible();
 await expect(repeatOutput).toContainText(await taskForm.locator('#lifeTaskRepeat option:checked').innerText());
 await taskForm.locator('#lifeTaskRepeat').selectOption('none');
 await expect(taskForm.locator('#lifeTaskRepeatDays')).toBeHidden();
 await expect(taskForm.locator('#lifeTaskRepeatDays')).not.toHaveAttribute('required','');
 await expect(repeatOutput).toContainText(await taskForm.locator('#lifeTaskRepeat option:checked').innerText());
 await properties.locator('summary').click();
 await expect(properties.locator('summary')).toContainText('Persoonlijk');
 await expect(taskForm.locator('#lifeTaskRepeat')).toBeHidden();
 await expect(taskForm.locator('.dl-duration-unit')).toBeHidden();
 await page.screenshot({path:info.outputPath('qa-task-editor.png')});
 await save(page,'lifeTaskForm');
 await expect.poll(async()=> (await readLife(page)).tasks?.some(t=>t.title==='QA fictieve taak')).toBe(true);
 await go(page,'life','agenda');
 await openPlus(page,'appointment');
 await expect(page.locator('.dl-appointment-editor')).toBeVisible();
 expect((await page.locator('#mementoEventTitle').boundingBox()).height).toBeGreaterThanOrEqual(48);
 await page.locator('#mementoEventTitle').fill('QA fictieve afspraak');
 await page.locator('#mementoEventTime').fill('10:15');
 await expect(page.locator('#mementoEventDuration')).toHaveText('Geen eindtijd · 30 min');
 await page.locator('#mementoEventEnd').fill('11:30');
 await expect(page.locator('#mementoEventDuration')).toHaveText('1 u 15 min');
 await page.locator('#mementoEventAllDay').check();
 await expect(page.locator('#mementoEventTimes')).toBeHidden();
 await page.locator('#mementoEventAllDay').uncheck();
 await expect(page.locator('#mementoEventTime')).toHaveValue('10:15');
 await expect(page.locator('#mementoEventEnd')).toHaveValue('11:30');
 await page.screenshot({path:info.outputPath('qa-appointment-editor-v26.png')});
 await save(page,'mementoAppointmentForm');
 await expect.poll(async()=> (await readLife(page)).appointments?.some(t=>t.title==='QA fictieve afspraak'&&t.time==='10:15'&&t.endTime==='11:30')).toBe(true);
 await expect(page.locator('#memento-gcal-events')).not.toContainText('Google-afspraken ophalen…');
 await page.screenshot({path:info.outputPath('qa-appointment.png')});
 await go(page,'life','tasks');
 await expect(page.locator('#lifeFastTaskForm')).toHaveCount(0);
 await openPlus(page,'task');
 await page.locator('#lifeTaskTitle').fill('QA fictieve checklist');
 await page.locator('.mx-task-checklist summary').click();
 await require('./helpers/task-editor-steps.cjs')(page,['Teststap']);
 await save(page,'lifeTaskForm');
 await expect.poll(async()=> (await readLife(page)).tasks?.some(t=>t.title==='QA fictieve checklist'&&t.steps[0]?.text==='Teststap')).toBe(true);
 await page.reload();
 const state=await readLife(page);
 expect(state.tasks.some(t=>t.title==='QA fictieve taak')).toBe(true);
 expect(state.appointments.some(t=>t.title==='QA fictieve afspraak'&&t.time==='10:15'&&t.endTime==='11:30')).toBe(true);
 expect(state.tasks.some(t=>t.title==='QA fictieve checklist'&&t.steps[0].text==='Teststap')).toBe(true);
});
test('transaction creation and exact amount survive reload',async({page},info)=>{
 await boot(page);await go(page,'finance','transactions');
 await openPlus(page,'transaction');
 await expect(page.locator('#txDescription')).toBeVisible();
 expect((await page.locator('#txDescription').boundingBox()).height).toBeGreaterThanOrEqual(48);
 await expect(page.locator('label[for=txDescription]')).toHaveCSS('font-size','13px');
 await page.locator('#txDescription').fill('QA fictieve uitgave');
 await page.locator('#txAmount').fill('12.34');
 const details=page.locator('#txForm details.mg-fold');
 await expect(details).toHaveCount(1);
 await expect(page.locator('#txMerchant')).toBeHidden();
 await details.locator('summary').click();
 await page.locator('#txMerchant').fill('QA winkel');
 await page.locator('#txNote').fill('QA notitie');
 await details.locator('summary').click();
 await save(page,'txForm');
 await expect.poll(async()=> (await readFinance(page)).transactions?.some(t=>t.description==='QA fictieve uitgave'&&Number(t.amount)===12.34&&t.type==='expense')).toBe(true);
 await page.locator('#txSearch').fill('QA fictieve uitgave');
 const card=page.locator('#txList .tx-card').filter({hasText:'QA fictieve uitgave'});
 await expect(card).toHaveCount(1);
 const title=card.locator(':scope>.tx-ledger-open');
 await expect(title).toBeVisible();
 const beforeRead=await readFinance(page);
 await title.click();
 await expect(page.locator('#txDescription')).toHaveValue('QA fictieve uitgave');
 await expect(page.locator('#txAmount')).toHaveValue('12.34');
 await expect(page.locator('#txNote')).toBeHidden();
 await page.locator('#txForm .tx-editor-details>summary').click();
 await expect(page.locator('#txNote')).toHaveValue('QA notitie');
 await expect(page.locator('#txMerchant')).toHaveValue('QA winkel');
 await expect(page.locator('#deleteTxInModal')).toBeVisible();
 await page.locator('#cancelTx').click();
 await expect(page.locator('#modalBackdrop')).not.toHaveClass(/\bopen\b/);
 const geometry=await card.evaluate(e=>{const row=e.querySelector('.tx-ledger-open'),a=e.querySelector('.tx-card-title'),b=e.querySelector('.tx-card-amount');const r=row.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();const cr=e.getBoundingClientRect(),icon=e.querySelector('.tx-card-emoji').getBoundingClientRect(),style=getComputedStyle(e);return {width:r.width,titleWidth:ar.width,titleHeight:ar.height,amountHeight:br.height,right:br.right,rowRight:r.right,height:cr.height,iconWidth:icon.width,iconHeight:icon.height,topDelta:Math.abs(ar.top-br.top),padding:style.paddingTop,borderRadius:style.borderRadius,background:style.backgroundColor,group:e.parentElement.classList.contains('tx-day-ledger')}});
 expect(geometry.height).toBeGreaterThanOrEqual(56);expect(geometry.height).toBeLessThanOrEqual(60);expect(geometry.iconWidth).toBeGreaterThanOrEqual(32);expect(geometry.iconWidth).toBeLessThanOrEqual(36);expect(geometry.iconHeight).toBe(geometry.iconWidth);expect(geometry.topDelta).toBeLessThanOrEqual(2);expect(geometry.padding).toBe('0px');expect(geometry.borderRadius).toBe('0px');expect(geometry.background).toBe('rgba(0, 0, 0, 0)');expect(geometry.group).toBe(true);
  expect(geometry.width).toBeGreaterThan(220);expect(geometry.titleWidth).toBeGreaterThan(70);expect(geometry.titleHeight).toBeLessThanOrEqual(24);expect(geometry.amountHeight).toBeLessThanOrEqual(24);expect(geometry.right).toBeLessThanOrEqual(geometry.rowRight+1);
 await page.locator('#toggleMoreTxFilters').click();
 await expect(page.locator('#txFilterDialog')).toBeVisible();
 await page.locator('#txAccountFilter').selectOption('joint');
 await page.locator('#txSelectionClose').click();
 await expect(page.locator('#txFilterDialog')).toBeHidden();
 await expect(page.locator('#txAccountFilter')).toHaveValue('all');
 await expect(card).toBeVisible();
 expect(await readFinance(page)).toEqual(beforeRead);
 await page.locator('#txPeriodOpen').click();
  await expect(page.locator('#txFilterDialog')).toBeVisible();
  await expect(page.locator('#globalMonth')).toBeHidden();
  await expect(page.locator('#txFrom')).toBeVisible();
  await expect(page.locator('#txTo')).toBeVisible();
  await page.locator('#txSelectionClose').click();
  await expect(page.locator('#txFilterDialog')).toBeHidden();
  await page.screenshot({path:info.outputPath('qa-transaction.png')});
 await page.reload();
 const state=await readFinance(page);
 expect(state.transactions.filter(t=>t.description==='QA fictieve uitgave')).toHaveLength(1);
 const saved=state.transactions.find(t=>t.description==='QA fictieve uitgave');
 expect(Number(saved.amount)).toBe(12.34);
 expect(saved.merchant).toBe('QA winkel');
 expect(saved.note).toBe('QA notitie');
});

// Preserve the multi-row contract from feature/android-qa-0.7.24.
// Single-card geometry cannot detect a missing separator or an obscured last row.
test('same-day ledger groups nine entries and keeps the last one reachable',async({page})=>{
 await boot(page);
 await go(page,'finance','transactions');
 for(let i=0;i<9;i++){
  await openPlus(page,'transaction');
  await page.locator('#txDescription').fill('QA fictieve boeking '+i);
  await page.locator('#txAmount').fill(String(12+i)+'.34');
  await save(page,'txForm');
  await expect(page.locator('#txList .tx-card')).toHaveCount(i+1);
 }
 const group=page.locator('#txList .tx-day-ledger');
 await expect(group).toHaveCount(1);
 const rows=group.locator('.tx-card');
 await expect(rows).toHaveCount(9);
 const geometry=await rows.evaluateAll(cards=>cards.map(card=>({
  height:card.getBoundingClientRect().height,
  delta:Math.abs(card.querySelector('.tx-card-title').getBoundingClientRect().top-
                 card.querySelector('.tx-card-amount').getBoundingClientRect().top),
  border:getComputedStyle(card).borderBottomWidth
 })));
 for(const [i,row] of geometry.entries()){
  expect(row.height).toBeGreaterThanOrEqual(56);
  expect(row.height).toBeLessThanOrEqual(60);
  expect(row.delta).toBeLessThanOrEqual(2);
  expect(row.border).toBe(i===8?'0px':'1px');
 }
 const last=rows.last().locator('.tx-ledger-open');
 const before=await readFinance(page);
 await last.scrollIntoViewIfNeeded();
 await expect(last).toBeInViewport();
 await last.click();
 await expect(page.locator('#txDescription')).toHaveValue(/^QA fictieve boeking [0-8]$/);
 await page.locator('#cancelTx').click();
 await expect(page.locator('#modalBackdrop')).not.toHaveClass(/\bopen\b/);
 expect(await readFinance(page)).toEqual(before);
});

test('all themes and critical control geometry',async({page},info)=>{
 await boot(page);
 await page.waitForFunction(()=>!!window.MementoTheme);
 const report=[];
 for(const theme of themes){
  await page.evaluate(t=>window.MementoTheme.set(t),theme);
  await expect(page.locator('html')).toHaveAttribute('data-memento-theme',theme);
  for(const [area,views] of [['life',life],['finance',finance]]){
   for(const view of views){
    await go(page,area,view);
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:info.outputPath(theme+'-'+area+'-'+view+'.png'),animations:'disabled'});
    const metrics=await page.evaluate(()=>{
     const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.top<innerHeight};
     const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
     const nav=[...document.querySelectorAll('#mementoQuickNav button')].filter(visible);
     const overlap=(a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return Math.min(x.right,y.right)-Math.max(x.left,y.left)>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2};
     const collisions=[];for(let i=0;i<nav.length;i++)for(let j=i+1;j<nav.length;j++)if(overlap(nav[i],nav[j]))collisions.push([nav[i].textContent,nav[j].textContent]);
     const clipped=[...document.querySelectorAll('h1,h2,.tx-card-title,.tx-card-amount,.memento-unified-info strong,.life-task-title')].filter(visible).filter(e=>e.scrollWidth>e.clientWidth+3&&e.clientWidth>0&&!(e.matches('.tx-card-title')&&getComputedStyle(e).textOverflow==='ellipsis'&&getComputedStyle(e).whiteSpace==='nowrap')).map(e=>({text:e.textContent.trim().slice(0,100),rect:rect(e),overflow:getComputedStyle(e).overflowX}));
     const small=nav.filter(e=>e.getBoundingClientRect().width<48||e.getBoundingClientRect().height<48).map(e=>({text:e.textContent,rect:rect(e)}));
     return {overflow:document.documentElement.scrollWidth>innerWidth+2,collisions,clipped,small};
    });
    report.push({theme,area,view,...metrics});
    expect.soft(metrics.overflow,theme+':'+area+':'+view+' document overflow').toBe(false);
    expect.soft(metrics.collisions,theme+':'+area+':'+view+' navigation overlap').toEqual([]);
   }
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-memento-theme',theme);
  if(await page.locator('#ms-continue').isVisible())await page.locator('#ms-continue').click();
 }
 require('node:fs').writeFileSync(info.outputPath('visual-geometry.json'),JSON.stringify(report,null,2));
});
test('populated appointment and transaction card geometry',async({page},info)=>{
 await boot(page);await go(page,'life','agenda');
 await page.locator('[data-memento-new-event]').click();
 await page.locator('#mementoEventTitle').fill('QA lange afspraakomschrijving voor controle van tekstbreedte');
 await page.locator('#mementoEventTime').fill('10:15');
 await save(page,'mementoAppointmentForm');
 const card=page.locator('#memento-gcal-events .memento-unified-event').filter({hasText:'QA lange afspraakomschrijving'});
 await expect(card).toBeVisible();
 const bounds=await card.evaluate(e=>{
  const b=s=>{const r=e.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}};
  return {check:b('.memento-event-complete'),title:b('.memento-unified-info'),time:b('.memento-unified-time'),actions:b('.memento-event-actions')};
 });
 expect(bounds.check.right).toBeLessThanOrEqual(bounds.title.left+2);
 expect(bounds.title.right).toBeLessThanOrEqual(bounds.actions.left+2);
 expect(bounds.time.bottom).toBeLessThanOrEqual(bounds.title.top+2);
 await page.screenshot({path:info.outputPath('populated-agenda.png')});
 await go(page,'finance','transactions');
 await openPlus(page,'transaction');
 await page.locator('#txDescription').fill('QA lange transactieomschrijving voor tekstbreedte');
 await page.locator('#txAmount').fill('1234.56');
 await save(page,'txForm');
 await page.locator('#txSearch').fill('QA lange transactieomschrijving');
 const tx=page.locator('.tx-card').filter({hasText:'QA lange transactieomschrijving'});
 await expect(tx).toBeVisible();
 const overlap=await tx.evaluate(e=>{const a=e.querySelector('.tx-card-title').getBoundingClientRect(),b=e.querySelector('.tx-card-amount').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2});
 expect(overlap).toBe(false);
 await page.screenshot({path:info.outputPath('populated-transaction.png')});
});

test('accessibility and performance diagnostics on all main views',async({page},info)=>{
 await boot(page);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const report=[];
 for(const theme of themes){
  await page.evaluate(t=>window.MementoTheme.set(t),theme);
  for(const [area,views] of [['life',life],['finance',finance]]){
   for(const view of views){
    const start=Date.now();
    await go(page,area,view);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const navigationMs=Date.now()-start;
    const result=await page.evaluate(async()=>{
     const a=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
     const clean=items=>items.map(v=>({id:v.id,impact:v.impact,description:v.description,help:v.help,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
     return {violations:clean(a.violations),incomplete:clean(a.incomplete),passes:a.passes.length,domNodes:document.querySelectorAll('*').length};
    });
    report.push({theme,area,view,navigationMs,...result});
   }
  }
 }
 const fs=require('node:fs');fs.writeFileSync(info.outputPath('accessibility-performance.json'),JSON.stringify(report,null,2));
 const counts={};for(const row of report)for(const v of row.violations)counts[v.id]=(counts[v.id]||0)+v.nodes.length;
 console.log('QA accessibility diagnostic '+JSON.stringify({views:report.length,violations:counts,maxNavigationMs:Math.max(...report.map(r=>r.navigationMs))}));
 expect(report).toHaveLength(themes.length*(life.length+finance.length));
});

test('functional shortcuts preserve existing records',async({page},info)=>{
 await boot(page);await go(page,'life','tasks');
 await expect(page.locator('#lifeFastTaskForm')).toHaveCount(0);
 await openPlus(page,'task');
 await page.locator('#lifeTaskTitle').fill('QA sneltaak');
 const tomorrow=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 await page.locator('#lifeTaskDate').fill(tomorrow);
 await save(page,'lifeTaskForm');
 await expect.poll(async()=> (await readLife(page)).tasks?.some(t=>t.title==='QA sneltaak'&&t.date===tomorrow&&!t.done&&t.repeat==='none')).toBe(true);
 await go(page,'life','groceries');
 await page.locator('[data-shopping-section=list]').click();
 await page.locator('[data-shopping-bulk]:visible').click();
 await page.locator('#shoppingBulkText').fill('QA melk\nQA eieren\nQA melk');
 await save(page,'shoppingBulkForm');
 await expect.poll(async()=> (await readLife(page)).groceries?.filter(g=>['QA melk','QA eieren'].includes(g.title)&&g.needed&&!g.deletedAt).length).toBe(2);
 // Boodschappen v03: actual filled native-bundle rows, including the Android cascade.
 const shoppingRow=page.locator('.shopping-row').filter({has:page.locator('.shopping-row-title',{hasText:'QA melk'})});
 const shoppingTitle=shoppingRow.locator('.shopping-row-title');
 await expect(shoppingRow).toBeVisible();
 await expect(shoppingRow).toHaveCSS('min-height','50px');
 await expect(shoppingRow).toHaveCSS('padding','2px 3px 2px 0px');
 await expect(shoppingRow).toHaveCSS('gap','3px');
 await expect(shoppingTitle).toHaveCSS('font-size','14px');
 await expect(shoppingTitle).toHaveCSS('line-height','17.92px');
 expect((await shoppingRow.boundingBox()).height).toBeCloseTo(50,1);
 for(const target of [shoppingTitle,shoppingRow.locator('.shopping-check input'),shoppingRow.locator('.shopping-item-menu>summary')]){
  const box=await target.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await target.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit)})).toBe(true);
 }
 // Approved v03: a separate immersive shopping journey, not enlarged rows.
 await expect(page.getByRole('button',{name:'Compact',exact:true})).toBeHidden();
 await page.screenshot({path:info.outputPath('shopping-v03-filled.png'),animations:'disabled'});
 await page.getByRole('button',{name:'Winkelmodus',exact:true}).filter({visible:true}).click();
 await expect(page.locator('#mementoQuickNav')).toBeHidden();
 await expect(page.locator('#compassAreaBar')).toBeHidden();
 await expect(page.getByRole('button',{name:'Sluiten',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Alles',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/Afronden/})).toBeVisible();
 await expect(page.locator('progress:visible,[role=progressbar]:visible')).toHaveCount(1);
 await page.screenshot({path:info.outputPath('shopping-v03-shop.png'),animations:'disabled'});
 await page.getByRole('button',{name:'Sluiten',exact:true}).click();
 await expect(page.locator('#mementoQuickNav')).toBeVisible();
 await expect(shoppingTitle).toHaveCSS('font-size','14px');

 await page.locator('[data-shopping-bulk]:visible').click();
 await page.locator('#shoppingBulkText').fill('QA melk\nQA eieren');
 await save(page,'shoppingBulkForm');
 await expect(page.locator('#shoppingBulkError')).toContainText('al op je lijst');
 await page.locator('#lifeDialog [data-life-close]').first().click();
 await go(page,'life','tasks');
 await openPlus(page,'task');
 await page.locator('#lifeTaskTitle').fill('QA kaart openen');
 await page.locator('.mx-task-checklist summary').click();
 await require('./helpers/task-editor-steps.cjs')(page,['QA stap']);
 await save(page,'lifeTaskForm');
 const group=page.locator('[data-task-group="Persoonlijk"]');
 await group.locator('summary').first().click();
 await group.locator('[data-life-detail]').filter({hasText:'QA kaart openen'}).click();
 await expect(group.locator('.dl-task-focus')).toHaveAccessibleName('QA kaart openen');
 await group.locator('[data-dl-check-step]').check();
 await expect.poll(async()=> (await readLife(page)).tasks.find(t=>t.title==='QA kaart openen').steps[0].done).toBe(true);
 await group.locator('[data-life-detail]').filter({hasText:'QA kaart openen'}).click();
 await go(page,'life','agenda');
 const before=await page.locator('[data-gcal-day].selected').getAttribute('data-gcal-day');
 await expect(page.locator('[data-memento-day-shift]')).toHaveCount(0);
 await expect(page.locator('.memento-calendar-panel + .memento-gcal-day-section')).toBeVisible();
 const other=page.locator('[data-gcal-day]:not(.selected)').first();
 const next=await other.getAttribute('data-gcal-day');
 await other.click();
 await expect(page.locator('[data-gcal-day].selected')).toHaveAttribute('data-gcal-day',next);
 await page.locator('[data-gcal-day="'+before+'"]').click();
 await expect(page.locator('[data-gcal-day].selected')).toHaveAttribute('data-gcal-day',before);
 await page.reload();
 const state=await readLife(page);
 expect(state.tasks.some(t=>t.title==='QA sneltaak'&&t.date===tomorrow)).toBe(true);
 expect(state.groceries.filter(g=>g.title==='QA melk')).toHaveLength(1);
 expect(state.groceries.filter(g=>g.title==='QA eieren')).toHaveLength(1);
 expect(state.tasks.some(c=>c.title==='QA kaart openen'&&c.steps[0].text==='QA stap'&&c.steps[0].done)).toBe(true);
});

test('Meditation card opens, recovers from temporary storage busy and keeps safety guards',async({page},info)=>{
 await page.addInitScript(()=>{
  window.qaMindLocked=false;
  window.MementoAndroidIntegration={locked:()=>window.qaMindLocked,state:()=>({}),plugin:{
   getMindfulnessState:async()=>({pending:[]})
  }};
 });
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await boot(page);
 await page.evaluate(()=>{window.MementoNativeLifeBridge.meta=()=>({generation:'qa-meditation-open'});});
 await go(page,'life','quality');
 const tile=name=>page.locator('[data-mq="'+name+'"]');
 const dialog=page.locator('#mementoMindfulness');
 await tile('sub:meditation').click();
 await tile('mindfulness').click();
 await expect(dialog).toBeVisible();
 await expect(dialog.locator('[data-mind-start]')).toBeVisible();
 await page.screenshot({path:info.outputPath('meditation-open.png'),animations:'disabled'});
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 await page.evaluate(()=>{window.qaStorageToken=window.MementoStorageGuard.beginOperation();});
 await tile('mindfulness').click();
 await expect(page.locator('.mq-message')).toContainText('zodra Memento klaar is met opslaan');
 await expect(dialog).toHaveCount(0);
 await page.evaluate(()=>{window.MementoStorageGuard.endOperation(window.qaStorageToken);});
 await expect(dialog).toBeVisible();
 await expect(dialog.locator('[data-mind-start]')).toBeVisible();
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 await page.evaluate(()=>{window.qaMindLocked=true;});
 await tile('mindfulness').click();
 await expect(page.locator('.mq-message')).toContainText('Ontgrendel');
 await expect(dialog).toHaveCount(0);
 await page.evaluate(()=>{window.qaMindLocked=false;});
 await tile('mind-report').click();
 await expect(dialog).toBeVisible();
 await expect(dialog.locator('[data-mind-report-text]')).toBeVisible();
 await dialog.locator('header [data-mind-home]').click();
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 await tile('back').click();
 await tile('sub:mental').click();
 await tile('mindfulness').click();
 await expect(dialog.locator('[data-mind-start]')).toBeVisible();
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('Health Connect and first meditation preserve the existing journal',async({page},info)=>{
 await page.addInitScript(()=>{
  // Isolate the browser clipboard boundary; do not touch the runner's shared OS clipboard.
  window.__qaClipboardWrites=[];
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__qaClipboardWrites.push(String(value));}}});
  const fixture=window.healthFixture={enabled:false,permission:true,reads:0,pending:[]};
  const getState=()=>({available:true,enabled:fixture.enabled,permissions:{READ_SLEEP:fixture.permission}});
  window.MementoAndroidIntegration={
   locked:()=>false,state:()=>({}),
   plugin:{
    getMindfulnessState:async()=>({pending:fixture.pending}),
    acknowledgeMindfulness:async({id})=>{fixture.pending=fixture.pending.filter(row=>row.id!==id);}
   }
  };
  window.Capacitor={Plugins:{MementoHealth:{
   getState:async()=>getState(),
   setEnabled:async({enabled})=>{fixture.enabled=enabled;return getState();},
   read:async()=>{fixture.reads++;return {...getState(),rows:[{
    measuredDate:window.MementoKnowledgeCore.journalDate(),sleepMinutes:421,deepSleepMinutes:72
   }]};}
  }}};
 });
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await boot(page);
 await page.evaluate(()=>{
  window.MementoNativeLifeBridge.meta=()=>({generation:'qa-health-generation'});
  const core=window.MementoKnowledgeCore;
  const ok=window.MementoKnowledgeBridge.write(life=>{
   core.migrateHierarchy(life);
   const collectionId=life.knowledge.collections.find(item=>item.special==='journal').id;
   core.saveJournal(life,{date:core.journalDate(),body:'Fictieve dagboektekst',collectionId,
    manualHealth:{version:1,sleepMinutes:390}});
  });
  if(!ok)throw Error('Journal fixture could not be saved');
 });
 const tile=name=>page.locator('[data-mq="'+name+'"]');
 const measure=async(name,selectors)=>{
  const geometry=await page.evaluate(selectors=>({
   width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
   targets:selectors.map(selector=>{
    const rect=document.querySelector(selector).getBoundingClientRect();
    return {selector,width:rect.width,height:rect.height,left:rect.left,right:rect.right};
   })
  }),selectors);
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width+1);
  for(const control of geometry.targets){
   expect(control.width,control.selector).toBeGreaterThanOrEqual(44);
   expect(control.height,control.selector).toBeGreaterThanOrEqual(44);
   expect(control.left,control.selector).toBeGreaterThanOrEqual(0);
   expect(control.right,control.selector).toBeLessThanOrEqual(geometry.width+1);
  }
  await page.screenshot({path:info.outputPath(name+'.png'),animations:'disabled'});
 };
 await go(page,'life','quality');
 const touch=await page.context().newCDPSession(page);
 const dragTouch=async(x,y,dx,dy=0)=>{
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 // Health Connect can refresh the entire overview between frames. Resolve a
 // currently visible, hit-testable swipe origin atomically in the live DOM,
 // rather than keeping a boundingBox from a node that can be detached.
 const swipeOverview=async dx=>{
  const origin=await page.waitForFunction(dx=>{
   const card=document.querySelector('.mq-home [data-mq="sub:sleep"]');
   if(!card||!card.isConnected)return false;
   const rect=card.getBoundingClientRect();
   if(rect.width<50||rect.height<44)return false;
   const x=dx<0?rect.right-25:rect.left+25,y=rect.top+rect.height/2;
   if(x<0||x>=innerWidth||x+dx<0||x+dx>=innerWidth||y<0||y>=innerHeight)return false;
   const hit=document.elementFromPoint(x,y);
   return hit&&card.contains(hit)?{x,y}:false;
  },dx,{timeout:10000});
  try{const {x,y}=await origin.jsonValue();await dragTouch(x,y,dx);}finally{await origin.dispose();}
 };
 await swipeOverview(-150);
 await expect(page.locator('.mq-day-title small')).toHaveText('GISTEREN');
 await expect(tile('sub:sleep')).toBeVisible();
 await measure('quality-yesterday',['[data-mq="overview-day:-1"]','[data-mq="overview-day:1"]']);
 await swipeOverview(150);
 await expect(page.locator('.mq-day-title small')).toHaveText('VANDAAG');
 await page.waitForTimeout(360);
 await measure('health-overview',['[data-mq="sub:physical"]','[data-mq="sub:mental"]','[data-mq="sub:selfcare"]']);
 for(const route of ['sleep','mental','physical','meditation','selfcare','food','sport','journal-home'])await expect(tile('sub:'+route)).toBeVisible();
 await tile('sub:quick-observation').click();
 const plus=page.locator('#mementoPlusButton');
 const composer=page.locator('[data-mq-form="observation"]');
 // The floating global action must remain absent for the entire inline editor,
 // including focus loss and the actual touch on its primary save control.
 const assertComposerReachable=async()=>{
  await expect(plus).toBeHidden();
  const submit=composer.locator('button[type=submit]');
  // Intersection with the viewport is not enough: fixed navigation can
  // cover an otherwise fully visible button. Scroll into the usable middle
  // of the screen before testing the actual centre hit target.
  await submit.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
  await expect.poll(()=>submit.evaluate(e=>{
   const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return hit&&e.contains(hit)?'reachable':hit?hit.tagName+'#'+hit.id+'.'+String(hit.className):'outside viewport';
  }),{message:'Composer save hit target must not be obscured after scrolling'}).toBe('reachable');
 };
 await assertComposerReachable();
 await page.locator('[data-mq-form="observation"] .mq-tag-picker label').filter({hasText:'Medicatie'}).click();
 await page.locator('[data-mq-form="observation"] [name="text"]').fill('Fictieve observatie voor QA');
 // Explicitly reproduce the failing focus-loss interval before the real tap.
 await composer.locator('[name=text]').blur();
 await assertComposerReachable();
 await page.screenshot({path:info.outputPath('qa-observation-unobstructed.png'),animations:'disabled'});
 await composer.locator('button[type=submit]').tap();
 await expect.poll(async()=> (await readLife(page)).quality?.observations?.some(x=>x.text==='Fictieve observatie voor QA')||false,{message:'Observation touch submit must persist the entered text'}).toBe(true);
 await expect(page.getByText('Fictieve observatie voor QA',{exact:true})).toBeVisible();
 expect((await readLife(page)).quality.observations[0].tag).toBe('Medicatie');
 await expect(plus).toBeVisible();
 await expect(page.getByText('Open bestaande dagboekeditor')).toHaveCount(0);
 await page.locator('.mq-search-drawer summary').click();
 await page.locator('[data-journal-search]').fill('onbekende testterm');
 await expect(page.getByText('Geen overeenkomende fragmenten.')).toBeVisible();
 await page.locator('[data-journal-search]').fill('Fictieve observatie');
 await expect(page.getByText('Fictieve observatie voor QA',{exact:true})).toBeVisible();
 await page.locator('[data-journal-search]').fill('');
 await tile('journal-compose:journal').click();
 await expect(plus).toBeHidden();
 await composer.locator('[name=text]').fill('Fictieve vrije notitie');
 await composer.locator('[name=text]').blur();
 await assertComposerReachable();
 await composer.locator('button[type=submit]').tap();
 await expect(page.getByText('Fictieve vrije notitie',{exact:true})).toBeVisible();
 expect((await readLife(page)).quality.observations.find(x=>x.text==='Fictieve vrije notitie').kind).toBe('journal');
 await expect(plus).toBeVisible();
 const beforeCancel=await readLife(page);
 await tile('journal-compose:journal').click();
 await expect(plus).toBeHidden();
 await composer.locator('[name=text]').fill('Geannuleerd fictief fragment');
 await page.locator('[data-mq="journal-compose:close"]').click();
 await expect(plus).toBeVisible();
 expect(await readLife(page)).toEqual(beforeCancel);
 await tile('journal-mode:archive').click();
 await page.getByText('Export naar ChatGPT',{exact:true}).click();
 await page.locator('[data-mq-form="journal-export"] button[type=submit]').click();
 const exportPreview=page.locator('.mq-root textarea[readonly]');
 await expect(exportPreview).toHaveValue(/Fictieve observatie voor QA/);
 const exported=await exportPreview.inputValue();
 expect(JSON.parse(exported).fragments.some(row=>row.text==='Fictieve vrije notitie')).toBe(true);
 expect(await page.evaluate(()=>window.__qaClipboardWrites)).toEqual([]);
 await tile('journal-copy').click();
 await expect.poll(()=>page.evaluate(()=>window.__qaClipboardWrites)).toEqual([exported]);
 // The next preview must respect a reduced selection and never copy automatically.
 const options=page.locator('[data-mq-form="journal-export"]');
 if(!await options.isVisible())await page.getByText('Export naar ChatGPT',{exact:true}).click();
 await options.locator('[name="texts"]').uncheck();
 await options.locator('[name="metrics"]').check();
 await options.locator('button[type=submit]').click();
 const metricsOnly=JSON.parse(await exportPreview.inputValue());
 expect(metricsOnly.fragments).toBeUndefined();
 expect(Array.isArray(metricsOnly.days)).toBe(true);
 expect(await page.evaluate(()=>window.__qaClipboardWrites)).toEqual([exported]);
 await tile('back').click();

 await tile('sub:physical').click();
 await expect(page.getByText('Nog geen gezondheidsimport')).toBeVisible();
 await tile('pain-edit').click();
 const pain=page.locator('.mq-ritual[open]');
 await expect(pain.getByRole('heading',{name:'Lichamelijke pijn'})).toBeVisible();
 await measure('signature-physical-edit',['[data-ritual="back"]','[data-ritual-input="intensity"]','[data-ritual="commit"]']);
 await pain.locator('[data-ritual="back"]').click();
 await tile('sub:health-settings').click();
 await expect(page.getByRole('button',{name:'Inschakelen'})).toBeVisible();
 expect(await page.evaluate(()=>window.healthFixture.reads)).toBe(0);
 await tile('health-toggle').click();
 await expect.poll(async()=> (await readLife(page)).notes.find(n=>n.body==='Fictieve dagboektekst')?.journal.health?.sleepMinutes).toBe(421);
 await measure('health-settings',['[data-mq="health-toggle"]','[data-mq="health-permissions"]']);
 await tile('sub:physical').click();
 await measure('health-metrics',['[data-mq="health-sync"]','[data-mq="sub:health-settings"]']);
 await tile('back').click();
 await tile('sub:sleep').click();
 await expect(page.getByText('6u 30m',{exact:true}).first()).toBeVisible();
 await expect(page.getByText('1u 12m',{exact:true}).first()).toBeVisible();
 await expect(page.locator('[data-mq-form="sleep-correction"]')).toHaveCount(0);
 await measure('signature-sleep',['[data-mq="sleep-mode:edit"]','[data-mq="sub:health-settings"]']);
 await tile('sleep-mode:edit').click();
 await expect(page.locator('[data-sleep-range]')).toHaveCount(2);
 const startHandle=page.locator('[data-sleep-range="start"]'),endHandle=page.locator('[data-sleep-range="end"]');
 const minute=async h=>Number(await h.getAttribute('aria-valuenow'));
 const startBefore=await minute(startHandle),endBefore=await minute(endHandle);
 let handleBox=await startHandle.boundingBox();
 await dragTouch(handleBox.x+handleBox.width/2,handleBox.y+handleBox.height-12,-15);
 expect(await minute(startHandle)).toBeLessThan(startBefore);
 expect(await minute(endHandle)).toBe(endBefore);
 const startAfter=await minute(startHandle);
 handleBox=await endHandle.boundingBox();
 await dragTouch(handleBox.x+handleBox.width/2,handleBox.y+12,15);
 expect(await minute(endHandle)).toBeGreaterThan(endBefore);
 expect(await minute(startHandle)).toBe(startAfter);
 await page.locator('[data-time-step="start:1"]').click();
 expect(await minute(startHandle)).toBe(startAfter+1);
 await expect(page.locator('[data-sleep-exact][type="datetime-local"]')).toHaveCount(0);
 await expect(page.locator('[data-sleep-total]')).toContainText('slaap');
 await measure('signature-sleep-editor',['[data-sleep-range="start"]','[data-sleep-range="end"]']);
 await tile('sleep-mode:summary').click();
 await tile('back').click();
 await tile('sub:physical').click();
 const reads=await page.evaluate(()=>{window.healthFixture.permission=false;return window.healthFixture.reads;});
 await tile('health-sync').click();
 await expect(page.getByText('Geef Memento leestoegang in Health Connect.')).toBeVisible();
 expect(await page.evaluate(()=>window.healthFixture.reads)).toBe(reads);
 await tile('back').click();
 await tile('sub:selfcare').click();
 await expect(page.getByRole('heading',{name:'Persoonlijke verzorging',exact:true})).toBeVisible();
 await expect(page.locator('.mq-routine-selector button')).toHaveCount(3);
 await tile('routine-mode:sleep').click();
 await measure('signature-selfcare',['[data-mq="routine-mode:wake"]','[data-mq="routine-mode:sleep"]','[data-mq="routine-finish:sleep"]']);
 await tile('back').click();
 await tile('sub:mental').click();
 await measure('signature-mental',['[data-mq="mindfulness"]','[data-mq="metric-view:energy"]']);
 await tile('back').click();
 await tile('sub:meditation').click();
 await measure('signature-meditation',['[data-mq="mindfulness"]','[data-mq="mind-report"]']);
 await tile('back').click();
 await tile('sub:food').click();
 await measure('signature-food',['[data-mq="food-add:meal"]']);
 await tile('food-mode:prep').click();
 await tile('food-add:batch').click();
 await expect(page.locator('[data-mq-form="batch"] [name="portions"]')).toHaveValue('5');
 await page.locator('[data-mq-form="batch"] [data-mq-step="1"]').click();
 await expect(page.locator('[data-mq-form="batch"] [name="portions"]')).toHaveValue('6');
 await measure('signature-mealprep',['[data-mq-form="batch"] [data-mq-step="1"]','[data-mq-form="batch"] [data-mq-step="-1"]']);
 await page.locator('[data-mq-form="batch"] [name="name"]').fill('Fictieve mealprep QA');
 await page.locator('[data-mq-form="batch"] button[type=submit]').click();
 const batch=(await readLife(page)).quality.batches.find(x=>x.name==='Fictieve mealprep QA');
 expect(batch.portions).toBe(6);
 await tile('eat:batches:'+batch.id).click();
 expect((await readLife(page)).quality.batches.find(x=>x.id===batch.id).portions).toBe(5);
 await tile('food-undo').click();
 expect((await readLife(page)).quality.batches.find(x=>x.id===batch.id).portions).toBe(6);
 await tile('back').click();
 await tile('sub:sport').click();
 await measure('signature-sport',['.mq-signature-hero [data-mq="fitness"]']);
 await tile('back').click();
 await tile('sub:journal-home').click();
 await tile('journal-mode:day').click();
 await measure('signature-journal',['[data-mq="journal-compose:note"]','[data-mq="journal-compose:journal"]']);
 await tile('back').click();
 await tile('sub:mental').click();

 const complete=(id)=>page.evaluate(id=>{
  const now=Date.now();
  const row={id,generation:window.MementoNativeLifeBridge.meta().generation,
   startedAt:now-60000,finishedAt:now,durationSeconds:60,technique:'focus',audio:'silent'};
  window.healthFixture.pending.push(row);
  return row;
 },id);
 const firstReceipt=await complete('test-meditation-first');
 await tile('mindfulness').click();
 const dialog=page.locator('#mementoMindfulness');
 const ritual=page.locator('.mq-ritual[open]');
 await expect(ritual.getByRole('heading',{name:'Blijf nog even bij jezelf.'})).toBeVisible();
 await ritual.locator('[data-ritual="guided"]').click();
 await measure('ritual-energy',['[data-ritual="back"]','[data-ritual="value"][data-value="4"]','.mq-ritual footer .mq-ritual-primary']);
 await ritual.locator('[data-ritual="value"][data-value="4"]').click();
 expect((await readLife(page)).notes.find(n=>n.body==='Fictieve dagboektekst').journal.ritual).toBeUndefined();
 await ritual.locator('footer .mq-ritual-primary').click();
 await ritual.locator('[data-ritual="value"][data-value="1"]').click();
 await ritual.locator('[data-ritual="overview"]').click();
 await ritual.locator('[data-ritual="back"]').click();
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 await tile('mindfulness').click();
 await dialog.locator('[data-mind-daily]').click();
 await expect(ritual.getByRole('heading',{name:'Jouw check-in'})).toBeVisible();
 await expect(ritual.locator('[data-ritual="metric:energy"]')).toContainText('Energiek');
 await ritual.locator('[data-ritual="commit"]').click();
 await expect(dialog.getByText(/Stap 1 van 2/)).toBeVisible();
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 // Retry the same simulated completion receipt; never start a real meditation.
 await expect.poll(()=>page.evaluate(()=>window.healthFixture.pending.length)).toBe(0);
 await page.evaluate(row=>window.healthFixture.pending.push(row),firstReceipt);
 await expect.poll(()=>page.evaluate(async()=>{await window.MementoMindfulness.sync();return window.healthFixture.pending.length;})).toBe(0);
 expect((await readLife(page)).quality.mindfulness.sessions.map(row=>row.id)).toEqual(['test-meditation-first']);
 await complete('test-meditation-later');
 await tile('mindfulness').click();
 await expect.poll(async()=> (await readLife(page)).quality?.mindfulness?.sessions?.length).toBe(2);
 await expect(dialog.locator('[data-mind-daily-sleep]')).toHaveCount(0);
 const life=await readLife(page),journal=life.notes.find(note=>note.body==='Fictieve dagboektekst').journal;
 expect(journal.health.sleepMinutes).toBe(421);
 expect(journal.manualHealth.sleepMinutes).toBe(390);
 expect(journal.ritual.metrics.mood).toEqual({scale:'ritual-ordinal-5',value:1});
 expect(journal.ritual.metrics.energy).toEqual({scale:'ritual-ordinal-5',value:4});
 expect(life.quality.mindfulness.sessions.map(row=>row.dailyCheckin?.step)).toEqual([8,undefined]);
 await dialog.locator('[data-mind-close]').click();
 await expect(dialog).toHaveCount(0);
 await tile('back').click();
 await tile('sub:meditation').click();
 await expect(page.getByRole('heading',{name:'Meditatie & reflectie',exact:true})).toBeVisible();
 await expect(tile('mindfulness')).toBeVisible();
 await tile('back').click();
 await tile('sub:mental').click();
 await expect(tile('metric-view:energy').locator('strong')).toHaveText('Energiek');
 await tile('metric-view:mood').click();
 await expect(tile('metric-view:mood')).toHaveAttribute('aria-pressed','true');
 expect(errors).toEqual([]);
});

test('dated account reconciliation preserves transactions, gaps and balance after reload',async({page},info)=>{
 await boot(page);await go(page,'finance','dashboard');const before=await readFinance(page);
 await expect(page.locator('#view-dashboard [data-account-reconcile]')).toHaveCount(0);
 await expect(page.locator('#view-dashboard .m9-account-tile[data-m9-account=personal] strong').first()).toBeVisible();
 await page.screenshot({path:info.outputPath('balance-align-dashboard.png'),animations:'disabled'});
 const manage=async()=>{await page.locator('#mementoQuickNav [data-memento-menu=open]').click();await page.locator('#mementoMenuSettings').click();await page.evaluate(()=>window.MementoSettings.open('finance',null));await page.locator('#mementoSettingsFinance [data-ms-target=balance]').click();};
 const host=page.locator('#financeAccountManager'),action=name=>host.locator('[data-am-action="'+name+'"]');
 await manage();await expect(host).toBeVisible();await expect(host.locator('[data-am-action^="account:"]')).toHaveCount(3);await expect(page.locator('#view-accounts,#accountCards,#mlAccountSettings')).toHaveCount(0);
 await page.screenshot({path:info.outputPath('rekeningbeheer-home.png'),animations:'disabled'});
 await action('account:personal').click();await action('check').click();const actual=page.locator('#balanceActual'),beforeActual=await readFinance(page);await actual.fill('100.25');await actual.press('Tab');expect(await readFinance(page)).toEqual(beforeActual);await save(page,'balanceCheckForm');
 await expect.poll(async()=> (await readFinance(page)).settings?.actualBalances?.personal).toBe(100.25);expect((await readFinance(page)).transactions||[]).toEqual(beforeActual.transactions||[]);expect((await readFinance(page)).settings?.balanceAnchors).toEqual(beforeActual.settings?.balanceAnchors);
 await action('align').click();await expect(page.locator('#modalTitle')).toHaveText('Saldo afstemmen');await page.locator('#alignDate').fill('2026-01-02');await page.locator('#alignActual').fill('125.50');await page.locator('#alignMissing').fill('2026-01-01');await expect(page.locator('#alignDifference')).not.toHaveText('—');
 await page.screenshot({path:info.outputPath('balance-align-dialog.png'),animations:'disabled'});await page.locator('#cancelAlign').click();expect((await readFinance(page)).settings?.balanceAnchors).toEqual(before.settings?.balanceAnchors);
 await action('align').click();await page.locator('#alignDate').fill('2026-01-02');await page.locator('#alignMinus').click();await page.locator('#alignActual').fill('125.50');await page.locator('#alignMissing').fill('2026-01-01');await expect(page.locator('#alignMinus')).toHaveAttribute('aria-pressed','true');await expect(page.locator('[form=balanceAlignForm]')).toBeEnabled();await page.screenshot({path:info.outputPath('balance-align-negative.png'),animations:'disabled'});await save(page,'balanceAlignForm');
 await expect.poll(async()=> (await readFinance(page)).settings?.balanceAnchors?.find(a=>a.account==='personal'&&a.date==='2026-01-02')?.balance).toBe(-125.5);
 const after=await readFinance(page);expect(after.transactions||[]).toEqual(before.transactions||[]);expect(after.settings.balanceAnchors.find(a=>a.account==='personal'&&a.date==='2026-01-02').missingFrom).toBe('2026-01-01');
 await action('account-history').click();await action('edit:personal:2026-01-02').click();await expect(page.locator('#alignMinus')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#alignActual')).toHaveValue('125.5');await page.locator('#alignPlus').click();await page.locator('#alignActual').fill('0');await expect(page.locator('[form=balanceAlignForm]')).toBeEnabled();await page.locator('#cancelAlign').click();expect(await readFinance(page)).toEqual(after);
 await page.reload();await page.waitForFunction(()=>!!window.MementoNavigation&&!!window.MementoSyncNav);if(await page.locator('#ms-continue').isVisible())await page.locator('#ms-continue').click();await go(page,'finance','dashboard');await manage();
 await expect.poll(async()=> (await readFinance(page)).settings?.balanceAnchors?.find(a=>a.account==='personal'&&a.date==='2026-01-02')?.balance).toBe(-125.5);await expect(action('account:personal')).toContainText('125,50');await page.screenshot({path:info.outputPath('balance-align-saved.png'),animations:'disabled'});expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)).toBe(false);
});

 test('approved finance v07 dashboard: compact groups, on-demand charts and actual ledger routes',async({page},info)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.emulateMedia({reducedMotion:'reduce'});await boot(page);await go(page,'finance','dashboard');
  const host=page.locator('#mementoFinanceV9'),toggle=host.locator('#m9-insight-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(host.locator('.m9-chart-tabs')).toHaveCount(0);
  const hero=await host.locator('.m9-balance-hero').boundingBox(),period=await host.locator('#m9-period').boundingBox(),cats=await host.locator('#m9-categories').boundingBox();expect(Math.round(period.y-hero.y-hero.height)).toBe(24);expect(Math.round(cats.y-period.y-period.height)).toBe(24);
  await page.screenshot({path:info.outputPath('finance-v07-overview.png'),animations:'disabled'});
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Record actual motion requests before rapid taps, even if an animation finishes
  // before Playwright can sample it. Preserve native animation behavior.
  await page.evaluate(()=>{
   window.__m9MovingHitTargets=[];
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(frames,options){
    if(this.closest('#mementoFinanceV9')&&this.matches('.m9-period-section,.m9-group,.m9-graph,.m9-chart-head')&&Array.isArray(frames)&&frames.some(frame=>frame.transform&&frame.transform!=='none'))window.__m9MovingHitTargets.push(this.id||this.className);
    return animate.call(this,frames,options);
   };
  });
  await host.locator('[data-m9-account=joint]').tap();await expect(host.locator('[data-m9-account=joint]')).toHaveAttribute('aria-pressed','true');await expect(host.locator('.m9-credit')).toHaveCount(0);
  await host.locator('[data-m9-account=personal]').tap();await expect(host.locator('.m9-credit')).toBeVisible();
  await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');await expect(host.locator('.m9-chart-tabs')).toBeVisible();
  for(const i of [1,2,0]){await host.locator('[data-m9-dot="'+i+'"]').tap();await expect(host.locator('[data-m9-dot="'+i+'"]')).toHaveAttribute('aria-current','true')}
  await expect(toggle).toHaveText('Grafieken');await expect(host.locator('.m9-net-detail,.m9-detail-body,.m9-period-note')).toHaveCount(0);await expect(host).not.toContainText('Dag 1 ·');await expect(host).not.toContainText('verdeling uitgaven');await expect(host).not.toContainText('Netto geldstroom');
  await page.screenshot({path:info.outputPath('finance-v07-chart.png'),animations:'disabled'});
  await toggle.tap();await expect(host.locator('.m9-chart-tabs')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__m9MovingHitTargets),'Interactive groups must stay at stable hit-test coordinates while motion is active').toEqual([]);
  await page.emulateMedia({reducedMotion:'reduce'});await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','false');
  await host.locator('[data-m9-type=net-expense]').tap();await expect(page.locator('#view-transactions')).toBeVisible();await expect(page.locator('#txTypeFilter')).toHaveValue('net-expense');
  await go(page,'finance','dashboard');await page.locator('#mobileMenu').tap();await expect(page.locator('#modalContent.m9-settings-dialog')).toBeVisible();await page.screenshot({path:info.outputPath('finance-v07-settings.png'),animations:'disabled'});await page.locator('#closeModal').tap();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);expect(errors).toEqual([]);
 });


test('Signature scenes crossfade behind stable controls and stop on reduced motion',async({page})=>{
 await boot(page);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>{
  window.sceneAudit=[];
  const animate=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){
   if(this.matches('.memento-scene-exit')){
    window.sceneAudit.push({
     duration:options.duration,properties:Object.keys(frames[0]),
     decorative:this.getAttribute('aria-hidden'),pointer:getComputedStyle(this).pointerEvents,
     planes:document.querySelectorAll('.memento-scene-exit').length
    });
   }
   return animate.call(this,frames,options);
  };
 });
 const tap=view=>page.locator('#mementoQuickNav [data-memento-dest="life:'+view+'"]').tap();
 for(const view of ['tasks','agenda','tasks','today'])await tap(view);
 await expect.poll(()=>page.evaluate(()=>window.sceneAudit.length)).toBeGreaterThan(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.memento-scene-exit')).toHaveCount(0);
 const audit=await page.evaluate(()=>window.sceneAudit);
 for(const entry of audit)expect(entry).toEqual({duration:320,properties:['opacity'],decorative:'true',pointer:'none',planes:1});
 await tap('agenda');
 await expect(page.locator('#lifeApp')).toHaveCSS('background-image',/memento-misty-horizon\.webp/);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 expect(await page.evaluate(()=>window.sceneAudit)).toEqual(audit);
});

// Quick Add must not write a record merely by opening or cancelling its menu/editor.
test('Memento Plus: four choices, actual drag, safe cancel and button-only motion',async({page},info)=>{
 await boot(page);
 // Initialize Knowledge using the real route before taking the complete storage
 // baseline. Its first-use hierarchy migration is covered independently.
 await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
 await go(page,'life','notes');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').knowledge?.workspace?.version===2);
 await go(page,'life','today');
 const fab=page.locator('#mementoPlusButton'),menu=page.locator('#mementoPlus'),choices=page.locator('#mementoPlusChoices button');
 await expect(fab).toBeVisible();const beforeLife=await readLife(page),beforeFinance=await readFinance(page);
 await page.emulateMedia({reducedMotion:'reduce'});expect(await page.evaluate(()=>window.MementoQuickAdd.intro())).toBe(false);
 await fab.click();await expect(choices).toHaveCount(4);await expect(choices).toHaveText(['Taak','Afspraak','Notitie','Transactie']);
 for(const c of await choices.all()){const r=await c.boundingBox(),v=page.viewportSize();expect(r.x).toBeGreaterThanOrEqual(0);expect(r.x+r.width).toBeLessThanOrEqual(v.width+1);expect(r.y).toBeGreaterThanOrEqual(0);}
 await page.screenshot({path:info.outputPath('qa-memento-plus-open.png')});await page.keyboard.press('Escape');await expect(fab).toHaveAttribute('aria-expanded','false');
 const cdp=await page.context().newCDPSession(page);const r=await fab.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 const target=await page.locator('[data-memento-create=appointment]').boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:target.x+target.width/2,y:target.y+target.height/2}]});
 await expect(page.locator('[data-memento-create=appointment]')).toHaveClass(/mp-selected/);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(page.locator('.dl-appointment-editor')).toBeVisible();await page.locator('#lifeDialog [data-life-close]').first().click();
 await expect(fab).toBeVisible();await go(page,'finance','transactions');await expect(fab).toBeVisible();await expect(page.locator('#addTransaction')).toBeHidden();
 await openPlus(page,'note');await expect(page.locator('.kc-write-sheet [data-ws-block]').first()).toBeVisible();expect(await readLife(page)).toEqual(beforeLife);expect(await readFinance(page)).toEqual(beforeFinance);
 await expect(menu).not.toHaveClass(/mp-open/);
});


test('approved Drive Backup Centre keeps opt-in and verified cloud status separate',async({page},info)=>{
 // Browser simulation of the native boundary, real generated Android HTML/CSS and UI controller.
 // Never connect a live account, upload any data or change the runner's storage.
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await boot(page);
 await page.evaluate(()=>{
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',isPluginAvailable:()=>false,Plugins:{}};
  const fixture=window.__driveFixture={calls:[],state:{enabled:false,pending:false,lastSuccess:0,status:'disabled',folderId:'',email:''}};
  const s=()=>({...fixture.state});
  window.MementoAndroidDrive={
   readState:async()=>s(),
   connect:async()=>{fixture.calls.push('connect');return {connected:true,connectionId:'draft',email:'fixture@example.invalid',folders:['fixture-folder'],folderId:s().folderId,enabled:s().enabled};},
   enable:async(id,folder,password)=>{fixture.calls.push(['enable',id,folder,password.length]);Object.assign(fixture.state,{enabled:true,folderId:folder,email:'fixture@example.invalid',status:'ready'});return {...s(),scheduled:true};},
   backupNow:async()=>{fixture.calls.push('now');Object.assign(fixture.state,{pending:true,status:'queued'});return true;},
   retry:async()=>({...s(),scheduled:true}),
   selectFolder:async()=>({...s(),scheduled:true}),
   list:async()=>({backups:[{id:'fixture-point',at:Date.UTC(2026,11,28,17,2),size:1048576}]}),
   restore:async(...a)=>{fixture.calls.push(['restore',...a]);return false;},
   disable:async()=>{fixture.calls.push('disable');Object.assign(fixture.state,{enabled:false,pending:false,lastSuccess:0,status:'disabled',folderId:'',email:''});return {...s(),keyForgotten:true,cancelRequested:true};}
  };
 });
 await go(page,'life','backup');
 const shell=page.locator('#mementoSettingsLife');
 await expect(shell).toBeVisible();
 await page.evaluate(()=>window.MementoSettings.open('life','backup'));
 await page.addScriptTag({url:'/assets/memento-drive-settings.js'});
 const panel=page.locator('[data-ms-drive]'),button=name=>page.getByRole('button',{name,exact:true});
 await expect(panel).toBeVisible();await expect(button('Google Drive koppelen')).toBeEnabled();
 await expect(page.locator('#lifeExportEncryptedBackup')).toBeVisible();
 await expect(page.locator('#lifeImportFile')).toHaveCount(1);await expect(page.locator('#lifeVerifyFile')).toHaveCount(1);
 const geometry=await panel.evaluate(el=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,rects:[...el.querySelectorAll('button')].filter(n=>n.getClientRects().length).map(n=>n.getBoundingClientRect().toJSON())}));
 expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width+2);for(const r of geometry.rects)expect(r.height).toBeGreaterThanOrEqual(44);
 await page.screenshot({path:info.outputPath('drive-not-connected.png'),animations:'disabled'});
 await button('Google Drive koppelen').click();await button('Annuleren').click();await expect(button('Google Drive koppelen')).toBeEnabled();
 expect(await page.evaluate(()=>window.__driveFixture.calls)).toEqual([]);
 await button('Herstellen uit Google Drive').click();await button('Toegang toestaan').click();await expect(page.getByRole('heading',{name:'Herstelpunten',exact:true})).toBeVisible();await button('Sluiten').click();
 await expect(button('Google Drive koppelen')).toBeEnabled();expect(await page.evaluate(()=>window.__driveFixture.calls)).toEqual(['connect']);
 await button('Google Drive koppelen').click();await button('Toegang toestaan').click();
 const modal=page.locator('dialog.ms-drive-dialog[open]');await expect(modal.getByRole('heading',{name:'Herstelwachtwoord'})).toBeVisible();
 await button('Automatische back-up inschakelen').click();await expect(modal.getByRole('alert')).toHaveText('Gebruik minimaal 12 tekens.');
 await modal.locator('input[type=password]').nth(0).fill('example-123456');await modal.locator('input[type=password]').nth(1).fill('other-123456');
 await button('Automatische back-up inschakelen').click();await expect(modal.getByRole('alert')).toHaveText('De wachtwoorden komen niet overeen.');
 await modal.locator('input[type=password]').nth(1).fill('example-123456');await button('Automatische back-up inschakelen').click();await expect(modal.getByRole('alert')).toHaveText('Bevestig dat je het wachtwoord hebt bewaard.');
 await modal.locator('input[type=checkbox]').check();await page.screenshot({path:info.outputPath('drive-password.png'),animations:'disabled'});await button('Automatische back-up inschakelen').click();
 await expect(button('Nu back-up maken')).toBeEnabled();await expect(page.locator('dialog.ms-drive-dialog input[type=password]')).toHaveCount(0);
 await button('Nu back-up maken').click();await expect(button('Back-up wordt verzonden…')).toBeDisabled();await expect(panel.locator('[data-drive-date]')).toHaveText('Nog geen back-up bevestigd');
 await page.screenshot({path:info.outputPath('drive-pending.png'),animations:'disabled'});
 await page.evaluate(()=>{Object.assign(window.__driveFixture.state,{pending:false,status:'verified',lastSuccess:Date.now()});window.dispatchEvent(new Event('memento-drive-state'));});
 await expect(button('Nu back-up maken')).toBeEnabled();await expect(panel.locator('[data-drive-date]')).toContainText('Vandaag');await page.screenshot({path:info.outputPath('drive-confirmed.png'),animations:'disabled'});
 await button('Herstelpunten').click();await expect(page.getByRole('heading',{name:'Herstelpunten',exact:true})).toBeVisible();
 await page.locator('dialog.ms-drive-dialog .ms-drive-history button').click();await expect(panel.locator('[data-drive-feedback]')).toContainText('Herstel niet afgerond');
 expect(await page.evaluate(()=>window.__driveFixture.calls.some(c=>Array.isArray(c)&&c[0]==='restore'))).toBe(true);
 await panel.locator('.ms-drive-manage summary').click();await button('Google Drive ontkoppelen').click();await button('Annuleren').click();await expect(button('Nu back-up maken')).toBeEnabled();
 expect(await page.evaluate(()=>window.__driveFixture.calls.includes('disable'))).toBe(false);
 await button('Google Drive ontkoppelen').click();await button('Ontkoppelen').click();await expect(button('Google Drive koppelen')).toBeEnabled();
 expect(await page.evaluate(()=>window.__driveFixture.calls.includes('disable'))).toBe(true);
 expect(errors).toEqual([]);
});

test('fixed bills register: retrofit, suggestions and duplicate protection',async({page},info)=>{
 await boot(page);await go(page,'finance','transactions');
 const balance=()=>page.evaluate(()=>window.MementoFinanceBridgeV9.balance('personal'));
 const name='QA Energie Noord';
 await openPlus(page,'transaction');
 await page.locator('#txDescription').fill(name);
 await expect(page.locator('#txBillSuggestions')).toBeHidden();
 await page.locator('#txAmount').fill('42.50');
 await page.locator('#txAccount').selectOption('personal');
 await save(page,'txForm');
 await expect.poll(async()=> (await readFinance(page)).transactions?.some(t=>t.description===name)).toBe(true);
 const before=await readFinance(page),original=before.transactions.find(t=>t.description===name),beforeBalance=await balance();
 await page.locator('#txSearch').fill(name);
 await page.locator('#txList .tx-card').filter({hasText:name}).locator(':scope>.tx-ledger-open').click();
 await page.locator('#txMarkBill').check();
 await save(page,'txForm');
 await expect.poll(async()=> (await readFinance(page)).transactions.find(t=>t.id===original.id)?.billId).toBeTruthy();
 const linked=await readFinance(page),paid=linked.transactions.find(t=>t.id===original.id),bill=linked.bills.find(b=>b.id===paid.billId);
 expect(linked.transactions.length).toBe(before.transactions.length);
 expect(paid.amount).toBe(original.amount);expect(paid.date).toBe(original.date);
 expect(await balance()).toBe(beforeBalance);expect(bill.frequency).toBe('monthly');
 await go(page,'finance','planning');
 const row=page.locator('[data-bill-expand="'+bill.id+'"]');
 await expect(row).toContainText('Betaald');
 await page.screenshot({path:info.outputPath('fixed-bills-register.png')});
 await row.click();
 await expect(page.locator('[data-bill-paid="'+bill.id+'"]')).toContainText('Bekijk betaling');
 await page.screenshot({path:info.outputPath('fixed-bills-expanded.png')});
 await page.locator('[data-bill-filter="open"]').click();await expect(row).toHaveCount(0);
 await page.locator('[data-bill-filter="paid"]').click();await expect(row).toBeVisible();
 await go(page,'finance','transactions');await openPlus(page,'transaction');
 await page.locator('#txDescription').fill('QA Energie');
 const suggestion=page.locator('[data-tx-bill-suggestion="'+bill.id+'"]');
 await expect(suggestion).toBeVisible();
 await page.screenshot({path:info.outputPath('fixed-bills-suggestion.png')});
 await suggestion.click();
 await expect(page.locator('#txDescription')).toHaveValue(name);
 await expect(page.locator('#txAmount')).toHaveValue('42.5');
 await expect(page.locator('#txMarkBill')).toBeChecked();
 await save(page,'txForm');
 await expect(page.locator('#txDescription')).toBeVisible();
 expect((await readFinance(page)).transactions.length).toBe(before.transactions.length);
 expect(await balance()).toBe(beforeBalance);
 await page.locator('#cancelTx').click();
 await page.reload();await page.waitForFunction(()=>!!window.MementoFinanceBridgeV9&&!!window.MementoNavigation&&!!window.MementoSyncNav);
 expect((await readFinance(page)).transactions.find(t=>t.id===original.id).billId).toBe(bill.id);
 if(await page.locator('#ms-continue').isVisible())await page.locator('#ms-continue').click();
 await expect(page.locator('#mementoQuickNav')).toBeVisible({timeout:15000});
 await go(page,'finance','goals');await expect(page.locator('#view-goals')).toBeVisible();
});

test('Kompas v03: shared entry, consent, linked task and explicit purchase accounting',async({page},info)=>{
 await boot(page);await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
 await go(page,'finance','transactions');await openPlus(page,'transaction');
 await page.locator('#txDescription').fill('QA Kompas bestaande uitgave');await page.locator('#txAmount').fill('12.34');await save(page,'txForm');
 await expect.poll(async()=> (await readFinance(page)).transactions?.some(t=>t.description==='QA Kompas bestaande uitgave'&&t.type==='expense')).toBe(true);
 const transactions=(await readFinance(page)).transactions,tx=transactions.find(t=>t.description==='QA Kompas bestaande uitgave');
 await go(page,'finance','smartbuy');await expect(page.locator('#lifeApp')).toHaveAttribute('data-life-view','wishes');await expect(page.locator('#lifeApp')).toHaveCSS('background-color','rgb(13, 24, 18)');
 await page.locator('.kompas-top [data-kompas-action="new"]').click();
 await page.locator('#lifeWishTitle').fill('QA Kompas hoofdtelefoon');await page.locator('[data-wish-property="budget"]').click();await page.locator('#lifeWishBudget').fill('180');
 await page.locator('[data-wish-property="notes"]').click();await page.locator('#lifeWishNotes').fill('Comfort en levensduur');
 await page.screenshot({path:info.outputPath('kompas-composer.png'),animations:'disabled'});await save(page,'lifeWishForm');
 await expect.poll(async()=> (await readLife(page)).wishes?.some(w=>w.title==='QA Kompas hoofdtelefoon'&&w.budget===180)).toBe(true);
 const id=(await readLife(page)).wishes.find(w=>w.title==='QA Kompas hoofdtelefoon').id;
 const wish=async()=> (await readLife(page)).wishes.find(w=>w.id===id);
 const row=page.locator('[data-kompas-action="open"][data-kompas-id="'+id+'"]');
 const detail=page.locator('.kompas-detail-head h1'),main=page.locator('.kompas-main-actions');
 const section=key=>page.locator('[data-kompas-section="'+key+'"]');
 const expand=async key=>{const target=section(key);if(await target.getAttribute('open')===null)await target.locator(':scope>summary').click();};
 const act=(key,action)=>section(key).locator('[data-kompas-action="'+action+'"]');
 const back=async()=>{await page.locator('.kompas-detail-nav [data-kompas-action="back"]').click();await expect(row).toBeVisible()};
 await page.screenshot({path:info.outputPath('kompas-overview.png'),animations:'disabled'});await row.click();await expect(detail).toHaveText('QA Kompas hoofdtelefoon');await page.screenshot({path:info.outputPath('kompas-detail.png'),animations:'disabled'});
 await main.locator('[data-kompas-action="research"]').click();await expect(page.locator('#kompasResearchHost #smartBuyForm')).toBeVisible();
 await expect(page.locator('#researchPhase2')).toBeDisabled();await page.locator('#smartBuyForm button[type=submit]').click();
 await expect(page.locator('#smartBuyPrompt')).not.toHaveValue(/Ik keur bovenstaand eisenprofiel expliciet goed\./);
 await expect.poll(async()=> (await readFinance(page)).research?.some(r=>r.wishId===id)).toBe(true);
 const rid=(await readFinance(page)).research.find(r=>r.wishId===id).id;
 await page.locator('#researchAnswers').fill('QA harde eis: vervangbare onderdelen.');await expect(page.locator('#researchPhase2')).toBeDisabled();
 await page.locator('#researchApproved').check();await expect(page.locator('#researchPhase2')).toBeEnabled();
 await expect(page.locator('#researchApproved+span')).toHaveCSS('text-decoration-line','none');
 await expect(page.locator('#researchPhase2')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(page.locator('#researchDelete')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await page.locator('#researchPhase2').click();await expect(page.locator('#smartBuyPrompt')).toHaveValue(/Ik keur bovenstaand eisenprofiel expliciet goed/);
 await page.locator('#researchResult').fill('QA gecontroleerde uitkomst');await page.locator('#researchSaveResult').click();
 await expect(page.locator('#smartBuyOutputCard')).toBeHidden();
 await expect(page.locator('#lifeMessage')).toContainText('Onderzoeksdossier lokaal bewaard.');
 await expect(page.locator('#toastWrap .toast:not(.error)')).toHaveCount(0);
 await expect.poll(async()=> (await readFinance(page)).research?.find(r=>r.id===rid)?.result).toBe('QA gecontroleerde uitkomst');
 await page.screenshot({path:info.outputPath('kompas-research.png'),animations:'disabled'});
 await page.locator('#lifeMessage [data-life-action="dismiss-notice"]').click();await expect(page.locator('#lifeMessage')).toBeHidden();
 await back();await row.click();await main.locator('[data-kompas-action="edit"]').click();await page.locator('[data-wish-property="budget"]').click();await page.locator('#lifeWishBudget').fill('200');await save(page,'lifeWishForm');
 await main.locator('[data-kompas-action="research"]').click();await expect(page.locator('#researchApproved')).not.toBeChecked();await expect(page.locator('#researchPhase2')).toBeDisabled();await expect(page.locator('#researchResult')).toHaveValue('QA gecontroleerde uitkomst');
 await page.locator('#researchSave').click();await expect.poll(async()=> (await readFinance(page)).research.filter(r=>r.wishId===id).length).toBe(1);
 await back();await row.click();
 await main.locator('[data-kompas-action="plan"]').click();await page.locator('#kompasDate').fill('2027-01-03');await page.locator('#kompasPlanAction').selectOption('Uitzoeken');await save(page,'kompasForm');
 await expect.poll(async()=> Boolean((await wish()).kompasTaskId)).toBe(true);const taskId=(await wish()).kompasTaskId;
 await expect.poll(async()=> (await readLife(page)).tasks.find(t=>t.id===taskId)?.sourceWishId).toBe(id);
 await expand('planning');await act('planning','plan-done').click();await expect.poll(async()=> (await readLife(page)).tasks.find(t=>t.id===taskId)?.done).toBe(true);expect((await wish()).status).not.toBe('bought');
 await expand('alternatieven');await act('alternatieven','alt-new').click();await page.locator('#kompasAltTitle').fill('QA alternatief');await page.locator('#kompasAltPrice').fill('149.99');await save(page,'kompasForm');await expect.poll(async()=> (await wish()).kompasAlternatives?.[0]?.price).toBe(149.99);
 await expand('aankoop');page.once('dialog',d=>d.accept());await act('aankoop','purchase').click();
 await expect.poll(async()=> Boolean((await wish()).kompasPurchaseId)).toBe(true);expect((await readLife(page)).groceries.filter(g=>g.sourceWishId===id)).toHaveLength(1);
 await act('aankoop','tx-link').click();await page.locator('#kompasTx').selectOption(tx.id);await save(page,'kompasForm');await expect.poll(async()=> (await wish()).kompasTransactionId).toBe(tx.id);
 page.once('dialog',d=>d.accept());await act('aankoop','bought').click();await expect.poll(async()=> (await wish()).status).toBe('bought');expect((await readFinance(page)).transactions).toEqual(transactions);
 await page.locator('.kompas-detail-nav [data-kompas-action="back"]').click();await page.locator('[data-life-wish-tab="bought"]').click();await expect(row).toBeVisible();await page.reload();await page.waitForFunction(()=>window.MementoStorageGuard?.writable&&window.MementoLife?.openKompas);
 if(await page.locator('#ms-continue').isVisible())await page.locator('#ms-continue').click();
 await go(page,'life','wishes');await page.locator('[data-life-wish-tab="bought"]').click();await row.click();await expand('aankoop');await expect(section('aankoop')).toContainText('QA Kompas bestaande uitgave');expect((await readFinance(page)).transactions).toEqual(transactions);
});

test('Taken v02 · kiezen, parkeren, terugzetten en stappen',async({page},info)=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await boot(page);
 await go(page,'life','tasks');
 const pick=k=>page.locator('[data-tk="'+k+'"]').click();
 await expect(page.locator('[data-tk="Voor nu"]')).toHaveAttribute('aria-pressed','true');
 await openPlus(page,'task');
 await page.locator('#lifeTaskTitle').fill('Was ophangen');
 await page.locator('#lifeTaskEstimate').fill('10');
 await save(page,'lifeTaskForm');
 const group=page.locator('[data-task-group="Persoonlijk"]');
 await expect(group).not.toHaveAttribute('open','');
 await group.locator('summary').first().click();
 await group.locator('[data-life-detail]').filter({hasText:'Was ophangen'}).click();
 await pick('stil');
 await pick('plek');
 await page.locator('[data-task-place] input').fill('Centrum');
 await page.locator('[data-task-place] button').first().click();
 await expect(page.locator('[data-tk="plek"]')).toHaveText('Centrum');
 await pick('klein');
 await expect(page.locator('[data-dl-check-step]')).toHaveCount(3);
 await pick('Wachten op');
 await pick('Voor nu');
 await expect(page.locator('#lifeTaskResults [data-life-detail]')).toHaveCount(0);
 await pick('Wachten op');
 await page.locator('[data-life-detail]').click();
 await pick('terug');
 await pick('Voor nu');
 await pick('5');
 await expect(page.locator('[data-life-detail]')).toHaveCount(0);
 await pick('15');await pick('rust');await pick('solo');
 await expect(page.locator('#lifeTaskResults [data-life-detail]')).toContainText('Was ophangen');
 await page.locator('#lifeTaskResults [data-life-complete]').click();
 await page.locator('[data-life-action=undo]').click();
 await expect(page.locator('#lifeTaskResults [data-life-detail]')).toBeVisible();
 await pick('Zoeken');await page.locator('#lifeSearch').fill('was ophangen');
 await expect(page.locator('#lifeTaskResults [data-life-detail]')).toBeVisible();
 const task=(await readLife(page)).tasks.find(t=>t.title==='Was ophangen');
 expect(task.place).toBe('Centrum');expect(task.quiet).toBe(true);expect(task.park).toBe('');expect(task.planning.estimateMinutes).toBe(10);
 expect(task.done).toBe(false);expect(errors).toEqual([]);
});
