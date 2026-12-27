/* Memento settings navigation: presentation only. Existing controls keep their original event handlers. */
(()=>{'use strict';
 const $=(s,r=document)=>r.querySelector(s);
 // One presentation preference for both settings entry points. Never touch app records.
 const THEME_KEY='memento_card_theme_v1';
 const validTheme=value=>['forest','glass','superdark'].includes(value)?value:'forest';
 function syncThemeChoices(theme){
  document.querySelectorAll('button[data-ms-theme]').forEach(button=>{
   button.setAttribute('aria-pressed',String(button.dataset.msTheme===theme));
  });
  document.querySelectorAll('[data-ms-preview]').forEach(p=>p.dataset.previewTheme=theme);
  document.querySelectorAll('[data-ms-theme-name]').forEach(p=>p.textContent=({forest:'Bosgroen',glass:'Glas',superdark:'Super Dark'})[theme]);
 }
 function applyTheme(value,save=false){
  const theme=validTheme(value);
  document.documentElement.dataset.mementoTheme=theme;
  const chrome=document.querySelector('meta[name="theme-color"]');
  if(chrome)chrome.content=theme==='superdark'?'#070b09':'#102b22';
  if(save){try{localStorage.setItem(THEME_KEY,theme);}catch(_error){/* Private browsing: session choice still works. */}}
  syncThemeChoices(theme);
  return theme;
 }
 let storedTheme='forest';
 try{storedTheme=localStorage.getItem(THEME_KEY);}catch(_error){/* Storage may be blocked. */}
 applyTheme(storedTheme);
 window.addEventListener('storage',event=>{if(event.key===THEME_KEY)applyTheme(event.newValue);});
 window.MementoTheme={get:()=>validTheme(document.documentElement.dataset.mementoTheme),set:theme=>applyTheme(theme,true)};

 const selected={life:null,finance:null};
 const pages=['appearance','personal','assistant','backup','privacy','trash','finance','salary'];
 const labels={appearance:'Weergave',personal:'Persoonlijke instellingen',assistant:'Memento-assistent',backup:'Back-up en herstel',privacy:'Privacy en beveiliging',trash:'Prullenbak',life:'Leven',finance:'Categorieën',salary:'Loonperiodes'};
 const descriptions={appearance:'Achtergrond en vormgeving',personal:'Voorkeuren en standaardwaarden',assistant:'Gegevens analyseren en organiseren',backup:'Volledige Memento-back-up',privacy:'Vergrendeling en lokale opslag',trash:'Verwijderde gegevens beheren',life:'Taken, agenda en notities',finance:'Categorieën en financiële voorkeuren',salary:'Salaris bevestigen, afsluiten en downloaden'};
 const symbols={
  appearance:'<circle cx="12" cy="12" r="9"/><path d="M12 3a3 3 0 0 0 0 6h2a2.5 2.5 0 0 1 0 5h-1a2 2 0 0 0-2 2v1"/>',
  personal:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  assistant:'<rect x="5" y="6" width="14" height="13" rx="3"/><path d="M12 2v4M8 12h.01M16 12h.01M9 16h6"/>',
  backup:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 7v9m-4-4 4 4 4-4M8 20h8"/>',
  privacy:'<path d="M12 2 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6L12 2Z"/><path d="m9 12 2 2 4-4"/>',
  trash:'<path d="M4 6h16M9 6V4h6v2M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  life:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2"/>',
  finance:'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M3 10h18M7 3h10"/>'
 };
 symbols.salary=symbols.finance;
 const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[id]+'</svg>';
 function section(title,ids,area){
  return '<section class="ms-group" aria-label="'+title+'"><h2>'+title+'</h2><div class="ms-list">'+ids.map(id=>'<button type="button" class="ms-row" data-ms-target="'+id+'" aria-controls="ms-'+area+'-'+id+'"><span class="ms-icon">'+svg(id)+'</span><span class="ms-copy"><strong>'+labels[id]+'</strong><small>'+descriptions[id]+'</small></span><span class="ms-chevron" aria-hidden="true">›</span></button>').join('')+'</div></section>';
 }
 function create(area,host){
  const shell=document.createElement('section');shell.className='ms-shell';shell.id='mementoSettings'+(area==='life'?'Life':'Finance');shell.dataset.msArea=area;
  shell.innerHTML='<div class="ms-home"><header class="ms-heading"><p class="ms-eyebrow">MEMENTO</p><h1>Instellingen</h1><p>Beheer Memento op één plek.</p></header>'+
   section('Algemeen',['appearance','personal','assistant'],area)+section('Gegevens en veiligheid',['backup','privacy','trash'],area)+section('Onderdelen',area==='finance'?['finance','salary']:['finance'],area)+
   '</div>'+
   pages.map(id=>'<section class="ms-page" data-ms-page="'+id+'" id="ms-'+area+'-'+id+'" aria-label="'+labels[id]+'" hidden><header class="ms-detail-head"><button type="button" class="ms-back" data-ms-back aria-label="Terug naar instellingen"><span aria-hidden="true">‹</span></button><h2 tabindex="-1">'+labels[id]+'</h2></header><div class="ms-page-body"></div></section>').join('');
  const body=id=>$('.ms-page[data-ms-page="'+id+'"] .ms-page-body',shell);
  const message=(id,title,text)=>{const node=document.createElement('div');node.className='ms-info';node.innerHTML='<strong>'+title+'</strong><p>'+text+'</p>';body(id).append(node);};
  const themePicker=document.createElement('section');
  themePicker.className='ms-theme-picker';
  themePicker.setAttribute('aria-label','Kaartstijl');
  themePicker.innerHTML='<div class="ms-theme-live" data-ms-preview><div class="ms-preview-brand">Memento <span>♧</span></div><small>Zondag 27 december</small><h3>Mijn dag</h3><div class="ms-preview-card ms-preview-routine"><span class="ms-preview-sun">☀</span><div><strong>Ochtendroutine</strong><small>3 van 5 voltooid</small></div><svg viewBox="0 0 42 42" aria-label="3 van 5"><circle cx="21" cy="21" r="17" fill="none" stroke="#688574" opacity=".4" stroke-width="3"/><circle cx="21" cy="21" r="17" fill="none" stroke="#d9bb79" stroke-width="3" stroke-dasharray="64 107" stroke-linecap="round" transform="rotate(-90 21 21)"/></svg></div><div class="ms-preview-pair"><div class="ms-preview-card"><small>☾ Slaap</small><strong>7u 24m</strong></div><div class="ms-preview-card"><small>♧ Meditatie</small><strong>12 min</strong></div></div></div>'+
   '<div class="ms-theme-label"><strong>Thema</strong><span data-ms-theme-name></span></div><div class="ms-theme-choices" role="group" aria-label="Kaartstijl kiezen">'+
   ['forest','glass','superdark'].map((id,i)=>'<button type="button" class="ms-theme-choice" data-ms-theme="'+id+'" aria-pressed="false"><span class="ms-theme-sample ms-theme-sample-'+id+'" aria-hidden="true"><i></i><span></span><b></b><em></em></span><strong>'+['Bosgroen','Glas','Super Dark'][i]+'</strong></button>').join('')+'</div>';
  body('appearance').append(themePicker);


  if(area==='life'){
   message('personal','Financiële voorkeuren','Standaardperiode en salarisdag zijn te beheren onder Financiën.');
  }else{
   message('assistant','Assistent voor Leven','De bestaande Memento-assistent is beschikbaar bij Leven.');
  }
  const appendLinks=(id,arr)=>{const nav=document.createElement('nav');nav.className='ms-shortcuts';nav.setAttribute('aria-label','Gerelateerde onderdelen');nav.innerHTML=arr.map(([label,to])=>'<button type="button" class="ms-shortcut" data-ms-go="'+to+'">'+label+'<span aria-hidden="true">›</span></button>').join('');body(id).append(nav);};

  if(area==='life'){appendLinks('personal',[['Open financiële voorkeuren','finance:personal']]);appendLinks('finance',[['Open financiële instellingen','finance:finance']]);}
  else{appendLinks('assistant',[['Open Memento-assistent','life:assistant']]);}
  shell.addEventListener('click',e=>{
   const target=e.target.closest('[data-ms-theme],[data-ms-target],[data-ms-back],[data-ms-go]');
   if(target?.dataset.msTheme){window.MementoTheme.set(target.dataset.msTheme);return;}
   if(!target)return;
   if(target.hasAttribute('data-ms-back')){openPage(shell,null);return;}
   if(target.dataset.msGo){navigate(target.dataset.msGo);return;}
   const id=target.dataset.msTarget;
   if(area==='life'&&id==='personal'){navigate('finance:personal');return;}
   if(area==='life'&&id==='finance'){navigate('finance:finance');return;}
   if(area==='finance'&&['assistant','backup','privacy','trash'].includes(id)){navigate('life:'+id);return;}
   if(area==='life'&&id==='salary'){navigate('finance:salary');return;}
   if(area==='finance'&&id==='life'){navigate('life:life');return;}
   openPage(shell,id);
  });
  host.prepend(shell);
  syncThemeChoices(window.MementoTheme.get());
  return {shell,body};
 }
 function openPage(shell,id){
  selected[shell.dataset.msArea]=id||null;
  if(id==='salary')window.MementoFinancePeriods?.render();
  if(id==='trash'&&shell.dataset.msArea==='life')mountTrash($('.ms-page[data-ms-page="trash"] .ms-page-body',shell));
  const home=$('.ms-home',shell);home.hidden=!!id;
  shell.querySelectorAll('.ms-page').forEach(p=>p.hidden=p.dataset.msPage!==id);
  if(id){$('.ms-page[data-ms-page="'+id+'"] .ms-page-body',shell)?.dispatchEvent(new Event('ms-open'));$('.ms-page[data-ms-page="'+id+'"] h2',shell)?.focus({preventScroll:true});}
  else $('.ms-heading h1',shell)?.setAttribute('tabindex','-1');
  if(!id)$('.ms-heading h1',shell)?.focus({preventScroll:true});
  const resetScroll=()=>{for(let node=shell;node;node=node.parentElement){if(node.scrollTop)node.scrollTop=0;}window.scrollTo(0,0);};resetScroll();requestAnimationFrame(resetScroll);
 }
 function navigate(target){
  const [area,id]=target.split(':');
  if(area==='life'){
   if(window.MementoNavigation?.setArea('life')===false)return;
   if(id==='life'){window.MementoNavigation?.setView('backup');}
   else if(['today','tasks','agenda','notes'].includes(id)){window.MementoNavigation?.setView(id);return;}
   else window.MementoNavigation?.setView('backup');
   if(['assistant','backup','privacy','trash'].includes(id))requestAnimationFrame(()=>requestAnimationFrame(()=>open('life',id)));
  }else{
   if(window.MementoNavigation?.setArea('finance')===false)return;
   $('#sideNav [data-view="settings"]')?.click();
   requestAnimationFrame(()=>open('finance',id));
  }
 }
 function open(area,id){
  const shell=$('#mementoSettings'+(area==='life'?'Life':'Finance'));
  if(shell)openPage(shell,id);
 }
 function move(node,container){if(node&&container&&!container.contains(node))container.append(node);}
 function mountLife(){
  const app=$('#lifeApp'),host=$('#lifeContent');
  if(!app||app.dataset.lifeView!=='backup'||!host||host.querySelector(':scope > .ms-shell')||!$('#mementoAssistant',host)||!$('#lifeExportBackup',host))return;
  const {shell,body}=create('life',host);
  const panel=id=>$('#'+id,host)?.closest('.life-panel');
  move(panel('lifeExportBackup'),body('backup'));
  move(panel('lifeImportFile'),body('backup'));
  move(panel('lifeVerifyFile'),body('backup'));
  move($('#mementoAssistant',host),body('assistant'));
  move($('[data-memento-pin-lock-now]',host)?.closest('.life-panel'),body('privacy'));
  move(panel('lifeStorageStatus'),body('privacy'));
  move(panel('lifeOpenPurgeTrash'),body('trash'));
  host.querySelector('.life-grid:empty')?.remove();
  enhanceBackup(body('backup'));
  enhancePrivacy(body('privacy'));
  mountTrash(body('trash'));
  if(selected.life)openPage(shell,selected.life);
 }
 function refreshFinanceTrash(){
  const shell=$('#mementoSettingsFinance'),trash=$('#mementoFinanceTrash');
  if(shell&&trash)move(trash,$('[data-ms-page="trash"] .ms-page-body',shell));
 }
 function mountFinance(){
  const host=$('#view-settings'),grid=$('.settings-grid',host);
  if(!host||!grid||host.querySelector(':scope > .ms-shell'))return;
  // Existing glass/layout decorators may wrap original cards in <details> before
  // this script loads. Locate cards by their native controls, never wrapper order.
  const cards=[
   $('#settingsForm')?.closest('.settings-card'),
   $('#exportBackup')?.closest('.settings-card'),
   $('#categorySettingsList')?.closest('.settings-card'),
   $('#clearAllData')?.closest('.settings-card'),
   $('#view-settings [data-memento-pin-lock-now]')?.closest('.settings-card')
  ];
  if(cards.some(card=>!card))return;
  const {body}=create('finance',host);
  move(cards[0],body('personal'));
  move(cards[1],body('backup'));
  move(cards[2],body('finance'));
  cards[2].classList.add('ms-category-container');cards[2].querySelector('h3')?.remove();cards[2].querySelector('p')?.remove();
  move(cards[3],body('privacy'));
  move(cards[4],body('privacy'));
  refreshFinanceTrash();
  enhancePersonal(body('personal'));
 }
 function disclosure(label,content){
  const d=document.createElement('details');d.className='ms-disclosure';const sum=document.createElement('summary');sum.textContent=label;d.append(sum,content);return d;
 }
 function compactRow(label,control){
  const d=document.createElement('details');d.className='ms-inline';const summary=document.createElement('summary');summary.innerHTML='<span></span><strong></strong><i aria-hidden="true">⌄</i>';summary.firstElementChild.textContent=label;d.append(summary,control);return d;
 }
 function enhancePersonal(body){
  const form=$('#settingsForm',body);if(!form||form.dataset.signature)return;form.dataset.signature='1';
  const period=$('#financeDefaultPeriodMode',form),day=$('#paydaySetting',form);
  if(!period||!day)return;
  form.closest('.settings-card').querySelector('h3')?.remove();form.closest('.settings-card').querySelector('p')?.remove();
  const dayField=day.closest('.form-field'),periodField=period.closest('.form-field');
  form.closest('.settings-card').classList.add('ms-content-panel');
  day.type='range';day.min='1';day.max='31';day.step='1';
  periodField.querySelector('label')?.remove();periodField.querySelector('small')?.remove();period.setAttribute('aria-label','Standaardperiode');
  dayField.querySelector('label')?.remove();day.setAttribute('aria-label','Verwachte salarisdag');const out=document.createElement('output');out.className='ms-day-value';dayField.prepend(out);
  const scale=document.createElement('div');scale.className='ms-scale';scale.innerHTML='<span>1</span><span>15</span><span>31</span>';dayField.append(scale);
  const choices=document.createElement('div');choices.className='ms-choice-stack';period.hidden=true;for(const opt of period.options){const b=document.createElement('button');b.type='button';b.dataset.value=opt.value;b.textContent=opt.textContent;b.onclick=()=>{period.value=opt.value;period.dispatchEvent(new Event('change',{bubbles:true}))};choices.append(b)}periodField.append(choices);
  const pRow=compactRow('Standaardperiode',periodField),dRow=compactRow('Verwachte salarisdag',dayField);
  const sync=()=>{pRow.querySelector('strong').textContent=period.value==='month'?'Kalendermaand':'Loonperiode';dRow.querySelector('strong').textContent=day.value+'e';out.textContent=day.value;choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===period.value)));};
  const submit=form.querySelector('button');submit.hidden=true;form.replaceChildren(pRow,dRow,submit);
  period.addEventListener('change',()=>{form.requestSubmit();sync();pRow.open=false});
  day.addEventListener('input',sync);day.addEventListener('change',()=>{form.requestSubmit();sync();dRow.open=false});
  form.addEventListener('reset',()=>requestAnimationFrame(sync));body.addEventListener('ms-open',sync);sync();
 }
 function enhanceBackup(body){
  if(!body||body.dataset.signature)return;const exportPanel=$('#lifeExportBackup',body)?.closest('.life-panel'),restorePanel=$('#lifeImportFile',body)?.closest('.life-panel'),verifyPanel=$('#lifeVerifyFile',body)?.closest('.life-panel');
  if(!exportPanel||!restorePanel||!verifyPanel)return;body.dataset.signature='1';
  const last=$('#lifeBackupStatus',exportPanel),encrypted=$('#lifeExportEncryptedBackup',exportPanel),plain=$('#lifeExportBackup',exportPanel),legacy=$('#lifeExportLegacyBackup',exportPanel);
  const hero=document.createElement('section');hero.className='ms-backup-hero';hero.innerHTML='<div class="ms-backup-summary"><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3L59 14V35Q59 55 32 69Q5 55 5 35V14Z" fill="#365b42" stroke="#cfb87e" stroke-width="1.5"/><path d="M20 35l8 8 17-17" stroke="#e9d5a5" stroke-width="4" fill="none" stroke-linecap="round"/></svg><div><small>Laatste back-upexport</small><div data-backup-status-host></div><small>Leven &amp; Financiën</small></div></div>';
  hero.querySelector('[data-backup-status-host]').append(last);
  encrypted.textContent='Back-up maken';encrypted.classList.add('ms-primary');hero.append(encrypted);
  const hint=document.createElement('small');hint.className='ms-backup-encrypted';hint.textContent='Versleuteld · handmatig';hero.append(hint);
  const advanced=document.createElement('div');advanced.className='ms-advanced';plain.textContent='Onversleutelde ZIP';legacy.textContent='Oude JSON-export';advanced.append(plain,legacy);
  for(const [label,id] of [['Alleen financiën exporteren','exportFinanceOnly'],['Financiële JSON herstellen','importBackupBtn'],['Vorige financiële versie','restoreAutoBackup'],['Vorige Leven-versie','lifeRestorePrevious']]){
   const b=document.createElement('button');b.type='button';b.className='life-btn';b.textContent=label;b.onclick=()=>document.getElementById(id)?.click();advanced.append(b);
  }
  restorePanel.querySelector('h2')?.remove();verifyPanel.querySelector('h2')?.remove();restorePanel.className='ms-backup-detail';verifyPanel.className='ms-backup-detail';
  const verify=document.createElement('div');verify.className='ms-backup-detail';const vf=$('#lifeVerifyFile',verifyPanel);const vl=verifyPanel.querySelector('label[for=lifeVerifyFile]');const vs=$('#lifeVerifyStatus',verifyPanel);verify.append(vf,vs);vl?.remove();
  const fileButton=(input,label)=>{const b=document.createElement('button');b.type='button';b.className='ms-file-button';b.textContent=label;b.onclick=()=>input.click();input.hidden=true;input.before(b);};
  fileButton($('#lifeImportFile',restorePanel),'Back-up kiezen');fileButton(vf,'Bestand controleren');
  const copy=restorePanel.querySelector('p');if(copy)copy.remove();
  const safety=restorePanel.querySelector('.life-footnote');if(safety)safety.textContent='Een volledige back-up herstelt Leven én Financiën na bevestiging. Oude JSON bevat geen bijlagen.';
  const legacyToggle=$('#lifeRestoreFinance',restorePanel)?.closest('label');if(legacyToggle){const advanced=disclosure('Oude JSON-opties',legacyToggle);restorePanel.append(advanced);}
  const list=document.createElement('section');list.className='ms-content-panel ms-backup-actions';
  const restore=disclosure('Back-up herstellen',restorePanel),check=disclosure('Back-up controleren',verify),recovery=disclosure('Lokale herstelpunten',verifyPanel);
  const recoveryButtons=[...verifyPanel.querySelectorAll('[data-life-recovery-domain]')];const choices=document.createElement('div');choices.className='ms-segments';let selectedDomain='life';const sync=()=>{choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.domain===selectedDomain)));recoveryButtons.forEach(b=>b.hidden=b.dataset.lifeRecoveryDomain!==selectedDomain);empty.hidden=recoveryButtons.some(b=>b.dataset.lifeRecoveryDomain===selectedDomain)};for(const [id,label] of [['life','Leven'],['finance','Financiën']]){const b=document.createElement('button');b.type='button';b.dataset.domain=id;b.textContent=label;b.onclick=()=>{selectedDomain=id;sync()};choices.append(b)}
  const info=verifyPanel.querySelector('p.life-footnote');if(info)info.textContent='Maximaal 3 dagelijkse herstelpunten per domein, tot 7 dagen. Bewaar ook een externe back-up.';verifyPanel.querySelectorAll('h3').forEach(h=>h.remove());verifyPanel.querySelectorAll('p.life-footnote').forEach(p=>{if(p.textContent==='Nog geen herstelpunten.')p.remove()});const empty=document.createElement('p');empty.className='ms-empty';empty.textContent='Nog geen herstelpunten';verifyPanel.prepend(choices);verifyPanel.append(empty);sync();
  list.append(restore,check,recovery);const extra=disclosure('Geavanceerde opties',advanced);extra.classList.add('ms-muted-disclosure');body.replaceChildren(hero,list,extra);
 }
 function enhancePrivacy(body){
  if(!body||body.dataset.signature)return;const storage=$('#lifeStorageStatus',body)?.closest('.life-panel');if(!storage)return;body.dataset.signature='1';
  storage.querySelector('h2')?.remove();storage.className='ms-storage-detail';const previous=$('#lifeRestorePrevious',storage);if(previous)previous.hidden=true;
  const danger=document.createElement('div');danger.className='ms-advanced';
  const b=document.createElement('button');b.type='button';b.className='life-btn life-btn-danger';b.textContent='Alle financiële gegevens wissen';b.onclick=()=>document.getElementById('clearAllData')?.click();danger.append(b);
  const fallback=$('[data-memento-pin-lock-now]',body)?.closest('.life-panel');if(fallback){fallback.classList.add('ms-security-fallback');const title=fallback.querySelector('h2');if(title)title.textContent='Appvergrendeling';fallback.querySelectorAll('p:not([data-memento-pin-status]):not(.life-footnote)').forEach(p=>p.remove());}
  const dataPanel=document.createElement('section');dataPanel.className='ms-content-panel ms-data-panel';dataPanel.innerHTML='<div class="ms-data-row"><span>Lokale opslag</span><strong>Op dit apparaat</strong></div><div class="ms-data-row"><span>Synchronisatie</span><small>Niet beschikbaar</small></div>';
  dataPanel.append(disclosure('Opslagdetails',storage));const label=document.createElement('div');label.className='ms-section-label';label.textContent='GEGEVENS';body.append(label,dataPanel,disclosure('Geavanceerde opties',danger));
 }
 let trashFilter='all';
 function mountTrash(body){
  if(!body||!window.MementoLife?.trashEntries)return;
  let section=$('[data-ms-trash]',body);if(!section){section=document.createElement('section');section.dataset.msTrash='1';section.className='ms-trash-list';body.prepend(section);const panel=$('#lifeOpenPurgeTrash',body)?.closest('.life-panel');if(panel){const button=$('#lifeOpenPurgeTrash',panel);button.textContent='Prullenbak leegmaken';panel.className='ms-trash-purge';panel.replaceChildren(button);}}
  const entries=window.MementoLife.trashEntries(),shown=entries.filter(x=>trashFilter==='all'||x.domain===trashFilter);section.replaceChildren();const purge=$('#lifeOpenPurgeTrash',body);if(purge)purge.hidden=!entries.length;
  const intro=document.createElement('div');intro.className='ms-trash-intro';intro.innerHTML='<div class="ms-trash-art">'+svg('trash')+'</div><div><h3></h3><small>Verwijderde gegevens</small></div>';intro.querySelector('h3').textContent=entries.length+' '+(entries.length===1?'item':'items');section.append(intro);
  const filters=document.createElement('div');filters.className='ms-segments';for(const [id,label] of [['all','Alles'],['life','Leven'],['finance','Financiën']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(trashFilter===id));b.onclick=()=>{trashFilter=id;mountTrash(body)};filters.append(b)}section.append(filters);
  const list=document.createElement('div');list.className='ms-list';for(const x of shown){const row=document.createElement('div');row.className='ms-trash-row';const icon=document.createElement('span');icon.className='ms-trash-kind';icon.innerHTML=svg(x.domain==='finance'?'finance':x.kind==='notes'?'assistant':'personal');const info=document.createElement('div');info.className='ms-trash-copy';const title=document.createElement('strong');title.textContent=x.title;const sub=document.createElement('small');sub.textContent=x.label+' · '+new Date(x.date).toLocaleDateString('nl-NL');info.append(title,sub);const b=document.createElement('button');b.type='button';b.className='ms-icon-action';b.textContent='↶';b.setAttribute('aria-label',x.title+' herstellen');b.onclick=()=>{if(confirm(x.title+' herstellen?')&&window.MementoLife.restoreTrash(x.domain,x.kind,x.id)&&body.isConnected)mountTrash(body)};row.append(icon,info,b);list.append(row)}if(!shown.length){const p=document.createElement('p');p.className='ms-empty';p.textContent='Niets in de prullenbak';list.append(p)}section.append(list);
 }
 const life=$('#lifeContent'),finance=$('#view-settings');
 if(life)new MutationObserver(mountLife).observe(life,{childList:true});
 if(finance)new MutationObserver(()=>{if(!$('#mementoSettingsFinance'))mountFinance();refreshFinanceTrash();}).observe(finance,{childList:true,subtree:true});
 mountFinance();mountLife();
 window.MementoSettings={open,mountLife,mountFinance,refreshFinanceTrash};
})();