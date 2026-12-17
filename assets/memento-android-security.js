(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
function mount(){
document.querySelectorAll('.ms-page[data-ms-page="privacy"] .ms-page-body').forEach(body=>{
if(body.querySelector('[data-android-security]'))return;
const section=document.createElement('section');section.className='ms-info';section.dataset.androidSecurity='';
section.innerHTML='<h3>Android-vergrendeling</h3><p>Vergrendel automatisch nadat je Memento verlaat. Je bestaande pincode blijft hetzelfde.</p><label>Vergrendelen na <select style="display:block;width:100%;margin:8px 0"><option value="off">Alleen handmatig</option><option value="0">Direct</option><option value="1">1 minuut</option><option value="5">5 minuten</option><option value="15">15 minuten</option><option value="30">30 minuten</option></select></label><p role="status"></p><small>De pincode versleutelt de lokale gegevens niet.</small>';
const select=section.querySelector('select'),status=section.querySelector('[role=status]');
select.value=window.MementoAndroidPin?.get()||'off';
select.onchange=()=>{try{if(!window.MementoAndroidPin?.set(select.value)){status.textContent='Stel eerst je pincode in met Vergrendel Memento.';select.value=window.MementoAndroidPin?.get()||'off';return}status.textContent='Instelling opgeslagen.'}catch{status.textContent='Opslaan mislukt.'}};
const privacy=document.createElement('section');privacy.className='ms-info';
privacy.innerHTML='<h3>Schermprivacy</h3><label style="display:flex;align-items:center;gap:12px;padding:10px 0"><input type="checkbox" data-screens disabled> Screenshots toestaan</label><label style="display:flex;align-items:center;gap:12px;padding:10px 0"><input type="checkbox" data-recents disabled> Recente apps afschermen</label><p data-privacy-status role="status">Instellingen laden…</p><small>Met screenshots toegestaan kun je schermbeelden delen. Android 13 of hoger kan recente apps afzonderlijk afschermen. Als screenshots zijn geblokkeerd, worden ook recente app-voorbeelden afgeschermd.</small>';
const screens=privacy.querySelector('[data-screens]'),recents=privacy.querySelector('[data-recents]'),msg=privacy.querySelector('[data-privacy-status]');
const plugin=window.Capacitor.Plugins.MementoPrivacy;
function show(value){screens.checked=value.screenshots;recents.checked=value.hideRecents||!value.screenshots;screens.disabled=false;recents.disabled=!value.recentsSupported||!value.screenshots;msg.textContent=value.recentsSupported?'':'Afzonderlijke afscherming vereist Android 13 of hoger.'}
async function load(){try{show(await plugin.get())}catch{msg.textContent='Schermprivacy kon niet worden geladen.'}}
async function save(key,value){screens.disabled=true;recents.disabled=true;try{show(await plugin.set({[key]:value}))}catch{await load();msg.textContent='Opslaan mislukt.'}}
screens.onchange=()=>save('screenshots',screens.checked);recents.onchange=()=>save('hideRecents',recents.checked);
body.prepend(privacy);body.prepend(section);load();
});
}
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
})();