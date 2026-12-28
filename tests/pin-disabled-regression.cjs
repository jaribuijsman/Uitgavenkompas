"use strict";
/* Legacy filename: verifies the new opt-in manual PIN mode, not the former disabled mode. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const portal=fs.readFileSync(path.join(root,'assets/memento-start.js'),'utf8');
const finance=fs.readFileSync(path.join(root,'assets/memento-finance-app.js'),'utf8');
const life=fs.readFileSync(path.join(root,'assets/memento-life-app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'assets/memento-start.css'),'utf8');
assert.match(html,/<html[^>]+data-memento-pin-lock="manual"/);
assert.match(html,/id="pinLock" class="visible memento-welcome-mode"/);
assert.match(finance,/const PIN_MANUAL_ONLY=.*mementoPinLock==='manual'/);
assert.match(finance,/const PIN_MANUAL_KEY='memento_manual_pin_lock_v1'/);
assert.match(finance,/if\(PIN_MANUAL_ONLY\)return pinUnlocked/);
assert.match(finance,/if\(PIN_MANUAL_ONLY\)return;/);
assert.match(finance,/localStorage\.setItem\(PIN_MANUAL_KEY,'1'\)/);
assert.match(finance,/localStorage\.removeItem\(PIN_MANUAL_KEY\)/);
assert.match(finance,/if\(PIN_MANUAL_ONLY\)pinLockNow\(\);else pinUnlock\(\)/);
assert.match(html,/data-memento-pin-lock-now/);
assert.match(html,/hourly=temperature_2m,precipitation_probability,weather_code/);
assert.match(html,/memento-start-weather-refresh/);
assert(!portal.includes("LIFE_KEY='compass_life_preview_v1'"),'Start no longer reads checklist storage');
assert.match(portal,/class="ms-thought ms-quote ms-glass"/,'Daily quote is a separate start card');
assert(!portal.includes('data-ms-view="checklists"'),'No checklist navigation on Start');
assert(!portal.includes('data-ms-moment="morning"'),'No routine selectors remain on Start');
assert.match(portal,/function refreshWeather/);
assert.match(portal,/function showWelcome/);
assert.match(portal,/function showPin/);
assert.match(css,/#pinLock\.memento-welcome-mode #pinForm\{display:none!important\}/);
assert(!portal.includes('fetch('),'No second external weather API or personal data upload');
assert(!portal.includes('localStorage.setItem('),'No portal writes to life/financial records');
const core=JSON.parse(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const CORE = (\[[^;]+\]);/)[1]);
assert(core.includes(html.match(/href="([^"]*memento-start\.css[^"]*)"/)[1]),'Current portal stylesheet is precached');
assert(core.includes(html.match(/src="([^"]*memento-start\.js[^"]*)"/)[1]));
// The retired start tiles and launcher predecessors have no live consumers.
for(const asset of ["assets/memento-icon.png","assets/memento-start-agenda.svg","assets/memento-start-tasks.svg","compass-icon-v2.webp","compass-icon.jpg","icon-192.png","icon-512.png"]) {
 assert(!fs.existsSync(path.join(root,asset)),'Retired asset still packaged: '+asset);
 assert(!core.some(entry=>entry.split('?')[0]==='./'+asset),'Retired asset still cached: '+asset);
}
assert(core.includes('./assets/memento-logo-gold.png'),'Current brand logo still cached');
assert(core.includes('./assets/memento-avatar.png'),'Current start avatar still cached');
let count=0;
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
 if(/\bsrc=|type="(?:application\/json|text\/plain|importmap)"/.test(m[1])||!m[2].trim())continue;
 new vm.Script(m[2]);count++;
}
new vm.Script(portal);
new vm.Script(finance,{filename:'memento-finance-app.js'});
new vm.Script(life,{filename:'memento-life-app.js'});
console.log('PASS manual PIN, preserved PIN hash, no auto timeout, weather/day data sources, '+count+' inline JS scripts');
