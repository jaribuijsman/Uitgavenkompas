'use strict';
// Native QA evidence for disposable emulators only. No app data or dependencies.
const pkg='nl.memento.personal';
function selectEmulator(output){
 const lines=String(output).split(/\r?\n/),start=lines.findIndex(l=>l.trim()==='List of devices attached');
 const rows=start<0?[]:lines.slice(start+1).map(l=>l.trim()).filter(Boolean);
 const match=rows.length===1&&/^(emulator-\d+)\s+device(?:\s|$)/.exec(rows[0]);
 if(!match)throw Error('Native QA requires exactly one online disposable Android emulator; refusing device changes');
 return match[1];
}
function focusComponent(output){
 const rows=String(output).split(/\r?\n/).filter(l=>/^\s*mCurrentFocus=/.test(l));
 if(!rows.length)return null;
 const components=rows.map(l=>l.match(/\b([\w.]+)\/([.\w$]+)(?=[\s}]|$)/)?.slice(1).join('/')||null);
 return components.every(c=>c&&c===components[0])?components[0]:null;
}
function appFocused(component){return component===pkg+'/.MainActivity'||component===pkg+'/'+pkg+'.MainActivity';}
function pngSize(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<24||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(8)!==13)throw Error('Invalid PNG screenshot');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(!width||!height)throw Error('Invalid PNG dimensions');
 return {width,height};
}
function validState(state,pinLocked){
 return state?.visible===true&&state.focused===true&&Number.isFinite(state.width)&&state.width>0&&Number.isFinite(state.height)&&state.height>0&&Number.isFinite(state.dpr)&&state.dpr>0&&(pinLocked===undefined||state.pinLocked===pinLocked);
}
async function captureForeground({readFocus,readState,readPng,settle,pinLocked}){
 const sample=async()=>{const focus=await readFocus();return {focus,state:appFocused(focus)?await readState():null};};
 const valid=s=>appFocused(s.focus)&&validState(s.state,pinLocked);
 const same=(a,b)=>a.focus===b.focus&&JSON.stringify(a.state)===JSON.stringify(b.state);
 const before=await sample();if(!valid(before))return null;
 await settle();
 const stable=await sample();if(!valid(stable)||!same(before,stable))return null;
 const bytes=await readPng(),size=pngSize(bytes);
 const after=await sample();if(!valid(after)||!same(stable,after))return null;
 return {bytes,focus:after.focus,state:after.state,size};
}
// Recover only a currently focused, positively identified stock-launcher ANR.
const launcherPackages=new Set(['com.android.launcher3','com.google.android.apps.nexuslauncher']);
function launcherAnrPackage(output){
 const rows=String(output).split(/\r?\n/).filter(l=>/^\s*mCurrentFocus=/.test(l));
 if(rows.length!==1)return null;
 const match=rows[0].match(/^\s*mCurrentFocus=Window\{[^{}]*\bApplication Not Responding: ([\w.]+)\}\s*$/);
 return match&&launcherPackages.has(match[1])?match[1]:null;
}
function createLauncherAnrRecovery({readWindow,stopLauncher,record}){
 let attempted=false;
 return async()=>{
  if(attempted)return false;
  const target=launcherAnrPackage(await readWindow());
  if(!target||launcherAnrPackage(await readWindow())!==target)return false;
  attempted=true; // Never loop on a recurrent system fault or a failed stop.
  await record(target);
  await stopLauncher(target);
  return true;
 };
}
function nativeSuitePlan(suite='all'){
 if(!['all','platform','mindfulness'].includes(suite))throw Error('Unknown native QA suite: '+suite);
 return {platform:suite!=='mindfulness',mindfulness:suite!=='platform'};
}
// Read-only startup probes may reconnect. Never replay a mutating CDP command.
function startupProbe(check,reconnect){
 let retried=false;
 return async()=>{
  try{return await check()}catch(error){
   if(retried||!error.message.startsWith('CDP timeout:'))throw error;
   retried=true;
   await reconnect();
   return check();
  }
 };
}
// Welcome-only recovery: never retry a command against the same target.
async function finishWelcome({observe,click,reconnect,targetId}){
 let recovered=false;
 async function recover(error){
  if(recovered||!error.message.startsWith('CDP timeout:'))throw error;
  recovered=true;
  await reconnect();
 }
 async function read(){
  try{return await observe()}catch(error){await recover(error);return observe();}
 }
 const state=await read();
 if(state==='closed')return;
 if(state!=='open')throw Error('Welcome screen state not verified');
 const original=targetId();
 if(!original)throw Error('Welcome WebView target not verified');
 let clickError;
 try{await click()}catch(error){clickError=error;await recover(error);}
 const after=await read();
 if(after==='closed')return;
 // A new, uniquely selected WebView is not the previous command's target.
 // Only its still-open welcome may receive a new conditional UI action.
 if(after==='open'&&recovered&&targetId()&&targetId()!==original){
  await click();
  if(await read()==='closed')return;
 }
 throw clickError||Error('Welcome did not close in the verified foreground WebView');
}
module.exports={finishWelcome,startupProbe,selectEmulator,focusComponent,appFocused,pngSize,captureForeground,launcherAnrPackage,createLauncherAnrRecovery,nativeSuitePlan};
