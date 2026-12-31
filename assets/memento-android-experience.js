(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
const plugin=window.Capacitor.Plugins.MementoExperience;if(!plugin)return;
const visible=e=>!!e&&e.getClientRects().length>0&&!e.closest('[hidden]');
const find=s=>[...document.querySelectorAll(s)].find(visible);
const locked=()=>document.body.classList.contains('pin-locked')||!!window.MementoAndroidPin?.locked?.();
const key='memento_android_haptics_v1';
let lastInteraction=-Infinity,lastHaptic=-Infinity,shareDialog=null,reading=false,suppressed=false,connectionBusy=false,pendingCheck=true;
const dirty=new WeakSet();
 document.addEventListener('close',e=>{if(e.target.id==='txFilterDialog')dirty.delete(e.target)},true);
function haptics(){try{return localStorage.getItem(key)!=='off'}catch{return true}}
for(const type of ['pointerdown','keydown','input','change'])document.addEventListener(type,e=>{if(e.isTrusted)lastInteraction=performance.now();if(type==='input'||type==='change'){const owner=e.target.closest?.('#lifeDialog,#modalBackdrop,dialog');if(owner)dirty.add(owner)}},true);
function saved(){const t=performance.now();if(!haptics()||t-lastInteraction>2000||t-lastHaptic<180||locked())return;lastHaptic=t;plugin.haptic().catch(()=>{})}
const stack=[];let current=null,replaying=false;
function route(){const a=document.body.dataset.compassArea==='finance'?'finance':'life';return {area:a,view:a==='life'?document.querySelector('#lifeApp')?.dataset.lifeView||'today':document.querySelector('#sideNav button.active')?.dataset.view||'dashboard'}}
function same(a,b){return a&&b&&a.area===b.area&&a.view===b.view}
function track(event){const next=event?.detail||route();if(same(next,current))return;if(current&&!replaying){stack.push(current);if(stack.length>40)stack.shift()}current=next}
track();window.addEventListener('memento-route-change',track);
function back(){
 if(locked())return false;
 if(window.MementoQuickAdd?.close())return true;
 if(shareDialog?.open){shareDialog.close();suppressed=true;return true}
 const dialog=find('dialog[open]');if(dialog){if(!dialog.classList.contains('dl-picker-dialog')&&dirty.has(dialog)&&!confirm('Niet-opgeslagen invoer sluiten?'))return true;dialog.close();return true}
 const menu=find('#mementoMenuLayer:not([hidden]) #mementoMenuClose');if(menu){menu.click();return true}
 for(const [selector,closeSelector] of [['#lifeDialog.open','#lifeDialog [data-life-close]'],['#modalBackdrop.open','#modalContent .close-btn']]){
  const panel=find(selector);if(!panel)continue;if(dirty.has(panel)&&!confirm('Niet-opgeslagen invoer sluiten?'))return true;
  const close=find(closeSelector);if(close){close.click();if(!visible(panel))dirty.delete(panel)}return true;
 }
 if(window.MementoLife?.shoppingBack?.())return true;
 if(window.MementoLife?.kompasBack?.())return true;
 const settings=find('.ms-page:not([hidden]) [data-ms-back]');if(settings){settings.click();return true}
 const checklist=find('.dr-focus [data-dr-back]');if(checklist){checklist.click();return true}
 const activeDetails=find('.life-task-menu[open]');if(activeDetails){activeDetails.open=false;return true}
 if(route().area==='life'&&route().view==='tasks'&&window.MementoNavigation?.closeTaskLayer?.())return true;
 if(window.MementoFitness?.hasPending?.()||window.MementoKnowledge?.hasPending?.())return true;
 const previous=stack[stack.length-1];if(!previous)return false;
 replaying=true;try{
  if(window.MementoNavigation?.setArea(previous.area)!==true)return true;
  if(previous.area==='life'){if(window.MementoNavigation?.setView(previous.view)!==true)return true}
  else {const button=[...document.querySelectorAll('#sideNav [data-view]')].find(x=>x.dataset.view===previous.view);if(!button)return true;button.click()}
  stack.pop();current=route();return true;
 }finally{replaying=false}
}
const notice=document.createElement('div');notice.id='mementoNativeOffline';notice.hidden=true;notice.setAttribute('role','status');notice.textContent='Geen internetverbinding vastgesteld · lokale functies blijven beschikbaar.';document.body.append(notice);
async function connectivity(){if(connectionBusy||document.hidden)return;connectionBusy=true;try{const result=await plugin.connectivity();notice.hidden=!!result.validated;document.documentElement.dataset.mementoNetwork=result.validated?'online':'offline'}catch{notice.hidden=true;delete document.documentElement.dataset.mementoNetwork}finally{connectionBusy=false}}
function mountPreference(root=document){for(const body of root.querySelectorAll('.ms-page[data-ms-page="personal"] .ms-page-body')){if(body.querySelector('[data-native-haptic-pref]'))continue;const section=document.createElement('section');section.className='ms-content-panel ms-haptic-panel';section.dataset.nativeHapticPref='';section.innerHTML='<label class="ms-switch-row"><span>Trillen bij opslaan</span><input type="checkbox" role="switch"></label>';const checkbox=section.querySelector('input');checkbox.checked=haptics();checkbox.addEventListener('change',()=>{try{localStorage.setItem(key,checkbox.checked?'on':'off');if(checkbox.checked)plugin.haptic().catch(()=>{})}catch{checkbox.checked=haptics()}document.querySelectorAll('[data-native-haptic-pref] input').forEach(x=>x.checked=haptics())});const card=body.querySelector('.ms-content-panel.settings-card'),form=card?.querySelector('#settingsForm');if(form){section.className='ms-haptic-inline';form.before(section)}else body.prepend(section)}}
function canShow(){return !document.querySelector('#mementoPlus.mp-open')&&!['lifeFastTaskTitle','lifeQuickTitle','lifeShoppingInput'].some(id=>document.getElementById(id)?.value.trim())&&!locked()&&!document.hidden&&!find('#lifeDialog.open,#modalBackdrop.open,dialog[open],#mementoMenuLayer:not([hidden])')&&!window.MementoFitness?.hasPending?.()&&!window.MementoKnowledge?.hasPending?.()&&!window.MementoLife?.hasPendingResearch?.()}
function extractUrl(text){const match=text.match(/https?:\/\/[^\s<>]+/i);if(!match)return '';try{const url=new URL(match[0].replace(/[.,;!?]+$/,''));return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}}
async function readShare(){
 if(!pendingCheck||reading||suppressed||shareDialog||!canShow()||!window.MementoLife?.saveSharedText)return;
 reading=true;try{
  const item=await plugin.peekShare();if(!item?.id||!item.text){pendingCheck=false;return}if(!canShow())return;
  const dialog=document.createElement('dialog');dialog.id='mementoNativeShare';shareDialog=dialog;
  dialog.innerHTML='<form><h2>Opslaan in Memento</h2><p>Kies waar je de gedeelde tekst wilt bewaren.</p><label>Bestemming<select name="kind"><option value="note">Kennis · Inbox</option><option value="wish">Aankoopwensen</option></select></label><label data-wish-title hidden>Naam<input name="title" maxlength="180"></label><label>Gedeelde tekst<textarea name="text" rows="5" maxlength="20000" required></textarea></label><p data-share-error role="alert"></p><div class="mx-share-actions"><button type="button" data-share-discard>Verwijderen</button><button type="submit">Opslaan</button></div></form>';
  const form=dialog.querySelector('form'),error=dialog.querySelector('[data-share-error]');form.elements.text.value=item.text;
  const url=extractUrl(item.text);if(url){form.elements.kind.value='wish';form.elements.title.value=new URL(url).hostname}
  else form.elements.kind.querySelector('[value=wish]').disabled=true;
  const sync=()=>{const wish=form.elements.kind.value==='wish';dialog.querySelector('[data-wish-title]').hidden=!wish;form.elements.title.required=wish};sync();form.elements.kind.onchange=sync;
  if(item.truncated)error.textContent='De gedeelde tekst is afgekapt tot 20.000 tekens.';
  dialog.addEventListener('close',()=>{dialog.remove();if(shareDialog===dialog)shareDialog=null},{once:true});
  dialog.addEventListener('cancel',e=>{e.preventDefault();suppressed=true;dialog.close()});
  dialog.querySelector('[data-share-discard]').onclick=async()=>{if(!confirm('Gedeelde tekst weggooien?'))return;await plugin.acknowledgeShare({id:item.id});dialog.close();setTimeout(readShare,100)};
  form.onsubmit=async e=>{
   e.preventDefault();if(locked())return;const submit=form.querySelector('[type=submit]');submit.disabled=true;
   const kind=form.elements.kind.value,text=form.elements.text.value.trim(),link=extractUrl(text);
   try{
    if(!window.MementoLife.saveSharedText({kind,text,title:form.elements.title.value,url:link})){error.textContent='Opslaan lukt niet. Controleer je invoer of sluit een andere editor.';submit.disabled=false;return}
    const result=await plugin.acknowledgeShare({id:item.id});if(!result.removed){error.textContent='Opgeslagen, maar de deelwachtrij kon niet worden bijgewerkt.';suppressed=true;dialog.close();return}
    dialog.close();setTimeout(readShare,100);
   }catch{error.textContent='Opslaan kon niet worden afgerond.';submit.disabled=false}
  };
  document.body.append(dialog);dialog.showModal();
 }catch{}finally{reading=false}
}
function background(){if(shareDialog?.open){shareDialog.close();suppressed=false}}
window.addEventListener('memento-native-background',background);
window.addEventListener('memento-native-foreground',()=>{suppressed=false;pendingCheck=true;setTimeout(()=>{connectivity();readShare()},350)});
window.addEventListener('memento-native-share',()=>{suppressed=false;pendingCheck=true;setTimeout(readShare,300)});
window.addEventListener('memento-pin-status',()=>{if(locked())background();else setTimeout(readShare,250)});
window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);
document.addEventListener('visibilitychange',()=>{if(document.hidden)background();else {connectivity();readShare()}});
document.addEventListener('click',()=>setTimeout(readShare,300),true);
// Settings publishes this once after its complete shell has been mounted.
// Unrelated task, calendar and training mutations no longer trigger scans.
window.addEventListener('memento-settings-mounted',event=>{const shell=event.detail?.shell;if(shell?.isConnected)mountPreference(shell)});
// Scroll the focused input into the reduced viewport only if it is obscured.
let resizeFrame=0;
function keepFieldVisible(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{
 const field=document.activeElement;if(!field?.matches?.('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]'))return;
 const vp=window.visualViewport;if(!vp)return;const rect=field.getBoundingClientRect();
 if(rect.bottom>vp.offsetTop+vp.height-16||rect.top<vp.offsetTop+8)field.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
})}
window.visualViewport?.addEventListener('resize',keepFieldVisible);
window.MementoNativeExperience={back,saved,connectivity,readShare,metrics:()=>plugin.metrics()};
mountPreference();connectivity();setTimeout(readShare,400);
})();