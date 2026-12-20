// Runs only against a fresh debug APK on a disposable Android emulator.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict');
const pkg='nl.memento.personal',out='native-qa';fs.mkdirSync(out,{recursive:true});
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8',timeout:30000}).trim();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=30000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const x=await fn();if(x)return x}catch(e){last=e}await delay(400)}throw Error(label+(last?': '+last.message:''))}
let ws,id=0;
async function connect(){
 const pid=await until(()=>adb('shell','pidof',pkg),'App process missing');
 adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid.split(' ')[0]);
 const target=await until(async()=>{const r=await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(2000)});return (await r.json()).find(t=>t.type==='page'&&t.webSocketDebuggerUrl)},'Debug WebView unavailable');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('WebSocket timeout')),10000);ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('WebSocket error'))},{once:true})});
}
async function evaluate(expression){const n=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{ws.removeEventListener('message',on);reject(Error('CDP timeout: '+expression.slice(0,100)))},15000);function on(event){const x=JSON.parse(event.data);if(x.id!==n)return;clearTimeout(timer);ws.removeEventListener('message',on);if(x.error||x.result?.exceptionDetails)reject(Error(JSON.stringify(x.error||x.result.exceptionDetails)));else resolve(x.result.result.value)}ws.addEventListener('message',on);ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}))})}
const launch=()=>adb('shell','am','start','-W','-n',pkg+'/.MainActivity');
const ready=()=>until(()=>evaluate("window.Capacitor?.isNativePlatform?.() && window.Capacitor.getPlatform()==='android' && !!window.MementoNavigation && !!window.MementoAndroidPin && !!window.MementoTheme"),'Native runtime not ready',45000);
function screenshot(name){fs.writeFileSync(out+'/'+name+'.png',execFileSync('adb',['exec-out','screencap','-p'],{timeout:15000,maxBuffer:16000000}))}
async function dismiss(){await evaluate("(()=>{const e=document.querySelector('#ms-continue');if(e&&e.getBoundingClientRect().width)e.click();return true})()")}
async function main(){
 adb('install','-r','android/app/build/outputs/apk/debug/app-debug.apk');adb('shell','pm','clear',pkg);
 launch();await connect();await ready();await dismiss();
 assert.equal(await evaluate('window.MementoAndroidVersion'),require('../package.json').version);
 assert.equal(await evaluate("typeof window.Capacitor.Plugins.MementoUpdates.openRelease"),'function');
 const health=await evaluate("window.Capacitor.Plugins.MementoHealth.getState()");
 assert.equal(typeof health.available,'boolean');
 assert.equal(health.enabled,false,'Health Connect must start opted out');
 assert.deepEqual(Object.keys(health.permissions).sort(),
  ['READ_EXERCISE','READ_RESTING_HEART_RATE','READ_SLEEP','READ_STEPS','READ_WEIGHT','background']);
 assert.ok(Object.values(health.permissions).every(permission=>permission===false));
 assert.deepEqual(await evaluate("window.Capacitor.Plugins.MementoHealth.read().then(state=>state.rows)"),[]);
 await evaluate("window.MementoTheme.set('superdark')");
 await evaluate("window.MementoNavigation.setArea('life');window.MementoNavigation.setView('tasks')");
 await evaluate("document.querySelector('#lifeAdd').click();document.querySelector('#lifeTaskTitle').value='QA native persistence';document.querySelector('button[form=lifeTaskForm][type=submit]').click()");
 await until(()=>evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').tasks?.some(t=>t.title==='QA native persistence')"),'Task not saved');
 screenshot('native-task');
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
 screenshot('native-notification-settings');
 assert.equal(await evaluate("Array.from(document.querySelector('[name=tasks_sound]').options).some(x=>x.value==='cashmere')&&Array.from(document.querySelector('[name=tasks_sound]').options).some(x=>x.value==='prism')"),true);
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'cashmere'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'prism'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'forest'})");
 await evaluate("window.Capacitor.Plugins.MementoIntegration.previewSound({sound:'silent'})");
 await evaluate("document.querySelector('#mementoNotificationCenter').close()");
 // Sound previews and Android notifications can temporarily steal Activity focus.
 // Reassert the foreground and wait for Android itself, not just DOM focus.
 launch();await ready();await dismiss();
 // Android 15 reports the focused window in its display dump.
 await until(()=>adb('shell','dumpsys','window','displays').split('\n')
  .some(line=>line.includes('mCurrentFocus=')&&line.includes(pkg+'/')&&line.includes('MainActivity')),
  'Android Activity window not focused',30000);
 await delay(500);
 await evaluate("window.MementoNavigation.setArea('life');window.MementoNavigation.setView('quality');window.MementoMindfulness.open()");
 await until(()=>evaluate("!!document.querySelector('#mementoMindfulness[open] [data-mind-start]') && document.hasFocus() && !document.hidden"),'Mindfulness view not available or activity not focused');
 await evaluate("document.querySelector('[data-mind-duration]').value='1';document.querySelector('[data-mind-duration]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-mind-start]').click()");
 try{await until(()=>evaluate("window.Capacitor.Plugins.MementoIntegration.getMindfulnessState().then(x=>x.active?.remainingMs>0)"),'Native timer did not start');}catch(e){const diagnostic=await evaluate("(async()=>({message:document.querySelector('#mementoMindfulness .mind-error')?.textContent,focused:document.hasFocus(),hidden:document.hidden,locked:window.MementoAndroidIntegration.locked(),writable:window.MementoStorageGuard.writable,active:!!(await window.Capacitor.Plugins.MementoIntegration.getMindfulnessState()).active}))()");screenshot('native-mindfulness-start-failure');console.error('Mindfulness start diagnostic',diagnostic);try{const logs=adb('logcat','-d','-t','1500','MementoMindfulness:V','*:S');fs.writeFileSync(out+'/mindfulness-logcat.txt',logs);console.error(logs);}catch(logError){console.warn('Native log unavailable',logError.message);}throw e;}
 screenshot('native-mindfulness');
 // Real elapsed minute in the native foreground service, while the WebView is backgrounded.
 adb('shell','input','keyevent','KEYCODE_HOME');await delay(65000);launch();await ready();await dismiss();
 await until(()=>evaluate("window.MementoMindfulness.sync().then(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')||'{}').quality?.mindfulness?.sessions?.length===1)"),'Background meditation was not committed',30000);
 assert.equal(await evaluate("window.MementoMindfulness.sync().then(()=>JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions.length)"),1);
 await evaluate("window.MementoMindfulness.open()");
 await until(()=>evaluate("!!document.querySelector('[data-mind-daily-sleep]')"),'Post-meditation daily check-in did not open');
 screenshot('native-daily-checkin');
 await evaluate("document.querySelector('[data-mind-daily-sleep]').value='385';document.querySelector('[data-mind-daily-save]').click()");
 for(let step=1;step<7;step++){
  await until(async()=>await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions[0].dailyCheckin.step")===step,'Check-in progress not saved');
  await evaluate("document.querySelector('[data-mind-daily-skip]').click()");
 }
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).notes.find(n=>n.journal?.manualHealth?.sleepMinutes===385)?.journal.manualHealth.sleepMinutes"),385);
 await until(()=>evaluate("!!document.querySelector('[data-mind-answer]')"),'Post-meditation reflection did not open');
 await evaluate("document.querySelector('[data-mind-answer]').value='QA reflection';document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("!!document.querySelector('[data-mind-emotion-text]')"),'Emotion step missing');
 await evaluate("document.querySelector('[data-mind-choice=emotion]').click();document.querySelector('[data-mind-emotion-text]').value='QA emotion';document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("!!document.querySelector('[data-mind-need-text]')"),'Needs step missing');
 await evaluate("document.querySelector('[data-mind-choice=need]').click();document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("!!document.querySelector('[data-mind-note]')"),'Journal note missing');
 await evaluate("document.querySelector('[data-mind-note]').value='QA moment';document.querySelector('[data-mind-save-reflection]').click()");
 await until(()=>evaluate("JSON.parse(localStorage.getItem('compass_life_preview_v1')).quality.mindfulness.sessions[0].reflection?.step===4"),'Reflection was not stored');
 await evaluate("document.querySelector('[data-mind-report]').click()");
 await until(()=>evaluate("document.querySelector('[data-mind-report-text]')?.value.includes('QA moment')"),'Weekly report omitted journal note');
 screenshot('native-week-reflection');
 await evaluate("document.querySelector('#mementoMindfulness[open]')?.close()");
 console.log('Native mindfulness QA: selected sound preview, one real background session and idempotent guarded receipt');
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
 screenshot('native-pin-locked');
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
 screenshot('native-restarted');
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
 screenshot('native-share-saved');
 console.log('Native experience QA passed: back navigation, connectivity and haptic bridges, confirmed share, metrics');
 console.log('Native QA passed: APK launch, bridge/version, task persistence, theme, privacy settings, PIN rejection/unlock, background lock and process restart');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{try{ws?.close()}catch{}try{fs.writeFileSync(out+'/logcat.txt',execFileSync('adb',['logcat','-d','-t','12000'],{timeout:15000,maxBuffer:8000000}))}catch{}});
