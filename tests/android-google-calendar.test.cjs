const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=html.match(/<script id="memento-google-calendar-integration">([\s\S]*?)<\/script>/)[1];
function setup({native=true,available=true,preferred=false,plugin={},webResult={access_token:'test-only',expires_in:3600}}={}){
 const calls=[],handlers={},stored=new Map(),event={id:'fixture',summary:'Fictieve afspraak',start:{date:'2026-12-28'},end:{date:'2026-12-29'}};
 if(preferred)stored.set('memento_gcal_connected_preference_v1','yes');
 const nativeBridge={
  async connectCalendar(opts){calls.push(['connect',opts.interactive]);return {connected:true}},
  async calendarPage(opts){calls.push(['page',opts.pageToken]);return {items:[event]}},
  async disconnectCalendar(){calls.push(['disconnect']);return {disconnected:true,revoked:false}},
  ...plugin
 };
 const window={Capacitor:{isNativePlatform:()=>native,getPlatform:()=>native?'android':'web',isPluginAvailable:()=>available,Plugins:{MementoGoogle:nativeBridge}},
  addEventListener:(name,fn)=>{handlers[name]=fn},MementoLife:{paintTodayAppointments(){},rememberGoogleAppointments(items){calls.push(['remember',items.length])}}};
 const google={accounts:{oauth2:{initTokenClient(o){calls.push(['web-oauth',o.scope]);return {requestAccessToken(){o.callback(webResult)}}},revoke(){calls.push(['web-revoke'])}}}};
 window.google=google;
 const document={hidden:false,body:{classList:{contains:()=>false}},getElementById:()=>null,querySelector:()=>null,addEventListener:(name,fn)=>{handlers[name]=fn}};
 const ctx={window,document,google,location:{protocol:'https:'},URLSearchParams,localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},fetch:async()=>{calls.push(['web-fetch']);return {ok:true,json:async()=>({items:[event]})}}};
 vm.runInNewContext(script,ctx);
 return {api:window.MementoGoogleCalendar,calls,handlers,stored,document,disconnect(){handlers.click({target:{closest:s=>s==='[data-gcal-action]'?{dataset:{gcalAction:'disconnect'}}:null}})}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('Android explicit connect uses native scope bridge and no web token',async()=>{
 const x=setup();assert.equal(await x.api.connect(),true);await tick();
 assert.equal(x.api.todayState().connected,true);
 assert.deepEqual(x.calls.slice(0,3),[['connect',true],['page',''],['remember',1]]);
 assert.ok(!x.calls.some(a=>a[0].startsWith('web-')));
});
test('native cancelled consent and missing bridge never fall back to embedded OAuth',async()=>{
 for(const x of [setup({available:false}),setup({plugin:{async connectCalendar(){return {connected:false,reason:'cancelled'}}}})]){
  assert.equal(await x.api.connect(),false);assert.equal(x.api.todayState().connected,false);assert.ok(!x.calls.some(a=>a[0]==='web-oauth'||a[0]==='page'));
 }
});
test('automatic restoration is noninteractive, opt-in and lock aware',async()=>{
 const x=setup({preferred:true,plugin:{async connectCalendar(o){x.calls.push(['connect',o.interactive]);return {connected:false,reason:'permission'}}}});
 x.document.hidden=true;x.handlers.load();await tick();assert.equal(x.calls.length,0);
 x.document.hidden=false;x.handlers['visibilitychange']();await tick();assert.deepEqual(x.calls,[['connect',false]]);assert.equal(x.api.todayState().connected,false);
 const y=setup();y.handlers.load();await tick();assert.equal(y.calls.length,0);
});
test('native pagination is complete before publishing; expired consent is not successful',async()=>{
 const x=setup({plugin:{async calendarPage(o){if(!o.pageToken)return {items:[{id:'one'}],nextPageToken:'next'};throw Object.assign(Error('expired'),{code:'AUTH_REQUIRED'})}}});
 assert.equal(await x.api.connect(),true);await tick();assert.equal(x.api.todayState().connected,false);assert.ok(!x.calls.some(a=>a[0]==='remember'));
});
test('native disconnect stops restoration and keeps web revoke out of Android',async()=>{
 const x=setup();await x.api.connect();await tick();x.disconnect();await tick();assert.equal(x.api.todayState().connected,false);
 assert.equal(x.stored.has('memento_gcal_connected_preference_v1'),false);
 assert.ok(x.calls.some(a=>a[0]==='disconnect'));assert.ok(!x.calls.some(a=>a[0]==='web-revoke'));const n=x.calls.length;x.handlers['memento-native-foreground']();await tick();assert.equal(x.calls.length,n);
});
test('browser calendar still uses web OAuth and API',async()=>{
 const x=setup({native:false});x.api.connect();await tick();assert.equal(x.api.todayState().connected,true);
 assert.ok(x.calls.some(a=>a[0]==='web-oauth'));assert.ok(x.calls.some(a=>a[0]==='web-fetch'));assert.ok(!x.calls.some(a=>a[0]==='connect'));
});
