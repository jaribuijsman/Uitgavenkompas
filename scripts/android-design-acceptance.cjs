'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const manifestPath='docs/design-review/android-acceptance.json';
const sha=/^[a-f0-9]{64}$/,commit=/^[a-f0-9]{40}$/,idPattern=/^[a-z][a-z0-9-]*:[a-z0-9-]+\/[a-z0-9-]+$/;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const fail=m=>{throw Error('Visual acceptance: '+m)};
function unique(items,key){if(!Array.isArray(items))fail('missing '+key);const result=new Map();for(const item of items){if(!item||!idPattern.test(item.id)||result.has(item.id))fail('invalid or duplicate '+key);result.set(item.id,item)}return result}
function validateManifest(m,ctx,inspect){
 if(m?.version!==3)fail('schema 3 required');
 if(!commit.test(ctx.baseline)||typeof ctx.version!=='string'||!ctx.version||!Array.isArray(ctx.paths)||!ctx.paths.length)fail('invalid context');
 const required=unique(m.required,'required state'),refs=unique(m.references,'reference');
 if(!required.size)fail('no durable required states');
 if(m.active?.version!==ctx.version||m.active?.baseline!==ctx.baseline)fail('missing or stale active release');
 const coverage=m.active.coverage;
 if(!coverage||Array.isArray(coverage)||typeof coverage!=='object')fail('missing coverage');
 if(JSON.stringify(Object.keys(coverage).sort())!==JSON.stringify([...new Set(ctx.paths)].sort()))fail('changed path coverage mismatch');
 const wanted=new Set(required.keys()),captures=new Set(),files=new Set();
 for(const [p,ids] of Object.entries(coverage)){if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(x=>!idPattern.test(x)))fail('invalid coverage for '+p);for(const id of ids)wanted.add(id)}
 const missing=[...wanted].filter(id=>!refs.has(id)).sort(),exception=m.active.exception;
 if(exception!==undefined){
  if(!ctx.exceptionApproval||exception.approval!==ctx.exceptionApproval||!exception.reason?.trim()||!Array.isArray(exception.ids)||JSON.stringify([...exception.ids].sort())!==JSON.stringify(missing)||!missing.length||missing.some(id=>!required.has(id)))fail('invalid or out-of-scope visual exception');
 }
 for(const id of wanted){
  const r=refs.get(id),q=required.get(id);
  if(!r){if(exception&&missing.includes(id))continue;fail('missing approved reference '+id);}
  if(r.kind!=='approved'||!sha.test(r.prototypeSha256)||!r.source?.trim()||!r.approval?.trim()||!r.fixture?.trim())fail('missing approval identity '+id);
  if(q&&(!sha.test(q.prototypeSha256)||q.prototypeSha256!==r.prototypeSha256||q.source!==r.source||q.approval!==r.approval))fail('required prototype changed '+id);
  if(r.viewport?.width!==393||r.viewport?.height!==852)fail('wrong viewport '+id);
  if(!/^[a-z0-9][a-z0-9-]*\.png$/.test(r.capture)||captures.has(r.capture))fail('invalid or duplicate capture '+id);
  if(!/^docs\/design-review\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.png$/.test(r.reference?.path)||!sha.test(r.reference?.sha256)||files.has(r.reference.path))fail('invalid or duplicate reference '+id);
  captures.add(r.capture);files.add(r.reference.path);
  const actual=inspect(r.reference.path);
  if(actual.sha256!==r.reference.sha256||actual.width!==393||actual.height!==852)fail('reference bytes or dimensions mismatch '+id);
 }
 return [...wanted].filter(id=>refs.has(id)).map(id=>refs.get(id));
}
function assertRetained(previous,next){
 if(previous?.version!==3)return;
 const required=unique(next.required,'required state'),refs=unique(next.references,'reference');
 for(const old of previous.required){const now=required.get(old.id);if(!now)fail('removed required state '+old.id);if(old.prototypeSha256!==now.prototypeSha256||old.source!==now.source||old.approval!==now.approval){if(now.supersedes!==old.prototypeSha256||now.approval===old.approval||!now.approval?.trim())fail('silent prototype replacement '+old.id)}}
 for(const old of previous.references){const now=refs.get(old.id);if(!now)fail('removed frozen reference '+old.id);if(JSON.stringify(now)!==JSON.stringify(old)){if(now.supersedes!==old.prototypeSha256||now.prototypeSha256===old.prototypeSha256||now.approval===old.approval)fail('silent reference replacement '+old.id)}}
}
function diffStats(mask,width,height){
 let changed=0;const tiles=new Uint32Array(64),sizes=new Uint32Array(64);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const t=Math.floor(y*8/height)*8+Math.floor(x*8/width);sizes[t]++;if(mask[(y*width+x)*4+3]){changed++;tiles[t]++}}
 const global=changed/(width*height),local=Math.max(...Array.from(tiles,(n,i)=>sizes[i]?n/sizes[i]:0));
 return {global,local,pass:global<=.05&&local<=.25};
}
function inspect(p){const b=fs.readFileSync(p);if(b.length<24||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')fail('not PNG '+p);return {sha256:hash(b),width:b.readUInt32BE(16),height:b.readUInt32BE(20)}}
function find(dir,name){const hits=[];function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.isFile()&&e.name===name)hits.push(p)}}walk(dir);if(hits.length!==1)fail('expected exactly one actual screenshot '+name+', found '+hits.length);return hits[0]}
function main(){
 const mode=process.argv[2];if(!['--preflight','--compare'].includes(mode))fail('expected --preflight or --compare');
 const m=JSON.parse(fs.readFileSync(manifestPath)),ctx={version:JSON.parse(fs.readFileSync('package.json')).version,baseline:process.env.BASELINE,paths:JSON.parse(process.env.VISUAL_PATHS||'[]')};
 if(mode==='--preflight'){const previous=JSON.parse(cp.execFileSync('git',['show',ctx.baseline+':'+manifestPath],{encoding:'utf8'}));assertRetained(previous,m)}
 if(m.active?.exception){
  const gate=require('./quality-gates.cjs');
  gate.checkWorkpackage(process.cwd(),ctx.baseline,'release');
  const record=gate.readReceipt(fs.readFileSync('docs/WORKPACKAGE-'+ctx.version+'.md','utf8'));
  const visual=record.schema===2?record.visual:record.gates?.visual;
  if(visual?.status==='exception')ctx.exceptionApproval=visual.approval;
 }
 const rows=validateManifest(m,ctx,inspect);
 if(m.active?.exception)console.warn('EXPLICIT VISUAL EXCEPTION (not verified): '+m.active.exception.ids.join(', '));
 if(mode==='--compare'){const {PNG}=require('pngjs'),pixelmatch=require('pixelmatch');let failures=0;for(const r of rows){const a=PNG.sync.read(fs.readFileSync(r.reference.path)),b=PNG.sync.read(fs.readFileSync(find(process.argv[3],r.capture)));if(a.width!==b.width||a.height!==b.height)fail('actual screenshot dimensions '+r.id);const mask=new PNG({width:a.width,height:a.height});pixelmatch(a.data,b.data,mask.data,a.width,a.height,{threshold:.1,includeAA:false,diffMask:true});const stats=diffStats(mask.data,a.width,a.height);console.log(r.id,JSON.stringify(stats));if(!stats.pass){failures++;fs.writeFileSync(path.join(process.argv[3],'visual-diff-'+r.id.replace(/[:/]/g,'-')+'.png'),PNG.sync.write(mask))}}if(failures)fail(failures+' materially divergent states')}
 console.log('Visual '+mode+': '+rows.length+' verified reference states'+(m.active?.exception?'; '+m.active.exception.ids.length+' explicitly excepted, NOT VERIFIED':' passed'));
}
if(require.main===module)main();
module.exports={validateManifest,assertRetained,diffStats};
