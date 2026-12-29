"use strict";
// Fast, conservative CI planner. Full safety coverage is reserved for real
// state/security/worker/inline-code changes, not cache version-only churn.
const cp=require("node:child_process"),fs=require("node:fs");
const {FULL,retiredSuites,suitesForGroup}=require("./ci-suites.cjs");
const HIGH=/^(?:\.github\/workflows\/|tests\/helpers\/visual-fixture\.cjs$|tests\/ci-(?:suites|plan|groups|plan-regression|postmerge|postmerge-regression|release-gate|release-gate-regression)\.cjs$|assets\/memento-(?:storage-guard|backup|knowledge-store|knowledge-backup|fitness-core|trash-core|review-core|finance-dashboard-v9|finance-app|finance-validation|life-app|category-integrity)\.js$)/;
function normalizeHtml(s){
 return s.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'][^"']+?)\?v=[\w.-]+(?=["'])/g,"$1?v=VERSION");
}
function versionOnlyHtml(before,after){return typeof before==="string"&&typeof after==="string"&&normalizeHtml(before)===normalizeHtml(after)}
// Mask only the body of real HTML <style> elements. Skip scripts and comments:
// text resembling a style tag inside JavaScript must never demote a code change.
function maskInlineCss(html){
 let pos=0,keptFrom=0,count=0,output="";
 while(pos<html.length){
  const at=html.indexOf("<",pos);
  if(at<0)break;
  if(html.startsWith("<!--",at)){
   const end=html.indexOf("-->",at+4);
   if(end<0)return null;
   pos=end+3;continue;
  }
  const tag=/^<(script|style)\b[^>]*>/i.exec(html.slice(at));
  if(!tag){pos=at+1;continue}
  const type=tag[1].toLowerCase(),bodyStart=at+tag[0].length;
  const close=new RegExp("<\\/\\s*"+type+"\\s*>","gi");
  close.lastIndex=bodyStart;
  const end=close.exec(html);
  if(!end)return null;
  if(type==="style"){
   output+=html.slice(keptFrom,bodyStart)+"INLINE_CSS_"+count++;
   keptFrom=end.index;
  }
  pos=close.lastIndex;
 }
 return {html:output+html.slice(keptFrom),count};
}
function styleOnlyHtml(before,after){
 if(typeof before!=="string"||typeof after!=="string")return false;
 const a=maskInlineCss(normalizeHtml(before)),b=maskInlineCss(normalizeHtml(after));
 return !!a&&!!b&&a.count>0&&a.count===b.count&&a.html===b.html;
}
function normalizeWorker(s){
 return s.replace(/^const CACHE = [^\n]*\n/m,"const CACHE = VERSION;\n")
         .replace(/^const CORE = [^\n]*\n/m,"const CORE = VERSION;\n");
}
function workerCacheOnly(before,after){
 if(typeof before!=="string"||typeof after!=="string"||normalizeWorker(before)!==normalizeWorker(after))return false;
 const capture=s=>s.match(/^const CORE = (\[[^\n]*\]);/m);
 const a=capture(before),b=capture(after);
 if(!a||!b)return false;
 try{
  const norm=entry=>entry.replace(/\?v=[\w.-]+(?=$)/,"?v=VERSION");
  const names=s=>JSON.parse(s[1]).map(norm);
  return JSON.stringify(names(a))===JSON.stringify(names(b));
 }catch{return false}
}
function planFor(paths,read=()=>null,forceFull=false,verifiedPostmerge=false){
 const application=[...new Set(paths)].filter(p=>p&&!/^docs\//.test(p)&&!/^\.agents\/skills\/(?:[^/]+\/)*[^/]+\.md$/.test(p)&&!["AGENTS.md","README.md"].includes(p));
 if(!application.length&&!forceFull)return {tier:"none",groups:[],upgrade:false,files:paths};
 // Safe only after Git + GitHub API proof that this exact tree already passed PR CI.
 // Never applied for manual force-full or unverifiable/direct pushes to main.
 if(verifiedPostmerge&&!forceFull)return {tier:"low",groups:["interface-smoke"],upgrade:false,files:paths,postmerge:true};
 const htmlStyleOnly=application.includes("index.html")&&styleOnlyHtml(read("index.html","before"),read("index.html","after"));
 let high=forceFull,needsUpgrade=false;
 const groups=new Set();
 for(const p of application){
  const match=p.match(/^tests\/([\w-]+-browser)\.cjs$/);
  if(!match||match[1]==="recovery-upgrade-browser")continue;
  if(retiredSuites.has(match[1])){high=true;continue}
  const group="test-"+match[1];suitesForGroup(group);groups.add(group);
 }
 for(const p of application){
  if(HIGH.test(p)){high=true;continue}
  if(p==="tests/recovery-upgrade-browser.cjs"){high=true;needsUpgrade=true;continue}
  if(p==="index.html"&&!versionOnlyHtml(read(p,"before"),read(p,"after"))&&!htmlStyleOnly){high=true;needsUpgrade=true}
  if(p==="sw.js"&&!workerCacheOnly(read(p,"before"),read(p,"after"))){high=true;needsUpgrade=true}
 }
 // Actual changes to the offline lifecycle and persistent data must be upgrade-tested.
 if(high&&application.some(p=>p==="sw.js"&&!workerCacheOnly(read(p,"before"),read(p,"after"))
  ||/^assets\/memento-(?:storage-guard|backup|knowledge-store|knowledge-backup|fitness-core|trash-core|finance-app|finance-validation|life-app)\.js$/.test(p)))needsUpgrade=true;
 if(high)return {tier:"high",groups:FULL,upgrade:needsUpgrade,files:paths};
 const shared=htmlStyleOnly||application.some(p=>/^assets\/memento-(?:glass|layout|ui|tokens|base-app)\.css$/.test(p));
 const medium=application.some(p=>p==="index.html"||p==="sw.js"||p.endsWith(".js")||p.startsWith("tests/")||shared);
 const onlyTests=application.every(p=>p.startsWith("tests/"));
 // A PR changing only browser tests runs those exact tests, without duplicates.
 if(onlyTests&&application.every(p=>/^tests\/[\w-]+-browser\.cjs$/.test(p)))return {tier:"medium",groups:[...groups],upgrade:false,files:paths};
 // The shared assertions execute inside visual-browser, including postmerge smoke.
 if(application.includes('tests/helpers/visual-assertions.cjs')&&!groups.has('test-visual-browser'))groups.add('interface-smoke');
 if(application.includes('assets/memento-appointment-recurrence.js'))groups.add('test-agenda-plan-browser');
 if(application.some(p=>['tests/helpers/quick-note-browser-checks.cjs','assets/memento-dictation.js'].includes(p))&&!groups.has('test-day-v3-browser'))groups.add('interface-day');
 // Reuse the existing search journey for search assets and shared menu routing;
 // it also verifies rejected navigation and note/Fitness draft preservation.
 if(application.some(p=>/^assets\/memento-(?:global-search(?:-core)?\.js|global-search\.css|unified-nav\.js)$/.test(p)))groups.add("test-global-search-browser");
 if(application.some(p=>/knowledge|note|journal|cover/i.test(p)&&p!=='tests/helpers/quick-note-browser-checks.cjs'))groups.add("life-knowledge");
 if(application.some(p=>/fitness|quickfit/i.test(p)))groups.add("life-fitness");
 if(application.some(p=>/assistant|dictation/i.test(p)&&p.endsWith(".js")))groups.add("life-assistant");
 if(application.some(p=>/finance|account|transaction|receipt|categor|budget/i.test(p)))groups.add("data-finance");
 if(application.some(p=>/storage|backup|recovery/i.test(p)))groups.add("data-storage");
 if(application.some(p=>/calendar|agenda/i.test(p)&&p!=='tests/agenda-plan-browser.cjs'))groups.add("interface-calendar");
 if(application.some(p=>/memento-start/i.test(p)))groups.add("interface-start");
 // Global material/style changes require a layout check, but not every domain suite.
 if(shared)groups.add("interface-layout-smoke");
 if(application.some(p=>/^assets\/memento-(?:glass|ui|base-app)\.(?:css|js)$/.test(p)))groups.add("interface-day");
 // A domain-specific browser journey already covers the UI. Do not spawn a
 // redundant general visual journey on a second Chromium runner.
 if(!onlyTests&&groups.size===0)groups.add("interface-smoke");
 return {tier:medium?"medium":"low",groups:[...groups],upgrade:false,files:paths};
}
function git(args){return cp.execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]})}
function locateBase(){
 const proposed=process.env.MEMENTO_CI_BASE_SHA;
 if(proposed&&/^[a-f0-9]{40}$/.test(proposed)&&!/^(0{40})$/.test(proposed)){
  try{git(["cat-file","-e",proposed+"^{commit}"])}
  catch{git(["fetch","--no-tags","--depth=1","origin",proposed])}
  return proposed;
 }
 return "HEAD^";
}
function collect(){
 const base=locateBase();
 const paths=git(["diff","--name-only",base,"HEAD"]).split(/\r?\n/).filter(Boolean);
 const read=(file,which)=>{
  try{return which==="before"?git(["show",base+":"+file]):fs.readFileSync(file,"utf8")}catch{return null}
 };
 return planFor(paths,read,process.env.MEMENTO_CI_FORCE_FULL==="true",
  process.env.MEMENTO_CI_POSTMERGE_VERIFIED==="true"&&process.env.GITHUB_EVENT_NAME==="push"&&process.env.GITHUB_REF==="refs/heads/main");
}

// Android has a deliberately conservative local-presentation fast path.
// Every other change (including unknown files, CI, native, JS and data) receives full coverage.
const ANDROID_PROJECTS=['primary-393','compact-360','standard-411','large-480'];
const ANDROID_DOMAINS=['settings','day','knowledge','fitness','storage'];
const ANDROID_LOCAL_CSS=Object.freeze({
 'assets/memento-finance-periods.css':['settings'],
 'assets/memento-settings.css':['settings'],
 'assets/memento-knowledge.css':['knowledge','day'],
 'assets/memento-fitness.css':['fitness','day'],
 'assets/memento-quality.css':['day','knowledge']
});
// Only literal colour-value edits are proven cosmetic here. No new selectors,
// declarations, imports, layout, visibility, pointer events or custom variables.
// The scanner leaves comments, strings and functions untouched.
function maskCssColours(source){
 if(typeof source!=='string')return null;
 let out='',depth=0,parens=0,brackets=0;
 const colour=/^(\s*(?:color|background(?:-color)?|border-color|outline-color|text-decoration-color|caret-color|fill|stroke)\s*:\s*)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?=\s*(?:!important\s*)?[;}])/i;
 for(let i=0;i<source.length;){
  const c=source[i];
  if(source.startsWith('/*',i)){
   const end=source.indexOf('*/',i+2);if(end<0)return null;
   out+=source.slice(i,end+2);i=end+2;continue;
  }
  if(c==='"'||c==="'"){
   let end=i+1;
   while(end<source.length&&source[end]!==c){if(source[end]==='\\')end++;end++}
   if(end>=source.length)return null;out+=source.slice(i,end+1);i=end+1;continue;
  }
  if(c==='\\'){if(i+1>=source.length)return null;out+=source.slice(i,i+2);i+=2;continue}
  if(c==='(')parens++;if(c===')')parens--;
  if(c==='[')brackets++;if(c===']')brackets--;
  if(!parens&&!brackets){if(c==='{')depth++;if(c==='}')depth--;}
  if(depth<0||parens<0||brackets<0)return null;
  out+=c;i++;
  if(depth>0&&!parens&&!brackets&&(c==='{'||c===';')){
   const m=colour.exec(source.slice(i));if(m){out+=m[1]+'#MEMENTO_LITERAL_COLOUR';i+=m[0].length;}
  }
 }
 return depth||parens||brackets?null:out;
}
function cosmeticCssOnly(before,after){
 if(before===after)return false;
 const a=maskCssColours(before),b=maskCssColours(after);
 return a!==null&&b!==null&&a===b;
}
function versionOnlyPackage(before,after){
 try{
  const a=JSON.parse(before),b=JSON.parse(after);
  if(!a||!b||typeof a.version!=='string'||typeof b.version!=='string')return false;
  delete a.version;delete b.version;return JSON.stringify(a)===JSON.stringify(b);
 }catch{return false}
}
// Files that cannot change the shipped web/PWA runtime. Unknown paths fail closed.
const ANDROID_QA_SCRIPTS=new Set([
 'scripts/android-ci-core.cjs','scripts/android-ci-domains.cjs','scripts/android-qa-matrix.cjs',
 'scripts/compare-android-visuals.cjs','scripts/test-android-native.cjs','scripts/android-design-acceptance.cjs',
 'playwright.config.cjs','AGENTS.md','DESIGN.md','LEESMIJ.txt','README.md','capacitor.config.json'
]);
function identicalWebRuntime(paths,read){
 return paths.every(p=>/^(?:\.github\/|\.agents\/|docs\/|tests\/|native\/|android\/)/.test(p)
  ||ANDROID_QA_SCRIPTS.has(p)
  ||p==='package.json'&&versionOnlyPackage(read(p,'before'),read(p,'after')));
}
function androidPlanFor(paths,read=()=>null,verifiedBaseline=false){
 const web=planFor(paths,read,!verifiedBaseline,false);
 const changes=[...new Set(paths)].filter(p=>!/^docs\/WORKPACKAGE-[\d.]+\.md$/.test(p)&&p!=='docs/TECHNISCHE_ROADMAP.md'&&p!=='README.md');
 const owners=changes.filter(p=>Object.hasOwn(ANDROID_LOCAL_CSS,p));
 const narrow=verifiedBaseline&&owners.length>0&&web.tier!=='high'&&changes.every(p=>
  Object.hasOwn(ANDROID_LOCAL_CSS,p)&&cosmeticCssOnly(read(p,'before'),read(p,'after'))
  ||p==='index.html'&&versionOnlyHtml(read(p,'before'),read(p,'after'))
  ||p==='sw.js'&&workerCacheOnly(read(p,'before'),read(p,'after'))
  ||p==='package.json'&&versionOnlyPackage(read(p,'before'),read(p,'after')));
 const sameRuntime=verifiedBaseline&&identicalWebRuntime(changes,read);
 const harnessChanged=changes.some(p=>p==='tests/recovery-upgrade-browser.cjs'||p==='tests/helpers/visual-fixture.cjs');
 // An identical worker cannot take over from itself. QA-only/native-only changes
 // still run real storage, migration, browser and native checks. An altered
 // upgrade harness receives the existing immutable older baseline instead.
 const upgradeReason=sameRuntime?(harnessChanged?'historical-harness':'identical-web-runtime'):
  narrow&&!changes.includes('sw.js')?'local-cosmetic':'worker-transition';
 return {scope:narrow?'local-presentation':'full',projects:narrow?['primary-393','compact-360']:[...ANDROID_PROJECTS],
  domains:narrow?[...new Set(['storage',...owners.flatMap(p=>ANDROID_LOCAL_CSS[p])])]:[...ANDROID_DOMAINS],
  upgrade:!['identical-web-runtime','local-cosmetic'].includes(upgradeReason),upgradeReason,webTier:web.tier,files:paths};
}
function androidRequiredJobs(plan){
 if(!plan||!Array.isArray(plan.projects)||!Array.isArray(plan.domains)||!plan.projects.includes('primary-393')||!plan.domains.includes('storage')||
  new Set(plan.projects).size!==plan.projects.length||new Set(plan.domains).size!==plan.domains.length||
  !plan.projects.every(p=>ANDROID_PROJECTS.includes(p))||!plan.domains.every(d=>ANDROID_DOMAINS.includes(d)))throw Error('Invalid Android coverage plan');
 if(plan.scope==='full'&&(plan.projects.length!==ANDROID_PROJECTS.length||plan.domains.length!==ANDROID_DOMAINS.length||plan.upgrade!==true&&plan.upgradeReason!=='identical-web-runtime'))throw Error('Incomplete full Android coverage');
 if(!['worker-transition','historical-harness','identical-web-runtime','local-cosmetic'].includes(plan.upgradeReason)||plan.upgrade!==!['identical-web-runtime','local-cosmetic'].includes(plan.upgradeReason))throw Error('Invalid offline upgrade decision');
 if(plan.scope!=='full'&&plan.scope!=='local-presentation')throw Error('Unknown Android scope');
 return ['plan','preview',...plan.projects.map(p=>'browser-qa ('+p+')'),...plan.domains.map(d=>'domain-qa ('+d+')'),'native-qa (platform)','native-qa (mindfulness)'];
}
function latestAndroidTag(releases){
 const tags=releases.filter(r=>r.isDraft===false&&r.isPrerelease===false&&/^android-v\d+\.\d+\.\d+$/.test(r.tagName)).map(r=>r.tagName);
 const version=t=>t.slice(9).split('.').map(Number);
 tags.sort((a,b)=>{const x=version(a),y=version(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]});
 if(!tags.length)throw Error('No verified published Android baseline');
 return tags[tags.length-1];
}
function collectAndroid(){
 const releases=JSON.parse(cp.execFileSync('gh',['release','list','--limit','100','--json','tagName,isDraft,isPrerelease'],{encoding:'utf8'}));
 const tag=latestAndroidTag(releases);
 git(['fetch','--no-tags','--depth=1','origin','refs/tags/'+tag]);
 const baseline=git(['rev-parse','FETCH_HEAD^{commit}']).trim();
 if(!/^[a-f0-9]{40}$/.test(baseline)||JSON.parse(git(['show',baseline+':package.json'])).version!==tag.slice(9))throw Error('Published baseline does not match Android version');
 const paths=git(['diff','--name-only',baseline,'HEAD']).split(/\r?\n/).filter(Boolean);
 const read=(file,which)=>{try{return which==='before'?git(['show',baseline+':'+file]):fs.readFileSync(file,'utf8')}catch{return null}};
 const plan=androidPlanFor(paths,read,true);
 return {...plan,baseline,tag,requiredJobs:androidRequiredJobs(plan)};
}

if(require.main===module&&process.argv.includes('--android')){
 const plan=collectAndroid();
 const outputs={scope:plan.scope,projects:JSON.stringify(plan.projects),domains:JSON.stringify(plan.domains),upgrade:String(plan.upgrade),upgrade_reason:plan.upgradeReason,baseline:plan.baseline,baseline_tag:plan.tag,required_jobs:JSON.stringify(plan.requiredJobs)};
 console.log('MEMENTO_ANDROID_PLAN '+JSON.stringify(plan));
 if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(outputs).map(([k,v])=>k+'='+v).join('\n')+'\n');
}else if(require.main===module){
 const plan=collect();
 const outputs={tier:plan.tier,groups:JSON.stringify(plan.groups),upgrade:String(plan.upgrade)};
 console.log("MEMENTO_CI_PLAN "+JSON.stringify(plan));
 if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(outputs).map(([k,v])=>k+"="+v).join("\n")+"\n");
}
module.exports={planFor,versionOnlyHtml,styleOnlyHtml,workerCacheOnly,FULL,androidPlanFor,androidRequiredJobs,latestAndroidTag,cosmeticCssOnly,identicalWebRuntime,ANDROID_PROJECTS,ANDROID_DOMAINS};

