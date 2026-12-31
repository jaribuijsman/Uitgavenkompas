// Runs only against a fresh debug APK on a disposable Android emulator.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict');
const pkg='nl.memento.personal',out='native-qa';fs.mkdirSync(out,{recursive:true});
const {finishWelcome,startupProbe,selectEmulator,focusComponent,appFocused,pngSize,captureForeground,createLauncherAnrRecovery,nativeSuitePlan}=require('../tests/helpers/android-native-evidence.cjs');
const suite=nativeSuitePlan(process.env.MEMENTO_NATIVE_SUITE||'all');
let serial;
const rawAdb=(...args)=>execFileSync('adb',args,{encoding:'utf8',timeout:30000}).trim();
function selectDisposableDevice(){
 if(process.env.GITHUB_ACTIONS!=='true'&&!process.argv.includes('--disposable-emulator'))throw Error('Native QA resets the debug app: pass --disposable-emulator only for a throwaway local emulator');
 const target=selectEmulator(rawAdb('devices','-l'));
 const avd=rawAdb('-s',target,'emu','avd','name');
 if(!/(?:^|\r?\n)OK\s*$/.test(avd)||!avd.split(/\r?\n/)[0].trim()||avd==='OK')throw Error('Could not verify local Android emulator console');
 serial=target;
}
const adb=(...args)=>{if(!serial)throw Error('No verified disposable emulator');return rawAdb('-s',serial,...args);};
const readWindow=()=>adb('shell','dumpsys','window','displays');
const readFocus=()=>focusComponent(readWindow());
const recoverLauncherAnr=createLauncherAnrRecovery({
 readWindow,
 record:target=>{
  // A diagnostic is not verified screenshot evidence. Never suppress ANRs globally.
  const entry={target,reason:'Focused stock launcher ANR',at:new Date().toISOString()};
  fs.writeFileSync(out+'/launcher-anr-recovery.json',JSON.stringify(entry,null,2));
  console.warn('Native QA infrastructure recovery: stopping '+target+' on verified disposable emulator');
 },
 stopLauncher:target=>adb('shell','am','force-stop','--user','0',target)
});
const readPng=()=>{if(!serial)throw Error('No verified disposable emulator');return execFileSync('adb',['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:16000000});};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=30000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const x=await fn();if(x)return x}catch(e){last=e}await delay(400)}throw Error(label+(last?': '+last.message:''))}
let ws,connectedPid,connectedTarget,id=0;
async function connect(expectedPid){
 const pid=await until(()=>adb('shell','pidof',pkg),'App process missing');
 if(expectedPid&&pid!==expectedPid)throw Error('App process changed during WebView startup');
 connectedPid=pid;
 adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid.split(' ')[0]);
 const target=await until(async()=>{const r=await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(2000)});const pages=(await r.json()).filter(t=>t.type==='page'&&t.id&&t.webSocketDebuggerUrl);return pages.length===1?pages[0]:null},'Debug WebView unavailable');
 connectedTarget=target.id;ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WebSocket timeout')),10000);ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('WebSocket error'))},{once:true})});
}
async function evaluate(expression){const n=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{ws.removeEventListener('message',on);reject(Error('CDP timeout: '+expression.slice(0,100)))},15000);function on(event){const x=JSON.parse(event.data);if(x.id!==n)return;clearTimeout(timer);ws.removeEventListener('message',on);if(x.error||x.result?.exceptionDetails)reject(Error(JSON.stringify(x.error||x.result.exceptionDetails)));else resolve(x.result.result.value)}ws.addEventListener('message',on);ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}))})}
const launch=()=>adb('shell','am','start','-W','-n',pkg+'/.MainActivity');
async function reconnectForeground(){
 if(!connectedPid||!appFocused(readFocus()))throw Error('Cannot reconnect outside the foreground app');
 console.warn('Stalled startup/welcome transport. Reconnecting to the foreground WebView.');
 ws.close();
 await connect(connectedPid);
}
const ready=()=>until(startupProbe(()=>evaluate("window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform()==='android' && !!window.MementoNavigation && !!window.MementoAndroidPin && !!window.MementoTheme"),reconnectForeground),'Native runtime not ready',45000);
const readStartupVersion=()=>startupProbe(()=>evaluate('window.MementoAndroidVersion'),reconnectForeground)();
const evidence=[];
const evidenceState=()=>evaluate("({visible:!document.hidden,focused:document.hasFocus(),pinLocked:document.body.classList.contains('pin-locked'),width:innerWidth,height:innerHeight,dpr:devicePixelRatio,area:document.body.dataset.compassArea||'',lifeView:document.querySelector('#lifeApp')?.dataset.lifeView||'',version:window.MementoAndroidVersion||''})");
function writeEvidence(){fs.writeFileSync(out+'/native-evidence.json',JSON.stringify(evidence,null,2));}
async function screenshot(name){
 const file=out+'/'+name+'.png';fs.rmSync(file,{force:true});
 const result=await until(async()=>{
  const shot=await captureForeground({readFocus,readState:evidenceState,readPng,settle:()=>delay(350),pinLocked:name==='native-pin-locked'?true:undefined});
  if(shot)return shot;
  // Continue the same assertion, never accept a screenshot obscured by a dialog.
  await recoverLauncherAnr();
  return null;
 },'Native screenshot foreground/state not verified: '+name,30000);
 fs.writeFileSync(file,result.bytes);
 evidence.push({name,focus:result.focus,state:result.state,pixels:result.size,at:new Date().toISOString()});writeEvidence();
}
function diagnosticScreenshot(name){
 if(!serial)return;
 try{const beforeDump=readWindow(),before=focusComponent(beforeDump),bytes=readPng(),pixels=pngSize(bytes),afterDump=readWindow(),after=focusComponent(afterDump);fs.writeFileSync(out+'/'+name+'-window.txt',beforeDump+'\n--- after capture ---\n'+afterDump);fs.writeFileSync(out+'/'+name+'.png',bytes);fs.writeFileSync(out+'/'+name+'.json',JSON.stringify({name,focusBefore:before,focusAfter:after,pixels,at:new Date().toISOString(),verified:false},null,2));}
 catch(error){console.warn('Native failure capture unavailable: '+error.message);}
}
const welcomeState="(()=>{if(!window.MementoStart||document.hidden||!document.hasFocus())return null;const b=document.body;if(!b.classList.contains('memento-start-open'))return b.classList.contains('pin-locked')?null:'closed';if(window.MementoStart.isLocked())return null;const e=document.querySelector('#ms-continue'),r=e?.getBoundingClientRect();return e&&!e.disabled&&r?.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))?'open':null})()";
async function dismiss(){
 const observe=async()=>{
  const end=Date.now()+30000;
  while(Date.now()<end){
   if(appFocused(readFocus())){
    const state=await evaluate(welcomeState);
    if(state)return state;
   }
   await recoverLauncherAnr();await delay(400);
  }
  throw Error('Welcome foreground/unlocked state not verified');
 };
 const click=async()=>{
  if(!appFocused(readFocus()))throw Error('Welcome Activity not focused');
  await evaluate("(()=>{if(("+welcomeState+")!=='open')return false;document.querySelector('#ms-continue').click();return true})()");
 };
 await finishWelcome({observe,click,reconnect:reconnectForeground,targetId:()=>connectedTarget});
}
async function runMindfulness(){
 // User decision: real timer start/stop and background completion are manual-only.
 // Keep the native journal/reflection journey, using an explicitly synthetic completed session.
 if(!appFocused(readFocus())){launch();await ready();await dismiss();}
 await until(()=>appFocused(readFocus()),'Android Activity window not focused',30000);
 await until(()=>evaluate("window.MementoStorageGuard?.writable===true && !!window.MementoKnowledgeBridge && !!window.MementoQuality && !!window.MementoRitualCore && document.hasFocus() && !document.hidden"),'Mindfulness fixture storage/foreground not ready');
 const idle=await evaluate("window.Capacitor.Plugins.MementoIntegration.getMindfulnessState()");
 assert.equal(Boolean(idle.active),false,'Fresh emulator must not have an active timer');
 assert.equal((idle.pending||[]).length,0,'Fresh emulator must not have an unprocessed native session');
 await evaluate("window.MementoNavigation.setArea('life');window.MementoNavigation.setView('quality')");
 await evaluate("window.MementoMindfulness.open()");
 await until(()=>evaluate("!!document.querySelector('#mementoMindfulness[open] [data-mind-start]') && document.hasFocus() && !document.hidden"),'Mindfulness view not available or activity not focused');
 await screenshot('native-mindfulness');
 await evaluate("document.querySelector('#mementoMindfulness[open] [data-mind-close]').click()");
 await until(()=>evaluate("!document.querySelector('#mementoMindfulness[open]')"),'Mindfulness view did not close');
 assert.equal(await evaluate("(()=>{ const bridge=window.MementoKnowledgeBridge,quality=window.MementoQuality,ritual=window.MementoRitualCore; if(!window.MementoStorageGuard?.writable||!bridge||!quality||!ritual)throw Error('Fixture storage not ready'); if(bridge.read().quality?.mindfulness?.sessions?.length)throw Error('Expected fresh mindfulness fixture storage'); const now=Date.now(),row={id:'qa-native-completed-session',startedAt:now-60000,finishedAt:now,durationSeconds:60,technique:'focus',audio:'silent'}; row.dailyCheckin=ritual.plan([],row); return bridge.write(life=>{life.quality??=quality.newData();life.quality.mindfulness??={version:1,sessions:[]};life.quality.mindfulness.sessions.push(row);quality.validate(life.quality);}); })()"),true,'Synthetic completed session fixture could not be saved');
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions[0].id"),'qa-native-completed-session');
 await evaluate("window.MementoMindfulness.open()");
 await until(()=>evaluate("!!document.querySelector('.mq-ritual[open] [data-ritual=guided]')"),'Post-meditation daily check-in did not open');
 await evaluate("document.querySelector('[data-ritual=guided]').click()");
 await screenshot('native-daily-checkin');
 await evaluate("document.querySelector('[data-ritual=value][data-value=\"4\"]').click();document.querySelector('[data-ritual=overview]').click()");
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).notes.some(n=>n.journal?.ritual?.metrics.energy)"),false,'Concept must not update the journal yet');
 assert.equal(await evaluate("Object.values(JSON.parse(localStorage.getItem('compass_life_preview_v1')).knowledge.ritualDrafts)[0].metrics.energy.value"),4);
 await evaluate("document.querySelector('[data-ritual=commit]').click()");
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).notes.find(n=>n.journal?.ritual?.metrics.energy)?.journal.ritual.metrics.energy.value"),4);
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions[0].dailyCheckin.step"),8);
 await until(()=>evaluate("!!document.querySelector('[data-mind-answer]')"),'Post-meditation reflection did not open');
 await evaluate("document.querySelector('[data-mind-answer]').value='QA reflection';document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("!!document.querySelector('[data-mind-note]')"),'Journal note missing');
 await evaluate("document.querySelector('[data-mind-note]').value='QA moment';document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions[0].reflection?.step===4"),'Reflection was not stored');
 await evaluate("document.querySelector('[data-mind-report]').click()");
 await until(()=>evaluate("document.querySelector('[data-mind-report-text]')?.value.includes('QA moment')"),'Weekly report omitted journal note');
 await screenshot('native-week-reflection');
 await evaluate("document.querySelector('#mementoMindfulness[open]')?.close()");
 console.log('Native mindfulness QA: idle view, synthetic completed-session fixture, guarded journal and reflection; real timer lifecycle not tested');
}
async function main(){
 selectDisposableDevice();writeEvidence();
 adb('install','-r','android/app/build/outputs/apk/debug/app-debug.apk');adb('shell','pm','clear',pkg);
 launch();await recoverLauncherAnr();await connect();await ready();await dismiss();
 assert.equal(await readStartupVersion(),require('../package.json').version);
 assert.equal(await evaluate("typeof window.Capacitor.Plugins.MementoUpdates.openRelease"),'function');
 const health=await evaluate("window.Capacitor.Plugins.MementoHealth.getState()");
 const sleep=await evaluate("window.Capacitor.Plugins.MementoSleep.getState()");assert.equal(sleep.enabled,false);assert.equal(typeof sleep.available,'boolean');assert.deepEqual(await evaluate("window.Capacitor.Plugins.MementoSleep.read().then(x=>x.rows)"),[]);
 assert.equal(typeof health.available,'boolean');
 assert.equal(health.enabled,false,'Health Connect must start opted out');
 assert.deepEqual(Object.keys(health.permissions).sort(),
  ['READ_EXERCISE','READ_RESTING_HEART_RATE','READ_SLEEP','READ_STEPS','READ_WEIGHT','background']);
 assert.ok(Object.values(health.permissions).every(permission=>permission===false));
 assert.deepEqual(await evaluate("window.Capacitor.Plugins.MementoHealth.read().then(state=>state.rows)"),[]);
 await evaluate("window.MementoTheme.set('superdark')");
 if(!suite.platform){await runMindfulness();return;}
 const controlReady=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled||e.closest('[hidden],[inert]')||document.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));})()`);
 try{
  await until(()=>evaluate("document.documentElement.dataset.mementoPlusReady==='true'&&!!window.MementoStart&&window.MementoStorageGuard?.writable===true"),'Memento Plus or writable storage not ready');
  await dismiss();
  assert.equal(await evaluate("window.MementoNavigation.setArea('life')&&window.MementoNavigation.setView('tasks')"),true,'Task navigation refused');
  await until(()=>controlReady('#mementoPlusButton'),'Memento Plus button not reachable');
  await evaluate("document.querySelector('#mementoPlusButton').click()");
  await until(async()=>await evaluate("document.querySelector('#mementoPlusButton')?.getAttribute('aria-expanded')==='true'")&&await controlReady('[data-memento-create=task]'),'Memento Plus task choice not reachable');
  await evaluate("document.querySelector('[data-memento-create=task]').click()");
  await until(()=>evaluate("Boolean(document.querySelector('#lifeDialog.open[data-life-dialog-variant=editor] #lifeTaskForm #lifeTaskTitle'))"),'Memento Plus did not open the task editor');
 }catch(error){
  diagnosticScreenshot('native-plus-task-failure');
  const state=await evaluate("({writable:window.MementoStorageGuard?.writable,storageMessage:window.MementoStorageGuard?.message,body:document.body.className,focused:document.hasFocus(),hidden:document.hidden,width:innerWidth,plusHidden:document.querySelector('#mementoPlus')?.hidden,expanded:document.querySelector('#mementoPlusButton')?.getAttribute('aria-expanded'),notice:document.querySelector('.mp-status')?.textContent})").catch(e=>({diagnosticError:e.message}));
  console.error('Native Plus task diagnostic',state);throw error;
 }
 await evaluate("document.querySelector('#lifeTaskTitle').value='QA native persistence';document.querySelector('button[form=lifeTaskForm][type=submit]').click()");
 await until(()=>evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').tasks?.some(t=>t.title==='QA native persistence')"),'Task not saved');
 await screenshot('native-task');
 const beforeWidgetDrafts=await evaluate("localStorage.getItem('compass_life_preview_v1')");
 for(const [route,form,field] of [['newtask','lifeTaskForm','lifeTaskTitle'],['newappointment','mementoAppointmentForm','mementoEventTitle']]){
  adb('shell','am','start','-W','-f','0x24000000','-n',pkg+'/.MainActivity','-a',pkg+'.OPEN_INTEGRATION','-d','memento://widget/1/'+route,'--es','mementoRoute',route);
  await until(()=>evaluate("Boolean(document.querySelector('#lifeDialog.open[data-life-dialog-variant=editor] #"+form+"'))"),'Widget did not open the '+route+' editor');
  await evaluate("document.getElementById('"+field+"').value='Fictief widgetconcept'");
  await screenshot('native-'+route+'-editor');
  await evaluate("document.querySelector('#lifeDialog .life-dialog-footer [data-life-close]').click()");
  assert.equal(await evaluate("localStorage.getItem('compass_life_preview_v1')"),beforeWidgetDrafts,'Cancelling a widget draft preserves stored Life records');
 }
 await until(()=>evaluate("window.MementoAndroidIntegration?.state().lastPublished>0"),'Native integration projection not published',45000);
 const integration=await evaluate("(async()=>{const p=window.Capacitor.Plugins.MementoIntegration;const s=await p.getNotificationState();return {history:Array.isArray(s.history),planned:Array.isArray(s.planned),permission:typeof s.permission}})()");
 assert.deepEqual(integration,{history:true,planned:true,permission:'boolean'});
 const action=await evaluate("(()=>{const b=window.MementoNativeLifeBridge,t=b.snapshotInput().life.tasks.find(t=>t.title==='QA native persistence'),m=b.meta();return {id:crypto.randomUUID(),generation:m.generation,kind:'taskDone',target:t.id,occurrence:window.MementoAndroidIntegrationCore.taskOccurrence(t),createdAt:Date.now()}})()");
 const command="window.MementoNativeLifeBridge.apply("+JSON.stringify(action)+")";
 assert.equal((await evaluate(command)).status,'applied');
 assert.equal((await evaluate(command)).status,'applied');
 const saved=await evaluate("(()=>{const b=window.MementoNativeLifeBridge,t=b.snapshotInput().life.tasks.find(t=>t.title==='QA native persistence');return {done:t.done,history:t.history.length,receipt:b.meta().receipts.some(r=>r.id==="+JSON.stringify(action.id)+")}})()");
 assert.deepEqual(saved,{done:true,history:1,receipt:true});
 adb('shell','pm','grant',pkg,'android.permission.POST_NOTIFICATIONS');
 assert.equal(await evaluate("window.Capacitor.Plugins.MementoIntegration.getNotificationState().then(x=>x.permission)"),true);
 await evaluate("window.Capacitor.Plugins.MementoIntegration.sendTestNotification({category:'tasks'})");
 await until(()=>/test:[0-9a-f-]+/.test(adb('shell','dumpsys','notification','--noredact')),'Native test notification not found',15000);
 await evaluate("window.MementoNotificationCenter.open()");
 await until(()=>evaluate("!!document.querySelector('#mementoNotificationCenter[open] [data-nc-tab=planned]')"),'Notification center missing');
 await evaluate("document.querySelector('#mementoNotificationCenter [data-nc-tab=settings]').click()");
 await until(()=>evaluate("!!document.querySelector('#mementoNotificationCenter [data-nc-settings]')"),'Notification preferences missing');
 await screenshot('native-notification-settings');
 assert.equal(await evaluate("Array.from(document.querySelector('[name=tasks_sound]').options).some(x=>x.value==='cashmere')&&Array.from(document.querySelector('[name=tasks_sound]').options).some(x=>x.value==='prism')"),true);
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'cashmere'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'prism'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'forest'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'silent'})");
 await evaluate("document.querySelector('#mementoNotificationCenter').close()");
 if(suite.mindfulness)await runMindfulness();
 else{launch();await ready();await dismiss();await until(()=>appFocused(readFocus()),'Android Activity window not focused',30000);}
 const providerDump=adb('shell','dumpsys','appwidget')+' '+adb('shell','dumpsys','package',pkg);
 for(const type of ['Day','Agenda','Quick','Quality','Finance','Routines'])assert.ok(providerDump.includes('MementoWidgetProvider$'+type),'Widget provider missing: '+type);
 console.log('Native integration QA: snapshot, atomic action receipt and retry, notification permission and delivery, settings, six widget providers');
 const privacy=await evaluate("window.Capacitor.Plugins.MementoPrivacy.get()");assert.equal(privacy.recentsSupported,true);
 const changed=await evaluate("window.Capacitor.Plugins.MementoPrivacy.set({screenshots:false,hideRecents:true})");assert.equal(changed.screenshots,false);
 await evaluate("window.Capacitor.Plugins.MementoPrivacy.set({screenshots:true,hideRecents:false})");
 await evaluate("window.MementoAndroidPin.change('','123456')");assert.equal(await evaluate("window.MementoAndroidPin.configured()"),true);
 assert.equal(await evaluate("window.MementoAndroidPin.change('000000','654321').then(()=>false,()=>true)"),true);
 assert.equal(await evaluate("window.MementoAndroidPin.set('0')"),true);
 adb('shell','input','keyevent','KEYCODE_HOME');await delay(1200);launch();
 await until(()=>evaluate("document.body.classList.contains('pin-locked')"),'Background lock did not activate');
 await screenshot('native-pin-locked');
 await evaluate("document.querySelector('#pinInput').value='000000';document.querySelector('#pinForm').requestSubmit()");
 await until(()=>evaluate("!!document.querySelector('#pinError').textContent.trim()"),'Incorrect PIN not rejected');
 await evaluate("document.querySelector('#pinInput').value='123456';document.querySelector('#pinForm').requestSubmit()");
 await until(()=>evaluate("!document.body.classList.contains('pin-locked')"),'Correct PIN did not unlock');
 // Verify the live setting before allowing WebView to persist its asynchronous storage writes.
 assert.equal(await evaluate("window.MementoAndroidPin.set('off')"),true);
 assert.equal(await evaluate("window.MementoAndroidPin.get()"),'off','Setting did not change in the running app');
 console.log('Native QA: PIN and immediate background locking passed; testing normal background and process restart');
 // WebView suspends debugger requests while backgrounded. Allow a normal
 // storage flush in foreground, then verify after resuming, not while suspended.
 await delay(6000);
 adb('shell','input','keyevent','KEYCODE_HOME');
 await delay(7000);
 launch();await ready();await dismiss();
 assert.equal(await evaluate("window.MementoAndroidPin.get()"),'off','Setting reverted after resuming');
 assert.equal(await evaluate("document.body.classList.contains('pin-locked')"),false,'Disabled automatic lock must not lock on resume');
 ws.close();adb('shell','am','force-stop',pkg);launch();await connect();await ready();await dismiss();
 assert.equal(await evaluate("window.MementoTheme.get()"),'superdark');
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').tasks?.some(t=>t.title==='QA native persistence')"),true);
 assert.equal(await evaluate("window.MementoAndroidPin.configured()"),true);
 assert.equal(await evaluate("window.MementoAndroidPin.get()"),'off');
 const persisted=await evaluate("window.Capacitor.Plugins.MementoPrivacy.get()");assert.equal(persisted.screenshots,true);assert.equal(persisted.hideRecents,false);
 await screenshot('native-restarted');
 // Real system picker, cancellation, and verified output (not a mocked bridge).
 assert.equal(await evaluate("window.Capacitor.isPluginAvailable('MementoDriveBackup')"),true);
 const driveState=await evaluate("window.Capacitor.Plugins.MementoDriveBackup.getState()");assert.equal(driveState.enabled,false);assert.equal(driveState.pending,false);assert.equal(driveState.lastSuccess,0);
 assert.equal(await evaluate("window.Capacitor.Plugins.MementoDriveBackup.beginStage({generation:'fixture',size:100}).then(()=>false,()=>true)"),true);
 assert.equal(await evaluate("window.Capacitor.isPluginAvailable('MementoGoogle')"),true);
 const googleState=await evaluate("window.Capacitor.Plugins.MementoGoogle.calendarState()");assert.equal(googleState.configured,false);assert.equal(typeof googleState.available,'boolean');
 const silentGoogle=await evaluate("window.Capacitor.Plugins.MementoGoogle.connectCalendar({interactive:false})");assert.deepEqual(silentGoogle,{connected:false,reason:'not_configured'});
 assert.equal(await evaluate("window.Capacitor.Plugins.MementoGoogle.calendarPage({start:'2026-12-28T00:00:00Z',end:'2026-12-29T00:00:00Z'}).then(()=>false,e=>e.code==='AUTH_REQUIRED')"),true);
 assert.equal(await evaluate("window.Capacitor.isPluginAvailable('MementoBackupExport')"),true);
 async function startBackupPicker(){
  await evaluate("(()=>{window.__qaBackupResult=null;window.__qaBackupError=null;(async()=>{const b=window.MementoCompleteBackup;const blob=await b.seal(b.zip([{name:'data/qa.txt',bytes:new TextEncoder().encode('test fixture')}]),'fictief-native-backup-2026');window.__qaBackupSize=blob.size;window.__qaBackupResult=await b.save(blob,'memento-volledig-2026-12-28.memento')})().catch(e=>{window.__qaBackupError=e.message});return true})()");
  await until(()=>/documentsui/i.test(readFocus()||''),'Android document picker did not open',30000);
 }
 await startBackupPicker();
 adb('shell','input','keyevent','KEYCODE_BACK');
 await until(()=>appFocused(readFocus()),'App did not resume after picker cancellation');
 await until(()=>evaluate("window.__qaBackupResult||window.__qaBackupError"),'Cancelled backup did not settle');
 assert.deepEqual(await evaluate("window.__qaBackupResult"),{state:'cancelled'});
 await startBackupPicker();
 const saveTarget=await until(()=>{
  adb('shell','uiautomator','dump','/sdcard/memento-qa-picker.xml');
  const xml=adb('shell','cat','/sdcard/memento-qa-picker.xml');
  for(const node of xml.matchAll(/<node\b[^>]*>/g)){
   const t=node[0];if(!/(?:text="SAVE"|text="Save"|resource-id="[^"]+:id\/action_menu_save")/.test(t)||!t.includes('enabled="true"'))continue;
   const b=t.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(b)return [Math.round((+b[1]+ +b[3])/2),Math.round((+b[2]+ +b[4])/2)];
  }
  return null;
 },'DocumentsUI save action not found',30000);
 adb('shell','input','tap',String(saveTarget[0]),String(saveTarget[1]));
 await until(()=>appFocused(readFocus()),'App did not resume after saving backup');
 await until(()=>evaluate("window.__qaBackupResult||window.__qaBackupError"),'Verified backup did not settle',60000);
 const backupEvidence=await evaluate("({result:window.__qaBackupResult,error:window.__qaBackupError,size:window.__qaBackupSize})");
 assert.equal(backupEvidence.error,null);
 assert.deepEqual(backupEvidence.result,{state:'verified',size:backupEvidence.size,local:true});
 console.log('Native SAF backup QA passed: picker cancellation and SHA-256 readback of encrypted file');
 await until(()=>evaluate("!!window.MementoNativeExperience"),'Native experience bridge not ready');
 const metrics=await evaluate("window.MementoNativeExperience.metrics()");assert.ok(metrics.processPssKb>0);assert.ok(metrics.activityUptimeMs>0);
 fs.writeFileSync(out+'/native-performance.json',JSON.stringify(metrics,null,2));console.log('Native process metrics '+JSON.stringify(metrics));
 const connectivity=await evaluate("window.Capacitor.Plugins.MementoExperience.connectivity()");assert.equal(typeof connectivity.validated,'boolean');
 const haptic=await evaluate("window.Capacitor.Plugins.MementoExperience.haptic()");assert.equal(typeof haptic.performed,'boolean');
 await evaluate("window.MementoNavigation.setArea('life');window.MementoNavigation.setView('today');window.MementoNavigation.setView('tasks')");
 await evaluate("document.querySelector('#mementoQuickNav [data-memento-menu=open]').click()");
 adb('shell','input','keyevent','KEYCODE_BACK');
 await until(()=>evaluate("document.querySelector('#mementoMenuLayer').hidden"),'Android back did not close menu');
 adb('shell','input','keyevent','KEYCODE_BACK');
 await until(()=>evaluate("document.querySelector('#lifeApp').dataset.lifeView==='today'"),'Android back did not restore previous screen');
 // Explicit SEND intent; receiving content alone must not write a personal record.
 adb('shell','am','start','-W','-a','android.intent.action.SEND','-t','text/plain','--es','android.intent.extra.TEXT','https://example.com/qa-native-share','-n',pkg+'/.MainActivity');
 await until(()=>evaluate("!!document.querySelector('#mementoNativeShare[open]')"),'Share confirmation not shown');
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').wishes?.some(w=>w.url==='https://example.com/qa-native-share')"),false);
 await evaluate("document.querySelector('#mementoNativeShare [name=title]').value='QA native share';document.querySelector('#mementoNativeShare form').requestSubmit()");
 await until(()=>evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').wishes?.some(w=>w.title==='QA native share'&&w.url==='https://example.com/qa-native-share')"),'Confirmed share not saved');
 await until(()=>evaluate("!document.querySelector('#mementoNativeShare[open]')"),'Share confirmation remained open');
 assert.equal(await evaluate("window.Capacitor.Plugins.MementoExperience.peekShare().then(x=>!!x.id)"),false);
 await screenshot('native-share-saved');
 console.log('Native experience QA passed: back navigation, connectivity and haptic bridges, confirmed share, metrics');
 console.log('Native QA passed: APK launch, bridge/version, task persistence, theme, privacy settings, PIN rejection/unlock, background lock and process restart');
}
main().catch(e=>{console.error(e);process.exitCode=1;diagnosticScreenshot('native-failure');}).finally(()=>{
 try{ws?.close()}catch{}
 if(!serial)return;
 try{fs.writeFileSync(out+'/logcat.txt',execFileSync('adb',['-s',serial,'logcat','-d','-t','12000'],{timeout:15000,maxBuffer:8000000}));}catch(e){console.warn('Native system log unavailable: '+e.message);}
 try{const pid=adb('shell','pidof',pkg).split(/\s+/)[0];if(/^\d+$/.test(pid))fs.writeFileSync(out+'/native-app-logcat.txt',adb('logcat','-d','--pid='+pid,'-t','1500'));}catch(e){console.warn('Native app log unavailable: '+e.message);}
});
