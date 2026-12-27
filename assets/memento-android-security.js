(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
// One subscription per module; detached screens are not retained by window.
const refreshers=new WeakMap();
window.addEventListener('memento-pin-status',()=>document.querySelectorAll('[data-android-security]').forEach(section=>refreshers.get(section)?.()));
function mount(root=document){
root.querySelectorAll('.ms-page[data-ms-page="privacy"] .ms-page-body').forEach(body=>{
if(body.querySelector('[data-android-security]'))return;
const section=document.createElement('section');section.className='ms-security-stack';section.dataset.androidSecurity='';
section.innerHTML='<div class="ms-security-hero"><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3L59 14V35Q59 55 32 69Q5 55 5 35V14Z" fill="#365b42" stroke="#cfb87e" stroke-width="1.5"/><rect x="20" y="29" width="24" height="22" rx="4" fill="#d2bd87"/><path d="M25 29V22a7 7 0 0 1 14 0v7" fill="none" stroke="#d2bd87" stroke-width="3"/><circle cx="32" cy="38" r="3" fill="#365b42"/></svg><div><h3>Appvergrendeling</h3><p data-pin-state role="status"></p><button type="button" class="ms-inline-action" data-pin-lock>Nu vergrendelen</button></div></div><details class="ms-inline"><summary><span>Automatisch vergrendelen</span><strong data-pin-timeout></strong><i>⌄</i></summary><select aria-label="Automatische vergrendeling"><option value="off">Handmatig</option><option value="0">Direct</option><option value="1">1 minuut</option><option value="5">5 minuten</option><option value="15">15 minuten</option><option value="30">30 minuten</option></select></details><button type="button" class="ms-pin-edit-row" data-pin-edit></button><p data-pin-message role="status"></p>';
const select=section.querySelector('select'),status=section.querySelector('[data-pin-message]'),edit=section.querySelector('[data-pin-edit]'),lock=section.querySelector('[data-pin-lock]');
const api=()=>window.MementoAndroidPin;
const controls=document.createElement('section');controls.className='ms-content-panel';controls.append(select.closest('details'),edit);section.insertBefore(controls,status);const choices=document.createElement('div');choices.className='ms-choice-stack';select.hidden=true;for(const opt of select.options){const b=document.createElement('button');b.type='button';b.dataset.value=opt.value;b.textContent=opt.textContent;b.onclick=()=>{select.value=opt.value;select.dispatchEvent(new Event('change'))};choices.append(b)}select.after(choices);
function refresh(){const ready=typeof api()?.change==='function';edit.disabled=!ready;const configured=ready&&!!api().configured();section.querySelector('[data-pin-state]').textContent=!ready?'Pincodefunctie wordt geladen…':configured?'Pincode ingesteld':'Nog geen pincode ingesteld';edit.textContent=configured?'Pincode wijzigen':'Pincode instellen';lock.hidden=!configured;select.disabled=!configured;select.value=api()?.get()||'off';section.querySelector('[data-pin-timeout]').textContent=select.selectedOptions[0]?.textContent||'Handmatig';choices.querySelectorAll('button').forEach(b=>{b.disabled=select.disabled;b.setAttribute('aria-pressed',String(b.dataset.value===select.value))})}
edit.onclick=()=>{
 if(typeof api()?.change!=='function'){status.textContent='Pincodefunctie niet geladen. Sluit Memento volledig en open opnieuw.';return}
 const configured=!!api()?.configured(),d=document.createElement('dialog');d.className='ms-pin-dialog';d.setAttribute('aria-label','Pincode wijzigen');
 d.innerHTML='<h3 data-pin-title></h3><div class="ms-pin-dots" aria-hidden="true"></div><input type="password" inputmode="none" autocomplete="off" maxlength="6" pattern="[0-9]{6}" aria-label="Pincode" class="ms-pin-input"><p role="status"></p><div class="ms-pin-pad">'+['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?'<button type="button" data-pin-digit="'+k+'" '+(k==='⌫'?'aria-label="Wis cijfer"':'')+'>'+k+'</button>':'<span></span>').join('')+'</div><button type="button" class="ms-inline-action" data-cancel>Annuleren</button>';
 let step=configured?0:1,previous='',next='',busy=false;
 const input=d.querySelector('input'),message=d.querySelector('[role=status]'),title=d.querySelector('[data-pin-title]'),dots=d.querySelector('.ms-pin-dots');
 function paint(){title.textContent=['Huidige pincode','Nieuwe pincode','Bevestig pincode'][step];input.setAttribute('aria-label',title.textContent);dots.innerHTML=Array.from({length:6},(_,i)=>'<i '+(input.value.length>i?'class="filled"':'')+'></i>').join('');}
 async function enter(value){
  if(busy)return;input.value=String(value).replace(/[^0-9]/g,'').slice(0,6);paint();if(input.value.length!==6)return;
  const pin=input.value;input.value='';message.textContent='';
  if(step===0){previous=pin;step=1;paint();return;}
  if(step===1){next=pin;step=2;paint();return;}
  if(pin!==next){message.textContent='Pincodes komen niet overeen.';next='';step=1;paint();return;}
  busy=true;d.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  try{await api().change(previous,next);previous=next='';d.close();refresh();status.textContent='Pincode opgeslagen.'}
  catch(err){previous=next='';step=configured?0:1;message.textContent=err.message||'Pincode wijzigen mislukt.';busy=false;d.querySelectorAll('button,input').forEach(x=>x.disabled=false);paint();}
 }
 input.addEventListener('input',()=>enter(input.value));d.querySelectorAll('[data-pin-digit]').forEach(b=>b.onclick=()=>enter(b.dataset.pinDigit==='⌫'?input.value.slice(0,-1):input.value+b.dataset.pinDigit));
 d.querySelector('[data-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>{previous=next='';input.value='';d.remove()},{once:true});document.body.append(d);paint();d.showModal();input.focus({preventScroll:true});
};
lock.onclick=()=>api()?.lock();
select.onchange=()=>{try{if(!api()?.set(select.value))throw Error('Stel eerst een pincode in.');status.textContent='Instelling opgeslagen.';refresh();select.closest('details').open=false}catch(e){status.textContent=e.message;refresh()}};
refresh();
refreshers.set(section,refresh);
const privacy=document.createElement('section');privacy.className='ms-content-panel ms-screen-privacy';
privacy.innerHTML='<div class="ms-section-label">SCHERMPRIVACY</div><label class="ms-switch-row"><span>Screenshots toestaan</span><input type="checkbox" role="switch" data-screens disabled></label><label class="ms-switch-row"><span>Recente apps afschermen</span><input type="checkbox" role="switch" data-recents disabled></label><p data-privacy-status role="status">Instellingen laden…</p><details class="ms-inline"><summary>Over schermprivacy</summary><small>Bij geblokkeerde screenshots worden ook recente app-voorbeelden afgeschermd. Afzonderlijke afscherming vereist Android 13 of hoger. De pincode versleutelt lokale gegevens niet.</small></details>';
const screens=privacy.querySelector('[data-screens]'),recents=privacy.querySelector('[data-recents]'),msg=privacy.querySelector('[data-privacy-status]');
const plugin=window.Capacitor.Plugins.MementoPrivacy;
function show(value){screens.checked=value.screenshots;recents.checked=value.hideRecents||!value.screenshots;screens.disabled=false;recents.disabled=!value.recentsSupported||!value.screenshots;msg.textContent=value.recentsSupported?'':'Afzonderlijke afscherming vereist Android 13 of hoger.'}
async function load(){try{show(await plugin.get())}catch{msg.textContent='Schermprivacy kon niet worden geladen.'}}
async function save(key,value){screens.disabled=true;recents.disabled=true;try{show(await plugin.set({[key]:value}))}catch{await load();msg.textContent='Opslaan mislukt.'}}
screens.onchange=()=>save('screenshots',screens.checked);recents.onchange=()=>save('hideRecents',recents.checked);
body.querySelectorAll('[data-memento-pin-lock-now]').forEach(b=>{const panel=b.closest('.life-panel,.settings-card');if(panel){const wrapper=panel.closest('details');(wrapper&&body.contains(wrapper)?wrapper:panel).hidden=true;(wrapper&&body.contains(wrapper)?wrapper:panel).style.display='none'}});body.prepend(privacy);body.prepend(section);load();
});
}
// Initial mount handles shells created before this native module loads;
// subsequent mounts are announced by the settings owner, not every DOM edit.
window.addEventListener('memento-settings-mounted',event=>{const shell=event.detail?.shell;if(shell?.isConnected)mount(shell)});mount();
})();