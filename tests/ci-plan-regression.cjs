"use strict";
const assert=require("node:assert/strict");
const {planFor,versionOnlyHtml,styleOnlyHtml,workerCacheOnly,FULL}=require("./ci-plan.cjs");
const htmlA='<link rel="stylesheet" href="./assets/memento-layout.css?v=old">\n<script src="./assets/memento.js?v=old"></script>';
const htmlB='<link rel="stylesheet" href="./assets/memento-layout.css?v=new">\n<script src="./assets/memento.js?v=new"></script>';
const swA='const CACHE = "old";\nconst CORE = ["./assets/old.css?v=old"];\nself.addEventListener("fetch",()=>{});\n';
const swB='const CACHE = "new";\nconst CORE = ["./assets/old.css?v=new"];\nself.addEventListener("fetch",()=>{});\n';
function read(snapshot){return(p,when)=>snapshot[p]?.[when]??null}
let count=0;
function check(title,fn){fn();count++;console.log("PASS "+title)}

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

check("documentation-only does not invoke browsers",()=>{
 const a=planFor(["AGENTS.md","docs/readme.md"]);assert.equal(a.tier,"none");assert.deepEqual(a.groups,[]);
});
check("appointment recurrence runs the existing agenda integration exactly once",()=>{
 for(const paths of [['assets/memento-appointment-recurrence.js'],['assets/memento-appointment-recurrence.js','tests/agenda-plan-browser.cjs']]){
  const p=planFor(paths);assert.equal(p.tier,'medium');assert.deepEqual(p.groups,['test-agenda-plan-browser']);assert.equal(p.upgrade,false);
 }
 for(const file of ['assets/memento-start.js','assets/memento-fitness.css'])assert(!planFor([file]).groups.includes('test-agenda-plan-browser'));
});
check("knowledge archives and Fitness core retain full data and upgrade coverage",()=>{
 for(const file of ['assets/memento-knowledge-backup.js','assets/memento-fitness-core.js']){
  const p=planFor([file]);assert.equal(p.tier,'high',file);assert.deepEqual(p.groups,FULL);assert.equal(p.upgrade,true,file);
 }
 for(const file of ['assets/memento-knowledge.css','assets/memento-fitness.css'])assert.equal(planFor([file]).upgrade,false,file);
});
check("shared fixtures and quick-note assertions select their real browser consumers",()=>{
 assert.equal(planFor(['tests/helpers/visual-fixture.cjs']).tier,'high');
 assert.deepEqual(planFor(['tests/helpers/quick-note-browser-checks.cjs']).groups,['interface-day']);
 assert.deepEqual(planFor(['tests/helpers/quick-note-browser-checks.cjs','tests/day-v3-browser.cjs']).groups,['test-day-v3-browser']);
});
check("every planned browser group resolves in the runner, including icons",()=>{
 const groups=JSON.parse(require('node:child_process').execFileSync(process.execPath,[require('node:path').join(__dirname,'ci-groups.cjs'),'--list-groups'],{encoding:'utf8'}));
 assert(Object.values(groups).flat().includes('illustrative-icons-browser'),'Icon journey must be registered before the planner selects it');
 const {suitesForGroup}=require('./ci-suites.cjs');
 for(const paths of [
  ['tests/illustrative-icons-browser.cjs'],
  ['tests/visual-browser.cjs'],
  ['tests/knowledge-workspace-browser.cjs','tests/global-search-browser.cjs'],
  ['assets/memento-storage-guard.js']
 ]){
  const plan=planFor(paths);
  for(const group of plan.groups)assert(suitesForGroup(group).length,group);
 }
 assert.deepEqual(suitesForGroup('test-illustrative-icons-browser'),['illustrative-icons-browser']);
});
check("unknown suites fail during planning and cannot launch arbitrary files",()=>{
 const {suitesForGroup}=require('./ci-suites.cjs');
 for(const suite of ['unknown-browser','../storage-safety','masterplan-browser']){
  assert.throws(()=>suitesForGroup('test-'+suite),/Unknown direct browser suite/);
 }
 assert.throws(()=>suitesForGroup('unknown-group'),/Unknown CI group/);
 assert.throws(()=>planFor(['tests/unknown-browser.cjs']),/Unknown direct browser suite/);
});
check("retired browser files select current full coverage without reviving V1 routes",()=>{
 for(const suite of ['masterplan-browser','knowledge-v2-browser','knowledge-covers-browser','notes-direction-c-browser','journal-upgrade-browser']){
  const p=planFor(['tests/'+suite+'.cjs']);
  assert.equal(p.tier,'high',suite);assert.deepEqual(p.groups,FULL);
  assert.equal(p.upgrade,false,suite);
 }
});
check("full coverage exercises the icon and postmerge smoke journeys once",()=>{
 const {suitesForGroup}=require('./ci-suites.cjs');
 const suites=planFor(['tests/ci-plan.cjs']).groups.flatMap(suitesForGroup);
 for(const suite of ['illustrative-icons-browser','visual-browser'])assert.equal(suites.filter(s=>s===suite).length,1,suite);
});
check("shared smoke assertions run the smoke journey without a duplicate direct suite",()=>{
 assert.deepEqual(planFor(['tests/helpers/visual-assertions.cjs']).groups,['interface-smoke']);
 assert.deepEqual(planFor(['tests/visual-browser.cjs','tests/helpers/visual-assertions.cjs']).groups,['test-visual-browser']);
 assert.equal(planFor(['tests/ci-suites.cjs']).tier,'high','Registry changes must retain full safety coverage');
});
check("Agent Markdown skills are documentation-only, not a browser regression",()=>{
 const doc=planFor(["AGENTS.md","docs/android-pwa-ux-standaard.md",".agents/skills/android-ux-inspector/SKILL.md",".agents/skills/design-system-guardian/SKILL.md"]);
 assert.equal(doc.tier,"none");assert.deepEqual(doc.groups,[]);assert.equal(doc.upgrade,false);
 const code=planFor([".agents/skills/android-ux-inspector/browser-helper.js"]);
 assert.notEqual(code.tier,"none","Executable helpers remain code");
});
check("local CSS selects only a mobile smoke journey",()=>{
 const a=planFor(["assets/memento-dictation.css"]);assert.equal(a.tier,"low");assert.deepEqual(a.groups,["interface-smoke"]);assert.equal(a.upgrade,false);
});
check("shared CSS selects visual and layout checks, not all safety suites",()=>{
 const a=planFor(["assets/memento-glass.css"]);assert.equal(a.tier,"medium");assert(a.groups.includes("interface-layout-smoke"));assert(!a.groups.includes("interface-smoke"));assert(!a.groups.includes("data-full"));
});
check("day materials and menu decorators retain the V3 integration contract",()=>{
 for(const file of ["assets/memento-glass.css","assets/memento-glass.js","assets/memento-ui.css","assets/memento-base-app.css"]){
  assert(planFor([file]).groups.includes("interface-day"),file);
 }
});
check("knowledge UI selects relevant life browser journeys",()=>{
 const a=planFor(["assets/memento-knowledge.css"]);assert(a.groups.includes("life-knowledge"));assert(!a.groups.includes("interface-smoke"));assert(!a.groups.includes("life-full"));
});
check("global search assets and shared navigation select the existing search journey",()=>{
 for(const file of ["assets/memento-global-search.js","assets/memento-global-search-core.js","assets/memento-global-search.css","assets/memento-unified-nav.js"]){
  const p=planFor([file]);
  assert.deepEqual(p.groups,["test-global-search-browser"],file);
  assert.equal(p.tier,file.endsWith(".css")?"low":"medium",file);
  assert.equal(p.upgrade,false,file);
 }
});
check("search and navigation impact selection deduplicates source and browser-test paths",()=>{
 const p=planFor(["assets/memento-global-search.js","assets/memento-global-search-core.js","assets/memento-global-search.css","assets/memento-unified-nav.js","tests/global-search-browser.cjs","assets/memento-global-search.js"]);
 assert.equal(p.tier,"medium");assert.deepEqual(p.groups,["test-global-search-browser"]);assert.equal(p.upgrade,false);
 const onlyTest=planFor(["tests/global-search-browser.cjs"]);
 assert.deepEqual(onlyTest.groups,["test-global-search-browser"]);
});
check("unrelated assets and core-only tests do not select the search browser",()=>{
 for(const file of ["assets/memento-start.js","assets/memento-fitness.css","assets/memento-tab-layout.js","tests/global-search-core.cjs","docs/global-search.md"]){
  assert(!planFor([file]).groups.includes("test-global-search-browser"),file);
 }
 assert.deepEqual(planFor(["assets/memento-start.js"]).groups,["interface-start"]);
 assert.deepEqual(planFor(["assets/memento-fitness.css"]).groups,["life-fitness"]);
});
check("search impact never adds a second copy to high-risk coverage or changes upgrade requirements",()=>{
 for(const file of ["assets/memento-life-app.js","assets/memento-finance-app.js","assets/memento-storage-guard.js"]){
  const p=planFor([file,"assets/memento-global-search.js","assets/memento-unified-nav.js","tests/global-search-browser.cjs"]);
  assert.equal(p.tier,"high",file);assert.deepEqual(p.groups,FULL,file);assert.equal(p.upgrade,true,file);
 }
 const planner=planFor(["tests/ci-plan.cjs","assets/memento-global-search.js"]);
 assert.equal(planner.tier,"high");assert.deepEqual(planner.groups,FULL);assert.equal(planner.upgrade,false);
 const verified=planFor(["assets/memento-global-search.js","assets/memento-unified-nav.js"],()=>null,false,true);
 assert.equal(verified.tier,"low");assert.deepEqual(verified.groups,["interface-smoke"]);assert.equal(verified.upgrade,false);
 const forced=planFor(["assets/memento-global-search.js"],()=>null,true);
 assert.equal(forced.tier,"high");assert.deepEqual(forced.groups,FULL);
});
check("finance code touching calculations forces full coverage",()=>{
 const a=planFor(["assets/memento-review-core.js"]);assert.equal(a.tier,"high");assert.deepEqual(a.groups,FULL);
});

check("extracted Finance and Life applications always retain offline data safety",()=>{
 for(const file of ["assets/memento-finance-app.js","assets/memento-life-app.js","assets/memento-finance-validation.js"]){
  const a=planFor([file]);
  assert.equal(a.tier,"high",file);
  assert.deepEqual(a.groups,FULL,file);
  assert.equal(a.upgrade,true,file+" must test old stored records when updating entrypoint code");
 }
});
check("base stylesheet is shared UI, not a trivial isolated cosmetic patch",()=>{
 const a=planFor(["assets/memento-base-app.css"]);
 assert.equal(a.tier,"medium");
 assert(a.groups.includes("interface-layout-smoke"));
 assert(!a.groups.includes("interface-smoke"));
 assert.equal(a.upgrade,false);
});
check("storage guard changes require full coverage and upgrade",()=>{
 const a=planFor(["assets/memento-storage-guard.js"]);assert.equal(a.tier,"high");assert(a.upgrade);
});
check("cache URL changes do not masquerade as a rewrite",()=>{
 assert(versionOnlyHtml(htmlA,htmlB));assert(workerCacheOnly(swA,swB));
 const a=planFor(["index.html","sw.js","assets/memento-knowledge.css"],read({"index.html":{before:htmlA,after:htmlB},"sw.js":{before:swA,after:swB}}));
 assert.equal(a.tier,"medium");assert.equal(a.upgrade,false);assert(a.groups.includes("life-knowledge"));
});
check("adding precache entries requires full offline review",()=>{
 const modified=swB.replace('["./assets/old.css?v=new"]','["./assets/old.css?v=new","./assets/extra.js?v=new"]');
 assert(!workerCacheOnly(swA,modified));
 const a=planFor(["sw.js"],read({"sw.js":{before:swA,after:modified}}));
 assert.equal(a.tier,"high");assert.equal(a.upgrade,true);
});
check("inline CSS and matching cache versions need visual checks, not storage upgrade",()=>{
 const a='<style id="tasks">.task-menu{width:32px}</style><script>save()</script>'+htmlA;
 const b='<style id="tasks">.task-menu{width:44px}</style><script>save()</script>'+htmlB;
 assert(styleOnlyHtml(a,b));
 const plan=planFor(["index.html","sw.js","assets/memento-base-app.css"],read({
  "index.html":{before:a,after:b},"sw.js":{before:swA,after:swB}
 }));
 assert.equal(plan.tier,"medium");assert.equal(plan.upgrade,false);
 assert(plan.groups.includes("interface-layout-smoke"));assert(plan.groups.includes("interface-day"));
 assert(!plan.groups.includes("life-full"));assert(!plan.groups.includes("data-full"));
});
check("changing scripts, markup, or style structure cannot be called CSS-only",()=>{
 const a='<style>.task{color:green}</style><script>save()</script>';
 for(const changed of [
  a.replace("save()","erase()"),
  a.replace("<script>","<script type=\"module\">"),
  a.replace("<style>","<style id=\"unsafe\">"),
  a.replace("</style>","</style><input onfocus=\"erase()\">"),
  '<script>save()</script>'
 ]){
  assert(!styleOnlyHtml(a,changed));
  const plan=planFor(["index.html"],read({"index.html":{before:a,after:changed}}));
  assert.equal(plan.tier,"high");assert.equal(plan.upgrade,true);
 }
});
check("fake style markup in JavaScript cannot mask a script edit",()=>{
 const a='<script>const x="<style>before</style>";</script><style>.task{color:green}</style>';
 const b=a.replace("before</style>","after</style>");
 assert(!styleOnlyHtml(a,b));
 assert.equal(planFor(["index.html"],read({"index.html":{before:a,after:b}})).tier,"high");
});
check("unknown HTML baseline remains high risk",()=>{
 const plan=planFor(["index.html"],read({}));
 assert.equal(plan.tier,"high");assert.equal(plan.upgrade,true);
});
check("changes to inline scripts remain high risk",()=>{
 const a=planFor(["index.html"],read({"index.html":{before:htmlA+'<script>save()</script>',after:htmlB+'<script>erase()</script>'}}));
 assert.equal(a.tier,"high");assert(a.upgrade);
});
check("worker fetch event changes remain high risk",()=>{
 const a=planFor(["sw.js"],read({"sw.js":{before:swA,after:swB.replace("fetch","activate")}}));
 assert.equal(a.tier,"high");assert(a.upgrade);
});
check("modified browser test runs itself, without unrelated suites",()=>{
 const a=planFor(["tests/taken-v4-browser.cjs"]);
 assert.equal(a.tier,"medium");
 assert.deepEqual(a.groups,["test-taken-v4-browser"]);
});
check("upgrade-browser changes retain full offline upgrade",()=>{
 const a=planFor(["tests/recovery-upgrade-browser.cjs"]);
 assert.equal(a.tier,"high");assert(a.upgrade);
});
check("CI and workflow changes run full coverage",()=>{
 assert.equal(planFor(["tests/ci-groups.cjs"]).tier,"high");
 assert.equal(planFor([".github/workflows/app-review.yml"]).tier,"high");
 assert.equal(planFor(["tests/ci-postmerge.cjs"]).tier,"high");
 assert.equal(planFor(["tests/ci-postmerge-regression.cjs"]).tier,"high");
});
check("manual full test request retains all browser suites",()=>{
 const a=planFor([],()=>null,true);assert.equal(a.tier,"high");assert.deepEqual(a.groups,FULL);
});
check("domain-specific CSS runs no redundant general smoke",()=>{
 const p=planFor(["assets/memento-fitness.css"]);
 assert.deepEqual(p.groups,["life-fitness"]);
});
check("existing UI interaction routes to its affected domain",()=>{
 const p=planFor(["assets/memento-calendar-ui.js"]);
 assert.equal(p.tier,"medium");assert.deepEqual(p.groups,["interface-calendar"]);
});
check("mixed Life entrypoint remains high until persistence is separated",()=>{
 const p=planFor(["assets/memento-life-app.js"]);
 assert.equal(p.tier,"high");assert.equal(p.upgrade,true);assert.deepEqual(p.groups,FULL);
});
check("full high-risk shards retain all domains, unique knowledge journey and safety tests",()=>{
 const groups=JSON.parse(require("node:child_process").execFileSync(process.execPath,[require("node:path").join(__dirname,"ci-groups.cjs"),"--list-groups"],{encoding:"utf8"}));
 function verify(byGroup){
  assert.equal(FULL.length,6,"six high-risk shards must remain");
  const fullSuites=FULL.flatMap(name=>{
   assert(Array.isArray(byGroup[name])&&byGroup[name].length>0,"missing full CI domain "+name);
   return byGroup[name];
  });
  assert.equal(fullSuites.length,27,"full matrix including icons and postmerge smoke must remain");
  assert.equal(fullSuites.filter(s=>s==="knowledge-workspace-browser").length,1,"duplicate or missing knowledge journey in full run");
  assert.equal(fullSuites.filter(s=>s==="agenda-plan-browser").length,1,"recurring agenda journey must run exactly once");
  assert.equal(fullSuites.filter(s=>s==="ai-hub-browser").length,1,"duplicate or missing AI Hub journey in full run");
  assert(byGroup["life-full"].includes("knowledge-workspace-browser"),"life-full must own knowledge journey");
  assert.deepEqual(byGroup["interface-visual"],["glass-rendering-browser","illustrative-icons-browser","visual-browser"],"visual shard retains dedicated glass journey");
  assert.deepEqual(byGroup["life-knowledge"],["knowledge-workspace-browser"],"targeted knowledge journey must remain");
  const mandatory={
   "interface-layout":["layout-completion-browser","visual-layout-browser"],
   "interface-feature":["day-v3-browser"],
   "interface-acceptance":["release-acceptance-browser"],
   "interface-visual":["glass-rendering-browser"],
   "life-full":["grocery-import-browser","followup-browser","taken-v4-browser","knowledge-workspace-browser","ai-hub-browser","quickfit-browser"],
   "data-full":["app-review-browser","storage-safety-browser","recovery-browser"]
  };
  for(const [owner,required] of Object.entries(mandatory)){
   for(const suite of required)assert(byGroup[owner].includes(suite),owner+" lost required "+suite);
  }
 }
 verify(groups);
 assert.throws(()=>verify({...groups,"interface-visual":[...groups["interface-visual"],"knowledge-workspace-browser"]}),/duplicate|27/);
 assert.throws(()=>verify({...groups,"data-full":[]}),/missing full CI domain/);
 assert.throws(()=>verify({...groups,"data-full":groups["data-full"].filter(s=>s!=="storage-safety-browser")}),/27|storage-safety-browser/);
 assert.throws(()=>verify({...groups,"life-full":groups["life-full"].filter(s=>s!=="grocery-import-browser")}),/27|grocery-import-browser/);
});
check("manual workflows reject obsolete V1 browser contracts without losing offline or safety coverage",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const mp=fs.readFileSync(path.join(__dirname,"../.github/workflows/masterplan.yml"),"utf8");
 const kc=fs.readFileSync(path.join(__dirname,"../.github/workflows/knowledge-v2.yml"),"utf8");
 for(const [name,body] of [["masterplan",mp],["knowledge",kc]]){
  assert(/workflow_dispatch:/.test(body),name+" manual entry must stay intentional");
  assert(!/node (?:app\/)?tests\/(?:masterplan-browser|masterplan-journeys|knowledge-v2-browser)\.cjs/.test(body),name+" still runs obsolete V1 DOM");
  assert(!/node (?:app\/)?tests\/visual-browser\.cjs/.test(body),name+" still runs a stale baseline geometry comparison");
  assert(!/ref: f7d1d04fdca7fc26185cb3a7931859ca9c8c903e/.test(body),name+" still pins the old visual baseline");
  assert.equal(planFor([".github/workflows/"+(name==="masterplan"?"masterplan.yml":"knowledge-v2.yml")]).tier,"high");
 }
 for(const suite of ["knowledge-v2-safety","storage-safety","storage-lock-native","memento-regression","fitness-regression"])assert(mp.includes("node tests/"+suite+".cjs"),"manual masterplan safety lost: "+suite);
 for(const suite of ["ci-groups.cjs life-knowledge high","taken-v4-browser.cjs","day-v3-browser.cjs","memento-category-browser.cjs","app-review-browser.cjs","recovery-upgrade-browser.cjs"])assert(mp.includes("node tests/"+suite),"manual masterplan journey lost: "+suite);
 assert(mp.includes("248a5dd811b90b293aebda134e67c32338563e86"),"immutable pre-F0 worker upgrade baseline missing");
 assert(mp.includes("MEMENTO_RECOVERY_BASELINE_ROOT="),"offline upgrade baseline not configured");
 for(const suite of ["knowledge-workspace-browser.cjs","storage-safety-browser.cjs","pin-disabled-regression.cjs","pin-forest-regression.cjs","knowledge-v2-publication.cjs"])assert(kc.includes("node tests/"+suite),"manual knowledge safety lost: "+suite);
 assert(kc.includes("matrix:")&&kc.includes("width: [360, 393, 412, 1280]"),"manual viewport range changed");
 assert(kc.includes("if-no-files-found: error"),"missing green visual artifact should fail");
 assert(!kc.includes("cmp \"$RUNNER_TEMP/kc2-review/before"),"old PIN pixel comparison survived");
});
check("current Knowledge portal has one runner with the approved reference and Android bundle proof",()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
 const read=p=>fs.readFileSync(path.join(root,p),"utf8");
 const runner=read("tests/knowledge-workspace-browser.cjs");
 assert(runner.includes('/docs/design-review/headquarters-approved-20261103.html'),"Approved reference must be served from checkout");
 assert(runner.includes('window.MementoAndroidVersion')&&runner.includes('window.MementoKnowledgePortal?.mount'),"Android bundle and renderer checks must remain");
 assert(runner.includes("require('./helpers/knowledge-portal-browser-checks.cjs')"),"Current shared assertions must run");
 assert(!runner.includes("knowledge-v2-browser-checks"),"Retired V1 DOM must not run");
 for(const workflow of ["android-build.yml","settings-bundle-qa.yml"]){
  const body=read(".github/workflows/"+workflow);
  assert(body.includes("node scripts/android-ci-domains.cjs"),workflow+" must run the shared current domain owner");
  assert(read("scripts/android-ci-domains.cjs").includes("run('knowledge-workspace-browser'"),"Current Knowledge journey must remain");
  assert(!body.includes("node tests/knowledge-v2-browser.cjs --portal"),workflow+" still uses the retired entry");
 }
 const old=read("tests/knowledge-v2-browser.cjs");
 assert(old.includes('if (!process.argv.includes("--portal")) throw Error'),"Retired V1 default must explicitly fail");
 assert(old.includes('require("./knowledge-workspace-browser.cjs")'),"Explicit old portal command forwards to the current runner");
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
 for(const suite of ['ci-plan-regression','service-worker-cache','ci-release-gate-regression','memento-assistant-core'])assert(core.includes("'"+suite+"'"));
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
 const qa=androidPlanFor(['.github/workflows/android-build.yml','tests/ci-plan.cjs','scripts/android-qa-matrix.cjs','package.json'],read(snapshot),true);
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
 const {projects,primary,primaryOnly,responsiveExclude,screenshotKeys,finance,life}=require('../scripts/android-qa-matrix.cjs');
 const spec=fs.readFileSync(path.join(root,'tests/android-ui.spec.cjs'),'utf8');
 const titles=[...spec.matchAll(/^\s*test\('([^']+)'/gm)].map(m=>m[1]);
 assert.equal(new Set(titles).size,titles.length);
 for(const title of primaryOnly)assert.equal(titles.filter(t=>t===title).length,1,'Unknown primary-only test: '+title);
 assert.deepEqual(titles.filter(t=>responsiveExclude.test(t)).sort(),[...primaryOnly].sort());
 for(const title of ['mobile navigation and visual smoke audit','all themes and critical control geometry','transaction creation and exact amount survive reload','Memento Plus: four choices, actual drag, safe cancel and button-only motion','Health Connect and first meditation preserve the existing journal'])assert(titles.includes(title)&&!responsiveExclude.test(title),'Lost responsive touch/geometry: '+title);
 assert(finance.includes('goals'));assert.equal(projects.find(p=>p.name===primary).use.viewport.width,393);
 for(const project of projects)assert.equal(screenshotKeys([project.name]).length,3*(life.length+finance.length));
 assert.throws(()=>screenshotKeys(['unknown']),/Unknown/);
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/android-build.yml'),'utf8');
 for(const obsolete of ['finance-copy-027','plus-composer-fix','retry-composer:','retry-day-qa:','finance-copy-qa:'])assert(!workflow.includes(obsolete),'Old release-specific path: '+obsolete);
 for(const job of ["needs['browser-qa'].result == 'success'","needs['domain-qa'].result == 'success'","needs['native-qa'].result == 'success'"])assert(workflow.includes(job));
});

console.log("CI_PLANNER_REGRESSION_PASS "+count+" cases");


// A proven identical PR tree needs one post-merge smoke; no evidence means full.
{
 const a=planFor(["assets/memento-life-app.js"],()=>null,false,true);
 assert.equal(a.tier,"low");assert.deepEqual(a.groups,["interface-smoke"]);
 assert.equal(a.upgrade,false);
 assert.equal(planFor(["assets/memento-life-app.js"]).tier,"high");
 assert.equal(planFor(["assets/memento-life-app.js"],()=>null,true,true).tier,"high");
}
