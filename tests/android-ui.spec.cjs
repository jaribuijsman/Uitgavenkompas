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
