'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const {sourceDigest,readReceipt,validateReceipt,checkWorkpackage,runPrototype,checkPrototype}=require('../scripts/quality-gates.cjs');
const version='0.7.38',baseline='a'.repeat(40),digest='b'.repeat(64),context={version,baseline,digest,mode:'release'};
const pass=()=>({status:'pass',evidence:['fixture evidence']});
const record=()=>({schema:1,version,baseline,sourceDigest:digest,scope:'fictional fixture',authorization:'fixture',blockers:[],review:{kind:'self',evidence:'fixture review'},gates:{preparation:pass(),design:pass(),delivery:pass(),visual:pass()}});
const block=r=>'```quality-gate\n'+JSON.stringify(r)+'\n```\n';
test('requires exactly one parseable receipt',()=>{
 assert.deepEqual(readReceipt(block(record())),record());
 for(const text of ['',block(record())+block(record()),'```quality-gate\n{bad}\n```\n'])assert.throws(()=>readReceipt(text));
});
test('rejects stale version, baseline, source, missing review and blockers',()=>{
 assert.equal(validateReceipt(record(),context),true);
 const remote=record();delete remote.sourceDigest;remote.sourceCommit='c'.repeat(40);
 assert.throws(()=>validateReceipt(remote,context),/mismatch/);
 assert.equal(validateReceipt(remote,{...context,sourceCommitDigest:digest}),true);
 assert.throws(()=>validateReceipt({...remote,sourceDigest:digest},{...context,sourceCommitDigest:digest}),/mismatch/);
 assert.throws(()=>validateReceipt(record(),{...context,mode:'unknown'}),/context/);
 for(const change of [{version:'0.7.39'},{baseline:'c'.repeat(40)},{sourceDigest:'d'.repeat(64)},{scope:''},{authorization:''},{review:null},{blockers:['unresolved']},{blockers:null},{gates:{}},{schema:2}])assert.throws(()=>validateReceipt({...record(),...change},context));
});
test('each mandatory gate requires evidence; pending is candidate-only and exceptions need an explicit reference',()=>{
 for(const key of ['preparation','design','delivery','visual']){
  const r=record();r.gates[key]={status:'pass',evidence:[]};assert.throws(()=>validateReceipt(r,context));
  r.gates[key]={status:'fail',evidence:['fixture']};assert.throws(()=>validateReceipt(r,context));
 }
 const r=record();r.gates.visual={status:'pending',evidence:['await candidate visual review']};
 assert.equal(validateReceipt(r,{...context,mode:'candidate'}),true);assert.throws(()=>validateReceipt(r,context));
 r.gates.visual={status:'exception',evidence:['unverified']};assert.throws(()=>validateReceipt(r,context));
 r.gates.visual.approval='explicit fixture exception';assert.equal(validateReceipt(r,context),true);
 r.gates.preparation={status:'not-applicable',evidence:['fixture']};assert.throws(()=>validateReceipt(r,context));
});
test('Quick requires authorization and actual visual evidence',()=>{
 const r=record(),fast={...context,mode:'fast-release'};
 r.gates.visual={status:'pending',evidence:['scheduled exact-source post-release QA']};
 assert.throws(()=>validateReceipt(r,fast),/Quick Release choice/);
 r.releaseStrategy='quick';r.releaseStrategyApproval='explicit fixture choice';
 assert.throws(()=>validateReceipt(r,fast),/visual/);
 assert.throws(()=>validateReceipt(r,context),/visual/);
 r.gates.visual={status:'not-applicable',evidence:['UI']};
 assert.throws(()=>validateReceipt(r,fast),/visual/);
 assert.throws(()=>validateReceipt(r,{...context,visualRequired:true}),/visual/);
 assert(validateReceipt(r,context));
 r.gates.visual=pass();assert.equal(validateReceipt(r,fast),true);
 for(const key of ['preparation','design','delivery']){
  const invalid=structuredClone(r);invalid.gates[key]={status:'pending',evidence:['fixture']};
  assert.throws(()=>validateReceipt(invalid,fast));
 }
 assert.throws(()=>validateReceipt({...r,blockers:['known failure']},fast),/blockers/);
 assert.throws(()=>validateReceipt({...r,sourceDigest:'f'.repeat(64)},fast),/mismatch/);
 assert.throws(()=>validateReceipt({...r,releaseStrategyApproval:''},fast),/Quick Release choice/);
});
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quality-gates-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('committed tree digest excludes only current narrative files; changed code or QA invalidates evidence',t=>{
 const cwd=temp(t),git=(...args)=>cp.execFileSync('git',args,{cwd,stdio:'ignore'}),write=(p,s)=>fs.writeFileSync(path.join(cwd,p),s),commit=()=>{git('add','.');git('commit','-qm','fixture');};
 git('init','-q');git('config','user.email','qa@example.invalid');git('config','user.name','QA');fs.mkdirSync(path.join(cwd,'docs'));
 write('package.json',JSON.stringify({version}));write('app.js','old');write('test.cjs','old');commit();
 const original=sourceDigest(cwd),r={...record(),sourceDigest:original};
 write('docs/WORKPACKAGE-'+version+'.md',block(r));write('docs/TECHNISCHE_ROADMAP.md','progress');commit();
 assert.equal(sourceDigest(cwd),original);assert.equal(checkWorkpackage(cwd,baseline,'release'),true);
 write('docs/TECHNISCHE_ROADMAP.md','more progress');commit();assert.equal(checkWorkpackage(cwd,baseline,'release'),true);
 for(const file of ['app.js','test.cjs','docs/WORKPACKAGE-0.7.37.md']){
  const target=path.join(cwd,file),old=fs.existsSync(target)?fs.readFileSync(target):null;
  write(file,'changed');commit();assert.throws(()=>checkWorkpackage(cwd,baseline,'release'),/mismatch/);
  if(old===null)fs.unlinkSync(target);else write(file,old);commit();assert.equal(checkWorkpackage(cwd,baseline,'release'),true);
 }
});
test('prototype command records actual outcome; final HTML and raw log must match',t=>{
 const dir=temp(t),html=path.join(dir,'prototype.html'),report=path.join(dir,'result.json');fs.writeFileSync(html,'<p>fixture</p>');
 assert.equal(runPrototype(html,report,process.execPath,['-e','console.log("fixture test")']),true);
 assert.equal(checkPrototype(html,report),true);assert.throws(()=>runPrototype(html,report,process.execPath,['-e','']),/new report/);
 fs.writeFileSync(html,'<p>changed</p>');assert.throws(()=>checkPrototype(html,report),/changed/);
 fs.writeFileSync(html,'<p>fixture</p>');fs.appendFileSync(report+'.log','tampered');assert.throws(()=>checkPrototype(html,report),/log changed/);
 fs.unlinkSync(report+'.log');assert.throws(()=>checkPrototype(html,report));
});
test('failed command or command modifying the prototype cannot generate a passing report',t=>{
 const dir=temp(t),html=path.join(dir,'prototype.html');fs.writeFileSync(html,'fixture');
 assert.throws(()=>runPrototype(html,path.join(dir,'failed.json'),process.execPath,['-e','process.exit(2)']),/did not complete/);
 assert.throws(()=>runPrototype(html,path.join(dir,'changed.json'),process.execPath,['-e','require("fs").writeFileSync(process.argv[1],"changed")',html]),/changed/);
});

test('GitHub-only agent can cite an exact source commit; shallow CI fetches it and still rejects stale code',t=>{
 const cwd=temp(t),clone=temp(t),git=(dir,...args)=>cp.execFileSync('git',args,{cwd:dir,encoding:'utf8'}).trim();
 git(cwd,'init','-q');git(cwd,'config','user.email','qa@example.invalid');git(cwd,'config','user.name','QA');
 fs.mkdirSync(path.join(cwd,'docs'));fs.writeFileSync(path.join(cwd,'package.json'),JSON.stringify({version}));fs.writeFileSync(path.join(cwd,'app.js'),'original');git(cwd,'add','.');git(cwd,'commit','-qm','source');
 const r=record();delete r.sourceDigest;r.sourceCommit=git(cwd,'rev-parse','HEAD');
 fs.writeFileSync(path.join(cwd,'docs','WORKPACKAGE-'+version+'.md'),block(r));git(cwd,'add','.');git(cwd,'commit','-qm','evidence');
 git(clone,'clone','-q','--depth=1','file://'+cwd,'.');
 assert.equal(checkWorkpackage(clone,baseline,'release'),true);
 fs.writeFileSync(path.join(clone,'app.js'),'changed');git(clone,'config','user.email','qa@example.invalid');git(clone,'config','user.name','QA');git(clone,'add','.');git(clone,'commit','-qm','changed');
 assert.throws(()=>checkWorkpackage(clone,baseline,'release'),/mismatch/);
});

test('compact schema 2 retains source, preflight, explicit visual exceptions and Quick Release authorization',()=>{
 const r=record();delete r.gates;r.schema=2;r.preflight=pass();r.visual=pass();
 assert(validateReceipt(r,context));
 for(const change of [{sourceDigest:'f'.repeat(64)},{blockers:['failure']},{preflight:null},{preflight:{status:'pending',evidence:['fixture']}},{preflight:{status:'pass',evidence:[]}},{visual:null},{gates:record().gates}])assert.throws(()=>validateReceipt({...r,...change},context));
 r.visual={status:'pending',evidence:['scheduled exact-source review']};
 assert(validateReceipt(r,{...context,mode:'candidate'}));assert.throws(()=>validateReceipt(r,context));
 assert.throws(()=>validateReceipt(r,{...context,mode:'fast-release'}));
 r.releaseStrategy='quick';r.releaseStrategyApproval='explicit fixture choice';
 assert.throws(()=>validateReceipt(r,{...context,mode:'fast-release'}),/visual/);
 r.visual=pass();assert(validateReceipt(r,{...context,mode:'fast-release'}));
 r.visual={status:'exception',evidence:['unverified']};assert.throws(()=>validateReceipt(r,context));
 r.visual.approval='explicit fixture exception';assert(validateReceipt(r,context));
});

const {validateManifest,assertRetained,diffStats}=require('../scripts/android-design-acceptance.cjs');
const {visualRequiredPaths}=require('./ci-plan.cjs');
test('visual acceptance rejects missing, stale, mismatched and removed evidence',()=>{
 const id='life:groceries/shop',h='a'.repeat(64),b='b'.repeat(40),ctx={baseline:b,version:'1',paths:['assets/a.js']};
 const q={id,prototypeSha256:h,source:'reference',approval:'approved'},r={...q,kind:'approved',fixture:'fictional',viewport:{width:393,height:852},capture:'shop.png',reference:{path:'docs/design-review/shop.png',sha256:h}};
 const m={version:3,required:[q],references:[r],active:{baseline:b,version:'1',coverage:{'assets/a.js':[id]}}},inspect=()=>({sha256:h,width:393,height:852});
 assert.equal(validateManifest(m,ctx,inspect).length,1);
 for(const bad of [{...m,references:[]},{...m,active:null},{...m,active:{...m.active,coverage:{}}},{...m,references:[{...r,prototypeSha256:'c'.repeat(64)}]}])assert.throws(()=>validateManifest(bad,ctx,inspect));
 assert.throws(()=>validateManifest(m,ctx,()=>({...inspect(),sha256:'c'.repeat(64)})));
 assert.throws(()=>assertRetained(m,{...m,required:[]}));
 assert.throws(()=>assertRetained(m,{...m,references:[]}));
 assert.throws(()=>assertRetained(m,{...m,references:[{...r,capture:'other.png'}]}));
});
test('visual gate detects local and global pixel drift',()=>{
 const mask=new Uint8Array(64*64*4);assert.equal(diffStats(mask,64,64).pass,true);
 mask[3]=255;assert.equal(diffStats(mask,64,64).pass,true);
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)mask[(y*64+x)*4+3]=255;
 const d=diffStats(mask,64,64);assert.ok(d.global<.05);assert.equal(d.pass,false);
 mask.fill(255);assert.equal(diffStats(mask,64,64).pass,false);
});
test('JS, native, CSS and unknown runtime paths require visual evidence',()=>{
 const paths=['assets/a.js','assets/a.css','android/app/src/main/A.java','unknown.bin','docs/a.md','tests/a.cjs','scripts/android-design-acceptance.cjs'];
 assert.deepEqual(visualRequiredPaths(paths,()=>''),paths.slice(0,4));
});

test('visual exception is bound to the exact release, missing states and authorized receipt; references still checked',()=>{
 const id='life:groceries/shop',h='a'.repeat(64),b='b'.repeat(40),ctx={baseline:b,version:'1',paths:['assets/a.js'],exceptionApproval:'explicit acceptance'},q={id,prototypeSha256:h,source:'reference',approval:'approved'};
 const m={version:3,required:[q],references:[],active:{baseline:b,version:'1',coverage:{'assets/a.js':[id]},exception:{approval:ctx.exceptionApproval,ids:[id],reason:'missing comparison'}}};
 assert.deepEqual(validateManifest(m,ctx,()=>{throw Error('no reference')}),[]);
 assert.throws(()=>validateManifest(m,{...ctx,exceptionApproval:undefined},()=>{}));
 assert.throws(()=>validateManifest(m,{...ctx,version:'2'},()=>{}));
 assert.throws(()=>validateManifest({...m,active:{...m.active,exception:{...m.active.exception,ids:['life:groceries/stock']}}},ctx,()=>{}));
 const r={...q,kind:'approved',fixture:'fictional',viewport:{width:393,height:852},capture:'shop.png',reference:{path:'docs/design-review/shop.png',sha256:h}};
 assert.throws(()=>validateManifest({...m,references:[r]},ctx,()=>({sha256:'c'.repeat(64),width:393,height:852})));
});

// Source and publication contracts require no generated web bundle; run before fan-out.
test('Android design review verifies the current evidence and publication contract',()=>{
 const actual=JSON.parse(fs.readFileSync(path.join(__dirname,'..','docs/design-review/android-acceptance.json'),'utf8'));
 assert.equal(actual.version,3);
 assert(actual.required.length>0);
 const workflow=fs.readFileSync(path.join(__dirname,'..','.github/workflows/android-build.yml'),'utf8');
 assert(workflow.includes('node scripts/android-design-acceptance.cjs --preflight'));
 assert(workflow.includes('node scripts/android-design-acceptance.cjs --compare test-results'));
 assert(workflow.indexOf('node scripts/android-design-acceptance.cjs --preflight')<workflow.indexOf('RUNS="$(gh api'));
 assert(workflow.includes('steps.coverage.outputs.required_jobs')&&workflow.includes('node scripts/android-ci-reuse.cjs --check-candidate "$ID" "$SHA"'),'Candidate reuse requires the complete selected job set');
 assert(workflow.includes('candidate-base.txt')&&workflow.includes('Published baseline changed'),'Candidate baseline must stay identical');
 const nativeQA=workflow.split('\n  native-qa:\n')[1].split('\n  publish:\n')[0];
 assert(nativeQA.includes("fromJSON(needs.plan.outputs.mode == 'fast' && needs.plan.outputs.pre_native || '[\"platform\",\"mindfulness\"]')"),'Full route must run both native suites, Quick Release platform before publication');
 const postNative=workflow.split('\n  post-native-qa:\n')[1].split('\n  post-release-result:\n')[0];
 assert(postNative.includes('suite: ${{ fromJSON(needs.plan.outputs.post_native) }}')&&postNative.includes('needs: [plan, preview, fast-publish]')&&postNative.includes('steps: *native_qa_steps')&&postNative.includes("needs['fast-publish'].result == 'success'"),'Deferred mindfulness must actually follow publication and reuse native test steps');
 assert.match(nativeQA,/api-level: 35\s+(?:#.*\n\s*)*target: default\b/,'Baseline native QA must use Android 15 AOSP without Pixel Launcher');
 assert.match(nativeQA,/script: node scripts\/test-android-native\.cjs/,'Retain the complete native QA journey');
 assert(workflow.includes('Validate migration and storage before build or browser QA'));
 assert(workflow.includes('Matching candidate $ID did not pass'));
 assert(workflow.includes('sha256sum -c Memento-release.apk.sha256'));
 assert(workflow.includes('CERT_OLD')&&workflow.includes('CERT_NEW'));
 assert(workflow.includes('"$NEW" -gt "$OLD"'));
 const fast=workflow.split('\n  fast-publish:\n')[1].split('\n  post-native-qa:\n')[0];
 for(const condition of ["needs['browser-qa'].result == 'success'","needs.plan.result == 'success'","needs.plan.outputs.release == 'true'","needs.plan.outputs.mode == 'fast'","needs.plan.outputs.fast_allowed == 'true'","needs.preview.result == 'success'","needs['domain-qa'].result == 'success'","needs['native-qa'].result == 'success'"])assert(fast.includes(condition),'Quick Release must not bypass: '+condition);
 assert(fast.includes('steps: *publish_steps'),'Same source-bound signing and publication verification');
 assert(workflow.includes('A matching candidate already exists'),'Quick Release may not bypass a matching candidate');
 for(const source of [workflow,fs.readFileSync(path.join(__dirname,'..','.github/workflows/settings-bundle-qa.yml'),'utf8')]){
  const plan=source.match(/^  plan:\n([\s\S]*?)(?=^  [\w-]+:\n|(?![\s\S]))/m)?.[1];
  assert.ok(plan?.includes('run: node --test tests/quality-gates.test.cjs'),'Run source contracts in the plan before bundle/build or browser fan-out');
 }
});
