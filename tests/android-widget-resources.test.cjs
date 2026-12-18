const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
// Check attributes in every generated XML opening tag, before invoking Gradle.
function verifyAttributes(xml,path){
 for(const tag of xml.matchAll(/<([A-Za-z][\w.-]*)(\s[^<>]*?)?\/?>/g)){
  const seen=new Set();
  for(const a of (tag[2]||'').matchAll(/(?:^|\s)([\w:.-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g)){
   if(seen.has(a[1]))throw Error(path+': duplicate '+a[1]+' on '+tag[1]);
   seen.add(a[1]);
  }
 }
}
function checkGenerator(generate){
 const manifest='android/app/src/main/AndroidManifest.xml';
 const files=new Map([[manifest,'<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application></application></manifest>']]);
 const fs={mkdirSync(){},readFileSync(p){if(!files.has(p))throw Error('Missing fixture '+p);return files.get(p);},writeFileSync(p,s){files.set(p,s);}};
 generate(fs);
 for(const [p,xml] of files)if(p.endsWith('.xml'))verifyAttributes(xml,p);
 const normal=files.get('android/app/src/main/res/layout/memento_widget.xml');
 if(!normal||!normal.includes('android:textColor="#AAB8AE"')||!normal.includes('android:textColor="#F0F3F0"'))throw Error('Widget text colors missing');
 if([...files.keys()].filter(p=>/\/xml\/memento_widget_/.test(p)).length!==6)throw Error('Expected six provider definitions');
 for(const suffix of ['','_wide']){
  const q=files.get('android/app/src/main/res/layout/memento_widget_quick'+suffix+'.xml');
  const ids=[...q.matchAll(/android:id="@\+id\/mw_new_([^"]+)"/g)].map(x=>x[1]);
  if(ids.join(',')!=='task,appointment,note,expense'||q.includes('<TextView')||q.includes('android:text='))throw Error('Quick widget must have four icon-only actions');
 }
 for(const style of ['transparent','soft','dark'])if(!files.has('android/app/src/main/res/drawable/mw_quick_'+style+'.xml'))throw Error('Missing quick style: '+style);
}

test('generated widget XML has unique attributes and all six provider definitions',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../scripts/configure-android-widgets.cjs'),'utf8');
 checkGenerator(fakeFs=>vm.runInNewContext(source,{require:name=>{if(name!=='node:fs')throw Error('Unexpected import '+name);return fakeFs;}}));
});
