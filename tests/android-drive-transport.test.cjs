const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../assets/memento-android-drive.js');
const bytes=Buffer.alloc(600000,7);
bytes.write('MFCENC01');
const source=new Blob([bytes]);
function mock(){
 const chunks=[],calls=[];
 return {chunks,calls,plugin:{
  async beginStage(options){calls.push('begin');assert.equal(options.generation,'fixture');assert.equal(options.size,source.size);return {id:'operation'}},
  async appendStage(options){calls.push('append');assert.equal(options.offset,chunks.reduce((n,x)=>n+x.length,0));chunks.push(Buffer.from(options.data,'base64'));},
  async finishStage(){calls.push('finish');return {pending:true,generation:'fixture'}},
  async abortStage(){calls.push('abort')},
  async beginDownload(){calls.push('download');return {id:'restore',size:bytes.length}},
  async readDownload({offset}){const data=bytes.subarray(offset,offset+256*1024);calls.push('read');return {data:data.toString('base64'),next:offset+data.length}},
  async endDownload(){calls.push('end')}
 }};
}
test('stage uses exact ordered chunks and returns queued, not remote success',async()=>{
 const x=mock();assert.deepEqual(await core.stage(x.plugin,source,'fixture'),{pending:true,generation:'fixture'});
 assert.deepEqual(x.calls,['begin','append','append','append','finish']);assert.deepEqual(Buffer.concat(x.chunks),bytes);
});
test('locked/backgrounded or failed stage aborts; no completion',async()=>{
 const x=mock();let active=true;const original=x.plugin.appendStage;x.plugin.appendStage=async o=>{await original(o);active=false;};
 await assert.rejects(core.stage(x.plugin,source,'fixture',()=>active));assert.deepEqual(x.calls,['begin','append','abort']);
 const y=mock();await assert.rejects(core.stage(y.plugin,source,'fixture',()=>false));assert.deepEqual(y.calls,[]);
});
test('download uses bounded exact bytes and always cleans up',async()=>{
 const x=mock();const blob=await core.download(x.plugin,{});assert.deepEqual(Buffer.from(await blob.arrayBuffer()),bytes);assert.deepEqual(x.calls,['download','read','read','read','end']);
 const y=mock();y.plugin.readDownload=async()=>({data:'AA==',next:1});await assert.rejects(core.download(y.plugin,{}));assert.equal(y.calls.at(-1),'end');
});
test('opt-in, pending queue, five-minute guard, manual trigger',()=>{
 const s={enabled:true,pending:false,lastSnapshot:1000};assert.equal(core.due(s,1001),false);assert.equal(core.due(s,1000+5*60000),true);assert.equal(core.due(s,1001,true),true);
 assert.equal(core.due({...s,pending:true},1001,true),false);assert.equal(core.due({...s,enabled:false},1001,true),false);
});
