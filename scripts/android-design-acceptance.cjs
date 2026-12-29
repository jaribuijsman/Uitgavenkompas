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
 'finance:planning':['payments','editor'],
 'finance:goals':['overview','editor'],
 'finance:smartbuy':['question','requirements','compare','choice'],
 'finance:moneycoach':['overview','context','result','scenario'],
 'finance:receipts':['input','check','link','import-error'],
 'finance:settings':['overview','personal','categories','salary','salary-confirm','privacy','backup','account-management','account-detail','account-reconcile','account-history','month-closure']
});
const expected=[...life.map(x=>'life:'+x),...finance.map(x=>'finance:'+x)];
if(expected.some(x=>!scopes[x])||Object.keys(scopes).filter(x=>!x.startsWith('start:')).length!==expected.length)throw Error('Android acceptance scope no longer matches navigation matrix');
const receiptPath='docs/design-review/android-acceptance.json';
const hex=(s,n)=>typeof s==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(s);
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const safePath=s=>nonempty(s)&&!s.startsWith('/')&&!s.includes('\\')&&s.split('/').every(p=>p&&p!=='.'&&p!=='..');
// Unknown/shared dependencies are deliberately global. Only proven scoped owners are narrower.
// Android prepare-android-web replaces asset URL query strings and sw.js unconditionally.
const nonRuntime=p=>/^(?:docs\/|tests\/|\.agents\/|\.github\/|AGENTS\.md$|LEESMIJ\.txt$)/.test(p)||p==='scripts/android-design-acceptance.cjs';
function affects(label,p){
 const scope=label.split('/')[0];
 if(['assets/memento-knowledge-portal.js','tests/helpers/knowledge-portal-browser-checks.cjs','tests/knowledge-v2-browser.cjs','tests/knowledge-workspace-browser.cjs'].includes(p))return scope==='life:notes';
 if(p==='assets/memento-finance-periods.css'||p==='tests/helpers/finance-periods-browser-checks.cjs')return scope.startsWith('finance:')||scope==='life:backup';
 return true;
}
function visualCondition(p){
 return p==='playwright.config.cjs'||p==='.github/workflows/settings-bundle-qa.yml'||p==='.github/workflows/android-build.yml'||(p.startsWith('tests/')&&!/\.test\.cjs$/.test(p));
}
function scopeEntries(tree,label,conditions,read){
 return tree.filter(({path:p})=>affects(label,p)&&(conditions?visualCondition(p):!nonRuntime(p)&&p!=='sw.js')).map(({path:p,identity})=>{
  if(p==='index.html'&&!conditions)return [p,read(p).replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'])(\.\/assets\/[^"'?\s<>]+)(?:\?[^"'\s<>]*)?(["'])/gi,'$1$2$3')];
  return [p,identity];
 });
}
const labels=Object.entries(scopes).flatMap(([scope,states])=>states.map(state=>scope+'/'+state));
const material013=new Set(['life:backup/backup','life:backup/restore','finance:settings/backup','finance:settings/salary','finance:settings/salary-confirm','life:notes/portal']);
function knownMaterial(label,baselineSha){return baselineSha==='6996759e500db92294894e2f258f3f9a6575207b'&&material013.has(label);}
function template(){return {version:2,scopes:Object.fromEntries(Object.entries(scopes).map(([scope,states])=>[scope,Object.fromEntries(states.map(state=>[state,null]))]))};}
function candidate(c,label){
 if(!hex(c?.sha,40)||!hex(c.sourceDigest,64)||!positive(c.runId))throw Error('Missing exact reviewed candidate: '+label);
}
function shot(e,label){
 if(!positive(e?.artifactId)||!safePath(e?.path)||!/\.(png|jpe?g)$/i.test(e.path)||!hex(e.sha256,64))throw Error('Missing screenshot provenance: '+label);
}
function requiredLabels(proof){
 if(!hex(proof.baselineSha,40))throw Error('Missing verified published Android baseline');
 return labels.filter(label=>knownMaterial(label,proof.baselineSha)||proof.runtime(label,'HEAD')!==proof.runtime(label,proof.baselineSha));
}
function entries(record,proof){
 if(record?.version!==2||!record.scopes||Object.keys(record.scopes).length!==Object.keys(scopes).length)throw Error('Invalid Android review receipt schema');
 const required=new Set(requiredLabels(proof)),missing=[],rows=[];
 for(const [scope,states] of Object.entries(scopes)){
  const group=record.scopes[scope];
  if(!group||Object.keys(group).length!==states.length||states.some(s=>!Object.prototype.hasOwnProperty.call(group,s)))throw Error('Invalid state coverage: '+scope);
  for(const state of states){
   const row=group[state],label=scope+'/'+state;
   if(row?.status==='AFGEKEURD')throw Error('AFGEKEURD: '+label);
   if(row!==null&&!['GESLAAGD','ONGEWIJZIGD','NIET GEVERIFIEERD'].includes(row?.status))throw Error('Invalid state status: '+label);
   if(!required.has(label))continue;
   if(!['GESLAAGD','ONGEWIJZIGD'].includes(row?.status)){missing.push(label);continue;}
   if(!nonempty(row.reviewer)||!nonempty(row.reviewedAt)||!Number.isFinite(Date.parse(row.reviewedAt)))throw Error('Missing traceable review: '+label);
   const reviewHeights=(scope==='life:backup'||scope==='finance:settings')?[800,852,430]:[852,430];
   if(row.viewport?.width!==393||!reviewHeights.includes(row.viewport?.height)||(state==='short-editor'&&row.viewport.height!==430))throw Error('Wrong reviewed viewport: '+label);
   candidate(row.candidate,label);shot(row.evidence,label);
   if(row.status==='GESLAAGD'){
    if(!nonempty(row.approval))throw Error('Missing traceable approval: '+label);
    if(!Array.isArray(row.references)||!row.references.length||!row.references.some(r=>/\.(html|png|jpe?g|webp)$/i.test(r.path||'')))throw Error('Missing frozen visual reference: '+label);
    for(const r of row.references)if(!safePath(r.path)||!r.path.startsWith('docs/design-review/')||!hex(r.sha256,64)||r.path===receiptPath)throw Error('Invalid reference provenance: '+label);
   }else{
    // Equivalence is not approval. A known material change cannot use this route.
    if(knownMaterial(label,proof.baselineSha))throw Error('Material change requires approved reference: '+label);
    if(!nonempty(row.reason)||!nonempty(row.fixture)||row.interactionVerified!==true)throw Error('Missing technical equivalence review: '+label);
    candidate(row.before?.candidate,label);shot(row.before?.evidence,label);
    if(row.before.candidate.sha!==proof.baselineSha||row.before.evidence.sha256!==row.evidence.sha256)throw Error('Technical equivalence requires identical real before/after screenshots: '+label);
   }
   rows.push({...row,label});
  }
 }
 if(missing.length)throw Error('NIET GEVERIFIEERD: '+missing.length+' affected design states: '+missing.join(', '));
 return rows;
}
function verify(record,proof){
 const rows=entries(record,proof),refs=new Map(),shots=new Map(),seen=new Set();
 function validateCandidate(c,label){
  if(c.sourceDigest!==proof.sourceDigest(c.sha))throw Error('Reviewed product tree differs from recorded tree: '+label);
  const run=proof.runFor(c.runId);
  if(run?.id!==c.runId||run.head_sha!==c.sha||run.conclusion!=='success'||run.head_repository?.full_name!==proof.repository||!['.github/workflows/settings-bundle-qa.yml','.github/workflows/android-build.yml'].includes(run.path))throw Error('Review must cite a successful QA run of the exact candidate: '+label);
  if(!proof.qaFor(c.runId,label))throw Error('Review run lacks required Android QA for state: '+label);
 }
 function validateShot(c,e,label){
  const key=c.runId+':'+e.artifactId+':'+e.path;
  if(seen.has(key))throw Error('Screenshot reused for distinct required states: '+label);
  seen.add(key);
  if(!shots.has(key))shots.set(key,proof.screenshotHash(c.runId,e.artifactId,e.path));
  if(shots.get(key)!==e.sha256)throw Error('Screenshot unavailable or changed: '+label);
 }
 let accepted=0,equivalent=0;
 for(const row of rows){
  const c=row.candidate,label=row.label;
  validateCandidate(c,label);
  if(proof.runtime(label,'HEAD')!==proof.runtime(label,c.sha)||proof.conditions(label,'HEAD')!==proof.conditions(label,c.sha))throw Error('Reviewed state source or QA conditions changed: '+label);
  validateShot(c,row.evidence,label);
  if(row.status==='GESLAAGD'){
   for(const ref of row.references){
    const key=c.sha+':'+ref.path;
    if(!refs.has(key))refs.set(key,proof.referenceHashes(c.sha,ref.path));
    const hashes=refs.get(key);
    if(hashes.current!==ref.sha256||hashes.reviewed!==ref.sha256)throw Error('Frozen reference changed: '+label+' '+ref.path);
   }
   accepted++;
  }else{
   const b=row.before.candidate;
   validateCandidate(b,label);
   if(proof.conditions(label,b.sha)!==proof.conditions(label,c.sha))throw Error('Before/after QA conditions differ: '+label);
   validateShot(b,row.before.evidence,label);
   equivalent++;
  }
 }
 return {accepted,equivalent,unaffected:labels.length-rows.length};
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
 const record=JSON.parse(fs.readFileSync(receiptPath,'utf8')),repository=process.env.GITHUB_REPOSITORY;
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository||''))throw Error('Release repository unavailable');
 const gh=(...args)=>JSON.parse(cp.execFileSync('gh',args,{encoding:'utf8',maxBuffer:16*1024*1024}));
 const api=endpoint=>gh('api','repos/'+repository+'/'+endpoint);
 const releases=api('releases?per_page=100');
 const published=releases.filter(r=>!r.draft&&!r.prerelease&&/^android-v\d+\.\d+\.\d+$/.test(r.tag_name)&&r.assets?.some(a=>a.name==='Memento-release.apk'&&a.state==='uploaded')&&r.assets?.some(a=>a.name==='Memento-release.apk.sha256'&&a.state==='uploaded')).sort((a,b)=>{
  const x=a.tag_name.slice(9).split('.').map(Number),y=b.tag_name.slice(9).split('.').map(Number);
  return y[0]-x[0]||y[1]-x[1]||y[2]-x[2];
 })[0];
 if(!published)throw Error('No verified published Android baseline');
 git('fetch','--depth=1','origin','refs/tags/'+published.tag_name);
 const baselineSha=git('rev-parse','FETCH_HEAD^{commit}').toString().trim();
 const fetched=new Set(['HEAD',baselineSha]),trees=new Map(),digests=new Map(),sourceDigests=new Map(),runs=new Map(),jobs=new Map(),artifacts=new Map(),texts=new Map();
 function ensure(ref){
  if(fetched.has(ref))return;
  try{git('cat-file','-e',ref+'^{commit}');}catch{git('fetch','--depth=1','origin',ref);}
  fetched.add(ref);
 }
 function fingerprint(label,ref,conditions){
  ensure(ref);const key=ref+':'+label.split('/')[0]+':'+conditions;
  if(!digests.has(key)){
   if(!trees.has(ref))trees.set(ref,git('ls-tree','-r','-z','--full-tree',ref).toString().split('\0').filter(Boolean).map(line=>{const i=line.indexOf('\t');return {path:line.slice(i+1),identity:line.slice(0,i)};}));
   digests.set(key,hash(JSON.stringify(scopeEntries(trees.get(ref),label,conditions,p=>{
    const k=ref+':'+p;if(!texts.has(k))texts.set(k,git('show',k).toString());return texts.get(k);
   }))));
  }
  return digests.get(key);
 }
 const proof={repository,baselineSha,runtime:(label,ref)=>fingerprint(label,ref,false),conditions:(label,ref)=>fingerprint(label,ref,true),
  sourceDigest:ref=>{ensure(ref);if(!sourceDigests.has(ref))sourceDigests.set(ref,productDigest(ref));return sourceDigests.get(ref);},
  runFor:id=>{if(!runs.has(id))runs.set(id,api('actions/runs/'+id));return runs.get(id);},
  qaFor:(id,label)=>{
   if(!jobs.has(id))jobs.set(id,api('actions/runs/'+id+'/jobs?filter=latest&per_page=100').jobs||[]);
   const list=jobs.get(id),run=proof.runFor(id);
   if(run.path==='.github/workflows/android-build.yml'){
    const ok=name=>list.some(j=>j.name===name&&j.conclusion==='success');
    if(!['plan','preview','browser-qa (primary-393)','native-qa (platform)','native-qa (mindfulness)','domain-qa (storage)'].every(ok))return false;
    if(label.startsWith('life:notes/'))return ok('domain-qa (knowledge)');
    if(label.startsWith('life:fitness/'))return ok('domain-qa (fitness)');
    if(label.startsWith('life:today/')||label.startsWith('life:tasks/')||label.startsWith('life:agenda/'))return ok('domain-qa (day)');
    if(label.startsWith('life:backup/')||label.startsWith('finance:settings/'))return ok('domain-qa (settings)');
    return true;
   }
   const step=name=>list.some(j=>j.conclusion==='success'&&j.steps?.some(s=>s.name===name&&s.conclusion==='success'));
   if(step('Validate shared core and migration contracts')&&step('Primary phone journeys')&&step('Verify current screenshot coverage'))return true;
   if(step('Integrated Android workpackage migration and core verification')&&step('Existing Android bundle contracts and all main navigation routes (one viewport)'))return true;
   if(label.startsWith('life:notes/'))return step('Current Knowledge portal and approved geometry (Android bundle)');
   if(label.startsWith('life:backup/')||label.startsWith('finance:settings/'))return step('Actual generated Android bundle settings journeys at 393px');
   return false;
  },
  referenceHashes:(ref,p)=>({current:hash(git('show','HEAD:'+p)),reviewed:hash(git('show',ref+':'+p))})
 };
 if(process.argv.includes('--affected')){console.log(JSON.stringify({baselineSha,required:requiredLabels(proof)},null,2));return;}
 entries(record,proof);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'memento-design-')),dirs=new Map();
 try{
  proof.screenshotHash=(runId,id,p)=>{
   if(!artifacts.has(runId))artifacts.set(runId,api('actions/runs/'+runId+'/artifacts?per_page=100').artifacts||[]);
   const a=artifacts.get(runId).find(x=>x.id===id&&!x.expired);
   if(!a)throw Error('Review artifact expired or missing: '+id);
   const key=runId+':'+id;
   if(!dirs.has(key)){
    const dir=path.join(temp,String(runId)+'-'+id);fs.mkdirSync(dir);
    cp.execFileSync('gh',['run','download',String(runId),'--repo',repository,'--name',a.name,'--dir',dir],{stdio:'inherit'});
    dirs.set(key,dir);
   }
   const dir=dirs.get(key),file=fs.realpathSync(path.join(dir,p));
   if(!file.startsWith(dir+path.sep)||!fs.statSync(file).isFile())throw Error('Unsafe evidence path');
   return hash(fs.readFileSync(file));
  };
  const counts=verify(record,proof);
  console.log('Android design acceptance verified: '+counts.accepted+' accepted, '+counts.equivalent+' proven visually unchanged, '+counts.unaffected+' unaffected states. No implied acceptance of unaffected states.');
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module){try{cli()}catch(e){console.error('Android publication blocked: '+e.message);process.exitCode=1;}}
module.exports={scopes,labels,template,entries,verify,scopeEntries,requiredLabels};
