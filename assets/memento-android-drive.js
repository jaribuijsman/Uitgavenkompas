/* Native cloud backup transport and lifecycle. No Google tokens or password in JS storage. */
(function(root,factory){
 const core=factory();if(typeof module==='object'&&module.exports){module.exports=core;return;}
 const w=root,doc=w.document,cap=w.Capacitor,guard=w.MementoStorageGuard;
 if(!cap?.isNativePlatform?.()||cap.getPlatform()!=='android'||!cap.isPluginAvailable?.('MementoDriveBackup')||!guard)return;
 const plugin=cap.Plugins.MementoDriveBackup,KEY='memento_drive_capture_v1',MIN=60000,DAY=86400000;
 let running=false,restoring=false,lastCommit=0,last=null,error='',timer=null;
 const allowed=()=>!doc.hidden&&!doc.body.classList.contains('pin-locked')&&!w.MementoAndroidPin?.locked?.();
 const quiet=()=>allowed()&&guard.writable&&!doc.querySelector('dialog[open],#lifeDialog[open]')&&!doc.activeElement?.matches?.('input,textarea,select,[contenteditable=true]')&&Date.now()-lastCommit>=MIN;
 const emit=()=>w.dispatchEvent(new CustomEvent('memento-drive-state',{detail:{state:last,error}}));
 const marker=()=>{try{return JSON.parse(w.localStorage.getItem(KEY)||'null')}catch{return null;}};
 const remember=(generation,fingerprint)=>{try{w.localStorage.setItem(KEY,JSON.stringify({generation,fingerprint}));}catch{}};
 function schedule(delay=MIN){clearTimeout(timer);timer=setTimeout(()=>tick(),delay);}
 async function tick(force=false){
  if(running||restoring||!allowed())return false;
  running=true;
  try{
   last=await plugin.getState();error='';emit();
   if(!last.enabled||last.pending||!allowed()||!guard.writable||(!force&&!quiet()))return false;
   const now=Date.now(),old=marker(),previous=old?.generation===last.generation?old.fingerprint:'';
   if(!core.due(last,now,force))return false;
   const generation=last.generation,capture=await w.MementoLife.captureCloudArchive(previous,force||!last.lastSnapshot||now-last.lastSnapshot>=DAY);
   if(!capture)return false;
   if(!allowed())throw Error('Back-up uitgesteld.');
   last=await core.stage(plugin,capture.blob,generation,allowed);
   if(last?.pending===true&&last.generation===generation){remember(generation,capture.fingerprint);emit();return true;}
   if(last?.generation===generation&&last.lastSuccess>0&&last.lastSnapshot>0){remember(generation,capture.fingerprint);emit();return true;}
   throw Error('Back-upwachtrij niet bevestigd.');
  }catch{error='Automatische back-up nog niet bevestigd.';emit();return false;}
  finally{running=false;if(allowed()&&(last?.enabled||error))schedule();}
 }
 async function restore(connectionId,folderId,fileId){
  if(!allowed()||!guard.writable||restoring||running)throw Error('Veilige herstelactie tijdelijk niet beschikbaar.');
  restoring=true;
  try{
   const blob=await core.download(plugin,{connectionId,folderId,fileId},allowed);
   if(!allowed())throw Error('Herstel geannuleerd.');
   return await w.MementoLife.restoreCloudArchive(blob);
  }finally{restoring=false;if(allowed()&&last?.enabled)schedule();}
 }
 async function enable(connectionId,folderId,password){
  if(!allowed())throw Error('Ontgrendel Memento.');
  const result=await plugin.enableDrive({connectionId,folderId,password});
  last=result;error='';emit();if(result.enabled)schedule(0);return result;
 }
 async function disable(){
  if(!allowed())throw Error('Ontgrendel Memento.');
  last=await plugin.disableDrive();error='';try{w.localStorage.removeItem(KEY)}catch{}emit();return last;
 }
 w.MementoAndroidDrive=Object.freeze({state:()=>({state:last,error}),readState:()=>plugin.getState(),refresh:()=>tick(false),backupNow:()=>tick(true),connect:()=>{if(!allowed())throw Error('Ontgrendel Memento.');return plugin.connectDrive();},enable,disable,selectFolder:(connectionId,folderId)=>{if(!allowed())throw Error('Ontgrendel Memento.');return plugin.selectFolder({connectionId,folderId});},retry:()=>{if(!allowed())throw Error('Ontgrendel Memento.');return plugin.retryDrive();},list:(connectionId,folderId)=>{if(!allowed())throw Error('Ontgrendel Memento.');return plugin.listBackups({connectionId,folderId});},restore});
 w.addEventListener('memento-storage-committed',()=>{lastCommit=Date.now();if(last?.enabled!==false)schedule();});
 for(const name of ['memento-native-foreground','memento-pin-status'])w.addEventListener(name,()=>{if(allowed())schedule(1000);});
 w.addEventListener('memento-native-background',()=>{clearTimeout(timer);timer=null;});
 doc.addEventListener('visibilitychange',()=>{if(allowed())schedule(1000);else{clearTimeout(timer);timer=null;}});
 guard.ready.then(ok=>{if(ok)schedule(1000);});
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const CHUNK=256*1024,MAX=181*1024*1024+56,MIN=60000;
 function encode(bytes){let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(text);}
 function decode(text){const raw=atob(text),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes;}
 function check(alive){if(!alive())throw Error('Back-upactie onderbroken.');}
 function due(state,now,force=false){return state?.enabled===true&&!state.pending&&(force||!state.lastSnapshot||now-state.lastSnapshot>=5*MIN);}
 async function stage(plugin,blob,generation,alive=()=>true){
  if(!blob||!Number.isSafeInteger(blob.size)||blob.size<22||blob.size>MAX-56||!generation)throw Error('Ongeldig back-upbestand.');
  check(alive);let id;
  try{
   const opened=await plugin.beginStage({generation,size:blob.size});id=opened?.id;if(typeof id!=='string'||!id)throw Error('Back-up niet gestart.');
   for(let offset=0;offset<blob.size;offset+=CHUNK){check(alive);const bytes=new Uint8Array(await blob.slice(offset,offset+CHUNK).arrayBuffer());check(alive);await plugin.appendStage({id,offset,data:encode(bytes)});}
   check(alive);return await plugin.finishStage({id});
  }catch(e){if(id)try{await plugin.abortStage({id})}catch{}throw e;}
 }
 async function download(plugin,selection,alive=()=>true){
  check(alive);let id;
  try{
   const opened=await plugin.beginDownload(selection);id=opened?.id;const size=opened?.size;
   if(typeof id!=='string'||!id||!Number.isSafeInteger(size)||size<78||size>MAX)throw Error('Ongeldig herstelbestand.');
   const chunks=[];for(let offset=0;offset<size;){check(alive);const data=await plugin.readDownload({id,offset});check(alive);
    if(typeof data?.data!=='string'||data.data.length>4*Math.ceil(CHUNK/3))throw Error('Ongeldig hersteldeel.');
    const bytes=decode(data.data),length=Math.min(CHUNK,size-offset);
    if(bytes.length!==length||data.next!==offset+length)throw Error('Onvolledig herstelbestand.');
    chunks.push(bytes);offset=data.next;
   }
   const blob=new Blob(chunks,{type:'application/octet-stream'}),magic=new TextDecoder().decode(await blob.slice(0,8).arrayBuffer());if(magic!=='MFCENC01')throw Error('Geen versleutelde Memento-back-up.');
   check(alive);return blob;
  }finally{if(id)try{await plugin.endDownload({id})}catch{}}
 }
 return Object.freeze({stage,download,due});
});
