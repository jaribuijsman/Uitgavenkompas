(()=>{'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
const installed=window.MementoAndroidVersion, pattern=/^android-v(\d+)\.(\d+)\.(\d+)$/, version=/^\d+\.\d+\.\d+$/;
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]}return false};
const root='https://github.com/jaribuijsman/Uitgavenkompas/releases/download/';
function mount(){
document.querySelectorAll('.ms-home').forEach(home=>{
if(home.querySelector('[data-memento-update]'))return;
const group=document.createElement('section');group.className='ms-group';group.dataset.mementoUpdate='';group.innerHTML='<h2>Android-app</h2><div class="ms-list"><button type="button" class="ms-row"><span class="ms-copy"><strong>Controleren op updates</strong><small>Geïnstalleerd: '+(version.test(installed)?installed:'onbekend')+'</small></span><span class="ms-chevron" aria-hidden="true">›</span></button><p role="status" style="padding:0 12px;white-space:normal"></p><button type="button" class="ms-row" hidden><span class="ms-copy"><strong>Update downloaden</strong><small>Installeren via Android</small></span></button></div>';
const [check,download]=group.querySelectorAll('button'),status=group.querySelector('[role=status]');let tag=null;
download.style.display='none';
check.onclick=async()=>{check.disabled=true;download.hidden=true;download.style.display='none';tag=null;status.textContent='Controleren…';try{
const response=await fetch('https://api.github.com/repos/jaribuijsman/Uitgavenkompas/releases?per_page=30',{cache:'no-store',headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)});
if(!response.ok)throw Error('HTTP '+response.status);
const releases=await response.json();if(!Array.isArray(releases)||!version.test(installed))throw Error('Ongeldige versie');
const candidates=releases.filter(r=>!r.draft&&!r.prerelease&&pattern.test(r.tag_name)&&r.assets?.some(a=>a.name==='Memento-release.apk'&&a.state==='uploaded'&&a.browser_download_url===root+r.tag_name+'/Memento-release.apk')).sort((a,b)=>newer(a.tag_name.slice(9),b.tag_name.slice(9))?-1:newer(b.tag_name.slice(9),a.tag_name.slice(9))?1:0);
const latest=candidates[0];if(!latest){status.textContent='Nog geen gepubliceerde Android-release met een gecontroleerd APK-bestand. Je geïnstalleerde versie blijft beschikbaar.';return}
const v=latest.tag_name.slice(9);if(!newer(v,installed)){status.textContent='Je gebruikt de nieuwste versie.';return}
tag=latest.tag_name;status.textContent='Versie '+v+' beschikbaar. Maak zo nodig eerst een back-up. Verwijder Memento niet.';download.hidden=false;download.style.display='';
}catch(e){status.textContent=/^HTTP (403|429)$/.test(e?.message||'')?'GitHub weigert tijdelijk toegang tot de release-informatie. Probeer later opnieuw.':/^HTTP /.test(e?.message||'')?'GitHub kon de release-informatie niet leveren ('+e.message+').':'Controleren mislukt. Controleer je internetverbinding en probeer opnieuw.'}finally{check.disabled=false}};
download.onclick=async()=>{if(!tag||!pattern.test(tag))return;download.disabled=true;check.disabled=true;status.textContent='Update downloaden en verifiëren…';try{const result=await window.Capacitor.Plugins.MementoUpdates.openRelease({tag});status.textContent=result.permissionRequired?'Sta installatie vanuit Memento toe, keer terug en tik opnieuw op Update downloaden.':'Bevestig de update in het Android-installatiescherm.'}catch(e){status.textContent=e.message||'Download mislukt. Probeer opnieuw.'}finally{download.disabled=false;check.disabled=false}};
home.insertBefore(group,home.querySelector('.ms-footnote'));
});
}
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
})();