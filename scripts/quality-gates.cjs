'use strict';
// Objective evidence checks. A receipt is not independent proof of an agent's research.
const fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(v);
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const git=(cwd,...args)=>cp.execFileSync('git',args,{cwd,maxBuffer:32*1024*1024});
function versionAt(cwd){
 const version=JSON.parse(git(cwd,'show','HEAD:package.json')).version;
 if(typeof version!=='string'||!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid final version');
 return version;
}
function sourceDigest(cwd,version=versionAt(cwd),ref='HEAD'){
 const excluded=new Set(['docs/TECHNISCHE_ROADMAP.md','docs/WORKPACKAGE-'+version+'.md']);
 const entries=git(cwd,'ls-tree','-r','-z','--full-tree',ref).toString('utf8').split('\0').filter(Boolean);
 return hash(entries.filter(entry=>!excluded.has(entry.slice(entry.indexOf('\t')+1))).join('\0'));
}
function readReceipt(markdown){
 const matches=[...markdown.matchAll(/^```quality-gate[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)];
 if(matches.length!==1)throw Error('Exactly one quality-gate block required in the active workpackage');
 return JSON.parse(matches[0][1]);
}
function validateReceipt(record,{version,baseline,digest,mode,sourceCommitDigest,visualRequired=false}){
 if(!['candidate','release','fast-release'].includes(mode)||!sha(baseline,40)||!sha(digest,64))throw Error('Invalid verification context');
 const binding=record&&((sha(record.sourceDigest,64)&&record.sourceCommit===undefined&&record.sourceDigest===digest)||(sha(record.sourceCommit,40)&&record.sourceDigest===undefined&&sourceCommitDigest===digest));
 if(![1,2].includes(record?.schema)||record.version!==version||record.baseline!==baseline||!binding)throw Error('Quality gate source, baseline or version mismatch');
 if(mode==='fast-release'&&(record.releaseStrategy!=='quick'||!nonempty(record.releaseStrategyApproval)))throw Error('Missing explicit Quick Release choice');
 if(!nonempty(record.scope)||!nonempty(record.authorization))throw Error('Missing scope or authorization reference');
 if(!Array.isArray(record.blockers)||record.blockers.length)throw Error('Unresolved quality gate blockers');
 if(!record.review||!['self','independent'].includes(record.review.kind)||!nonempty(record.review.evidence))throw Error('Missing traceable review');
 const compact=record.schema===2;
 if(compact&&record.gates!==undefined)throw Error('Ambiguous gate set');
 const gates=compact?{preflight:record.preflight,visual:record.visual}:record.gates;
 if(!gates||Object.keys(gates).sort().join(',')!==(compact?'preflight,visual':'delivery,design,preparation,visual'))throw Error('Incomplete or unknown gate set');
 for(const [name,gate] of Object.entries(gates)){
  const allowed=['pass'];
  if(name==='design'||name==='visual'&&!visualRequired&&mode!=='fast-release')allowed.push('not-applicable');
  if(name==='visual'&&mode==='candidate')allowed.push('pending');
  if(name==='visual')allowed.push('exception');
  if(!allowed.includes(gate?.status)||!Array.isArray(gate.evidence)||!gate.evidence.length||!gate.evidence.every(nonempty))throw Error('Incomplete '+name+' gate');
  if(gate.status==='exception'&&!nonempty(gate.approval))throw Error('Missing explicit visual exception reference');
 }
 return true;
}
function checkWorkpackage(cwd,baseline,mode){
 const version=versionAt(cwd),digest=sourceDigest(cwd,version);
 const content=git(cwd,'show','HEAD:docs/WORKPACKAGE-'+version+'.md').toString('utf8');
 const record=readReceipt(content);let sourceCommitDigest;
 if(sha(record?.sourceCommit,40)&&record.sourceDigest===undefined){
  try{git(cwd,'rev-parse','--verify','--quiet',record.sourceCommit+'^{commit}');}catch{git(cwd,'fetch','--no-tags','--depth=1','origin',record.sourceCommit);}
  if(git(cwd,'rev-parse',record.sourceCommit+'^{commit}').toString().trim()!==record.sourceCommit)throw Error('Invalid source commit');
  sourceCommitDigest=sourceDigest(cwd,version,record.sourceCommit);
 }
 return validateReceipt(record,{version,baseline,digest,mode,sourceCommitDigest,visualRequired:process.env.VISUAL_REQUIRED==='true'});
}
function runPrototype(html,report,command,args=[]){
 if(!nonempty(command)||!Array.isArray(args))throw Error('Explicit test command required');
 if(fs.existsSync(report)||fs.existsSync(report+'.log'))throw Error('Use a new report path');
 const before=hash(fs.readFileSync(html));
 const result=cp.spawnSync(command,args,{encoding:'utf8',timeout:600000,maxBuffer:32*1024*1024});
 const after=hash(fs.readFileSync(html));
 const log=Buffer.from((result.stdout||'')+'\n--- stderr ---\n'+(result.stderr||'')+(result.error?'\n'+result.error.message:''));
 const record={schema:1,prototypeSha256:before,afterSha256:after,command:[command,...args],exitCode:result.status,signal:result.signal,error:result.error?.message||null,logSha256:hash(log)};
 fs.writeFileSync(report+'.log',log,{flag:'wx'});
 fs.writeFileSync(report,JSON.stringify(record,null,2)+'\n',{flag:'wx'});
 return checkPrototype(html,report);
}
function checkPrototype(html,report){
 const record=JSON.parse(fs.readFileSync(report,'utf8')),actual=hash(fs.readFileSync(html));
 if(record?.schema!==1||record.prototypeSha256!==actual||record.afterSha256!==actual)throw Error('Prototype changed since recorded test');
 if(record.exitCode!==0||record.signal!==null||record.error!==null||!Array.isArray(record.command)||!record.command.every(nonempty)||!record.command.length)throw Error('Prototype test did not complete successfully');
 if(hash(fs.readFileSync(report+'.log'))!==record.logSha256)throw Error('Prototype test log changed or missing');
 return true;
}
function cli(){
 const [mode,...args]=process.argv.slice(2);
 if(mode==='--digest'&&!args.length){console.log(sourceDigest(process.cwd()));return;}
 if(mode==='--check'&&args.length===2)checkWorkpackage(process.cwd(),args[0],args[1]);
 else if(mode==='--prototype-run'&&args.length>=3)runPrototype(args[0],args[1],args[2],args.slice(3));
 else if(mode==='--prototype-check'&&args.length===2)checkPrototype(...args);
 else throw Error('Use --digest, --check BASELINE candidate|release|fast-release, --prototype-run HTML REPORT COMMAND [ARGS...], or --prototype-check HTML REPORT');
 console.log('Quality gate evidence check passed (scope and semantic review remain human/agent responsibilities)');
}
if(require.main===module){try{cli()}catch(e){console.error('Quality gate blocked: '+e.message);process.exitCode=1;}}
module.exports={hash,sourceDigest,readReceipt,validateReceipt,checkWorkpackage,runPrototype,checkPrototype};
