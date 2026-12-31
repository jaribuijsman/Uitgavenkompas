"use strict";
const assert=require("node:assert/strict");
const {androidPlanFor,androidRequiredJobs,versionOnlyHtml,workerCacheOnly}=require("./ci-plan.cjs");
const htmlA='<link rel="stylesheet" href="./assets/memento-layout.css?v=old">\n<script src="./assets/memento.js?v=old"></script>';
const htmlB='<link rel="stylesheet" href="./assets/memento-layout.css?v=new">\n<script src="./assets/memento.js?v=new"></script>';
const swA='const CACHE = "old";\nconst CORE = ["./assets/old.css?v=old"];\nself.addEventListener("fetch",()=>{});\n';
const swB='const CACHE = "new";\nconst CORE = ["./assets/old.css?v=new"];\nself.addEventListener("fetch",()=>{});\n';
function read(snapshot){return(p,when)=>snapshot[p]?.[when]??null}
let count=0;
function check(title,fn){fn();count++;console.log("PASS "+title)}

check("Meditation timer lifecycle is manual-only; preserve automated downstream checks",()=>{
 const fs=require('node:fs'),path=require('node:path');
 const native=fs.readFileSync(path.join(__dirname,'../scripts/test-android-native.cjs'),'utf8');
 const start=native.indexOf('async function runMindfulness(){'),end=native.indexOf('async function main(){',start);
 assert(start>=0&&end>start,'Missing native mindfulness fixture journey');
 const journey=native.slice(start,end);
 assert(!/startMindfulness|stopMindfulness|KEYCODE_HOME|data-mind-(?:start|stop)[^\n]{0,80}\.click\s*\(/.test(journey),'Do not run a real meditation timer or background it in release QA');
 assert(journey.includes('qa-native-completed-session')&&journey.includes('quality.validate(life.quality)'));
 for(const marker of ['getMindfulnessState','native-daily-checkin','ritualDrafts','data-ritual=commit','native-week-reflection','data-mind-report-text'])assert(journey.includes(marker),'Missing preserved mindfulness check: '+marker);
 const browser=fs.readFileSync(path.join(__dirname,'android-ui.spec.cjs'),'utf8');
 for(const marker of ['healthFixture.pending','test-meditation-first','test-meditation-later','acknowledgeMindfulness'])assert(browser.includes(marker),'Missing simulated receipt integration: '+marker);
});

check("every workflow and package browser reference uses a current registered suite",()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
 const {workflowBrowserReferenceErrors}=require("./ci-suites.cjs");
 const dir=path.join(root,".github/workflows"),sources={};
 for(const file of fs.readdirSync(dir).filter(name=>/\.ya?ml$/.test(name))){
  const relative=".github/workflows/"+file;
  sources[relative]=fs.readFileSync(path.join(root,relative),"utf8");
 }
 if(fs.existsSync(path.join(root,"package.json")))sources["package.json"]=fs.readFileSync(path.join(root,"package.json"),"utf8");
 const hasPath=file=>fs.existsSync(path.join(root,file));
 assert.deepEqual(workflowBrowserReferenceErrors(sources,hasPath),[],"Remove stale workflow entrypoints before browser or APK QA");
 const errors=body=>workflowBrowserReferenceErrors({"fixture.yml":body},()=>true);
 assert(errors("run: node tests/journal-upgrade-browser.cjs").some(e=>e.includes("retired browser suite")));
 assert(errors("run: node app/tests/unregistered-browser.cjs").some(e=>e.includes("unregistered browser suite")));
 assert.deepEqual(errors("# node tests/journal-upgrade-browser.cjs\nrun: node tests/recovery-upgrade-browser.cjs"),[]);
 assert(workflowBrowserReferenceErrors({"fixture.yml":"run: node tests/recovery-upgrade-browser.cjs"},p=>p!=="tests/recovery-upgrade-browser.cjs").some(e=>e.includes("missing browser suite")));
 assert(workflowBrowserReferenceErrors({},p=>p!=="tests/fitness-browser.cjs").some(e=>e.includes("Registered browser suite is missing")));
});

check("Android-only workflow inventory, compatibility contracts and retired entrypoints",()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const files=fs.readdirSync(path.join(root,'.github/workflows')).filter(n=>/\.ya?ml$/.test(n)).sort();
 assert.deepEqual(files,['android-build.yml','settings-bundle-qa.yml','visual-review.yml']);
 const diagnostic=read('.github/workflows/visual-review.yml'),core=read('scripts/android-ci-core.cjs'),domains=read('scripts/android-ci-domains.cjs');
 assert(diagnostic.includes('workflow_dispatch:'));
 assert(!/published-pages|github\.io|inputs\.mode == 'web'|ref: f77a8d20/.test(diagnostic));
 for(const name of ['contracts','icons','journal','knowledge','fitness','historical-upgrade'])assert(diagnostic.includes(name),'Missing optional contract: '+name);
 for(const cmd of ["node scripts/android-ci-core.cjs --compatibility","node tests/ci-groups.cjs","node tests/illustrative-icons-browser.cjs","node tests/journal-selfcare-browser.cjs","node tests/knowledge-workspace-browser.cjs","node tests/quickfit-browser.cjs","node scripts/android-ci-domains.cjs historical-upgrade"])assert(diagnostic.includes(cmd),'Missing migrated execution path: '+cmd);
 for(const suite of ['knowledge-v2-safety','storage-safety','storage-lock-native','memento-regression','fitness-regression','pin-disabled-regression','pin-forest-regression'])assert(core.includes("'"+suite+"'"),'Missing compatibility core contract: '+suite);
 assert(domains.includes('248a5dd811b90b293aebda134e67c32338563e86')&&domains.includes('MEMENTO_RECOVERY_BASELINE_ROOT:dest'));
 const {FULL,suitesForGroup,retiredSuites}=require('./ci-suites.cjs');
 const all=FULL.flatMap(suitesForGroup);assert.equal(FULL.length,6);assert.equal(all.length,new Set(all).size);
 for(const suite of all){assert(!retiredSuites.has(suite));assert(fs.existsSync(path.join(root,'tests',suite+'.cjs')))}
 for(const old of ['masterplan-browser.cjs','notes-direction-c-browser.cjs','knowledge-v2-browser.cjs','knowledge-v2-publication.cjs','masterplan-journeys.cjs','ci-postmerge.cjs','ci-postmerge-regression.cjs','ci-release-gate.cjs','ci-release-gate-regression.cjs','helpers/knowledge-v2-browser-checks.cjs','helpers/knowledge-workspace-browser-checks.cjs'])assert(!fs.existsSync(path.join(root,'tests',old)),'Retired test still present: '+old);
 assert.throws(()=>suitesForGroup('test-masterplan-browser'),/Unknown/);
 assert.throws(()=>suitesForGroup('test-../storage-safety'),/Unknown/);
});
check("explicit visual review checkpoints are narrow, read-only and fail closed",()=>{
 const {visualReviewPlan}=require('./ci-plan.cjs');
 const ref='refs/heads/work/memento-0.7.40';
 for(const mode of ['icons','journal','knowledge','fitness']){
  assert.deepEqual(visualReviewPlan('push',ref,'Review Android '+mode,''),{mode,widths:[393]});
  assert.deepEqual(visualReviewPlan('push',ref,'Review Android '+mode+' matrix',''),{mode,widths:[360,393,412,480]});
 }
 for(const subject of ['Fix Inbox','Review Android','Candidate Android 0.7.40','Release Android 0.7.40','Validate integrated Android workpackage 0.7.40'])assert.equal(visualReviewPlan('push',ref,subject,''),null);
 for(const subject of ['Review Android knowledge extra','Review Android release','Review Android knowledge; touch x','Review Android contracts','Review Android unknown'])assert.throws(()=>visualReviewPlan('push',ref,subject,''),/Use Review Android/);
 for(const other of ['refs/heads/main','refs/heads/feature/android-apk','refs/heads/work/memento-unknown','refs/tags/work/memento-0.7.40'])assert.equal(visualReviewPlan('push',other,'Review Android knowledge',''),null);
 for(const mode of ['android','contracts','icons','journal','knowledge','fitness','historical-upgrade'])assert.deepEqual(visualReviewPlan('workflow_dispatch',ref,'',mode),{mode,widths:[360,393,412,480]});
 assert.throws(()=>visualReviewPlan('workflow_dispatch',ref,'','release'),/Unknown/);
 const fs=require('node:fs'),path=require('node:path');
 const body=fs.readFileSync(path.join(__dirname,'../.github/workflows/visual-review.yml'),'utf8');
 assert(body.includes("branches: ['work/memento-*']"));
 assert(body.includes("startsWith(github.event.head_commit.message, 'Review Android ')"));
 assert(body.includes('node tests/ci-plan.cjs --visual-review'));
 assert(body.includes('width: ${{ fromJSON(needs.route.outputs.widths) }}'));
 for(const job of ['android-diagnostics','contracts-core','compatibility-browser','specialist-browser','historical-upgrade'])assert(body.includes('  '+job+':\n    needs: route\n    if:'),'Route gate missing: '+job);
 assert(!/contents: write|secrets\.|gh release|assembleRelease|pull_request_target/.test(body),'Diagnostic workflow must never sign, publish or access secrets');
});
check("Android risk routing never mistakes changed markup, code, data or worker for cosmetic CSS",()=>{
 const css='assets/memento-knowledge.css';
 const snapshot={[css]:{before:'a{color:#fff}',after:'a{color:#000}'},'index.html':{before:htmlA,after:htmlB},'sw.js':{before:swA,after:swB}};
 assert(versionOnlyHtml(htmlA,htmlB));assert(workerCacheOnly(swA,swB));
 for(const html of [htmlB+'<style>a{color:red}</style>',htmlB+'<script>write()</script>',htmlB.replace('memento.js','other.js')])assert(!versionOnlyHtml(htmlA,html));
 for(const sw of [swB.replace('old.css','new.css'),swB.replace('()=>{}','()=>write()'),swB.replace('old.css?v=new','old.css?v=new","./new.js')])assert(!workerCacheOnly(swA,sw));
 for(const file of ['assets/memento-life-app.js','assets/memento-finance-app.js','assets/memento-storage-guard.js','assets/memento-backup.js','assets/memento-knowledge-store.js','assets/memento-knowledge-backup.js','assets/memento-fitness-core.js','assets/memento-trash-core.js','assets/memento-finance-validation.js','assets/memento-category-integrity.js','assets/memento-appointment-recurrence.js','assets/memento-global-search.js','assets/memento-layout.css','tests/unknown-browser.cjs','tests/helpers/visual-fixture.cjs','scripts/configure-android-native.cjs']){
  const p=androidPlanFor([...Object.keys(snapshot),file],read(snapshot),true);assert.equal(p.scope,'full',file);assert(androidRequiredJobs(p).includes('domain-qa (storage)'));assert(p.upgrade,file);
 }
});
check("current Atlas and Knowledge journeys share a runner with Android bundle proof",()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
 const read=p=>fs.readFileSync(path.join(root,p),"utf8");
 const runner=read("tests/knowledge-workspace-browser.cjs");
 assert(runner.includes('window.MementoAndroidVersion')&&runner.includes('window.MementoKnowledgePortal?.mount'),"Android bundle and renderer checks must remain");
 assert(runner.includes("require('./helpers/knowledge-portal-browser-checks.cjs')"),"Current shared assertions must run");
 assert(runner.includes("require('./helpers/knowledge-3-browser-checks.cjs')"),"Current Knowledge routes must run in the same journey");
 assert(!runner.includes("knowledge-v2-browser-checks"),"Retired V1 DOM must not run");
 for(const workflow of ["android-build.yml","settings-bundle-qa.yml"]){
  const body=read(".github/workflows/"+workflow);
  assert(body.includes("node scripts/android-ci-domains.cjs"),workflow+" must run the shared current domain owner");
  assert(read("scripts/android-ci-domains.cjs").includes("run('knowledge-workspace-browser'"),"Current Knowledge journey must remain");
  assert(!body.includes("node tests/knowledge-v2-browser.cjs --portal"),workflow+" still uses the retired entry");
 }
 assert(!fs.existsSync(path.join(root,"tests/knowledge-v2-browser.cjs")),"Retired forwarding wrapper must be removed");
});
check("integrated workbranch QA is explicit and reuses the existing non-release workflow",()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),body=read('.github/workflows/settings-bundle-qa.yml');
 assert(body.includes("branches: ['work/memento-*']"));
 assert(body.includes("startsWith(github.event.head_commit.message, 'Validate integrated Android workpackage ')"));
 assert(body.includes('Validate integrated Android workpackage $version'));
 assert(body.includes('node tests/ci-plan.cjs --android'));
 for(const cmd of ['node scripts/android-ci-core.cjs','node --test tests/android-bundle.test.cjs','node scripts/android-ci-domains.cjs','--project=primary-393'])assert(body.includes(cmd),'Missing current workpackage contract: '+cmd);
 const domains=read('scripts/android-ci-domains.cjs'),core=read('scripts/android-ci-core.cjs');
 for(const suite of ['layout-completion-browser','knowledge-workspace-browser','fitness-browser','recovery-upgrade-browser','storage-safety-browser','day-v3-browser','memento-assistant-browser','storage-lock-native','storage-safety','trash-regression','finance-archive-storage','day-rhythm-storage'])assert(domains.includes("run('"+suite+"'"),'Missing migrated domain suite: '+suite);
 for(const suite of ['ci-plan-regression','service-worker-cache','memento-assistant-core'])assert(core.includes("'"+suite+"'"));
 assert(core.includes("'run','test:migration'"));
 assert(!/gh release|gradlew|assembleRelease|contents: write/.test(body),"workbranch QA must not build or publish APK");
});
// Check the dependency graph of Android journeys, not historical web-only tests.
check("Android journeys never directly activate superseded create controls",()=>{
 const fs=require('node:fs'),path=require('node:path');
 const root=path.resolve(__dirname,'..'),seen=new Set();
 const walk=file=>{
  if(seen.has(file))return;seen.add(file);
  const src=fs.readFileSync(path.join(root,file),'utf8');
  if(file!=='tests/helpers/open-create.cjs'){
   const old=/locator\(\s*['"]#(?:lifeAdd|addTransaction(?:Top)?)['"]\s*\)\s*\.\s*(?:click|tap)\s*\(|querySelector\(\s*['"]#(?:lifeAdd|addTransaction(?:Top)?)['"]\s*\)\s*\.\s*click\s*\(/g;
   assert(!old.test(src),file+' still activates a retired Android creation control; use helpers/open-create.cjs');
  }
  for(const [,rel] of src.matchAll(/require\(['"](\.[^'"]+\.cjs)['"]\)/g)){
   const child=path.relative(root,path.resolve(root,path.dirname(file),rel)).split(path.sep).join('/');
   if(child.startsWith('tests/')||child.startsWith('scripts/'))walk(child);
  }
 };
 for(const file of ['tests/android-ui.spec.cjs','tests/day-v3-browser.cjs','tests/knowledge-workspace-browser.cjs','scripts/test-android-native.cjs','tests/memento-assistant-browser.cjs'])walk(file);
});


check("Android planner fails closed against complete verified baseline",()=>{
 const {androidPlanFor,androidRequiredJobs,latestAndroidTag,cosmeticCssOnly,ANDROID_PROJECTS,ANDROID_DOMAINS}=require('./ci-plan.cjs');
 const css='assets/memento-knowledge.css',snapshot={[css]:{before:'a{color:#fff}',after:'a{color:#000}'},'index.html':{before:htmlA,after:htmlB},'sw.js':{before:swA,after:swB},'package.json':{before:'{"version":"0.7.34","private":true}',after:'{"version":"0.7.35","private":true}'}};
 const narrow=androidPlanFor(Object.keys(snapshot),read(snapshot),true);
 assert.equal(narrow.scope,'local-presentation');assert.deepEqual(narrow.projects,['primary-393','compact-360']);assert.deepEqual(narrow.domains,['storage','knowledge','day']);assert.equal(narrow.upgrade,true);assert.equal(narrow.upgradeReason,'worker-transition');
 for(const file of ['assets/memento-life-app.js','assets/memento-finance-app.js','assets/memento-storage-guard.js','native/android/MementoIntegration.java','scripts/test-android-native.cjs','assets/memento-ui.css','new-unknown-file','tests/android-ui.spec.cjs','.github/workflows/android-build.yml']){
  const plan=androidPlanFor([...Object.keys(snapshot),file],read(snapshot),true);
  assert.equal(plan.scope,'full',file);assert.deepEqual(plan.projects,ANDROID_PROJECTS);assert.deepEqual(plan.domains,ANDROID_DOMAINS);assert.equal(plan.upgrade,true);
 }
 for(const changed of [{...snapshot,'sw.js':{...snapshot['sw.js'],after:swB+"self.addEventListener('install',()=>{});"}},{...snapshot,'index.html':{...snapshot['index.html'],after:htmlB+'<script>write()</script>'}},{...snapshot,'package.json':{...snapshot['package.json'],after:'{"version":"0.7.35","private":false}'}},{...snapshot,[css]:{before:null,after:'a{}'}}])assert.equal(androidPlanFor(Object.keys(changed),read(changed),true).scope,'full');
 assert.equal(androidPlanFor(Object.keys(snapshot),read(snapshot),false).scope,'full');
 assert.equal(androidPlanFor([],()=>null,true).scope,'full');
 const qa=androidPlanFor(['.github/workflows/android-build.yml','tests/ci-plan.cjs','scripts/android-qa-matrix.cjs','scripts/quality-gates.cjs','tests/quality-gates.test.cjs','package.json'],read(snapshot),true);
 assert.equal(qa.scope,'full');assert.equal(qa.upgrade,false);assert.equal(qa.upgradeReason,'identical-web-runtime');
 assert.equal(androidRequiredJobs(qa).length,13);
 assert.equal(androidPlanFor(['native/android/Change.java'],()=>null,true).upgrade,false);
 assert.equal(androidPlanFor(['tests/recovery-upgrade-browser.cjs'],()=>null,true).upgradeReason,'historical-harness');
 assert.equal(androidPlanFor(['tests/helpers/visual-fixture.cjs'],()=>null,true).upgrade,true);
 assert.equal(androidPlanFor(['scripts/prepare-android-web.cjs'],()=>null,true).upgrade,true);
 assert.equal(androidPlanFor(['assets/memento-life-app.js'],()=>null,true).upgrade,true);
 assert.equal(androidPlanFor(['.github/workflows/android-build.yml'],()=>null,false).upgrade,true);
 const colorOnly=androidPlanFor([css],read(snapshot),true);assert.equal(colorOnly.upgrade,false);assert.equal(colorOnly.upgradeReason,'local-cosmetic');
 assert(cosmeticCssOnly('a{color:#abc;outline-color:#aabbcc}','a{color:#123456;outline-color:#11223344}'));
 for(const [a,b] of [['a{color:#fff}','body{color:#000}'],['a{color:#fff}','a{display:none}'],['a{color:#fff}','a{color:#000;pointer-events:none}'],['a{--shade:#fff}','a{--shade:#000}'],['a{content:"{color:#fff}"}','a{content:"{color:#000}"}'],['/*{color:#fff}*/a{}','/*{color:#000}*/a{}'],['a{color:#fff','a{color:#000'],['a{color:#fff}','a{color:#000} @import "x";']])assert.equal(cosmeticCssOnly(a,b),false,a+' -> '+b);

 assert(androidRequiredJobs(narrow).includes('native-qa (platform)'));assert(androidRequiredJobs(narrow).includes('native-qa (mindfulness)'));assert(androidRequiredJobs(narrow).includes('domain-qa (storage)'));
 const full=androidPlanFor(['assets/memento-finance-app.js'],()=>null,true);
 assert.equal(new Set(androidRequiredJobs(full)).size,androidRequiredJobs(full).length);
 assert.throws(()=>androidRequiredJobs({...full,domains:['storage']}),/Incomplete/);
 assert.throws(()=>androidRequiredJobs({...full,projects:['compact-360']}),/Invalid/);
 assert.throws(()=>androidRequiredJobs({...full,upgrade:false}),/Incomplete/);
 const release=(tagName,isDraft=false,isPrerelease=false)=>({tagName,isDraft,isPrerelease});
 assert.equal(latestAndroidTag([release('android-v0.7.9'),release('android-v0.7.34'),release('android-v0.8.0',true),release('android-v9.0.0',false,true)]),'android-v0.7.34');
 assert.throws(()=>latestAndroidTag([release('invalid')]),/No verified/);
});
check("Android browser matrix retains all current navigation and responsive contracts",()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const {projects,primary,primaryOnly,responsiveExclude,screenshotKeys,finance,life,themes}=require('../scripts/android-qa-matrix.cjs');
 const spec=fs.readFileSync(path.join(root,'tests/android-ui.spec.cjs'),'utf8');
 const titles=[...spec.matchAll(/^\s*test\('([^']+)'/gm)].map(m=>m[1]);
 assert.equal(new Set(titles).size,titles.length);
 for(const title of primaryOnly)assert.equal(titles.filter(t=>t===title).length,1,'Unknown primary-only test: '+title);
 assert.deepEqual(titles.filter(t=>responsiveExclude.test(t)).sort(),[...primaryOnly].sort());
 for(const title of ['mobile navigation and visual smoke audit','all themes and critical control geometry','transaction creation and exact amount survive reload','Memento Plus: four choices, actual drag, safe cancel and button-only motion','Health Connect and first meditation preserve the existing journal'])assert(titles.includes(title)&&!responsiveExclude.test(title),'Lost responsive touch/geometry: '+title);
 assert(finance.includes('goals'));assert.equal(projects.find(p=>p.name===primary).use.viewport.width,393);
 assert.deepEqual(themes,['superdark']);
 for(const project of projects)assert.equal(screenshotKeys([project.name]).length,life.length+finance.length);
 assert.throws(()=>screenshotKeys(['unknown']),/Unknown/);
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/android-build.yml'),'utf8');
 for(const obsolete of ['finance-copy-027','plus-composer-fix','retry-composer:','retry-day-qa:','finance-copy-qa:'])assert(!workflow.includes(obsolete),'Old release-specific path: '+obsolete);
 for(const job of ["needs['browser-qa'].result == 'success'","needs['domain-qa'].result == 'success'","needs['native-qa'].result == 'success'"])assert(workflow.includes(job));
});


check("candidate promotion excludes only exact narrative paths and never code, tests or version changes",()=>{
 const {promotionPathsCompatible}=require('./ci-plan.cjs');
 const v='0.7.37',roadmap='docs/TECHNISCHE_ROADMAP.md',work='docs/WORKPACKAGE-'+v+'.md';
 assert(promotionPathsCompatible([],v));
 assert(promotionPathsCompatible([roadmap,work],v));
 for(const p of ['package.json','AGENTS.md','DESIGN.md','tests/ci-plan.cjs','docs/design-review/android-acceptance.json','docs/WORKPACKAGE-0.7.36.md','docs/WORKPACKAGE-0.7.37.md.js','assets/memento-life-app.js','native/android/MainActivity.java','.github/workflows/android-build.yml','docs/'+String.fromCharCode(10)+'TECHNISCHE_ROADMAP.md'])assert(!promotionPathsCompatible([roadmap,p],v),p);
 assert(!promotionPathsCompatible([work],'bad-version'));
 const fs=require('node:fs'),path=require('node:path');
 const workflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/android-build.yml'),'utf8');
 assert.equal((workflow.match(/node tests\/ci-plan\.cjs --promotion-compatible/g)||[]).length,2,'Plan and publish both verify source equivalence');
 assert(workflow.includes('test "$(cat candidate-tree.txt)" = "$SOURCE_TREE"'));
 assert(workflow.includes('test "$(cat candidate-base.txt)" = "$BASELINE"'));
 assert(workflow.includes('test "$(cat candidate-version.txt)" = "$(node -p "require(\'./package.json\').version")"'));
 assert(workflow.includes('sha256sum -c Memento-release.apk.sha256'));
 assert(workflow.includes('[[ "$CERT_OLD" == "$CERT_NEW" ]]'));
 assert(workflow.includes('Set the final next Android version before candidate QA'));
});
check("Quality Gates preserve candidate promotion and require evidence before release and publish",()=>{
 const fs=require('node:fs'),path=require('node:path');
 const workflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/android-build.yml'),'utf8');
 assert(workflow.includes('node --test tests/quality-gates.test.cjs'));
 assert.equal((workflow.match(/node scripts\/quality-gates\.cjs --check "\$BASELINE" release/g)||[]).length,2);
 assert(workflow.includes('node scripts/quality-gates.cjs --check "$BASELINE" candidate'));
 assert(workflow.indexOf('node scripts/quality-gates.cjs --check "$BASELINE" release')<workflow.indexOf('RUNS="$(gh api'));
 assert(workflow.lastIndexOf('node scripts/quality-gates.cjs --check "$BASELINE" release')<workflow.indexOf('sha256sum -c Memento-release.apk.sha256'));
 assert(workflow.includes('steps.coverage.outputs.baseline'));
 assert.equal(androidPlanFor(['scripts/quality-gates.cjs'],()=>null,true).upgradeReason,'identical-web-runtime');
 assert.equal(androidPlanFor(['scripts/quality-gates.cjs','assets/memento-life-app.js'],()=>null,true).upgradeReason,'worker-transition');
});

check("Isolated domain repair reuses only proven actual jobs and identical APK source",()=>{
 const {changedDomains,repairPlan,candidateRun}=require('../scripts/android-ci-reuse.cjs');
 const v='0.7.39',entry=path=>({status:'M',path});
 const required=['plan','preview','browser-qa (primary-393)','domain-qa (settings)','domain-qa (day)','domain-qa (storage)','native-qa (platform)','native-qa (mindfulness)'];
 const steps={'plan':['Validate migration and storage before build or browser QA'],'preview':['Record signed candidate provenance'],'browser-qa (primary-393)':['Selected Android browser project','Verify current screenshot coverage'],'native-qa (platform)':['Native Android 15 emulator test'],'native-qa (mindfulness)':['Native Android 15 emulator test']};
 const jobs=required.map(name=>({name,conclusion:name==='domain-qa (settings)'?'failure':'success',steps:(steps[name]||['Run existing domain contracts']).map(name=>({name,conclusion:'success'}))}));
 const edit=[entry('tests/memento-assistant-browser.cjs'),entry('docs/WORKPACKAGE-0.7.39.md')];
 assert.deepEqual(repairPlan(edit,v,required,jobs),['settings']);
 assert.deepEqual(repairPlan([...edit,entry('tests/day-v3-browser.cjs')],v,required,jobs),['day','settings']);
 assert.deepEqual(repairPlan(edit,v,required,jobs.map(j=>j.name==='domain-qa (storage)'?{...j,conclusion:'failure'}:j)),['settings','storage']);
 for(const p of ['assets/memento-settings.js','tests/helpers/visual-fixture.cjs','tests/android-ui.spec.cjs','tests/ci-plan.cjs','scripts/android-ci-domains.cjs','.github/workflows/android-build.yml','package.json','sw.js','native/android/MainActivity.java','AGENTS.md','unknown']){
  assert.equal(changedDomains([...edit,entry(p)],v),null,p);
 }
 assert.equal(changedDomains([{status:'D',path:'tests/memento-assistant-browser.cjs'}],v),null);
 assert.equal(androidPlanFor(['scripts/android-ci-reuse.cjs'],()=>null,true).upgradeReason,'identical-web-runtime');
 assert.equal(repairPlan(edit,v,required.filter(n=>n!=='preview'),jobs),null);
 assert.equal(changedDomains([entry('docs/TECHNISCHE_ROADMAP.md')],v),null);
 for(const name of ['plan','preview','browser-qa (primary-393)','native-qa (platform)']){
  assert.equal(repairPlan(edit,v,required,jobs.map(j=>j.name===name?{...j,conclusion:'failure'}:j)),null);
  assert.equal(repairPlan(edit,v,required,jobs.map(j=>j.name===name?{...j,steps:[]}:j)),null,'No recursive or skipped evidence');
 }
 const run={id:123,head_sha:'a'.repeat(40),head_repository:{full_name:'x/y'},path:'.github/workflows/android-build.yml',head_branch:'work/memento-0.7.39',display_title:'Android candidate · work/memento-0.7.39',event:'push',status:'completed',conclusion:'failure'};
 assert(candidateRun(run,'x/y'));assert(!candidateRun({...run,event:'pull_request'},'x/y'));assert(!candidateRun({...run,head_repository:{full_name:'fork/y'}},'x/y'));assert(!candidateRun({...run,status:'in_progress'},'x/y'));
 const workflow=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.github/workflows/android-build.yml'),'utf8');
 assert.equal((workflow.match(/if: \(needs\.plan\.outputs\.mode == 'full' \|\| needs\.plan\.outputs\.mode == 'fast'\) && needs\.plan\.outputs\.repair_run == ''/g)||[]).length,3);
 assert(workflow.includes('needs.plan.outputs.repair_domains || needs.plan.outputs.domains'));
 assert(workflow.includes("startsWith(github.event.head_commit.message, 'Validate Android tooling ')"));
 assert(workflow.includes('node scripts/android-ci-reuse.cjs --verify "$ID" "$SHA"'));
 assert(workflow.includes('node scripts/android-ci-reuse.cjs --compatible "$APK_SOURCE_SHA" "$SOURCE_SHA"'));
});

check('Quick timing partitions mandatory jobs and checks real job and step conclusions',()=>{
 const {releaseTiming,fastReleaseAllowed}=require('./ci-plan.cjs');
 const {verifyPreJobs}=require('../scripts/android-ci-reuse.cjs');
 const css='assets/memento-fitness.css';
 const snapshot={[css]:{before:'a{color:#abc}',after:'a{color:#def}'},
  'index.html':{before:htmlA.replace('memento-layout.css','memento-fitness.css'),after:htmlA.replace('memento-layout.css?v=old','memento-fitness.css?v=new')},
  'sw.js':{before:swA.replace('old.css','memento-fitness.css'),after:swB.replace('old.css','memento-fitness.css')}};
 const files=Object.keys(snapshot),raw=files.map(f=>':100644 100644 1234567 abcdef0 M\0'+f+'\0').join('');
 const plan=androidPlanFor(files,read(snapshot),true);
 assert(fastReleaseAllowed(plan,raw));
 const jobs=androidRequiredJobs(plan),{pre,post}=releaseTiming(plan,true);
 assert.deepEqual(post,['native-qa (mindfulness)']);
 assert.deepEqual([...pre,...post].sort(),jobs.slice().sort());
 assert.deepEqual(releaseTiming(plan,false),{pre:jobs,post:[]});
 assert(pre.includes('domain-qa (storage)')&&pre.includes('native-qa (platform)'));
 assert.throws(()=>releaseTiming(androidPlanFor(['unknown']),true));
 for(const bad of [{...snapshot,'index.html':{...snapshot['index.html'],after:htmlB.replace('memento-layout.css','memento-fitness.css')}},{...snapshot,'sw.js':{before:swA,after:swB}},{...snapshot,'index.html':{...snapshot['index.html'],after:snapshot['index.html'].before}}]){
  assert(!fastReleaseAllowed(androidPlanFor(files,read(bad),true),raw));
 }
 const sha='a'.repeat(40);
 const steps=['Validate migration and storage before build or browser QA','Record signed candidate provenance','Selected Android browser project','Verify current screenshot coverage','Run existing domain contracts','Native Android 15 emulator test'].map(name=>({name,conclusion:'success'}));
 const actual=pre.map(name=>({name,head_sha:sha,conclusion:'success',steps}));
 assert(verifyPreJobs(pre,actual,sha));
 for(const [i] of actual.entries()){
  const change=props=>actual.map((j,k)=>i===k?{...j,...props}:j);
  for(const conclusion of ['failure','cancelled','skipped',null])assert.throws(()=>verifyPreJobs(pre,change({conclusion}),sha));
  for(const invalid of [change({steps:[]}),change({head_sha:'b'.repeat(40)}),actual.filter((_,k)=>k!==i),[...actual,actual[i]]])assert.throws(()=>verifyPreJobs(pre,invalid,sha));
 }
});
check("Quick Release is fail-closed and retains pre/post checks",()=>{
 const {fastReleaseAllowed}=require('./ci-plan.cjs');
 const css='assets/memento-knowledge.css',p='package.json',wp='docs/WORKPACKAGE-0.7.42.md';
 const snapshot={[css]:{before:'a{color:#fff}',after:'a{color:#000}'},[p]:{before:'{"version":"0.7.41"}',after:'{"version":"0.7.42"}'}};
 const header=v=>'<link rel="stylesheet" href="./'+css+'?v='+v+'">';
 snapshot['index.html']={before:header('old'),after:header('new')};
 snapshot['sw.js']={before:swA.replace('old.css','memento-knowledge.css'),after:swB.replace('old.css','memento-knowledge.css')};
 const files=[css,p,wp,'index.html','sw.js'],plan=androidPlanFor(files,read(snapshot),true);
 const raw=(path,status='M',from='100644',to='100644')=>':'+from+' '+to+' 1234567 abcdef0 '+status+'\0'+path+'\0';
 const diff=raw(css)+raw(p)+raw(wp,'A','000000')+raw('index.html')+raw('sw.js');
 assert(!fastReleaseAllowed(androidPlanFor([css],read(snapshot),true),raw(css)));
 assert.deepEqual(require('./ci-plan.cjs').releaseTiming(plan,true).post,[]);
 assert(fastReleaseAllowed(plan,diff));
 for(const invalid of ['',diff+raw('unknown'),...[raw(css,'T','100644','120000'),raw(css,'M','100644','100755'),raw(css,'A','000000'),raw(p)].map(entry=>diff.replace(raw(css),entry)),raw(css)+raw(p)])assert(!fastReleaseAllowed(plan,invalid));
 for(const f of ['assets/memento-life-app.js','assets/memento-finance-app.js','assets/memento-storage-guard.js','native/android/MainActivity.java','.github/workflows/android-build.yml','tests/ci-plan.cjs','package-lock.json','unknown'])assert(!fastReleaseAllowed(androidPlanFor([...files,f],read(snapshot),true),diff+raw(f)),f);
 assert(!fastReleaseAllowed(androidPlanFor(files,read(snapshot),false),diff));
 assert(!fastReleaseAllowed(androidPlanFor(files,read({...snapshot,[css]:{before:'a{color:#fff}',after:'a{display:none}'}}),true),diff));
 const worker=snapshot['sw.js'];
 for(const after of [worker.after+'write()',worker.after.replace('"new";','write();'),worker.after.replace('"];','"]; write();'),worker.before])
  assert(!fastReleaseAllowed(androidPlanFor(files,read({...snapshot,'sw.js':{...worker,after}}),true),diff));
 const w=require('node:fs').readFileSync(require('node:path').join(__dirname,'../.github/workflows/android-build.yml'),'utf8');
 const job=name=>w.split('\n  '+name+':\n')[1].split(/\n  [a-z][a-z-]+:\n/)[0];
 assert(job('fast-publish').includes('needs: [plan, preview, browser-qa, domain-qa, native-qa]'));
 for(const required of ["needs['browser-qa'].result == 'success'","needs.plan.outputs.fast_allowed == 'true'","needs.plan.outputs.release == 'true'","needs.preview.result == 'success'","needs['domain-qa'].result == 'success'","needs['native-qa'].result == 'success'"])assert(job('fast-publish').includes(required),required);
 assert(job('fast-publish').includes('steps: *publish_steps'));
 assert(job('domain-qa').includes('repair_domains || needs.plan.outputs.domains'));
 assert(job('browser-qa').includes("needs.plan.outputs.mode == 'fast'")&&job('browser-qa').includes('fromJSON(needs.plan.outputs.projects)'));
 assert(job('native-qa').includes('needs.plan.outputs.pre_native'));
 assert(job('publish').includes("needs['browser-qa'].result == 'success'")&&job('publish').includes('node scripts/android-ci-reuse.cjs --check-pre'));
 assert(!w.includes('post-browser-qa:')&&!w.includes('post-domain-qa:'));
 const post=job('post-native-qa');
 assert(post.includes('fast-publish]')&&post.includes("needs['fast-publish'].result == 'success'")&&post.includes('steps: *native_qa_steps')&&!post.includes('contents: write'));
 assert(post.includes('fromJSON(needs.plan.outputs.post_native)'));
 const result=job('post-release-result');
 assert(result.includes('exit 1')&&result.includes("needs.plan.outputs.post_native != '[]'"));
 assert(job('publish').includes('POST_NATIVE: ${{ needs.plan.outputs.post_native }}'));
 const shell=result.split('run: |')[1];
 for(const status of ['success','failure','skipped','cancelled','']){
  const run=require('node:child_process').spawnSync('bash',['-c',shell],{env:{...process.env,GITHUB_STEP_SUMMARY:'/dev/null',NATIVE:status}});
  assert.equal(run.status,status==='success'?0:1,'Published postcheck: '+status);
 }
 assert(w.includes('A matching candidate already exists'));
 assert(w.includes('Quick Release is not eligible against the verified published baseline'));
 assert.equal((w.match(/gh release create "\$TAG"/g)||[]).length,1);
 assert.equal((w.match(/steps: &publish_steps/g)||[]).length,1);
});

check("Reviewed functional UI permits Quick Release only with exact source and synchronized cache transition",()=>{
 const {fastReleaseAllowed,ANDROID_PROJECTS,ANDROID_DOMAINS}=require('./ci-plan.cjs');
 const fs=require('node:fs'),path=require('node:path');
 const file='assets/memento-disclosure.js',closed=fs.readFileSync(path.join(__dirname,'..',file),'utf8').replace('function fold(nodes,title,{open=true,key}={}){','function fold(nodes,title,{open=false,key}={}){');
 const opened=closed.replace('function fold(nodes,title,{open=false,key}={}){','function fold(nodes,title,{open=true,key}={}){');
 const html=v=>'<script src="./'+file+'?v='+v+'"></script>';
 const sw=(v,c=v)=>'const CACHE = "'+c+'";\nconst CORE = ["./'+file+'?v='+v+'"];\n';
 const data={[file]:{before:closed,after:opened},'index.html':{before:html('old'),after:html('new')},'sw.js':{before:sw('old'),after:sw('new')}};
 const files=Object.keys(data),plan=androidPlanFor(files,read(data),true);
 const raw=files.map(f=>':100644 100644 1234567 abcdef0 M\0'+f+'\0').join('');
 assert.equal(plan.scope,'safe-functional-ui');assert.deepEqual(plan.projects,ANDROID_PROJECTS);assert.deepEqual(plan.domains,ANDROID_DOMAINS);assert(plan.upgrade);assert.equal(plan.upgradeReason,'worker-transition');
 assert(fastReleaseAllowed(plan,raw));assert.equal(androidRequiredJobs(plan).length,13);
 assert.throws(()=>androidRequiredJobs({...plan,domains:['storage']}),/coverage/);
 for(const variant of [
  {...data,[file]:{before:closed,after:opened+'\nwindow.localStorage.clear();'}},
  {...data,[file]:{before:closed+'\n// altered',after:opened+'\n// altered'}},
  {...data,'index.html':{before:html('old'),after:html('old')}},
  {...data,'sw.js':{before:sw('old'),after:sw('new','old')}},
  {...data,'sw.js':{before:sw('old'),after:sw('wrong','new')}}
 ])assert.equal(androidPlanFor(files,read(variant),true).scope,'full');
 assert.equal(androidPlanFor(files,read(data),false).scope,'full');
 assert.equal(androidPlanFor(files.filter(f=>f!=='sw.js'),read(data),true).scope,'full');
 assert.equal(androidPlanFor([...files,'assets/memento-life-app.js'],read(data),true).scope,'full');
 assert(!fastReleaseAllowed(plan,raw.replace(':100644 100644',':100644 120000')));
});


check("Consolidated documentation links resolve and superseded design/test sources have no remaining consumers",()=>{
 const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),root=path.join(__dirname,'..');
 const tracked=cp.execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 const retired=["app-glass-implementation.md","data-safety-phase-1.md","day-tasks-agenda-20261108.md","headquarters-20261103.md","knowledge-portal-correction.md","knowledge-prototype-parity-20261102.md","finance-validation-20261031.md","knowledge-v2.md","knowledge-workspace-v2/README.md","knowledge-workspace-v2/SPEC.md","docs/knowledge.md","mijn-dag-v3-acceptance.md","navigation-contract-20261031.md","notion-grocery-import.md","patches-001-002-004/README.md","02_DESIGN_SYSTEM.md","04_HISTORISCHE_BESLUITENAUDIT.md","salary-period-acceptance.md","search-navigation-ci-20261031.md","taken-v4-acceptance.md","taken-v4-verification.md","headquarters-approved-20261103.html","knowledge-prototype-approved-20261102.html","knowledge-prototype-geometry","knowledge-prototype-parity"];
 const deleted=["docs/design-review/headquarters-approved-20261103.html","docs/design-review/knowledge-prototype-approved-20261102.html","tests/helpers/knowledge-prototype-geometry.cjs"];
 for(const file of deleted)assert(!tracked.includes(file),'Retired artifact still tracked: '+file);
 const errors=[];
 let inspected=0,links=0;
 for(const file of tracked){
  if(file==='tests/ci-plan-regression.cjs'||!/\.(?:md|cjs|mjs|js|ts|json|css|html|ya?ml|sh|txt|xml|java|kt|gradle|kts|py|svg|properties|toml|pro)$/i.test(file))continue;
  const source=fs.readFileSync(path.join(root,file),'utf8');inspected++;
  for(const name of retired)if(source.includes(name))errors.push(file+' references retired '+name);
  if(!file.endsWith('.md'))continue;
  for(const m of source.matchAll(/\[[^\]\n]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)){
   const target=m[1].split('#')[0];if(!target||/^[a-z][a-z0-9+.-]*:|^\/\//i.test(target))continue;
   links++;
   const absolute=path.resolve(root,path.dirname(file),decodeURIComponent(target));
   if(!absolute.startsWith(root+path.sep)||!fs.existsSync(absolute))errors.push(file+' has missing local link '+m[1]);
  }
 }
 assert.deepEqual(errors,[],'Resolve every actual retired-source consumer or preserve a still-required contract');
 console.log('PROJECT_SOURCE_REFERENCE_SCAN '+inspected+' tracked text files, '+links+' local Markdown links');
});

console.log("CI_PLANNER_REGRESSION_PASS "+count+" cases");
