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
