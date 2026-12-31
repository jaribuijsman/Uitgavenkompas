"use strict";
// Fast, conservative CI planner. Full safety coverage is reserved for real
// state/security/worker/inline-code changes, not cache version-only churn.
const cp=require("node:child_process"),fs=require("node:fs");
function normalizeHtml(s){
 return s.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'][^"']+?)\?v=[\w.-]+(?=["'])/g,"$1?v=VERSION");
}
function versionOnlyHtml(before,after){return typeof before==="string"&&typeof after==="string"&&normalizeHtml(before)===normalizeHtml(after)}
function normalizeWorker(s){
 return s.replace(/^const CACHE = "[A-Za-z0-9._-]+";$/m,"const CACHE = VERSION;")
         .replace(/^const CORE = \[[^\n]*\];$/m,"const CORE = VERSION;");
}
function workerCacheOnly(before,after){
 if(typeof before!=="string"||typeof after!=="string"||normalizeWorker(before)!==normalizeWorker(after))return false;
 if(!/^const CACHE = "[A-Za-z0-9._-]+";$/m.test(before)||!/^const CACHE = "[A-Za-z0-9._-]+";$/m.test(after))return false;
 const capture=s=>s.match(/^const CORE = (\[[^\n]*\]);$/m);
 const a=capture(before),b=capture(after);
 if(!a||!b)return false;
 try{
  const norm=entry=>entry.replace(/\?v=[\w.-]+(?=$)/,"?v=VERSION");
  const names=s=>JSON.parse(s[1]).map(norm);
  return JSON.stringify(names(a))===JSON.stringify(names(b));
 }catch{return false}
}
function git(args){return cp.execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]})}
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
// The reviewed disclosure primitive moves existing nodes; only its initial open state may change.
const REVIEWED_DISCLOSURE="/* Shared presentation primitive. Moves existing nodes, preserving native handlers and data.\n   Callers own component selection and open state; keyed layout folds are idempotent. */\n(()=>{'use strict';\n function fold(nodes,title,{open=false,key}={}){\n  nodes=nodes.filter(Boolean);if(!nodes.length)return null;\n  if(key){const existing=nodes[0].closest('details[data-ml-fold]');if(existing)return existing;}\n  const details=document.createElement('details');details.className='mg-fold';details.open=open;\n  if(key){details.classList.add('ml-fold');details.dataset.mlFold=key;}\n  const summary=document.createElement('summary');summary.textContent=title;details.append(summary);\n  const body=document.createElement('div');body.className='mg-fold-body';details.append(body);\n  nodes[0].before(details);nodes.forEach(node=>body.append(node));return details;\n }\n window.MementoDisclosure=Object.freeze({fold});\n})();\n";
function safeUiLiteralOnly(path,before,after){
 if(path!=='assets/memento-disclosure.js'||typeof before!=='string'||typeof after!=='string'||before===after)return false;
 const closed=REVIEWED_DISCLOSURE,opened=closed.replace('function fold(nodes,title,{open=false,key}={}){','function fold(nodes,title,{open=true,key}={}){');
 return before===closed&&after===opened||before===opened&&after===closed;
}
function assetVersionTransition(path,read){
 const versions=(html,sw)=>{
  if(typeof html!=='string'||typeof sw!=='string')return null;
  try{
   const prefix='./'+path+'?v=';
   const tag=path.endsWith('.css')?/<link\b[^>]*?\shref=["']([^"']+)["']/g:/<script\b[^>]*?\ssrc=["']([^"']+)["']/g;
   const scripts=[...html.matchAll(tag)].map(m=>m[1]).filter(x=>x.startsWith(prefix));
   const core=JSON.parse(sw.match(/^const CORE = (\[[^\n]*\]);$/m)[1]).filter(x=>x.startsWith(prefix));
   const cache=sw.match(/^const CACHE = "([A-Za-z0-9._-]+)";$/m)[1];
   if(scripts.length!==1||core.length!==1||scripts[0]!==core[0]||!/^[\w.-]+$/.test(scripts[0].slice(prefix.length)))return null;
   return {version:scripts[0].slice(prefix.length),cache};
  }catch{return null}
 };
 const a=versions(read('index.html','before'),read('sw.js','before')),b=versions(read('index.html','after'),read('sw.js','after'));
 return Boolean(a&&b&&a.version!==b.version&&a.cache!==b.cache);
}
// Only the changed owners may roll their cache keys. Other script, style
// and worker entries must stay byte-identical across the transition.
function boundedTransition(owners,read){
 if(!owners.every(p=>assetVersionTransition(p,read)))return false;
 for(const file of ['index.html','sw.js']){
  const normalized=which=>{
   let text=read(file,which);
   if(file==='sw.js')text=text.replace(/^const CACHE = "[A-Za-z0-9._-]+";$/m,'const CACHE = VERSION;');
   for(const p of owners){
    const prefix='./'+p+'?v=',start=text.indexOf(prefix);
    if(start<0||start!==text.lastIndexOf(prefix))return null;
    const pos=start+prefix.length;
    text=text.slice(0,pos)+text.slice(pos).replace(/^[\w.-]+/,'VERSION');
   }
   return text;
  };
  const old=normalized('before');
  if(!old||old!==normalized('after'))return false;
 }
 return true;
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
 'scripts/compare-android-visuals.cjs','scripts/test-android-native.cjs','scripts/android-design-acceptance.cjs','scripts/quality-gates.cjs','scripts/android-ci-reuse.cjs',
 'playwright.config.cjs','AGENTS.md','DESIGN.md','LEESMIJ.txt','README.md','capacitor.config.json'
]);
function identicalWebRuntime(paths,read){
 return paths.every(p=>/^(?:\.github\/|\.agents\/|docs\/|tests\/|native\/|android\/)/.test(p)
  ||ANDROID_QA_SCRIPTS.has(p)
  ||p==='package.json'&&versionOnlyPackage(read(p,'before'),read(p,'after')));
}
function androidPlanFor(paths,read=()=>null,verifiedBaseline=false){
 const changes=[...new Set(paths)].filter(p=>!/^docs\/WORKPACKAGE-[\d.]+\.md$/.test(p)&&p!=='docs/TECHNISCHE_ROADMAP.md'&&p!=='README.md');
 const owners=changes.filter(p=>Object.hasOwn(ANDROID_LOCAL_CSS,p));
 const narrow=verifiedBaseline&&owners.length>0&&changes.every(p=>
  Object.hasOwn(ANDROID_LOCAL_CSS,p)&&cosmeticCssOnly(read(p,'before'),read(p,'after'))
  ||p==='index.html'&&versionOnlyHtml(read(p,'before'),read(p,'after'))
  ||p==='sw.js'&&workerCacheOnly(read(p,'before'),read(p,'after'))
  ||p==='package.json'&&versionOnlyPackage(read(p,'before'),read(p,'after')));
 const uiOwners=changes.filter(p=>safeUiLiteralOnly(p,read(p,'before'),read(p,'after')));
 const functional=verifiedBaseline&&uiOwners.length>0&&changes.includes('index.html')&&changes.includes('sw.js')&&
  boundedTransition(uiOwners,read)&&changes.every(p=>
   uiOwners.includes(p)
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
 // Coverage and publication timing are separate. A local diff without an
 // aligned cache transition still gets its tests but cannot be expedited.
 const quickReady=functional||narrow&&changes.includes('sw.js')&&changes.includes('index.html')&&boundedTransition(owners,read);
 return {quickReady,scope:functional?'safe-functional-ui':narrow?'local-presentation':'full',projects:narrow?['primary-393','compact-360']:[...ANDROID_PROJECTS],
  domains:narrow?[...new Set(['storage',...owners.flatMap(p=>ANDROID_LOCAL_CSS[p])])]:[...ANDROID_DOMAINS],
  upgrade:!['identical-web-runtime','local-cosmetic'].includes(upgradeReason),upgradeReason,files:paths};
}
function androidRequiredJobs(plan){
 if(!plan||!Array.isArray(plan.projects)||!Array.isArray(plan.domains)||!plan.projects.includes('primary-393')||!plan.domains.includes('storage')||
  new Set(plan.projects).size!==plan.projects.length||new Set(plan.domains).size!==plan.domains.length||
  !plan.projects.every(p=>ANDROID_PROJECTS.includes(p))||!plan.domains.every(d=>ANDROID_DOMAINS.includes(d)))throw Error('Invalid Android coverage plan');
 if(plan.scope==='full'&&(plan.projects.length!==ANDROID_PROJECTS.length||plan.domains.length!==ANDROID_DOMAINS.length||plan.upgrade!==true&&plan.upgradeReason!=='identical-web-runtime'))throw Error('Incomplete full Android coverage');
 if(!['worker-transition','historical-harness','identical-web-runtime','local-cosmetic'].includes(plan.upgradeReason)||plan.upgrade!==!['identical-web-runtime','local-cosmetic'].includes(plan.upgradeReason))throw Error('Invalid offline upgrade decision');
 if(plan.scope==='safe-functional-ui'&&(plan.projects.length!==ANDROID_PROJECTS.length||plan.domains.length!==ANDROID_DOMAINS.length||plan.upgrade!==true||plan.upgradeReason!=='worker-transition'))throw Error('Incomplete functional UI coverage');
 if(!['full','local-presentation','safe-functional-ui'].includes(plan.scope))throw Error('Unknown Android scope');
 return ['plan','preview',...plan.projects.map(p=>'browser-qa ('+p+')'),...plan.domains.map(d=>'domain-qa ('+d+')'),'native-qa (platform)','native-qa (mindfulness)'];
}
function releaseTiming(plan,quick){
 const jobs=androidRequiredJobs(plan);
 if(!quick)return {pre:jobs,post:[]};
 if(!plan.quickReady||!['local-presentation','safe-functional-ui'].includes(plan.scope)||!plan.upgrade)throw Error('No proven Quick boundary');
 // Journal and Ritual share Knowledge and Quality. Keep their native journey
 // up front too. Only an unrelated timer/reflection suite may move.
 const isolated=plan.scope==='local-presentation'&&!plan.domains.includes('knowledge');
 const post=isolated?['native-qa (mindfulness)']:[];
 const pre=jobs.filter(name=>!post.includes(name));
 if(pre.length+post.length!==jobs.length||!pre.includes('native-qa (platform)')||!pre.includes('domain-qa (storage)'))throw Error('Incomplete publication coverage');
 return {pre,post};
}
function latestAndroidTag(releases){
 const tags=releases.filter(r=>r.isDraft===false&&r.isPrerelease===false&&/^android-v\d+\.\d+\.\d+$/.test(r.tagName)).map(r=>r.tagName);
 const version=t=>t.slice(9).split('.').map(Number);
 tags.sort((a,b)=>{const x=version(a),y=version(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]});
 if(!tags.length)throw Error('No verified published Android baseline');
 return tags[tags.length-1];
}
// Quick Release accepts only machine-proven presentation scopes and regular files.
function fastReleaseAllowed(plan,rawDiff){
 if(!plan?.quickReady||!['local-presentation','safe-functional-ui'].includes(plan?.scope)||!Array.isArray(plan.files)||typeof rawDiff!=='string')return false;
 const entries=rawDiff.split('\0');if(entries.pop()!=='')return false;
 if(entries.length%2||entries.length/2!==plan.files.length)return false;
 const seen=new Set();
 for(let i=0;i<entries.length;i+=2){
  const m=/^:([0-7]{6}) ([0-7]{6}) [0-9a-f]+ [0-9a-f]+ ([A-Z])$/.exec(entries[i]),p=entries[i+1];
  if(!m||!plan.files.includes(p)||seen.has(p))return false;
  seen.add(p);
  const narrative=/^docs\/WORKPACKAGE-[\d.]+\.md$/.test(p)||p==='docs/TECHNISCHE_ROADMAP.md'||p==='README.md';
  if(m[2]!=='100644'||!(m[1]==='100644'&&m[3]==='M'||narrative&&m[1]==='000000'&&m[3]==='A'))return false;
 }
 return seen.size===plan.files.length;
}
function visualRequiredPaths(paths,read){
 return paths.filter(p=>! /^(docs\/|tests\/|\.agents\/|\.github\/)/.test(p)&&!['README.md','AGENTS.md','DESIGN.md','LEESMIJ.md','playwright.config.cjs'].includes(p)&&!ANDROID_QA_SCRIPTS.has(p)&&!(p==='index.html'&&versionOnlyHtml(read(p,'before'),read(p,'after')))&&!(p==='sw.js'&&workerCacheOnly(read(p,'before'),read(p,'after')))&&!(p==='package.json'&&versionOnlyPackage(read(p,'before'),read(p,'after'))));
}
function collectAndroid(){
 const releases=JSON.parse(cp.execFileSync('gh',['release','list','--limit','100','--json','tagName,isDraft,isPrerelease'],{encoding:'utf8'}));
 const tag=latestAndroidTag(releases);
 git(['fetch','--no-tags','--depth=1','origin','refs/tags/'+tag]);
 const baseline=git(['rev-parse','FETCH_HEAD^{commit}']).trim();
 if(!/^[a-f0-9]{40}$/.test(baseline)||JSON.parse(git(['show',baseline+':package.json'])).version!==tag.slice(9))throw Error('Published baseline does not match Android version');
 const paths=git(['diff','--name-only','--no-renames','-z',baseline,'HEAD','--']).split('\0').filter(Boolean);
 const read=(file,which)=>{try{return which==='before'?git(['show',baseline+':'+file]):fs.readFileSync(file,'utf8')}catch{return null}};
 const plan=androidPlanFor(paths,read,true);
 const fastAllowed=fastReleaseAllowed(plan,git(['diff','--raw','--no-renames','-z',baseline,'HEAD','--']));
 const fast=releaseTiming(plan,fastAllowed);
 return {...plan,baseline,tag,visualPaths:visualRequiredPaths(paths,read),requiredJobs:androidRequiredJobs(plan),fastAllowed,fast};
}

// Promotion allows only the current workpackage's narrative and the roadmap.
function promotionPathsCompatible(paths,version){
 if(!/^\d+\.\d+\.\d+$/.test(version)||!Array.isArray(paths))return false;
 const allowed=new Set(['docs/TECHNISCHE_ROADMAP.md','docs/WORKPACKAGE-'+version+'.md']);
 return paths.every(p=>allowed.has(p));
}
function checkPromotionSource(sha){
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid candidate SHA');
 const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
 const paths=git(['diff','--name-only','--no-renames','-z',sha,'HEAD','--']).split('\0').filter(Boolean);
 return promotionPathsCompatible(paths,version);
}
// Explicit review checkpoints let GitHub-only agents use the existing read-only
// runner without workflow_dispatch access. No automatic test or release on normal pushes.
function visualReviewPlan(event,ref,subject,manualMode){
 const specialists=['icons','journal','knowledge','fitness'];
 if(event==='workflow_dispatch'){
  if(!['android','contracts',...specialists,'historical-upgrade'].includes(manualMode))throw Error('Unknown manual visual review mode');
  return {mode:manualMode,widths:[360,393,412,480]};
 }
 if(event!=='push'||!/^refs\/heads\/work\/memento-\d+\.\d+\.\d+$/.test(ref)||!subject.startsWith('Review Android '))return null;
 const match=/^Review Android (icons|journal|knowledge|fitness)( matrix)?$/.exec(subject);
 if(!match)throw Error('Use Review Android <icons|journal|knowledge|fitness> [matrix]');
 return {mode:match[1],widths:match[2]?[360,393,412,480]:[393]};
}
if(require.main===module){
 if(process.argv[2]==='--visual-review'){
  const plan=visualReviewPlan(process.env.GITHUB_EVENT_NAME||'',process.env.GITHUB_REF||'',git(['log','-1','--format=%s']).trim(),process.env.MEMENTO_REVIEW_MANUAL_MODE||'');
  if(!plan)throw Error('Visual review checkpoint not authorized for this event/ref');
  console.log('MEMENTO_VISUAL_REVIEW_PLAN '+JSON.stringify(plan));
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'mode='+plan.mode+'\nwidths='+JSON.stringify(plan.widths)+'\n');
 }else if(process.argv[2]==='--promotion-compatible'){
  if(!checkPromotionSource(process.argv[3]))process.exitCode=1;
 }else{
 if(!process.argv.includes('--android'))throw Error('Use --android: the historical web planner is retired');
 const plan=collectAndroid();
 const outputs={visual_required:String(plan.visualPaths.length>0),visual_paths:JSON.stringify(plan.visualPaths),scope:plan.scope,projects:JSON.stringify(plan.projects),domains:JSON.stringify(plan.domains),upgrade:String(plan.upgrade),upgrade_reason:plan.upgradeReason,baseline:plan.baseline,baseline_tag:plan.tag,required_jobs:JSON.stringify(plan.requiredJobs),fast_allowed:String(plan.fastAllowed),fast_pre:JSON.stringify(plan.fast.pre),pre_native:JSON.stringify(plan.fast.pre.filter(j=>j.startsWith('native-qa (')).map(j=>j.slice(11,-1))),post_native:JSON.stringify(plan.fast.post.map(j=>j.slice(11,-1)))};
 console.log('MEMENTO_ANDROID_PLAN '+JSON.stringify(plan));
 if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(outputs).map(([k,v])=>k+'='+v).join('\n')+'\n');

 }
}
module.exports={visualRequiredPaths,releaseTiming,fastReleaseAllowed,visualReviewPlan,promotionPathsCompatible,versionOnlyHtml,workerCacheOnly,androidPlanFor,androidRequiredJobs,latestAndroidTag,cosmeticCssOnly,identicalWebRuntime,ANDROID_PROJECTS,ANDROID_DOMAINS};

