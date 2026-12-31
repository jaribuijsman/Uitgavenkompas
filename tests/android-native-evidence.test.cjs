'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {finishWelcome,selectEmulator,focusComponent,appFocused,pngSize,captureForeground,launcherAnrPackage,createLauncherAnrRecovery}=require('./helpers/android-native-evidence.cjs');
const devices=rows=>'List of devices attached\n'+rows+'\n';
const app='nl.memento.personal/nl.memento.personal.MainActivity',launcher='com.google.android.apps.nexuslauncher/.NexusLauncherActivity';
const dump=c=>'  mCurrentFocus=Window{abc u0 '+c+'}\n';
const visible={visible:true,focused:true,pinLocked:true,width:393,height:852,dpr:3};
const png=Buffer.alloc(24);Buffer.from('89504e470d0a1a0a','hex').copy(png);png.writeUInt32BE(13,8);png.write('IHDR',12);png.writeUInt32BE(1080,16);png.writeUInt32BE(2400,20);
test('native QA selects only one online emulator and refuses all other targets',()=>{
 assert.equal(selectEmulator(devices('emulator-5554 device product:sdk_gphone64_x86_64')),'emulator-5554');
 for(const row of ['', 'R58A123 device','192.0.2.1:5555 device','emulator-5554 offline','emulator-5554 unauthorized','emulator-5554 device\nR58A123 device','emulator-5554 device\nemulator-5556 offline'])assert.throws(()=>selectEmulator(devices(row)),/disposable Android emulator/);
});
test('focus parser rejects launcher, missing, ambiguous and lookalike windows',()=>{
 assert.equal(focusComponent(dump(app)),app);assert.equal(appFocused(app),true);assert.equal(appFocused('nl.memento.personal/.MainActivity'),true);
 assert.equal(appFocused(focusComponent(dump(launcher))),false);assert.equal(focusComponent('mCurrentFocus=null'),null);assert.equal(focusComponent(dump(app)+dump(launcher)),null);
 assert.equal(focusComponent('mFocusedApp=ActivityRecord{abc '+app+'}'),null);assert.equal(appFocused(app+'Fake'),false);
});
test('PNG evidence requires a valid header and positive dimensions',()=>{
 assert.deepEqual(pngSize(png),{width:1080,height:2400});assert.throws(()=>pngSize(Buffer.from('not PNG')),/PNG/);
 const bad=Buffer.from(png);bad.writeUInt32BE(0,16);assert.throws(()=>pngSize(bad),/dimensions/);
});
function fixture(focuses,states=[visible,visible,visible],pinLocked=true){
 let f=0,s=0,shots=0,waits=0;
 return {options:{readFocus:()=>focuses[f++],readState:()=>states[s++],readPng:()=>{shots++;return png;},settle:()=>{waits++;},pinLocked},counts:()=>({shots,waits})};
}
test('verified evidence captures only stable foreground and expected PIN state',async()=>{
 const x=fixture([app,app,app]);const result=await captureForeground(x.options);assert.deepEqual(x.counts(),{shots:1,waits:1});assert.equal(result.focus,app);assert.deepEqual(result.state,visible);assert.deepEqual(result.size,{width:1080,height:2400});
});
test('launcher or wrong/hidden state cannot produce a labelled screenshot',async()=>{
 for(const [focus,state] of [[launcher,visible],[app,{...visible,pinLocked:false}],[app,{...visible,visible:false}],[app,{...visible,focused:false}]]){
  const x=fixture([focus],[state]);assert.equal(await captureForeground(x.options),null);assert.equal(x.counts().shots,0);
 }
});
test('a focus/state race before or after screencap invalidates evidence',async()=>{
 const a=fixture([app,launcher]);assert.equal(await captureForeground(a.options),null);assert.equal(a.counts().shots,0);
 const b=fixture([app,app,launcher]);assert.equal(await captureForeground(b.options),null);assert.equal(b.counts().shots,1);
 const c=fixture([app,app,app],[visible,visible,{...visible,width:360}]);assert.equal(await captureForeground(c.options),null);assert.equal(c.counts().shots,1);
});

const anr=p=>'  mCurrentFocus=Window{bc82bf0 u0 Application Not Responding: '+p+'}\n';
test('only an unambiguous currently focused stock launcher ANR is recoverable',()=>{
 assert.equal(launcherAnrPackage(anr('com.android.launcher3')),'com.android.launcher3');
 assert.equal(launcherAnrPackage(anr('com.google.android.apps.nexuslauncher')),'com.google.android.apps.nexuslauncher');
 for(const bad of [anr('nl.memento.personal'),anr('com.android.systemui'),anr('com.android.launcher3.fake'),dump(app),dump(launcher),'mCurrentFocus=null',anr('com.android.launcher3')+dump(app),'mFocusedApp=Application Not Responding: com.android.launcher3'])assert.equal(launcherAnrPackage(bad),null);
});
test('launcher recovery rechecks active dialog, records and stops only once',async()=>{
 const events=[],windows=[anr('com.android.launcher3'),anr('com.android.launcher3'),anr('com.android.launcher3')];
 const recover=createLauncherAnrRecovery({readWindow:()=>windows.shift(),record:p=>events.push('record:'+p),stopLauncher:p=>events.push('stop:'+p)});
 assert.equal(await recover(),true);assert.equal(await recover(),false);
 assert.deepEqual(events,['record:com.android.launcher3','stop:com.android.launcher3']);
});
test('launcher recovery never stops another app or a changed dialog and does not retry a failed stop',async()=>{
 for(const windows of [[anr('nl.memento.personal')],[anr('com.android.launcher3'),dump(app)],[anr('com.android.launcher3'),anr('com.google.android.apps.nexuslauncher')]]){
  const recover=createLauncherAnrRecovery({readWindow:()=>windows.shift(),record:()=>{throw Error('unexpected record')},stopLauncher:()=>{throw Error('unexpected stop')}});
  assert.equal(await recover(),false);
 }
 let calls=0;
 const recover=createLauncherAnrRecovery({readWindow:()=>anr('com.android.launcher3'),record:()=>{},stopLauncher:()=>{calls++;throw Error('stop failed')}});
 await assert.rejects(recover(),/stop failed/);assert.equal(await recover(),false);assert.equal(calls,1);
});

test('native shards partition the complete journey and reject unknown selections',()=>{
 const {nativeSuitePlan}=require('./helpers/android-native-evidence.cjs');
 assert.deepEqual(nativeSuitePlan(),{platform:true,mindfulness:true});
 assert.deepEqual(nativeSuitePlan('platform'),{platform:true,mindfulness:false});
 assert.deepEqual(nativeSuitePlan('mindfulness'),{platform:false,mindfulness:true});
 assert.throws(()=>nativeSuitePlan('unknown'),/Unknown native QA suite/);
});

test('startup reconnects once for a stalled debugging socket without accepting a failed readiness check',async()=>{
 const {startupProbe}=require('./helpers/android-native-evidence.cjs');
 let attempts=0,reconnections=0;
 const stalled=Error('CDP timeout: native readiness');
 const probe=startupProbe(async()=>{if(++attempts!==2)throw stalled;return false},async()=>{reconnections++});
 assert.equal(await probe(),false);
 await assert.rejects(probe(),stalled);
 assert.equal(reconnections,1);
 const broken=startupProbe(async()=>{throw Error('Bridge failed')},async()=>{reconnections++});
 await assert.rejects(broken(),/Bridge failed/);
 assert.equal(reconnections,1);
});

test('version read recovers once after successful readiness, but cannot accept a wrong version or replay a write',async()=>{
 const {startupProbe}=require('./helpers/android-native-evidence.cjs');
 let reads=0,connections=0,writes=0;
 const reconnect=async()=>{connections++};
 const ready=startupProbe(async()=>true,reconnect);
 assert.equal(await ready(),true);
 writes++; // The preceding dismissal is intentionally outside the read-only recovery.
 const version=startupProbe(async()=>{if(++reads===1)throw Error('CDP timeout: window.MementoAndroidVersion');return '0.7.36'},reconnect);
 const observed=await version();
 assert.equal(observed,'0.7.36');
 assert.notEqual(observed,'0.7.37'); // A transport recovery does not validate mismatched versions.
 assert.equal(reads,2);assert.equal(connections,1);assert.equal(writes,1);
 const failed=startupProbe(async()=>{throw Error('CDP timeout: window.MementoAndroidVersion')},reconnect);
 await assert.rejects(failed(),/CDP timeout/);
 assert.equal(connections,2);
});


test('welcome recovery is bounded, verifies closure and only acts again on a replacement WebView', async function welcomeCases(){
 const timeout=()=>Error('CDP timeout: welcome');
 function fixture({states=['open','closed'],clickErrors=[],nextTarget='new'}={}){
  let target='old',clicks=0,reconnects=0;
  const options={observe:async()=>{const x=states.shift();if(x instanceof Error)throw x;return x;},click:async()=>{const error=clickErrors[clicks++];if(error)throw error;},reconnect:async()=>{reconnects++;target=nextTarget;},targetId:()=>target};
  return {run:()=>finishWelcome(options),clicks:()=>clicks,reconnects:()=>reconnects};
 }
 for(const [input,n,r] of [
  [{states:['closed']},0,0],
  [{},1,0],
  [{states:[timeout(),'open','closed']},1,1],
  [{states:['open','open','closed'],clickErrors:[timeout()]},2,1],
  [{states:['open','closed'],clickErrors:[timeout()],nextTarget:'old'},1,1],
  [{states:['open',timeout(),'open','closed']},2,1]
 ]){
  const x=fixture(input);await x.run();assert.equal(x.clicks(),n);assert.equal(x.reconnects(),r);
 }
 for(const [input,pattern,n,r] of [
  [{states:['open','open'],clickErrors:[timeout()],nextTarget:'old'},/CDP timeout/,1,1],
  [{states:['open','open','open'],clickErrors:[timeout()]},/CDP timeout/,2,1],
  [{states:['open','open'],clickErrors:[Error('Bridge failed')]},/Bridge failed/,1,0],
  [{states:['locked']},/not verified/,0,0],
  [{states:['open','open']},/did not close/,1,0],
  [{states:['open','open'],clickErrors:[timeout(),timeout()]},/CDP timeout/,2,1],
  [{states:[timeout(),timeout()]},/CDP timeout/,0,1],
  [{states:['open','open'],clickErrors:[timeout()],nextTarget:null},/CDP timeout/,1,1]
 ]){
  const x=fixture(input);await assert.rejects(x.run,pattern);assert.equal(x.clicks(),n);assert.equal(x.reconnects(),r);
 }
});
