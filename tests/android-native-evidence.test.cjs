'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {selectEmulator,focusComponent,appFocused,pngSize,captureForeground}=require('./helpers/android-native-evidence.cjs');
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
