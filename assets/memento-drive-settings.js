/* Approved Back-upcentrum: native cloud controls; existing local backup renderer stays in Leven. */
(()=>{
'use strict';
if(!window.Capacitor?.isNativePlatform?.()||window.Capacitor.getPlatform()!=='android')return;
const api=()=>window.MementoAndroidDrive, $=(s,r=document)=>r.querySelector(s);
const locked=()=>document.body.classList.contains('pin-locked')||!!window.MementoAndroidPin?.locked?.();
const allowed=()=>!document.hidden&&!locked();
const fmt=value=>{
 if(!Number.isFinite(value)||value<=0)return 'Nog geen back-up bevestigd';
 const d=new Date(value);if(!Number.isFinite(d.getTime()))return 'Back-updatum niet beschikbaar';
 const day=d.toDateString()===new Date().toDateString()?'Vandaag':d.toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'});
 return day+' · '+d.toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
};
const states={queued:'Versleuteld · wacht op uploadbevestiging',uploading:'Versleuteld · upload wordt gecontroleerd',retry:'Upload niet bevestigd · nieuwe poging volgt',authorization_required:'Google-toestemming nodig',folder_required:'Kies de Memento-back-uplocatie',local_error:'Lokale kopie beschadigd · geen nieuwe upload bevestigd'};
const markup='<div class="ms-drive-head"><svg class="ms-drive-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 24a6 6 0 0 1-1-12 9 9 0 0 1 17-2 7 7 0 0 1 0 14H8Z"/><path d="M16 21V12m-4 4 4-4 4 4"/></svg><div class="ms-drive-copy"><h3>Google Drive</h3><small>Automatische back-up</small></div><span class="ms-drive-tag" data-drive-tag>Controleren…</span></div>'+
 '<div data-drive-off hidden><div class="ms-drive-body"><p>Bewaar je gegevens versleuteld in je eigen Google Drive.</p><button type="button" class="ms-drive-primary ms-primary" data-drive-action="connect">Google Drive koppelen</button></div><button type="button" class="ms-drive-row" data-drive-action="history"><span>Herstellen uit Google Drive</span><span aria-hidden="true">›</span></button></div>'+
 '<div data-drive-on hidden><div class="ms-drive-status"><small>Laatste bevestigde cloudback-up</small><strong data-drive-date>Nog geen back-up bevestigd</strong><small data-drive-progress aria-live="polite"></small></div><div class="ms-drive-body"><button type="button" class="ms-drive-primary ms-primary" data-drive-action="now">Nu back-up maken</button></div><button type="button" class="ms-drive-row" data-drive-action="history"><span>Herstelpunten</span><span aria-hidden="true">›</span></button><details class="ms-drive-manage"><summary><span>Google Drive beheren</span><span aria-hidden="true">⌄</span></summary><div class="ms-drive-detail"><small data-drive-account></small><p>Dagelijks bij gebruik van Memento, en na wijzigingen. Klaargezette back-ups kunnen op de achtergrond worden verstuurd.</p><p>7 dagelijkse en 4 wekelijkse herstelpunten beoogd. Oude bestanden worden nog niet automatisch verwijderd.</p><button type="button" class="ms-drive-secondary" data-drive-action="connect">Verbinding controleren</button><button type="button" class="ms-drive-secondary ms-drive-danger" data-drive-action="disable">Google Drive ontkoppelen</button></div></details></div><p class="ms-drive-feedback" data-drive-feedback role="status" aria-live="polite" hidden></p>';
let section=null,current=null,reading=false,busy=false,timer=null,notice='',fault=false,activeDialog=null;
const visible=()=>section?.isConnected&&!section.closest('[hidden]')&&section.getClientRects().length>0&&allowed();
const setNotice=(message,isError=false)=>{notice=message;fault=isError;paint();};
function paint(){
 if(!section?.isConnected)return;
 const s=current,enabled=s?.enabled===true,tag=$('[data-drive-tag]',section);
 tag.textContent=s?enabled?'Gekoppeld':'Niet gekoppeld':fault?'Niet beschikbaar':'Controleren…';
 tag.classList.toggle('is-on',enabled);
 $('[data-drive-off]',section).hidden=enabled;
 $('[data-drive-on]',section).hidden=!enabled;
 $('[data-drive-date]',section).textContent=fmt(s?.lastSuccess);
 $('[data-drive-date]',section).classList.toggle('is-verified',!!s?.lastSuccess);
 $('[data-drive-progress]',section).textContent=s?.pending?(states[s.status]||states.queued):(enabled&&api()?.state?.()?.error)|| (s?.lastSuccess?'Versleuteld · integriteit gecontroleerd':'Wacht op de eerste back-up');
 $('[data-drive-account]',section).textContent=s?.email||'';
 for(const b of section.querySelectorAll('[data-drive-action]'))b.disabled=busy||!api()||!s;
 const now=$('[data-drive-action="now"]',section);
 const recover=s?.status==='authorization_required'||s?.status==='folder_required',retry=s?.status==='retry';
 now.textContent=s?.pending?(recover?'Verbinding herstellen':retry?'Opnieuw proberen':s.status==='local_error'?'Lokale kopie beschadigd':'Back-up wordt verzonden…'):'Nu back-up maken';
 now.disabled=busy||!enabled||(s.pending&&!recover&&!retry);
 const msg=$('[data-drive-feedback]',section);msg.hidden=!notice;msg.textContent=notice;msg.classList.toggle('is-error',fault);
}
function schedule(){
 clearTimeout(timer);
 if(visible())timer=setTimeout(refresh,current?.pending?2500:15000);
}
async function refresh(){
 if(reading||!visible()){schedule();return;}
 if(!api()){current=null;setNotice('Google Drive is niet beschikbaar in deze appversie.',true);return;}
 reading=true;const owner=section;
 try{const s=await api().readState();if(owner!==section||!owner.isConnected)return;if(typeof s?.enabled!=='boolean')throw Error();current=s;paint();}
 catch{if(owner===section){current=null;setNotice('Back-upstatus kon niet worden gecontroleerd.',true);}}
 finally{reading=false;schedule();}
}
function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function dialog(title,build){
 return new Promise(resolve=>{
  if(activeDialog){resolve(null);return;}
  const d=node('dialog','','ms-backup-password ms-drive-dialog'),heading=node('h2',title),form=node('form'),error=node('p','','ms-drive-error');
  heading.id='mementoDriveDialogTitle';heading.tabIndex=-1;d.setAttribute('aria-labelledby',heading.id);form.noValidate=true;error.setAttribute('role','alert');error.dataset.error='';
  let done=false;
  function finish(value){
   if(done)return;done=true;
   for(const input of d.querySelectorAll('input[type="password"]'))input.value='';
   if(d.open)d.close();d.remove();if(activeDialog===d)activeDialog=null;resolve(value);
  }
  function actions(label,getValue,cancel='Annuleren'){
   const group=node('div','','ms-dialog-actions'),primary=node('button',label),back=node('button',cancel);
   primary.type='submit';back.type='button';back.onclick=()=>finish(null);group.append(primary,back);form.append(error,group);
   form.onsubmit=e=>{e.preventDefault();try{const value=getValue();if(value!==undefined)finish(value);}catch(e){error.textContent=e.message;}};
  }
  function closeOnly(label='Sluiten'){const back=node('button',label,'ms-drive-secondary');back.type='button';back.onclick=()=>finish(null);form.append(back);form.onsubmit=e=>e.preventDefault();}
  d.addEventListener('cancel',e=>{e.preventDefault();finish(null);});d.addEventListener('close',()=>finish(null),{once:true});
  d.append(heading,form);activeDialog=d;
  try{build({form,finish,actions,closeOnly});document.body.append(d);d.showModal();heading.focus({preventScroll:true});}catch{finish(null);}
 });
}
function consent(restore){
 return dialog(restore?'Herstellen uit Google Drive':'Google Drive koppelen',({form,actions})=>{
  form.append(node('p','Google-account','ms-drive-muted'),node('p','Memento krijgt alleen toegang tot de back-upbestanden die de app zelf beheert.'));
  actions('Toegang toestaan',()=>true);
 });
}
function password(email){
 return dialog('Herstelwachtwoord',({form,actions})=>{
  form.append(node('small',email,'ms-drive-muted'),node('p','Je back-ups worden versleuteld voordat ze naar Google Drive gaan.'));
  const a=node('label','Wachtwoord · minimaal 12 tekens'),p=node('input'),b=node('label','Herhaal wachtwoord'),q=node('input');
  p.type=q.type='password';p.autocomplete=q.autocomplete='new-password';p.maxLength=q.maxLength=1024;a.append(p);b.append(q);
  const warning=node('div','Bewaar dit wachtwoord buiten Memento. Zonder dit wachtwoord kun je je back-up op een nieuw toestel niet herstellen.','ms-drive-notice');
  const label=node('label','','ms-drive-check'),check=node('input');check.type='checkbox';label.append(check,node('span','Ik heb mijn herstelwachtwoord veilig bewaard.'));
  form.append(a,b,warning,label);
  actions('Automatische back-up inschakelen',()=>{
   if(p.value.length<12)throw Error('Gebruik minimaal 12 tekens.');
   if(p.value!==q.value)throw Error('De wachtwoorden komen niet overeen.');
   if(!check.checked)throw Error('Bevestig dat je het wachtwoord hebt bewaard.');
   return p.value;
  });
 });
}
function choices(title,subtitle,items,empty){
 return dialog(title,({form,finish,closeOnly})=>{
  if(subtitle)form.append(node('p',subtitle,'ms-drive-muted'));
  const list=node('div','','ms-drive-history');
  if(!items.length)list.append(node('p',empty,'ms-drive-empty'));
  for(const item of items){
   const b=node('button','','ms-drive-row'),copy=node('span','','ms-drive-copy'),arrow=node('span','›');
   b.type='button';copy.append(node('strong',item.label));if(item.sub)copy.append(node('small',item.sub));arrow.setAttribute('aria-hidden','true');b.append(copy,arrow);b.onclick=()=>finish(item.value);list.append(b);
  }
  form.append(list);closeOnly();
 });
}
async function folder(c,restore){
 if(!Array.isArray(c.folders))throw Error('Ongeldige back-uplijst.');
 if(c.folderId&&c.folders.includes(c.folderId))return c.folderId;
 if(c.folders.length===0){if(!restore)return '';await choices('Herstelpunten',c.email,[],'Geen cloudback-ups gevonden.');return null;}
 if(c.folders.length===1)return c.folders[0];
 return choices('Back-uplocatie',c.email,c.folders.map(id=>({value:id,label:'Memento back-ups',sub:'Map · '+String(id).slice(-8)})),'Geen Memento-map gevonden.');
}
function assertActive(){if(!visible()||!api())throw Error('Open en ontgrendel Memento om verder te gaan.');}
async function connect(restore=false){
 if(!(restore&&current?.enabled)&&!await consent(restore))return;
 assertActive();setNotice('Google-verbinding controleren…');
 const c=await api().connect();assertActive();if(!c?.connected){setNotice('Google-aanmelding geannuleerd.');return;}
 if(restore){
  const id=await folder(c,true);if(id===null)return;
  assertActive();const response=await api().list(c.connectionId,id);assertActive();
  if(!Array.isArray(response?.backups))throw Error('Herstelpunten niet volledig ontvangen.');
  const point=await choices('Herstelpunten','Google Drive · '+c.email,response.backups.map(row=>({value:row.id,label:fmt(row.at),sub:'Versleuteld · '+(row.size/(1024*1024)).toLocaleString('nl-NL',{maximumFractionDigits:1})+' MB'})),'Geen herstelpunten gevonden.');
  if(point===null)return;
  assertActive();setNotice('Cloudbestand downloaden en controleren…');const ok=await api().restore(c.connectionId,id,point);
  setNotice(ok?'Back-up hersteld.':'Herstel niet afgerond. Controleer het wachtwoord of probeer opnieuw.',!ok);return;
 }
 if(c.enabled){
  if(!c.folderId&&c.folders.length){const id=await folder(c,false);if(id===null)return;assertActive();await api().selectFolder(c.connectionId,id);}
  assertActive();const result=await api().retry();setNotice(result?.scheduled?'Google-verbinding gecontroleerd.':'Verbinding gecontroleerd; planning niet bevestigd.',!result?.scheduled);return;
 }
 const id=await folder(c,false);if(id===null)return;assertActive();
 let pw=await password(c.email);if(pw===null)return;
 try{assertActive();const result=await api().enable(c.connectionId,id,pw);
  if(!result?.enabled)throw Error('Automatische back-up niet ingeschakeld.');
  current=result;setNotice(result.scheduled?'Automatische back-up ingeschakeld. Wacht op bevestiging.':'Back-up ingesteld; planning niet bevestigd.',!result.scheduled);
 }finally{pw='';}
}
async function disable(){
 const yes=await dialog('Drive ontkoppelen?',({form,actions})=>{
  form.append(node('p','Automatische cloudback-ups stoppen. Je bestaande bestanden in Google Drive blijven behouden. De Agenda-koppeling wordt niet gewijzigd.'));
  actions('Ontkoppelen',()=>true);
 });
 if(!yes)return;assertActive();const result=await api().disable();
 if(result?.enabled!==false)throw Error('Ontkoppeling niet bevestigd.');
 current=result;setNotice(result.keyForgotten===false||result.cancelRequested===false?'Drive lokaal uitgeschakeld; lokale sleutel of planningsopruiming niet bevestigd.':'Google Drive lokaal ontkoppeld.',result.keyForgotten===false||result.cancelRequested===false);
}
async function run(action){
 if(busy||!visible()||!api())return;busy=true;setNotice('');
 try{
  if(action==='connect'||action==='history')await connect(action==='history');
  else if(action==='disable')await disable();
  else if(action==='now'){
   if(current?.pending){
    if(['authorization_required','folder_required'].includes(current.status))await connect(false);
    else if(current.status==='retry'){const result=await api().retry();setNotice(result?.scheduled?'Nieuwe uploadpoging gepland.':'Nieuwe poging niet bevestigd.',!result?.scheduled);}
   }else{const queued=await api().backupNow();setNotice(queued?'Back-up klaargezet of bevestigd. Zie de cloudstatus.':'Back-up niet gestart. Probeer opnieuw wanneer Memento klaar is.',!queued);}
  }
 }catch(e){setNotice(e?.message||'Google Drive-actie niet afgerond.',true);}
 finally{busy=false;paint();await refresh();}
}
function mount(){
 const next=$('[data-ms-drive]');if(!next||next===section)return;
 section=next;current=null;notice='';fault=false;section.innerHTML=markup;section.hidden=false;
 const label=$('[data-ms-local-backup-label]',section.parentElement);if(label)label.hidden=false;
 section.addEventListener('click',event=>{const b=event.target.closest('button[data-drive-action]');if(b&&!b.disabled)run(b.dataset.driveAction);});
 section.closest('.ms-page-body')?.addEventListener('ms-open',refresh);
 paint();refresh();
}
window.addEventListener('memento-settings-mounted',mount);
window.addEventListener('memento-drive-state',()=>{if(!busy)refresh();});
window.addEventListener('memento-native-foreground',()=>{mount();refresh();});
window.addEventListener('memento-pin-status',()=>{if(locked()&&activeDialog?.open)activeDialog.close();else refresh();});
document.addEventListener('visibilitychange',()=>{if(allowed())refresh();else clearTimeout(timer);});
mount();
})();
