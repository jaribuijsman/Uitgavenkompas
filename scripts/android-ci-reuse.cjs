'use strict';
// A single prior, actually built candidate may supply unaffected evidence.
// Only explicitly owned leaf test files qualify; unknown/shared inputs fail closed.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const OWNERS=Object.freeze({
 'tests/memento-assistant-browser.cjs':'settings',
 'tests/layout-completion-browser.cjs':'settings',
 'tests/day-v3-browser.cjs':'day',
 'tests/knowledge-workspace-browser.cjs':'knowledge',
 'tests/ai-hub-browser.cjs':'knowledge',
 'tests/fitness-browser.cjs':'fitness'
});
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const id=v=>Number.isSafeInteger(v)&&v>0;
const versionOK=v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v);
function changedDomains(entries,version){
 if(!versionOK(version)||!Array.isArray(entries))return null;
 const ignored=new Set(['docs/TECHNISCHE_ROADMAP.md','docs/WORKPACKAGE-'+version+'.md']);
 const domains=new Set();
 for(const entry of entries){
  if(!entry||typeof entry.path!=='string')return null;
  if(ignored.has(entry.path))continue;
  if(entry.status!=='M'||!Object.hasOwn(OWNERS,entry.path))return null;
  domains.add(OWNERS[entry.path]);
 }
 return domains.size?[...domains].sort():null;
}
function successful(jobs,name,steps=[]){
 const matches=jobs.filter(j=>j.name===name);
 return matches.length===1&&matches[0].conclusion==='success'&&steps.every(step=>matches[0].steps?.some(s=>s.name===step&&s.conclusion==='success'));
}
const coreStep='Validate migration and storage before build or browser QA';
const domainStep='Run existing domain contracts';
function reusedJobPassed(jobs,name){
 if(name==='plan')return successful(jobs,name,[coreStep]);
 if(name==='preview')return successful(jobs,name,['Record signed candidate provenance']);
 if(name.startsWith('browser-qa ('))return successful(jobs,name,['Selected Android browser project','Verify current screenshot coverage']);
 if(name.startsWith('native-qa ('))return successful(jobs,name,['Native Android 15 emulator test']);
 if(name.startsWith('domain-qa ('))return successful(jobs,name,[domainStep]);
 return false;
}
function verifyPreJobs(required,jobs,head){
 if(!sha(head)||!Array.isArray(required)||new Set(required).size!==required.length||
    !['plan','preview','browser-qa (primary-393)','domain-qa (storage)','native-qa (platform)'].every(name=>required.includes(name)))throw Error('Invalid publication matrix');
 for(const name of required){
  if(!reusedJobPassed(jobs,name)||jobs.find(j=>j.name===name).head_sha!==head)throw Error('Unverified release job: '+name);
 }
 return true;
}
function repairPlan(entries,version,required,jobs){
 const changed=changedDomains(entries,version);
 if(!changed||!Array.isArray(required)||required.some(n=>typeof n!=='string')||new Set(required).size!==required.length||!Array.isArray(jobs)||!required.includes('plan')||!required.includes('preview'))return null;
 const selected=new Set(),available=new Set(required.filter(n=>/^domain-qa \([a-z-]+\)$/.test(n)).map(n=>n.slice(11,-1)));
 if(changed.some(d=>!available.has(d)))return null;
 for(const n of required){
  if(available.has(n.slice(11,-1))&&n.startsWith('domain-qa (')){
   const d=n.slice(11,-1);
   if(changed.includes(d)||!reusedJobPassed(jobs,n))selected.add(d);
  }else if(!reusedJobPassed(jobs,n))return null;
 }
 return selected.size?[...selected].sort():null;
}
const command=(exe,args)=>cp.execFileSync(exe,args,{encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']});
const git=(...args)=>command('git',args);
const api=url=>JSON.parse(command('gh',['api',url]));
function fetchCommit(s){if(!sha(s))throw Error('Invalid candidate SHA');git('fetch','--no-tags','--depth=1','origin',s);if(git('rev-parse',s+'^{commit}').trim()!==s)throw Error('Invalid fetched SHA');}
function entriesBetween(a,b){
 if(!sha(a)||!sha(b))throw Error('Invalid repair source');
 const raw=git('diff','--name-status','--no-renames','-z',a,b,'--').split('\0').filter(Boolean);
 if(raw.length%2)throw Error('Unexpected Git diff');
 const entries=[];
 for(let i=0;i<raw.length;i+=2)entries.push({status:raw[i],path:raw[i+1]});
 return entries;
}
function candidateRun(run,repo,head){
 return run&&id(run.id)&&sha(run.head_sha)&&(!head||run.head_sha===head)&&run.head_repository?.full_name===repo&&run.path==='.github/workflows/android-build.yml'&&
  /^(?:feature\/android-|work\/memento-)/.test(run.head_branch||'')&&/^Android candidate(?: |$)/.test(run.display_title||'')&&
  ['push','workflow_dispatch'].includes(run.event)&&run.status==='completed'&&['success','failure'].includes(run.conclusion);
}
const runPath=(repo,run)=>'repos/'+repo+'/actions/runs/'+run;
function jobsFor(repo,run,head){
 const j=api(runPath(repo,run)+'/jobs?filter=latest&per_page=100');
 if(!sha(head)||!Array.isArray(j.jobs)||j.total_count!==j.jobs.length||j.jobs.some(job=>job.head_sha!==head))throw Error('Incomplete jobs');
 return j.jobs;
}
function artifactFor(repo,run,name){
 const a=api(runPath(repo,run)+'/artifacts?per_page=100');
 if(!Array.isArray(a.artifacts)||a.total_count!==a.artifacts.length)throw Error('Incomplete artifacts');
 const matches=a.artifacts.filter(x=>x.name===name&&!x.expired);
 if(matches.length!==1||!id(matches[0].id))throw Error('Required artifact missing: '+name);
 return matches[0];
}
function download(repo,run,name,fn){
 const folder=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'memento-repair-'));
 try{command('gh',['run','download',String(run),'--repo',repo,'--name',name,'--dir',folder]);return fn(folder);}
 finally{fs.rmSync(folder,{recursive:true,force:true});}
}
function verifyApk(repo,run,source,baseline,version){
 const artifact=artifactFor(repo,run,'memento-android-release');
 return download(repo,run,'memento-android-release',folder=>{
  const read=name=>fs.readFileSync(path.join(folder,name),'utf8').trim();
  const tree=git('rev-parse',source+'^{tree}').trim();
  if(read('candidate-tree.txt')!==tree||read('candidate-base.txt')!==baseline||read('candidate-version.txt')!==version)throw Error('Prior APK provenance mismatch');
  const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(folder,'Memento-release.apk'))).digest('hex');
  if(read('Memento-release.apk.sha256')!==digest+'  Memento-release.apk')throw Error('Prior APK checksum mismatch');
  return {tree,digest,artifactId:artifact.id};
 });
}
function context(){
 const {GITHUB_REPOSITORY:repo,GITHUB_SHA:target,BASELINE:baseline,REQUIRED_JOBS:raw}=process.env;
 const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
 const required=JSON.parse(raw||'null');
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo||'')||!sha(target)||!sha(baseline)||!versionOK(version)||!Array.isArray(required)||!required.includes('plan')||!required.includes('preview'))throw Error('Invalid repair context');
 return {repo,target,baseline,version,required};
}
function writeOutputs(values){fs.appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(values).map(([k,v])=>k+'='+v+'\n').join(''));}
function select(){
 const c=context();let runs;
 try{runs=api('repos/'+c.repo+'/actions/workflows/android-build.yml/runs?per_page=30').workflow_runs;}catch(e){console.log('Previous evidence unavailable; normal full candidate.');return;}
 if(!Array.isArray(runs)){console.log('Previous candidate inventory unavailable; normal full candidate.');return;}
 for(const run of runs){
  if(!candidateRun(run,c.repo)||run.head_sha===c.target||run.head_branch!==process.env.GITHUB_REF_NAME)continue;
  try{
   fetchCommit(run.head_sha);
   const entries=entriesBetween(run.head_sha,c.target);
   if(!changedDomains(entries,c.version))continue;
   const domains=repairPlan(entries,c.version,c.required,jobsFor(c.repo,run.id,run.head_sha));
   if(!domains)continue;
   const apk=verifyApk(c.repo,run.id,run.head_sha,c.baseline,c.version);
   const proof={schema:1,sourceRun:run.id,sourceSha:run.head_sha,sourceTree:apk.tree,apkHash:apk.digest,artifactId:apk.artifactId,targetSha:c.target,baseline:c.baseline,version:c.version,domains};
   fs.writeFileSync('candidate-repair.json',JSON.stringify(proof,null,2)+'\n');
   writeOutputs({repair_run:String(run.id),repair_domains:JSON.stringify(domains)});
   console.log('Reusing unaffected actual jobs and signed APK of run '+run.id+'; rerun domains: '+domains.join(', '));
   return;
  }catch(e){console.log('Prior run '+run.id+' not reusable: '+e.message.split('\n')[0]);}
 }
 console.log('No verified isolated test repair; normal full candidate.');
}
function verify(candidateId,candidateSha){
 const c=context();
 if(!id(candidateId)||!sha(candidateSha))throw Error('Invalid repaired candidate');
 const candidate=api(runPath(c.repo,candidateId));
 if(!candidateRun(candidate,c.repo,candidateSha)||candidate.conclusion!=='success')throw Error('Repair candidate not successful');
 const proof=download(c.repo,candidateId,'memento-repair-proof',dir=>JSON.parse(fs.readFileSync(path.join(dir,'candidate-repair.json'),'utf8')));
 if(proof.schema!==1||proof.targetSha!==candidateSha||proof.baseline!==c.baseline||proof.version!==c.version||!id(proof.sourceRun)||proof.sourceRun===candidateId||!sha(proof.sourceSha)||!sha(proof.sourceTree)||!hash(proof.apkHash)||!id(proof.artifactId))throw Error('Invalid repair proof');
 const source=api(runPath(c.repo,proof.sourceRun));
 if(!candidateRun(source,c.repo,proof.sourceSha)||source.head_branch!==candidate.head_branch)throw Error('Invalid prior candidate run');
 fetchCommit(proof.sourceSha);fetchCommit(candidateSha);
 const selected=repairPlan(entriesBetween(proof.sourceSha,candidateSha),c.version,c.required,jobsFor(c.repo,proof.sourceRun,proof.sourceSha));
 if(!selected||JSON.stringify(selected)!==JSON.stringify(proof.domains))throw Error('Repair scope mismatch');
 const actual=jobsFor(c.repo,candidateId,candidateSha);
 if(!successful(actual,'plan',[coreStep,'Validate repaired candidate bundle contracts','Upload repair provenance'])||!selected.every(d=>successful(actual,'domain-qa ('+d+')',[domainStep])))throw Error('Repaired candidate lacks actual required jobs');
 const apk=verifyApk(c.repo,proof.sourceRun,proof.sourceSha,c.baseline,c.version);
 if(apk.tree!==proof.sourceTree||apk.digest!==proof.apkHash||apk.artifactId!==proof.artifactId)throw Error('Reused APK changed');
 console.log(JSON.stringify({source_run:proof.sourceRun,source_tree:apk.tree,apk_source_sha:proof.sourceSha,apk_hash:apk.digest}));
}
if(require.main===module){
 try{
  const [mode,a,b]=process.argv.slice(2);
  if(mode==='--check-pre'||mode==='--check-candidate'){
   const candidate=mode==='--check-candidate';
   const run=Number(candidate?a:process.env.GITHUB_RUN_ID),head=candidate?b:process.env.GITHUB_SHA;
   if(!id(run)||!sha(head))throw Error('Missing release identity');
   const required=JSON.parse(candidate?process.env.REQUIRED_JOBS:process.env.PRE_JOBS);
   verifyPreJobs(required,jobsFor(process.env.GITHUB_REPOSITORY,run,head),head);
  }else if(mode==='--select')select();
  else if(mode==='--verify')verify(Number(a),b);
  else if(mode==='--compatible'){
   const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
   if(!changedDomains(entriesBetween(a,b),version))throw Error('APK source is not an isolated domain test repair');
  }else throw Error('Unknown repair mode');
 }catch(e){console.error('Android repair evidence: '+e.message);process.exitCode=1;}
}
module.exports={verifyPreJobs,changedDomains,repairPlan,successful,candidateRun};
