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
test('native version and stylesheet are bundled',()=>{
 const version=require('../package.json').version;
 assert.ok(html.includes('memento-android-experience.css?native='+version));
 assert.ok(fs.readFileSync(path.join(root,'assets/memento-android-version.js'),'utf8').includes(JSON.stringify(version)));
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
     "html body #lifeApp[data-life-view=today] .d4-head h1",
     "font-size"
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
   ],
   [
     "html body[data-compass-area=finance] .app #globalPeriodMode",
     "flex"
   ],
   [
     "html body[data-compass-area=finance] .app #globalPeriodMode",
     "max-width"
   ]
 ];
 assertSingleNativeOwner(css,checks,assert);
});

test('interactive finance layouts load before Glass without a parallel legacy step renderer',()=>{
 const files=['memento-disclosure.js','memento-layout.js','memento-glass.js'];
 const positions=files.map(file=>html.indexOf('./assets/'+file+'?native='));
 assert.ok(positions.every(i=>i>=0),'Presentation scripts must be present in Android bundle');
 assert.ok(positions[0]<positions[1]&&positions[1]<positions[2],'Disclosure, Layout, Glass load in dependency order');
 for(const file of files.slice(1))assert.doesNotMatch(fs.readFileSync(path.join(root,'assets',file),'utf8'),/mg-(?:research|receipt)-steps/,'Legacy step strip must not have a second renderer or cleanup pass');
});

test('transaction cards render their existing interactive structure at the source',()=>{
 const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const renderer=finance.split('\n').find(line=>line.includes("document.getElementById('txList').innerHTML=pageList.length"));
 assert.ok(renderer,'Transaction list renderer must be present');
 assert.match(renderer,/<button type="button" class="ml-tx-open" data-edit-tx=/);
 assert.match(renderer,/<details class="mg-fold ml-fold ml-tx-details" data-ml-fold="transaction-row"><summary>Details<\/summary>/);
 assert.doesNotMatch(layout,/mlRow|ml-tx-open|transaction-row/,'No second transaction card renderer');
});

test('budget figures and explicit account confirmation are rendered at their source',()=>{
 const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const budget=finance.split('\n').find(line=>line.startsWith('function renderBudgets()'));
 const account=finance.split('\n').find(line=>line.startsWith('function renderAccounts()'));
 assert.ok(budget&&account);
 assert.match(budget,/budgetStats'\)\.innerHTML=statCard\('Resterend totaalbudget'/);
 assert.match(budget,/<details class="mg-fold ml-fold" data-ml-fold="budget-numbers"><summary>Meer budgetcijfers<\/summary>/);
 assert.doesNotMatch(layout,/budget-numbers/);
 assert.match(account,/data-account-actual="\$\{a\.id\}" data-mg-explicit="1"/);
 assert.match(account,/data-mg-confirm-balance="actual-\$\{a\.id\}">Saldo controleren/);
 assert.match(account,/<summary>Startpositie instellen<\/summary>/);
 assert.doesNotMatch(glass,/input\.dataset\.mgExplicit='1'/);
 assert.match(glass,/if\(b\.dataset\.mgConfirmBalance\)/);
 assert.match(finance,/if\(ac\.dataset\.mgExplicit&&!ac\.dataset\.mgConfirm\)return/);
});

test('Fitness Insights owns its cards without retired routine or proposal decorators',()=>{
 const fitness=fs.readFileSync(path.join(root,'assets/memento-fitness.js'),'utf8');
 const glass=fs.readFileSync(path.join(root,'assets/memento-glass.js'),'utf8');
 const layout=fs.readFileSync(path.join(root,'assets/memento-layout.js'),'utf8');
 assert.match(fitness,/const insightFold=/);
 assert.match(fitness,/selected\?strengthPanel\+frequencyPanel:frequencyPanel\+strengthPanel/);
 assert.doesNotMatch(glass,/ft-routine-heading|mgRoutineJump|Spieropbouw · jouw huidige niveau|const progress=fitness\.querySelector/);
 assert.doesNotMatch(layout,/fitness-proposal|Spieropbouw · jouw huidige niveau/);
 assert.match(glass,/openedExercises\.has\(panel\.id\)/,'Keep active training exercise behavior');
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
 const cards=life.slice(life.indexOf('function wishCards()'),life.indexOf('function wishCards()')+4200);
 assert.match(cards,/class="life-panel mg-wish-card ml-wish-row"/);
 assert.match(cards,/class="ml-wish-meta"/);
 assert.match(cards,/<summary>Beheer<\/summary>/);
 for(const action of ['data-life-wish-edit','data-life-wish-delete','data-life-wish-restore','data-life-research'])assert.ok(cards.includes(action),action);
 assert.match(life,/data-ml-fold="wish-properties"/);
 assert.doesNotMatch(glass,/card\.dataset\.mgWish/);
 assert.doesNotMatch(layout,/'mlWish'|wish-properties/);
});
