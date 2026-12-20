const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'www');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','manifest.json','sw.js','assets']){
 const source=path.join(root,name);
 if(!fs.existsSync(source))throw Error('Missing web source: '+name);
 fs.cpSync(source,path.join(out,name),{recursive:true});
}
console.log('Android web assets prepared in www/');

fs.writeFileSync(path.join(out,'assets','memento-android-version.js'),'window.MementoAndroidVersion='+JSON.stringify(require('../package.json').version)+';\n');
const html=path.join(out,'index.html');
const sourceHtml=fs.readFileSync(html,'utf8');
if(!sourceHtml.includes('<head>')||!sourceHtml.includes('</body>'))throw Error('Missing native script insertion anchors');
// The finance app reads the native version during initial rendering.
fs.writeFileSync(html,sourceHtml.replace('<head>','<head><script src="./assets/memento-android-version.js"></script>').replace('</body>','<script src="./assets/memento-android-updates.js"></script><script src="./assets/memento-android-security.js"></script><script src="./assets/memento-android-experience.js"></script><script src="./assets/memento-reminder-planner.js"></script><script src="./assets/memento-android-integration-core.js"></script><script src="./assets/memento-android-integration.js"></script><script src="./assets/memento-android-notifications.js"></script><script src="./assets/memento-health-core.js"></script><script src="./assets/memento-health-connect.js"></script><script src="./assets/memento-ritual-core.js"></script><script src="./assets/memento-reflection-core.js"></script><script src="./assets/memento-mindfulness.js"></script><link rel="stylesheet" href="./assets/memento-mindfulness.css"><link rel="stylesheet" href="./assets/memento-android-notifications.css"></body>'));

// Native assets are bundled locally; never reuse an old PWA cache across APK upgrades.
const version=require('../package.json').version;
const finance=path.join(out,'assets','memento-finance-app.js');
fs.writeFileSync(finance,fs.readFileSync(finance,'utf8').replace("if('serviceWorker'in navigator&&location.protocol.startsWith('http'))","if(false&&'serviceWorker'in navigator&&location.protocol.startsWith('http'))"));
let nativeHtml=fs.readFileSync(html,'utf8');
nativeHtml=nativeHtml.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'])(\.\/assets\/[^"'?\s<>]+)(?:\?[^"'\s<>]*)?(["'])/gi,(_match,prefix,url,suffix)=>prefix+url+'?native='+version+suffix);
nativeHtml=nativeHtml.replace('</body>',"<script>if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).catch(()=>{});if(window.caches)caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('memento-')).map(k=>caches.delete(k)))).catch(()=>{})}</script></body>");
nativeHtml=nativeHtml.replace('</body>','<style id="native-insets-fix">#mementoQuickNav{padding-bottom:7px!important}#lifeApp .life-main{padding-bottom:95px!important}body[data-compass-area=finance]>.app .main{padding-bottom:90px!important}#mementoStart .ms-footer{padding-bottom:14px!important}</style></body>');
nativeHtml=nativeHtml.replace('</body>','<link rel="stylesheet" href="./assets/memento-android-experience.css?native='+version+'"></body>');
const oldCalendarStatus="if(!valid()&&!rows.length&&!message)result+=";
if(!nativeHtml.includes(oldCalendarStatus))throw Error('Missing calendar status anchor');
nativeHtml=nativeHtml.replace("else if(!available)result+='<p class=\"gcal-message\">Google-afspraken ophalen…</p>';","else if(!valid()&&!message)result+='<p class=\"gcal-message\">Google Agenda is niet verbonden.</p>';\n  else if(valid()&&!available&&!message)result+='<p class=\"gcal-message\">Google-afspraken ophalen…</p>';");
fs.writeFileSync(html,nativeHtml);
const nav=path.join(out,'assets','memento-unified-nav.js');
let navSource=fs.readFileSync(nav,'utf8');
const oldGroups="['Kennis',['notes']],['Fitness',['fitness']],['Levenskwaliteit',['quality']]";
if(!navSource.includes(oldGroups))throw Error('Missing native menu groups');
navSource=navSource.replace(oldGroups,"['Persoonlijk',['notes','fitness','quality']]");
navSource=navSource.replace("a==='life'?'Leven — alle onderdelen':'Financiën — alle onderdelen'","a==='life'?'Meer · Leven':'Meer · Financiën'").replace("['backup','Instellingen','backup']","['backup','Instellingen','settings']");
fs.writeFileSync(nav,navSource);
// Retire any previously registered native PWA worker without touching user storage.
fs.writeFileSync(path.join(out,'sw.js'),"self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('memento-'))await caches.delete(key);await self.registration.unregister();await self.clients.claim()})()));");
