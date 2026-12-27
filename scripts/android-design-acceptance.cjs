'use strict';
// A review receipt is separate from historical screenshot diagnostics.
// Only publication requires an accepted receipt; development/candidate QA stays runnable.
const {life,finance}=require('./android-qa-matrix.cjs');
const scopes=Object.freeze({
 'start:welcome':['overview','actions'],
 'start:pin':['locked','error'],
 'life:today':['overview','empty','many','menu','note','capture','editor'],
 'life:tasks':['overview','filter','menu','editor','checklist','timer'],
 'life:agenda':['overview','menu','editor','short-editor'],
 'life:groceries':['overview','purchases','editor'],
 'life:wishes':['overview','manage','editor','trash'],
 'life:notes':['portal','sort','portal-editor','cover','note-editor','recipe','followup'],
 'life:fitness':['overview','program','active','rest','insights','editor'],
 'life:quality':['overview','sleep','mental','physical','meditation','selfcare','food','sport','journal','journal-options'],
 'life:backup':['overview','personal','privacy','appearance','backup','restore','trash','assistant'],
 'finance:dashboard':['overview','chart','detail'],
 'finance:transactions':['overview','filters','empty','editor','details'],
 'finance:analysis':['overview','filters','detail'],
 'finance:budgets':['overview','controls','editor'],
 'finance:accounts':['overview','settings','reconcile'],
 'finance:planning':['payments','goals','editor','scenario'],
 'finance:smartbuy':['question','requirements','compare','choice'],
 'finance:moneycoach':['overview','context','result'],
 'finance:receipts':['input','check','link','import-error'],
 'finance:settings':['overview','personal','categories','salary','salary-confirm','privacy','backup']
});
const expected=[...life.map(x=>'life:'+x),...finance.map(x=>'finance:'+x)];
if(expected.some(x=>!scopes[x])||Object.keys(scopes).filter(x=>!x.startsWith('start:')).length!==expected.length)throw Error('Android acceptance scope no longer matches navigation matrix');
const receiptPath='docs/design-review/android-acceptance.json';
const hex=(s,n)=>typeof s==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(s);
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const safePath=s=>nonempty(s)&&!s.startsWith('/')&&!s.includes('\\')&&s.split('/').every(p=>p&&p!=='.'&&p!=='..');
function template(){return {version:1,candidate:null,scopes:Object.fromEntries(Object.entries(scopes).map(([scope,states])=>[scope,Object.fromEntries(states.map(state=>[state,null]))]))};}
function entries(record){
 if(record?.version!==1||!record.scopes||Object.keys(record.scopes).length!==Object.keys(scopes).length)throw Error('Invalid Android review receipt schema');
 const missing=[],rows=[];
 for(const [scope,states] of Object.entries(scopes)){
  const group=record.scopes[scope];
  if(!group||Object.keys(group).length!==states.length){missing.push(scope+' (state coverage)');continue;}
  for(const state of states){
   const row=group[state],label=scope+'/'+state;
   if(row?.status!=='GESLAAGD'){missing.push(label);continue;}
   if(!nonempty(row.reviewer)||!nonempty(row.approval)||!nonempty(row.reviewedAt)||!Number.isFinite(Date.parse(row.reviewedAt)))throw Error('Missing traceable review/approval: '+label);
   if(row.viewport?.width!==393||![852,430].includes(row.viewport?.height)||(state==='short-editor'&&row.viewport.height!==430))throw Error('Wrong reviewed viewport: '+label);
   if(!Array.isArray(row.references)||!row.references.length||!row.references.some(r=>/\.(html|png|jpe?g|webp)$/i.test(r.path||'')))throw Error('Missing frozen visual reference: '+label);
   for(const r of row.references)if(!safePath(r.path)||!r.path.startsWith('docs/design-review/')||!hex(r.sha256,64)||r.path===receiptPath)throw Error('Invalid reference provenance: '+label);
   if(!positive(row.evidence?.artifactId)||!safePath(row.evidence?.path)||!/\.(png|jpe?g)$/i.test(row.evidence.path)||!hex(row.evidence.sha256,64))throw Error('Missing screenshot provenance: '+label);
   rows.push({label,...row});
  }
 }
 if(missing.length)throw Error('NIET GEVERIFIEERD: '+missing.length+' required design states: '+missing.join(', '));
 const c=record.candidate;
 if(!hex(c?.sha,40)||!hex(c.sourceDigest,64)||!positive(c.runId))throw Error('Missing exact reviewed candidate');
 return rows;
}
function verify(record,proof){
 const rows=entries(record),c=record.candidate;
 if(c.sourceDigest!==proof.currentDigest||c.sourceDigest!==proof.reviewedDigest)throw Error('Reviewed product tree differs from release tree');
 const run=proof.run;
 if(run?.id!==c.runId||run.head_sha!==c.sha||run.conclusion!=='success'||run.head_repository?.full_name!==proof.repository||!['.github/workflows/settings-bundle-qa.yml','.github/workflows/android-build.yml'].includes(run.path))throw Error('Review must cite a successful QA run of the exact candidate');
 if(!proof.integratedQA)throw Error('Review run did not complete the required integrated QA');
 const refs=new Map(),shots=new Map(),seen=new Set();
 for(const row of rows){
  for(const ref of row.references){
   const key=ref.path;
   if(!refs.has(key))refs.set(key,proof.referenceHashes(key));
   const hashes=refs.get(key);
   if(hashes.current!==ref.sha256||hashes.reviewed!==ref.sha256)throw Error('Frozen reference changed: '+row.label+' '+key);
  }
  const e=row.evidence,key=e.artifactId+':'+e.path;
  if(seen.has(key))throw Error('Screenshot reused for distinct required states: '+row.label);
  seen.add(key);
  if(!shots.has(key))shots.set(key,proof.screenshotHash(e.artifactId,e.path));
  if(shots.get(key)!==e.sha256)throw Error('Screenshot unavailable or changed: '+row.label);
 }
 return rows.length;
}
function cli(){
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
 const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
 const git=(...args)=>cp.execFileSync('git',args,{maxBuffer:32*1024*1024});
 const productDigest=ref=>hash(git('ls-tree','-r','-z','--full-tree',ref).toString().split('\0').filter(line=>{
  const p=line.split('\t')[1]||'';
  return p&&!/^(?:docs\/|tests\/|\.agents\/|\.github\/|AGENTS\.md$|LEESMIJ\.txt$)/.test(p);
 }).join('\0'));
 if(process.argv.includes('--template')){console.log(JSON.stringify(template(),null,2));return;}
 if(process.argv.includes('--digest')){console.log(productDigest('HEAD'));return;}
 const record=JSON.parse(fs.readFileSync(receiptPath,'utf8'));
 entries(record); // Reject incomplete/failed acceptance before any download or GitHub call.
 const c=record.candidate,repository=process.env.GITHUB_REPOSITORY;
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository||''))throw Error('Release repository unavailable');
 const gh=(...args)=>JSON.parse(cp.execFileSync('gh',args,{encoding:'utf8',maxBuffer:16*1024*1024}));
 const api=endpoint=>gh('api','repos/'+repository+'/'+endpoint);
 const run=api('actions/runs/'+c.runId);
 const jobs=api('actions/runs/'+c.runId+'/jobs?filter=latest&per_page=100').jobs||[];
 const artifacts=api('actions/runs/'+c.runId+'/artifacts?per_page=100').artifacts||[];
 const integratedQA=run.path==='.github/workflows/settings-bundle-qa.yml'
  ?jobs.some(j=>j.conclusion==='success'&&j.steps?.some(s=>s.name==='Integrated Android workpackage migration and core verification'&&s.conclusion==='success')&&j.steps?.some(s=>s.name==='Existing Android bundle contracts and all main navigation routes (one viewport)'&&s.conclusion==='success'))
  :['plan','preview','browser-qa','native-qa'].every(name=>jobs.some(j=>j.name===name&&j.conclusion==='success'));
 try{git('cat-file','-e',c.sha+'^{commit}');}catch{git('fetch','--depth=1','origin',c.sha);}
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'memento-design-')),dirs=new Map();
 try{
  const count=verify(record,{
   currentDigest:productDigest('HEAD'),reviewedDigest:productDigest(c.sha),repository,run,integratedQA,
   referenceHashes:p=>({current:hash(git('show','HEAD:'+p)),reviewed:hash(git('show',c.sha+':'+p))}),
   screenshotHash:(id,p)=>{
    const a=artifacts.find(x=>x.id===id&&!x.expired);
    if(!a)throw Error('Review artifact expired or missing: '+id);
    if(!dirs.has(id)){
     const dir=path.join(temp,String(id));fs.mkdirSync(dir);
     cp.execFileSync('gh',['run','download',String(c.runId),'--repo',repository,'--name',a.name,'--dir',dir],{stdio:'inherit'});
     dirs.set(id,dir);
    }
    const dir=dirs.get(id),file=fs.realpathSync(path.join(dir,p));
    if(!file.startsWith(dir+path.sep)||!fs.statSync(file).isFile())throw Error('Unsafe evidence path');
    return hash(fs.readFileSync(file));
   }
  });
  console.log('Android design acceptance verified: '+count+' reviewed states, exact product tree, frozen references and retained screenshot bytes.');
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module){try{cli()}catch(e){console.error('Android publication blocked: '+e.message);process.exitCode=1;}}
module.exports={scopes,template,entries,verify};
