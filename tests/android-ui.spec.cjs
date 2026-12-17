const {test,expect}=require('@playwright/test');
const life=['today','tasks','agenda','checklists','groceries','wishes','notes','fitness','quality','backup'];
const finance=['dashboard','transactions','analysis','budgets','accounts','planning','smartbuy','moneycoach','receipts','settings'];
test('mobile navigation and visual smoke audit',async({page},info)=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
 await page.goto('/');
 await page.waitForFunction(()=>!!window.MementoNavigation&&!!window.MementoSyncNav);
 const start=page.locator('#ms-continue');
 if(await start.isVisible()){await page.screenshot({path:info.outputPath('start.png')});await start.click()}
 await expect(page.locator('#mementoQuickNav')).toBeVisible();
 for(const [area,views] of [['life',life],['finance',finance]]){
  for(const view of views){
   await page.locator('#mementoQuickNav [data-memento-menu=open]').click();
   const switcher=page.locator('#mementoMenuLayer [data-memento-switch='+area+']');
   if(await switcher.getAttribute('aria-pressed')!=='true')await switcher.click();
   await page.locator('#mementoMenuGrid [data-memento-dest="'+area+':'+view+'"]').click();
   await expect(page.locator('#mementoMenuLayer')).toBeHidden();
   await expect(page.locator('body')).toHaveAttribute('data-compass-area',area);
   if(area==='life')await expect(page.locator('#lifeApp')).toHaveAttribute('data-life-view',view);
   else await expect(page.locator('#view-'+view)).toBeVisible();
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
 await page.locator('#mementoMenuGrid [data-memento-dest="'+area+':'+view+'"]').click();
 await expect(page.locator('#mementoMenuLayer')).toBeHidden();
}
const readLife=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}'));
const readFinance=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('uitgavenkompas_v1')||'{}'));
async function save(page,form){await page.locator('button[type=submit][form='+form+']').click()}
test('task, appointment and checklist survive reload',async({page},info)=>{
 await boot(page);await go(page,'life','tasks');
 await page.locator('#lifeAdd').click();
 await page.locator('#lifeTaskTitle').fill('QA fictieve taak');
 await save(page,'lifeTaskForm');
 await expect.poll(async()=> (await readLife(page)).tasks?.some(t=>t.title==='QA fictieve taak')).toBe(true);
 await go(page,'life','agenda');
 await page.locator('[data-memento-new-event]').click();
 await page.locator('#mementoEventTitle').fill('QA fictieve afspraak');
 await page.locator('#mementoEventTime').fill('10:15');
 await save(page,'mementoAppointmentForm');
 await expect.poll(async()=> (await readLife(page)).appointments?.some(t=>t.title==='QA fictieve afspraak'&&t.time==='10:15')).toBe(true);
 await page.screenshot({path:info.outputPath('qa-appointment.png')});
 await go(page,'life','checklists');
 await page.locator('[data-dr-new]').click();
 await page.locator('#drTitle').fill('QA fictieve checklist');
 await page.locator('[data-dr-step-text]').first().fill('Teststap');
 await save(page,'drChecklistForm');
 await expect.poll(async()=> (await readLife(page)).checklists?.some(t=>t.title==='QA fictieve checklist')).toBe(true);
 await page.reload();
 const state=await readLife(page);
 expect(state.tasks.some(t=>t.title==='QA fictieve taak')).toBe(true);
 expect(state.appointments.some(t=>t.title==='QA fictieve afspraak')).toBe(true);
 expect(state.checklists.some(t=>t.title==='QA fictieve checklist'&&t.steps[0].text==='Teststap')).toBe(true);
});
test('transaction creation and exact amount survive reload',async({page},info)=>{
 await boot(page);await go(page,'finance','transactions');
 await page.locator('#addTransaction').click();
 await page.locator('#txDescription').fill('QA fictieve uitgave');
 await page.locator('#txAmount').fill('12.34');
 await save(page,'txForm');
 await expect.poll(async()=> (await readFinance(page)).transactions?.some(t=>t.description==='QA fictieve uitgave'&&Number(t.amount)===12.34&&t.type==='expense')).toBe(true);
 await page.screenshot({path:info.outputPath('qa-transaction.png')});
 await page.reload();
 const state=await readFinance(page);
 expect(state.transactions.filter(t=>t.description==='QA fictieve uitgave')).toHaveLength(1);
 expect(Number(state.transactions.find(t=>t.description==='QA fictieve uitgave').amount)).toBe(12.34);
});
