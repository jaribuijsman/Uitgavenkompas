(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
function mount(){
document.querySelectorAll('.ms-page[data-ms-page="privacy"] .ms-page-body').forEach(body=>{
if(body.querySelector('[data-android-security]'))return;
const section=document.createElement('section');section.className='ms-info';section.dataset.androidSecurity='';
section.innerHTML='<h3>Android-vergrendeling</h3><p>Vergrendel automatisch nadat je Memento verlaat. Je bestaande pincode blijft hetzelfde.</p><label>Vergrendelen na <select style="display:block;width:100%;margin:8px 0"><option value="off">Alleen handmatig</option><option value="0">Direct</option><option value="1">1 minuut</option><option value="5">5 minuten</option><option value="15">15 minuten</option><option value="30">30 minuten</option></select></label><p role="status"></p><small>Android schermopnamen en recente app-voorbeelden zijn geblokkeerd. De pincode versleutelt de lokale gegevens niet.</small>';
const select=section.querySelector('select'),status=section.querySelector('[role=status]');
select.value=window.MementoAndroidPin?.get()||'off';
select.onchange=()=>{try{if(!window.MementoAndroidPin?.set(select.value)){status.textContent='Stel eerst je pincode in met Vergrendel Memento.';select.value=window.MementoAndroidPin?.get()||'off';return}status.textContent='Instelling opgeslagen.'}catch{status.textContent='Opslaan mislukt.'}};
body.prepend(section);
});
}
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
})();