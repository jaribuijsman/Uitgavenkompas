const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../www');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
test('all bundled local scripts and styles exist and scripts parse',()=>{
 for(const m of html.matchAll(/<(script|link)\b[^>]*?\b(?:src|href)=["'](\.\/assets\/[^"'?]+)(?:\?[^"']*)?["']/gi)){
  const file=path.join(root,m[2]);assert.ok(fs.existsSync(file),m[2]);
  if(m[1].toLowerCase()==='script')new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
 }
});
test('generated Android minimum SDK supports native Google and encrypted queue APIs',()=>{
 const minimum=require('../scripts/android-min-sdk.cjs');
 const original='ext {\n    minSdkVersion = 23\n    compileSdkVersion = 35\n    targetSdkVersion = 35\n}\n';
 const expected=original.replace('minSdkVersion = 23','minSdkVersion = 26');
 assert.equal(minimum(original),expected);
 assert.equal(minimum(expected),expected);
 const higher=original.replace('minSdkVersion = 23','minSdkVersion = 28');
 assert.equal(minimum(higher),higher);
 assert.equal(minimum(original.replaceAll('\n','\r\n')),expected.replaceAll('\n','\r\n'));
 assert.throws(()=>minimum('ext { }'),/Missing or ambiguous/);
 assert.throws(()=>minimum(original+'minSdkVersion = 24\n'),/Missing or ambiguous/);
 assert.match(fs.readFileSync(path.resolve(__dirname,'../scripts/configure-android-native.cjs'),'utf8'),/require\('\.\/android-min-sdk\.cjs'\)\(fs\.readFileSync\(variables,'utf8'\)\)/);
});
test('native version and stylesheet are bundled',()=>{
 const version=require('../package.json').version;
 assert.ok(html.includes('memento-android-experience.css?native='+version));
 assert.ok(fs.readFileSync(path.join(root,'assets/memento-android-version.js'),'utf8').includes(JSON.stringify(version)));
});
test('native Drive transport is bundled without debug bridge logging',()=>{
 assert.ok(html.includes('memento-android-drive.js?native='));
 assert.ok(html.includes('memento-drive-settings.js?native='));
 assert.match(fs.readFileSync(path.join(root,'assets/memento-life-app.js'),'utf8'),/data-ms-drive aria-label="Google Drive" hidden/);
 assert.equal(require('../capacitor.config.json').android.loggingBehavior,'none');
});
test('Android bundle uses native Google auth without the remote OAuth SDK',()=>{
 assert.ok(!html.includes('<script src="https://accounts.google.com/gsi/client"'));
 assert.ok(html.includes('plugin.connectCalendar({interactive})'));
 assert.ok(html.includes('plugin.calendarPage({start:start.toISOString()'));
});
test('calendar disconnected state does not report loading',()=>{
 assert.ok(html.includes('else if(valid()&&!available&&!message)'));
 assert.ok(html.includes('else if(!valid()&&!message)'));
});
test('agenda action wrapper has explicit grid placement',()=>{
 const css=fs.readFileSync(path.join(root,'assets/memento-android-experience.css'),'utf8');
 assert.match(css,/>\.memento-event-actions\{grid-area:1\/3\/3\/4!important/);
});

test('native notification integration is bundled and parses',()=>{
 for(const file of ['memento-android-integration.js','memento-android-notifications.js','memento-android-integration-core.js','memento-reminder-planner.js','memento-mindfulness.js','memento-health-core.js','memento-health-connect.js','memento-ritual-core.js']){
  assert.ok(html.includes('./assets/'+file),file+' absent from Android bundle');
  new vm.Script(fs.readFileSync(path.join(root,'assets',file),'utf8'),{filename:file});
 }
});

test('navigation source is copied byte-for-byte into Android bundle',()=>{
 const relative='assets/memento-unified-nav.js';
 assert.deepEqual(fs.readFileSync(path.join(root,relative)),fs.readFileSync(path.join(root,'..',relative)));
});

// Specific formerly shadowed native declarations: later approved values remain the owners.
// This is a targeted structural regression guard, not a generic CSS parser or visual approval.
function assertSingleNativeOwner(css,checks,assert){
 const rules=[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 for(const [selector,property] of checks){
  const matching=rules.filter(rule=>rule[1].split(',').map(s=>s.trim()).includes(selector));
  const declarations=matching.flatMap(rule=>rule[2].split(';').map(s=>s.trim()).filter(s=>s.startsWith(property+':')));
  assert.equal(declarations.length,1,selector+' / '+property+' must have one native declaration; found '+declarations.join(', '));
 }
}
test('formerly shadowed Android layout declarations have one owner',()=>{
 const css=fs.readFileSync(path.join(root,'assets/memento-android-experience.css'),'utf8');
 const checks=[
   [
     "html body #compassAreaBar",
     "gap"
   ],
   [
     "html body #compassAreaBar .life-area-switch button",
     "min-height"
   ],
   [
     "html body #compassAreaBar .life-area-switch button",
     "padding"
   ],
   [
     "html body #compassAreaBar .life-area-switch button",
     "font-size"
   ],
   [
     "html body #compassAreaBar .memento-life-brand img",
     "max-width"
   ],
   [
     "html body #compassAreaBar .memento-life-brand img",
     "object-fit"
   ],
   [
     "html body #mementoQuickNav button",
     "min-height"
   ],
   [
     "html body #lifeApp[data-life-view=today] .d4-day-controls",
     "margin-bottom"
   ],
   [
     "html body #lifeApp .memento-day-caption",
     "margin-bottom"
   ],
   [
     "html body #lifeApp[data-life-view=agenda] .memento-cal-grid",
     "gap"
   ],
   [
     "html body #mementoStart .ms-quote-summary",
     "padding"
   ],
   [
     "html body #lifeApp[data-life-view=wishes] .life-toolbar",
     "gap"
   ],
   [
     "html body #lifeApp[data-life-view=wishes] .life-toolbar",
     "margin-block"
   ],
   [
     "html body #lifeApp .dr-progress",
     "height"
   ]
 ];
 assertSingleNativeOwner(css,checks,assert);
 assert.ok(!/\.finance-global-period|#globalPeriodMode|#globalMonth/.test(css),'Native CSS must not own removed global period controls');
});

test('interactive finance layouts load before Glass without a parallel legacy step renderer',()=>{
 const files=['memento-disclosure.js','memento-layout.js','memento-glass.js'];
 const positions=files.map(file=>html.indexOf('./assets/'+file+'?native='));
 assert.ok(positions.every(i=>i>=0),'Presentation scripts must be present in Android bundle');
 assert.ok(positions[0]<positions[1]&&positions[1]<positions[2],'Disclosure, Layout, Glass load in dependency order');
 for(const file of files.slice(1))assert.doesNotMatch(fs.readFileSync(path.join(root,'assets',file),'utf8'),/mg-(?:research|receipt)-steps/,'Legacy step strip must not have a second renderer or cleanup pass');
});

test('dashboard chart tabs and finance help have a single source owner',()=>{
 const dashboard=fs.readFileSync(path.join(root,'assets/memento-finance-dashboard-v9.js'),'utf8');
 const tab=fs.readFileSync(path.join(root,'assets/memento-tab-layout.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
 assert.equal((dashboard.match(/class="m9-chart-tabs"/g)||[]).length,1);
 assert.ok(dashboard.indexOf('class="m9-chart-tabs"')<dashboard.indexOf('class="m9-chart-head"'));
 assert.match(dashboard,/let chartOpen=false/);
 assert.match(dashboard,/data-m9-type="net-expense"/);
 assert.match(dashboard,/prefers-reduced-motion/);
 assert.doesNotMatch(dashboard,/m9-net-detail|m9-detail-body|m9-period-note|Uitgaven in beeld|Dag 1 ·/);
 assert.doesNotMatch(layout,/m9-chart-tabs|smartbuy-intro|moneycoach-intro|smartbuy-guide/);
 assert.doesNotMatch(tab,/smartbuy-guide|moneycoach-intro|Onderzoeksaanpak & toelichting|Hoe werkt Slim Kopen/);
 for(const key of ['smart-help','coach-help'])assert.equal((html.match(new RegExp('data-ml-fold="'+key+'"','g'))||[]).length,1);
 assert.match(finance,/view\.insertBefore\(panel,view\.querySelector\('\[data-ml-fold="smart-help"\]'\)\)/);
});

test('static financial disclosures have one markup owner and no duplicate decorator',()=>{
 const tab=fs.readFileSync(path.join(root,'assets/memento-tab-layout.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 for(const key of ['planning-assumptions','planning-numbers','planning-scenario','receipt-json'])assert.equal((html.match(new RegExp('data-ml-fold="'+key+'"','g'))||[]).length,1,key);
 assert.doesNotMatch(tab,/accountPeriodBreakdown|accountReconciliation|monthCloseSubtitle|memento-budget-list|memento-budget-total|Wat-als-calculator|receiptGuide/);
 assert.doesNotMatch(layout,/accountOverviewStats|accountPeriodBreakdown|accountReconciliation|planningStats|dailyBudgetBlock|planningNote/);
 assert.doesNotMatch(glass,/totalBudgetForm|scenarioAmount|receiptImportJson|txSearch/);
 assert.match(glass,/if\(lifeStructure\)releaseMenus\(\)/);
});

test('transaction cards render their existing interactive structure at the source',()=>{
 const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const renderer=finance.split('\n').find(line=>line.includes("document.getElementById('txList').innerHTML=pageList.length"));
 assert.ok(renderer,'Transaction list renderer must be present');
 assert.match(renderer,/<button type="button" class="ml-tx-open tx-ledger-open" data-edit-tx=/);
 assert.match(renderer,/class="tx-card-title"/);
 assert.match(renderer,/class="tx-card-amount/);
 assert.match(renderer,/Bon gekoppeld/);
 assert.doesNotMatch(renderer,/transaction-row|data-delete-tx/,'Actions are reachable in the approved editor, not duplicate row menus');
 assert.match(finance,/id="deleteTxInModal">Transactie verwijderen/);
 assert.match(finance,/id="txNote"/);
 assert.match(finance,/deleteTxInModal'\)\?\.addEventListener\('click',\(\)=>deleteTransaction\(id\)\)/);
 assert.doesNotMatch(layout,/mlRow|ml-tx-open|transaction-row/,'No second transaction card renderer');
});

test('budget figures and explicit account confirmation are rendered at their source',()=>{
 const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const budget=finance.split('\n').find(line=>line.startsWith('function renderBudgets()'));
 const account=finance.slice(finance.indexOf('function renderAccounts()'),finance.indexOf('function donutPath('));
 const settings=fs.readFileSync(path.join(root,'assets/memento-settings.js'),'utf8');
 assert.ok(budget&&account);
 assert.match(budget,/budgetStats'\)\.innerHTML=`<div class="fin-hero budget-signature-hero"/);assert.match(budget,/remaining=total-m\.expense/);assert.match(budget,/data-budget-limit/);
 assert.match(budget,/<details class="mg-fold ml-fold" data-ml-fold="budget-numbers"><summary>Meer budgetcijfers<\/summary>/);
 assert.doesNotMatch(layout,/budget-numbers/);
 assert.match(settings,/balance:'Rekeningbeheer'/);
 assert.equal((settings.match(/id='financeAccountManager'/g)||[]).length,1);
 assert.match(account,/Saldo controleren/);assert.match(account,/Saldo afstemmen/);assert.match(account,/Startpositie/);
 assert.match(finance,/function accountCheckModal\(id\)/);assert.match(finance,/id="balanceCheckForm"/);
 assert.match(finance,/function accountOpeningModal\(id\)/);assert.match(finance,/id="accountOpeningForm"/);
 assert.doesNotMatch(html,/id="view-accounts"|id="accountCards"|id="mlAccountSettings"|data-ml-fold="account-(period|numbers|reconciliation)"/);
 assert.doesNotMatch(finance,/data-account-actual|data-account-opening|data-mg-confirm-balance|mlAccountSettings/);
 assert.doesNotMatch(glass,/mgConfirmBalance/);
 assert.doesNotMatch(layout,/mlCompact|mlAccountSettings|data-account-actual/);
 const css=fs.readFileSync(path.join(root,'assets/memento-layout.css'),'utf8');
 assert.doesNotMatch(css,/#view-accounts\b|#mlAccountSettings\b|\.ml-account-row\b/,'Retired account screen styles must not return');
 assert.match(html,/id="txAccountMutations"/);
});

test('Fitness Insights owns its cards without retired routine or proposal decorators',()=>{
 const fitness=fs.readFileSync(path.join(root,'assets/memento-fitness.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 assert.match(fitness,/const insightFold=/);
 assert.match(fitness,/selected\?strengthPanel\+frequencyPanel:frequencyPanel\+strengthPanel/);
 assert.doesNotMatch(glass,/ft-routine-heading|mgRoutineJump|Spieropbouw · jouw huidige niveau|const progress=fitness\.querySelector/);
 assert.doesNotMatch(layout,/fitness-proposal|Spieropbouw · jouw huidige niveau/);
 assert.match(fitness,/const selected=e\.id===current\?\.id/,'Keep the chosen exercise as the focus owner');
 assert.match(fitness,/mg-exercise-fold"'.*selected\?' open':' hidden'/,'Only selected exercise fold visible and open');
 assert.doesNotMatch(glass,/openedExercises|ft-exercise-panel|mg-exercise-fold/,'No second exercise renderer');
});

test('Knowledge owns optional fields and the cooking button without generic DOM reconstruction',()=>{
 const knowledge=fs.readFileSync(path.join(root,'assets/memento-knowledge.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const journal=knowledge.split('\n').find(line=>line.includes('<section class="kc-diary-write">'));
 const direct=knowledge.split('\n').find(line=>line.includes('kc-editor-fields kc-direct-editor'));
 const recipe=knowledge.split('\n').find(line=>line.includes('Testnotities')&&line.includes('r?.notes'));
 assert.ok(journal&&direct&&recipe);
 for(const line of [journal,direct])assert.match(line,/<details class="mg-fold"><summary>Titel en tags · optioneel<\/summary><div class="mg-fold-body"><label>Titel · optioneel/);
 assert.match(journal,/data-kc-edit="tags"/);
 assert.match(recipe,/<button type="button" class="kc-btn" data-mg-cooking="">Kookstand<\/button>/);
 assert.doesNotMatch(glass,/editor\.dataset\.mgReady|const cooking=\$\('\.kc-recipe'\)/);
 assert.match(glass,/if\(b\.dataset\.mgCooking!==undefined\)/);
 assert.match(glass,/if\(b\.dataset\.mgNextStep!==undefined\)/);
 const v4=knowledge.slice(knowledge.indexOf('function renderQualityJournalEditor()'),knowledge.indexOf('function qualityJournalHistory()'));
 assert.match(v4,/id="j4-options"/);
 assert.doesNotMatch(v4,/Titel en tags · optioneel/);
});

test('wish cards and editor have one presentation owner',()=>{
 const life=fs.readFileSync(path.join(root,'assets/memento-life-app.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const cards=life.slice(life.indexOf('function wishCards()'),life.indexOf('function renderKompas()'));
 assert.match(cards,/class="kompas-row"/);
 assert.match(cards,/class="kompas-group-list"/);
 const detail=life.slice(life.indexOf('function renderKompasDetail('),life.indexOf('function validateKompas('));
 for(const action of ['edit','delete','restore','research','plan','purchase','tx-link'])assert.ok(detail.includes("'"+action+"'"),action);
 assert.match(life,/data-wish-property=/);
 assert.match(life,/data-wish-panel=/);
 assert.match(life,/function kompasPreferredResearch/);
 assert.doesNotMatch(glass,/card\.dataset\.mgWish/);
 assert.doesNotMatch(layout,/'mlWish'|wish-properties/);
});

test('Android design review verifies provenance and publication follows the simplified contract',()=>{
 const gate=require('../scripts/android-design-acceptance.cjs');
 const base='a'.repeat(40),sha='b'.repeat(40),digest='c'.repeat(64),reference='d'.repeat(64),image='e'.repeat(64);
 const label='life:notes/portal',record=gate.template();
 const mkCandidate=(s,id)=>({sha:s,sourceDigest:digest,runId:id});
 const current=mkCandidate(sha,2),prior=mkCandidate(base,1);
 const row={status:'GESLAAGD',candidate:current,reviewer:'Fictieve testreviewer',approval:'Fictief testbesluit',reviewedAt:'2026-01-01T00:00:00Z',viewport:{width:393,height:852},references:[{path:'docs/design-review/fictief.html',sha256:reference}],evidence:{artifactId:2,path:'portal.png',sha256:image}};
 const proof={baselineSha:base,repository:'test/repo',runtime:(l,s)=>l===label&&s===base?'old':'same',conditions:()=> 'fixture-v1',sourceDigest:()=>digest,runFor:id=>({id,head_sha:id===1?base:sha,conclusion:'success',head_repository:{full_name:'test/repo'},path:'.github/workflows/settings-bundle-qa.yml'}),qaFor:()=>true,referenceHashes:()=>({current:reference,reviewed:reference}),screenshotHash:()=>image};
 assert.deepEqual(gate.requiredLabels(proof),[label]);
 assert.throws(()=>gate.verify(record,proof),/NIET GEVERIFIEERD: 1 /);
 record.scopes['life:notes'].portal=row;
 assert.deepEqual(gate.verify(record,proof),{accepted:1,equivalent:0,unaffected:gate.labels.length-1});
 const settingsRecord=gate.template(),settingsLabel='finance:settings/salary';
 settingsRecord.scopes['finance:settings'].salary={...row,viewport:{width:393,height:800}};
 const settingsProof={...proof,runtime:(l,s)=>l===settingsLabel&&s===base?'old':'same'};
 assert.equal(gate.verify(settingsRecord,settingsProof).accepted,1);
 settingsRecord.scopes['finance:settings'].salary.viewport.height=799;
 assert.throws(()=>gate.verify(settingsRecord,settingsProof),/Wrong reviewed viewport/);
 const wrongDomain=structuredClone(record);wrongDomain.scopes['life:notes'].portal.viewport.height=800;
 assert.throws(()=>gate.verify(wrongDomain,proof),/Wrong reviewed viewport/);
 assert.deepEqual(gate.verify(gate.template(),{...proof,runtime:()=> 'same'}),{accepted:0,equivalent:0,unaffected:gate.labels.length});
 for(const changed of [{runtime:(l,s)=>l===label?(s==='HEAD'?'changed':s===base?'old':'same'):'same'},{conditions:(l,s)=>s==='HEAD'?'changed':'fixture-v1'},{sourceDigest:()=> 'f'.repeat(64)},{qaFor:()=>false},{runFor:id=>({...proof.runFor(id),conclusion:'failure'})},{runFor:id=>({...proof.runFor(id),head_sha:base})},{referenceHashes:()=>({current:'f'.repeat(64),reviewed:reference})},{screenshotHash:()=>null}]){
  assert.throws(()=>gate.verify(record,{...proof,...changed}));
 }
 for(const change of [r=>delete r.scopes['life:today'].menu,r=>r.scopes['life:today'].menu={status:'AFGEKEURD'},r=>r.scopes['life:notes'].portal.status='AFGEKEURD',r=>r.scopes['life:notes'].portal.viewport.width=411,r=>r.scopes['life:notes'].portal.evidence.path='../outside.png',r=>r.scopes['life:notes'].portal.references=[]]){
  const altered=structuredClone(record);change(altered);assert.throws(()=>gate.verify(altered,proof));
 }
 const duplicate=structuredClone(record);duplicate.scopes['life:notes'].sort=structuredClone(row);
 assert.throws(()=>gate.verify(duplicate,{...proof,runtime:(l,s)=>l.startsWith('life:notes/')&&['portal','sort'].includes(l.split('/')[1])&&s===base?'old':'same'}),/Screenshot reused/);
 const equivalent=structuredClone(record);equivalent.scopes['life:notes'].portal={...row,status:'ONGEWIJZIGD',reason:'Fictieve technische sanering',fixture:'same synthetic fixture',interactionVerified:true,before:{candidate:prior,evidence:{artifactId:1,path:'before.png',sha256:image}}};
 assert.deepEqual(gate.verify(equivalent,proof),{accepted:0,equivalent:1,unaffected:gate.labels.length-1});
 for(const change of [r=>r.before.evidence.sha256='f'.repeat(64),r=>r.before.candidate.sha=sha,r=>r.interactionVerified=false,r=>delete r.fixture]){
  const altered=structuredClone(equivalent);change(altered.scopes['life:notes'].portal);assert.throws(()=>gate.verify(altered,proof));
 }
 const knownBase='6996759e500db92294894e2f258f3f9a6575207b';
 const forced={...proof,baselineSha:knownBase,runtime:()=> 'same'};
 assert(gate.requiredLabels(forced).includes('finance:settings/salary'));
 const material=structuredClone(equivalent);material.scopes['life:notes'].portal.before.candidate.sha=knownBase;
 assert.throws(()=>gate.verify(material,forced),/Material change requires approved reference/);
 const file=(path,identity)=>({path,identity});
 const trees=[file('assets/memento-knowledge-portal.js','portal-1'),file('assets/memento-unified-nav.js','global-1'),file('scripts/android-design-acceptance.cjs','gate-1'),file('index.html','index-1'),file('sw.js','worker-1'),file('tests/helpers/knowledge-portal-browser-checks.cjs','fixture-1')];
 const changed=trees.map(x=>({...x,identity:x.path.includes('knowledge')?'changed':x.identity}));
 const html='<script src="./assets/memento-knowledge-portal.js?v=1"></script>',html2=html.replace('v=1','v=2');
 const digestFor=(t,l,h,c=false)=>JSON.stringify(gate.scopeEntries(t,l,c,()=>h));
 assert.equal(digestFor(trees,'life:today/overview',html),digestFor(changed,'life:today/overview',html2));
 assert.notEqual(digestFor(trees,label,html),digestFor(changed,label,html2));
 assert.equal(digestFor(trees,'life:today/overview',html,true),digestFor(changed,'life:today/overview',html2,true));
 assert.notEqual(digestFor(trees,label,html,true),digestFor(changed,label,html2,true));
 assert.notEqual(digestFor(trees,'life:today/overview',html),digestFor(trees.map(x=>x.path.includes('unified-nav')?{...x,identity:'changed'}:x),'life:today/overview',html));
 assert.notEqual(digestFor(trees,'life:today/overview',html),digestFor(trees,'life:today/overview',html+'<main>new layout</main>'));
 const actual=JSON.parse(fs.readFileSync(path.join(root,'..','docs/design-review/android-acceptance.json'),'utf8'));
 assert.equal(actual.version,2);
 assert.ok(!Object.hasOwn(gate.scopes,'finance:accounts'),'Retired navigation route must not be a design acceptance scope');
 for(const state of ['account-management','account-detail','account-reconcile','account-history','month-closure'])assert.ok(gate.scopes['finance:settings'].includes(state),'Current account management state: '+state);
 assert.deepEqual(Object.keys(actual.scopes).sort(),Object.keys(gate.scopes).sort());
 for(const [scope,states] of Object.entries(gate.scopes))assert.deepEqual(Object.keys(actual.scopes[scope]).sort(),[...states].sort());
 const workflow=fs.readFileSync(path.join(root,'..','.github/workflows/android-build.yml'),'utf8');
 // The strict receipt verifier remains available for actual design reviews.
 // Android publication follows the simplified, explicitly approved release contract.
 const rejectionCheck='select(. != null and .status == "AFGEKEURD")';
 assert(workflow.includes(rejectionCheck));
 assert(workflow.indexOf(rejectionCheck)<workflow.indexOf('RUNS="$(gh api'));
 assert(!workflow.includes('node scripts/android-design-acceptance.cjs'),'Missing historical receipts must not block publication');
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
});

test('retired day and task decorators cannot return after direct render migration',()=>{
 const life=fs.readFileSync(path.join(root,'assets/memento-life-app.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 assert.doesNotMatch(glass,/Gedachte voor vandaag|Snelle invoer · taak, notitie of dagboek/);
 assert.doesNotMatch(layout,/ml-future-count|data-memento-total/);
 assert.doesNotMatch(life,/data-memento-total/);
 assert.doesNotMatch(life,/d4CapturePanel|lifeQuickForm|submitQuickCapture/);
 assert.match(life,/dl-day-hero/);
 assert.match(life,/memento-overdue-count/);
});
