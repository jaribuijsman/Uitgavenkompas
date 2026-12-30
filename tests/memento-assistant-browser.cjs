/* Focused mobile smoke: assistant export, preview, batch apply and undo. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{task}=require('./helpers/storage-fixture.cjs');
const sourceRoot=path.resolve(__dirname,'..');
const androidBundle=process.argv.includes('--android-bundle');
const root=androidBundle?path.join(sourceRoot,'www'):sourceRoot;
const outputRoot=androidBundle?'settings-qa/android-bundle':'settings-qa';
// Exercise the generated asset tree, not the web-source approximation.
if(androidBundle){
 require('node:child_process').execFileSync(process.execPath,[path.join(sourceRoot,'scripts','prepare-android-web.cjs')],{cwd:sourceRoot,stdio:'inherit'});
}
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/__seed__'){res.end('<!doctype html><title>Fixture</title>');return;}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'})[path.extname(file)]||'application/octet-stream');
 res.end(fs.readFileSync(file));
});
(async()=>{
 fs.mkdirSync(outputRoot,{recursive:true});
 let browser;
 try{
  await new Promise((done,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',done);});
  browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
  const fixture=await require('./helpers/visual-fixture.cjs').fixture();
  fixture.life.tasks=[{...task('assistant-t1','Fictieve taak'),category:'Persoonlijk',room:'Hele huis',kind:'task',repeat:'none',repeatDays:4,date:'2026-10-30',priority:false},{...task('deleted-test','Verwijderde testtaak'),deletedAt:'2026-10-28T10:00:00Z'}];
  const port=server.address().port,origin='http://127.0.0.1:'+port;
  for(const width of [393]){
   const context=await browser.newContext({viewport:{width,height:800},acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(origin+'/__seed__');
   await page.evaluate(data=>{localStorage.setItem('compass_life_preview_v1',JSON.stringify(data.life));localStorage.setItem('uitgavenkompas_v1',JSON.stringify(data.finance));},fixture);
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
   if(androidBundle){
    assert.equal(await page.evaluate(()=>window.MementoAndroidVersion),require('../package.json').version,'wrong generated Android version');
    assert.equal(await page.evaluate(()=>[...document.styleSheets].filter(s=>s.href?.includes('/assets/memento-android-experience.css')).length),1,'generated Android stylesheet must already be loaded');
   }
   await page.waitForFunction(()=>window.MementoStorageGuard?.writable);
   // Navigate through the same mobile controls used by the user.
   await page.locator('#ms-continue').click();
   // Navigation sync should be idempotent and preserve focus/node identity.
   const idle=await page.evaluate(()=>{
    let events=0;const listener=()=>events++;window.addEventListener('memento-route-change',listener);
    const nav=document.getElementById('mementoQuickNav'),button=nav.querySelector('[data-memento-menu="open"]');
    button.focus();for(let i=0;i<5;i++)window.MementoSyncNav();
    window.removeEventListener('memento-route-change',listener);
    return {events,identity:button===nav.querySelector('[data-memento-menu="open"]'),focused:document.activeElement===button};
   });assert.deepEqual(idle,{events:0,identity:true,focused:true});
   await page.locator('[data-memento-menu="open"]').click();
   if(await page.evaluate(()=>document.body.dataset.compassArea)!=='life')
    await page.locator('[data-memento-switch="life"]').click();
   if(androidBundle){
    assert.equal(await page.locator('#mementoMenuTitle').innerText(),'Meer');
    assert.equal(await page.locator('[data-memento-switch="life"]').getAttribute('aria-pressed'),'true');
    assert(await page.locator('#mementoMenuGrid h3').filter({hasText:'Persoonlijk'}).isVisible());
   }
   const menuIdle=await page.evaluate(()=>{
    const button=document.querySelector('#mementoMenuGrid [data-memento-dest="life:tasks"]');
    button.focus();const observer=new MutationObserver(()=>{});observer.observe(document.getElementById('mementoMenuLayer'),{subtree:true,childList:true,attributes:true});
    for(let i=0;i<5;i++)window.MementoSyncNav();
    const writes=observer.takeRecords().length;observer.disconnect();
    return {writes,identity:button===document.querySelector('#mementoMenuGrid [data-memento-dest="life:tasks"]'),focused:document.activeElement===button};
   });assert.deepEqual(menuIdle,{writes:0,identity:true,focused:true});
   const art=await page.evaluate(()=>{
    const icons=[...document.querySelectorAll('#mementoQuickNav svg.memento-illustrative-icon,#mementoMenuLayer svg.memento-illustrative-icon,#lifeNavigation svg.memento-illustrative-icon,#sideNav svg.memento-illustrative-icon')];
    return {count:icons.length,legacy:icons.filter(svg=>svg.querySelector('defs,linearGradient,ellipse')).length,ids:icons.flatMap(svg=>[...svg.querySelectorAll('[id]')].map(el=>el.id)),empty:icons.filter(svg=>!svg.querySelector('path,circle,rect')).length};
   });
   assert(art.count>=13,'Contour regression exercises real navigation icons');
   assert.equal(art.legacy,0,'Legacy painted SVGs must not remain active');
   assert.equal(art.empty,0,'Navigation icons must not be empty');
   assert.equal(new Set(art.ids).size,art.ids.length,'SVG IDs remain unique');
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
   const shot=async name=>{await page.screenshot({path:path.join(outputRoot,width+'-'+name+'.png'),animations:'disabled'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');};const tap=async sel=>{await page.locator(sel).click()};
   if(width===393){
    await shot('settings-home');
    // These are current shared settings-owner contracts, not claimed prototype parity.
    if(androidBundle){
     const rows=page.locator('#mementoSettingsLife .ms-home .ms-row');
     assert(await rows.count()>0,'settings rows missing');
     for(const row of await rows.all()){
      const css=await row.evaluate(el=>({minHeight:getComputedStyle(el).minHeight,height:el.getBoundingClientRect().height}));
      assert.equal(css.minHeight,'48px','obsolete native settings min-height must not win');
      assert(css.height>=44,'settings touch target too small');
     }
    }
    assert.equal(await page.locator('#mementoSettingsLife [data-ms-target=appearance],#mementoSettingsLife [data-ms-page=appearance],#mementoSettingsLife [data-ms-theme]').count(),0,'Retired theme settings must not return');
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.mementoTheme),'superdark');
    for(const id of ['backup','privacy','trash']){
     await page.locator('#mementoSettingsLife [data-ms-target="'+id+'"]').click();await shot('life-'+id);
     if(androidBundle){
      const detail=page.locator('#mementoSettingsLife [data-ms-page="'+id+'"]');
      const geometry=await detail.evaluate(el=>({gap:getComputedStyle(el.querySelector('.ms-page-body')).gap,title:getComputedStyle(el.querySelector('.ms-detail-head h2')).fontSize,headGap:getComputedStyle(el.querySelector('.ms-detail-head')).gap}));
      assert.deepEqual(geometry,{gap:'10px',title:'20px',headGap:'8px'},'shared settings owner must determine geometry');
     }
     if(id==='backup'){
      const host=page.locator('#ms-life-backup');assert.equal(await host.locator('[data-ms-backup-view]').count(),1);assert.equal(await host.locator('.mg-fold').count(),0,'legacy backup decorators must not run');for(const id of ['lifeExportBackup','lifeExportEncryptedBackup','lifeExportLegacyBackup','lifeImportFile','lifeVerifyFile','lifeRestoreFinance','lifeVerifyStatus','lifeBackupStatus'])assert.equal(await page.locator('#'+id).count(),1,'unique backup control '+id);assert.equal(await host.locator('.ms-backup-actions>.ms-disclosure').count(),3);assert((await host.locator('.ms-backup-hero').boundingBox()).height<240,'backup hero too tall');
      for(const name of ['Back-up herstellen','Back-up controleren','Lokale herstelpunten']){const summary=host.locator('summary').filter({hasText:name});await summary.click();await shot('backup-'+name.replaceAll(' ','-'));await summary.click();}
      await host.locator('summary').filter({hasText:'Lokale herstelpunten'}).click();await host.locator('[data-ms-recovery-domain=finance]').click();assert.equal(await host.locator('[data-ms-recovery-domain=finance]').getAttribute('aria-pressed'),'true');assert.equal(await host.locator('[data-life-recovery-domain=life]:visible').count(),0);await host.locator('[data-ms-recovery-domain=life]').click();assert.equal(await host.locator('[data-life-recovery-domain=finance]:visible').count(),0);await host.locator('summary').filter({hasText:'Lokale herstelpunten'}).click();
      await host.locator('summary').filter({hasText:'Back-up controleren'}).click();
      const beforeVerify=await page.evaluate(()=>({life:JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks,finance:JSON.parse(localStorage.getItem('uitgavenkompas_v1')).transactions}));
      const chooser=page.waitForEvent('filechooser');await host.locator('[data-ms-file=lifeVerifyFile]').click();await (await chooser).setFiles({name:'invalid.zip',mimeType:'application/zip',buffer:Buffer.from('not a zip')});
      await page.waitForFunction(()=>document.getElementById('lifeVerifyStatus').textContent.includes('Controle mislukt'));
      assert.match(await host.locator('#lifeVerifyStatus').innerText(),/Er is niets gewijzigd/);
      assert.deepEqual(await page.evaluate(()=>({life:JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks,finance:JSON.parse(localStorage.getItem('uitgavenkompas_v1')).transactions})),beforeVerify,'verification must not modify records');await host.locator('summary').filter({hasText:'Back-up controleren'}).click();
      await host.locator('#lifeExportEncryptedBackup').click();await page.locator('#mementoBackupPasswordTitle').waitFor();await shot('backup-password');await page.locator('dialog[open] [data-cancel]').click();
     }
     if(id==='privacy'){
      const host=page.locator('#ms-life-privacy');
      assert.equal(await host.locator('[data-ms-privacy-part]').count(),4,'direct privacy composition');
      assert.equal(await host.locator('.mg-fold').count(),0);
      for(const id of ['lifeStorageStatus','lifeRequestPersistentStorage','lifeRestorePrevious'])assert.equal(await page.locator('#'+id).count(),1,'unique storage action '+id);
      await host.getByText('Opslagdetails',{exact:true}).click();
      assert(await host.locator('#lifeStorageStatus').isVisible());
      assert(await host.locator('#lifeRequestPersistentStorage').isVisible());
      assert(!(await host.locator('#lifeRestorePrevious').isVisible()));
      await shot('privacy-storage');
      await host.getByText('Opslagdetails',{exact:true}).click();
      await host.getByText('Geavanceerde opties',{exact:true}).click();
      assert(await host.locator('[data-ms-forward=clearAllData]').isVisible());
      await host.getByText('Geavanceerde opties',{exact:true}).click();
     }
     if(id==='trash'){
      const host=page.locator('#ms-life-trash');assert.equal(await host.locator('[data-ms-trash-part]').count(),2);assert.equal(await host.locator('#lifeOpenPurgeTrash').count(),1);assert(await host.getByText('Verwijderde testtaak',{exact:true}).isVisible());
      await host.locator('.ms-segments button').filter({hasText:'Financiën'}).click();assert.equal(await host.getByText('Verwijderde testtaak',{exact:true}).count(),0);
      await host.locator('.ms-segments button').filter({hasText:'Leven'}).click();await host.getByRole('button',{name:'Verwijderde testtaak herstellen'}).click();await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('compass_life_preview_v1')).tasks.find(x=>x.id==='deleted-test').deletedAt);await shot('trash-restored');
     }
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
    const personal=page.locator('#ms-finance-personal');await personal.locator('summary').filter({hasText:'Standaardperiode'}).click();assert.equal(await personal.locator('.ms-choice-stack button').count(),2);await shot('personal-period');await personal.locator('.ms-choice-stack button[data-value=month]').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('uitgavenkompas_v1')).settings.periodModeDefault),'month');await personal.locator('summary').filter({hasText:'Verwachte salarisdag'}).click();assert(await personal.locator('input[type=range]').isVisible());await shot('personal-payday');const slider=personal.locator('#paydaySetting');const target=(await slider.inputValue())==='31'?1:31;await slider.press(target===31?'End':'Home');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('uitgavenkompas_v1')).settings.payday),target);assert.equal(await personal.locator('[data-ms-personal-payday] summary strong').innerText(),target+'e');
    await page.locator('#mementoSettingsFinance [data-ms-page=personal] [data-ms-back]').click();
    for(const id of ['finance','salary']){
     await page.locator('#mementoSettingsFinance [data-ms-target="'+id+'"]').click();await page.waitForTimeout(100);if(id==='salary')await page.waitForFunction(()=>!document.querySelector('#toastWrap .toast'),null,{timeout:7000});await shot(id);assert(await page.locator('#mementoSettingsFinance [data-ms-page="'+id+'"] h2').evaluate(el=>el.getBoundingClientRect().top>=0),'settings heading must be visible');
     if(id==='finance'){
      const host=page.locator('#ms-finance-finance');assert.equal(await host.locator('[data-ms-category-view]').count(),1);assert.equal(await page.locator('#categoryToolbar').count(),1);assert(!(await host.locator('#addCategoryForm').isVisible()));await host.locator('#categorySearch').fill('zzznietbestaandzzz');assert(await host.getByText('Geen categorieën gevonden',{exact:true}).isVisible());await host.locator('#categorySearch').fill('');await host.locator('.ms-category summary').first().click();await shot('category-expanded');await host.locator('.ms-category[open] [data-cat-name]').click();await shot('category-editor');await host.locator('.ms-cat-edit [data-cancel]').click();
      await host.locator('[data-category-kind=income]').click();await shot('categories-income');await host.locator('#categoryNew').click();assert(await host.locator('#addCategoryForm').isVisible());await shot('category-new');await host.locator('#categoryNew').click();assert(!(await host.locator('#addCategoryForm').isVisible()));
     }
     if(id==='salary'){
      const host=page.locator('#mementoPeriodManager');assert.equal(await host.locator('[data-mp-mode]').count(),2);assert.equal(await host.locator('[data-mp-scope]').count(),3);assert.equal(await host.locator('select:visible').count(),0,'no permanent period dropdown');assert((await host.locator('.mp-hero').boundingBox()).height<220,'period hero too tall');
      await host.locator('[data-mp=prev]').click();await shot('salary-previous');await host.locator('.mp-details summary').click();await shot('salary-details');await host.locator('.mp-details summary').click();await host.locator('[data-mp=salary]').click();
      // Capture after the inline panel's scheduled scroll and paint, not the transient frame.
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const confirmGeometry=await page.evaluate(()=>{const h=document.querySelector('#compassAreaBar').getBoundingClientRect(),n=document.querySelector('#mementoQuickNav').getBoundingClientRect(),p=document.querySelector('[data-mp-panel=salary]').getBoundingClientRect();return {headerTop:h.top,headerBottom:h.bottom,navTop:n.top,navBottom:n.bottom,panelTop:p.top,panelBottom:p.bottom,viewport:innerHeight,scrollY:scrollY};});
      console.log('salary confirmation geometry',JSON.stringify(confirmGeometry));
      await shot('salary-confirm');
      assert(Math.abs(confirmGeometry.headerTop)<=1&&Math.abs(confirmGeometry.navBottom-confirmGeometry.viewport)<=1,'salary confirmation must retain the viewport shell: '+JSON.stringify(confirmGeometry));
      assert(confirmGeometry.panelTop<confirmGeometry.navTop&&confirmGeometry.panelBottom>confirmGeometry.headerBottom,'salary confirmation panel must intersect the usable viewport');await page.locator('[data-mp-panel=salary] [data-mp-close]').click();
     }
     await page.locator('#mementoSettingsFinance [data-ms-page="'+id+'"] [data-ms-back]').click();
    }
   }
   assert.equal(errors.length,0,'browser errors: '+errors.join('; '));
   // Exercise the actual Android-only UI modules with explicitly simulated bridge responses.
   await page.evaluate(()=>{let timeout='off',privacy={screenshots:true,hideRecents:true,recentsSupported:true};window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{MementoPrivacy:{get:async()=>({...privacy}),set:async patch=>{Object.assign(privacy,patch);return {...privacy}}},MementoExperience:{haptic:async()=>{},connectivity:async()=>({validated:true}),peekShare:async()=>null}}};window.MementoAndroidPin={configured:()=>true,locked:()=>false,get:()=>timeout,set:v=>{timeout=v;return true},change:async(old,next)=>{if(old!=='123456')throw Error('Onjuiste pincode');},lock:()=>{}}});
   // In generated www, native CSS is already present. Native scripts returned
   // early without a bridge; deliberately exercise their simulated path now.
   if(!androidBundle)await page.addStyleTag({url:origin+'/assets/memento-android-experience.css'});await page.addScriptTag({url:origin+'/assets/memento-android-experience.js'});await page.addScriptTag({url:origin+'/assets/memento-android-security.js'});
   // Finance preferences are inline on the Settings home. The dedicated personal
   // subpage is reached via the real Life Settings shortcut, not a retired tile.
   await page.locator('#mementoQuickNav [data-memento-menu="open"]').click();
   await page.locator('[data-memento-switch="life"]').click();
   await page.locator('#mementoMenuSettings[data-memento-dest="life:backup"]').click();
   await page.locator('#mementoSettingsLife [data-ms-target=personal]').click();
   await page.locator('#ms-finance-personal [data-native-haptic-pref] input').waitFor();await shot('android-personal-simulated');await page.locator('#ms-finance-personal [data-native-haptic-pref] input').uncheck();assert.equal(await page.evaluate(()=>localStorage.getItem('memento_android_haptics_v1')),'off');await page.locator('#ms-finance-personal [data-ms-back]').click();
   await page.locator('#mementoSettingsFinance [data-ms-target=privacy]').click();await page.locator('#ms-life-privacy [data-android-security]').waitFor();assert.equal(await page.locator('#ms-life-privacy [data-android-security]').count(),1);assert(!(await page.locator('#ms-life-privacy .ms-security-fallback').isVisible()));await page.evaluate(()=>window.dispatchEvent(new Event('memento-pin-status')));await shot('android-privacy-simulated');const switchBounds=await page.locator('#ms-life-privacy .ms-screen-privacy label.ms-switch-row').evaluateAll(rows=>rows.map(r=>Math.abs(r.getBoundingClientRect().right-r.querySelector('input').getBoundingClientRect().right)));assert(switchBounds.every(x=>x<6),'privacy switches right aligned');await page.locator('#ms-life-privacy [data-android-security] summary').click();await shot('android-timeout-simulated');await page.locator('#ms-life-privacy [data-value="5"]').click();assert.match(await page.locator('#ms-life-privacy [data-pin-timeout]').innerText(),/5 minuten/);
   await page.locator('#ms-life-privacy [data-pin-edit]').click();await page.locator('.ms-pin-dialog[open]').waitFor();await shot('android-pin-simulated');assert((await page.locator('.ms-pin-input').boundingBox()).height<=1,'no duplicate PIN field');for(const digit of '123456')await page.locator('.ms-pin-pad [data-pin-digit="'+digit+'"]').click();assert.match(await page.locator('[data-pin-title]').innerText(),/Nieuwe pincode/);for(const digit of '654321')await page.locator('.ms-pin-pad [data-pin-digit="'+digit+'"]').click();assert.match(await page.locator('[data-pin-title]').innerText(),/Bevestig pincode/);await shot('android-pin-repeat-simulated');await page.locator('.ms-pin-dialog [data-cancel]').click();
   await page.locator('#ms-life-privacy [data-screens]').uncheck();assert(await page.locator('#ms-life-privacy [data-recents]').isDisabled());await shot('android-screen-privacy-simulated');await page.locator('#ms-life-privacy [data-screens]').check();
   // A real Life shell replacement must mount both native settings modules
   // exactly once and keep the values provided by the native bridges.
   await page.evaluate(()=>{
    window.__settingsMounts=[];
    window.addEventListener('memento-settings-mounted',e=>window.__settingsMounts.push(e.detail.area));
    window.__oldSettingsShell=document.getElementById('mementoSettingsLife');
   });
   await page.locator('#mementoQuickNav [data-memento-dest="life:today"]').click();
   await page.waitForFunction(()=>document.querySelector('#lifeApp')?.dataset.lifeView==='today'&&!document.getElementById('mementoSettingsLife'));
   assert.deepEqual(await page.evaluate(()=>window.__settingsMounts),[]);
   await page.locator('#mementoQuickNav [data-memento-menu="open"]').click();
   await page.locator('#mementoMenuSettings[data-memento-dest="life:backup"]').click();
   await page.locator('#ms-life-privacy [data-android-security]').waitFor({state:'attached'});
   await page.locator('#ms-life-personal [data-native-haptic-pref]').waitFor({state:'attached'});
   assert.deepEqual(await page.evaluate(()=>window.__settingsMounts),['life']);
   assert(await page.evaluate(()=>!window.__oldSettingsShell.isConnected&&window.__oldSettingsShell!==document.getElementById('mementoSettingsLife')));
   assert.equal(await page.locator('#ms-life-privacy [data-android-security]').count(),1);
   assert.equal(await page.locator('#ms-life-personal [data-native-haptic-pref]').count(),1);
   assert.match(await page.locator('#ms-life-privacy [data-pin-timeout]').textContent(),/5 minuten/);
   assert.equal(await page.locator('#ms-life-personal [data-native-haptic-pref] input').isChecked(),false);
   await page.evaluate(()=>{window.MementoSettings.mountLife();window.MementoSettings.mountFinance()});
   assert.deepEqual(await page.evaluate(()=>window.__settingsMounts),['life'],'idempotent mount must not announce an existing shell');
   assert.equal(errors.length,0,'native presentation simulation: '+errors.join('; '));await context.close();
   console.log('PASS '+(androidBundle?'generated Android bundle':'web source')+' settings, assistant and simulated Android presentation at '+width+'px');
  }
  await require('./helpers/finance-periods-browser-checks.cjs')(browser,origin,393,outputRoot);
 }finally{await browser?.close();await new Promise(done=>server.close(done));}
})().catch(e=>{console.error(e);process.exitCode=1;});
