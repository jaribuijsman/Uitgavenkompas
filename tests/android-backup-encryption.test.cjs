const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const backup=require('../assets/memento-backup.js');
const password='test-only-long-password';
test('encrypted backup roundtrip, legacy compatibility, authentication',async()=>{
 const original=backup.zip([{name:'data/test.json',bytes:new TextEncoder().encode('{"test":true}')}]);
 const encrypted=await backup.seal(original,password);
 assert.equal(await backup.isEncrypted(encrypted),true);
 assert.equal(await backup.isEncrypted(original),false);
 const restored=await backup.unseal(encrypted,password);
 assert.deepEqual(new Uint8Array(await restored.arrayBuffer()),new Uint8Array(await original.arrayBuffer()));
 assert.equal(await backup.unseal(original,''),original);
 await assert.rejects(backup.unseal(encrypted,'wrong-password'));
 const bytes=new Uint8Array(await encrypted.arrayBuffer());bytes[bytes.length-1]^=1;
 await assert.rejects(backup.unseal(new Blob([bytes]),password));
 await assert.rejects(backup.seal(original,'short'));
 const second=await backup.seal(original,password);
 assert.notDeepEqual(new Uint8Array(await second.arrayBuffer()),new Uint8Array(await encrypted.arrayBuffer()));
});

const transportName='memento-volledig-2026-12-28.memento';
const transportSource=new Blob([new Uint8Array(600000).map((_,i)=>i%251)]);
function mockTransport(overrides={}){
 const calls=[],chunks=[];
 const plugin={async begin(o){calls.push('begin');assert.equal(o.name,transportName);assert.equal(o.size,transportSource.size);return {id:'test-id'}},async append(o){calls.push('append');assert.equal(o.id,'test-id');assert.equal(o.offset,chunks.reduce((n,b)=>n+b.length,0));chunks.push(Buffer.from(o.data,'base64'));return {}},async finish(o){calls.push('finish');assert.equal(o.id,'test-id');return {state:'verified',size:transportSource.size,local:false}},async abort(){calls.push('abort')},...overrides};
 return {calls,chunks,capacitor:{getPlatform:()=> 'android',isPluginAvailable:()=>true,Plugins:{MementoBackupExport:plugin}}};
}
test('native transport streams exact bytes, never invokes browser download',async()=>{const m=mockTransport();const r=await backup.save(transportSource,transportName,m.capacitor);assert.deepEqual(m.calls,['begin','append','append','append','finish']);assert.deepEqual(Buffer.concat(m.chunks),Buffer.from(await transportSource.arrayBuffer()));assert.deepEqual(r,{state:'verified',size:transportSource.size,local:false});});
test('cancelled picker never writes or reports success',async()=>{const m=mockTransport({async begin(){return {state:'cancelled'}}});assert.deepEqual(await backup.save(transportSource,transportName,m.capacitor),{state:'cancelled'});assert.deepEqual(m.calls,[]);});
test('native write and read-back failures abort instead of claiming success',async()=>{for(const overrides of [{async append(){throw Error('write failed')}},{async finish(){return {state:'verified',size:1,local:false}}},{async finish(){throw Error('readback failed')}}]){const m=mockTransport(overrides);await assert.rejects(backup.save(transportSource,transportName,m.capacitor));assert.equal(m.calls.at(-1),'abort');}});
test('missing Android bridge fails closed, not a browser download',async()=>{await assert.rejects(backup.save(transportSource,transportName,{getPlatform:()=> 'android',isPluginAvailable:()=>false,Plugins:{}}),/Android/);});
