(()=>{'use strict';
let tab='overview';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,label)=>'<button type="button" class="mq-button" data-mq="'+id+'">'+escape(label)+'</button>';
const panel=(title,body)=>'<section class="mq-panel"><h3>'+escape(title)+'</h3>'+body+'</section>';
const details=(title,body)=>'<details class="mq-panel"><summary>'+escape(title)+'</summary>'+body+'</details>';
const links={journal:'Open mijn dagboek',checklists:'Open bestaande checklisten',fitness:'Open Fitness',groceries:'Open boodschappen',notes:'Open Kennis'};
function mount(host,bridge){
 const C=window.MementoKnowledgeCore,F=window.MementoFitnessCore;
 const date=C.journalDate(),d=F?.duty?.(date),day=F?.dutyAt?.();
 const j=C.findJournal(bridge.read(),date)?.journal;
 const sleep=j?.manualHealth?.sleepMinutes??j?.health?.sleepMinutes;
 const metrics='<div class="mq-metrics"><span>Energie <strong>'+escape(j?.checkin?.energy==null?'—':j.checkin.energy+'/5')+'</strong></span><span>Slaapduur <strong>'+escape(sleep==null?'—':Math.floor(sleep/60)+'u '+sleep%60+'m')+'</strong></span></div>';
 const dayText=day?.activeFromYesterday?'Nachtdienst loopt tot 06:00':d?.code==='V'&&d?.carryUntil?'Hersteldag · na nachtdienst':d?[d.label,d.time].filter(Boolean).join(' · '):'Rooster niet beschikbaar';
 const anchors=()=>['Na het opstaan','Vóór werk of tijdens vrije tijd','Vóór het slapen'].map((name,i)=>details(name,'<p>'+['Gebit, gezicht, haar, kleding, eten en drinken.','Voeding voorbereiden, bewegen en ruimte voor jezelf.','Gebit, huidverzorging en tot rust komen.'][i]+'</p>')).join('')+'<p class="mq-muted">Ankerpunten zijn vrijblijvende aandachtspunten. Niet registreren betekent niet dat iets is overgeslagen.</p>'+button('checklists',links.checklists);
 const journal=()=>panel('Mijn dagboek','<p>Vrij schrijven, reflectie en gezondheidsgegevens in je bestaande dagboek.</p>'+button('journal',links.journal));
 const overview=()=>panel('Vandaag','<p>'+escape(dayText)+'</p>')+panel('Dagelijkse check-in',metrics+button('journal','Open bestaande check-in'))+details('Mijn dagelijkse basis',anchors())+details('Voeding & mealprep','<p>Gebruik voorlopig je bestaande recepten en boodschappen. Vrije voedingsregistratie volgt in een volgende implementatiefase.</p>'+button('notes','Open recepten en kennis')+button('groceries',links.groceries))+details('Mijn dagboek',button('journal',links.journal))+details('Verlangensinbox','<p>De afzonderlijke verlangensinbox is nog niet geïmplementeerd.</p>'+button('notes',links.notes));
 function render(){
 const nav=[['overview','Overzicht'],['journal','Dagboek'],['routines','Routines'],['development','Ontwikkeling']];
 host.innerHTML='<div class="mq-root"><nav class="mq-tabs" aria-label="Levenskwaliteit">'+nav.map(([id,n])=>'<button type="button" data-mq="tab:'+id+'" aria-pressed="'+(tab===id)+'">'+n+'</button>').join('')+'</nav>'+(tab==='overview'?overview():tab==='journal'?journal():tab==='routines'?anchors():panel('Ontwikkeling','<p>Herstellen · Opbouwen · Verbreden</p><p>Doelen, verlangens en inzichten volgen in een volgende implementatiefase.</p>'+button('fitness',links.fitness)))+'</div>';
 }
 host.onclick=e=>{const b=e.target.closest('[data-mq]');if(!b||!host.querySelector('.mq-root'))return;const id=b.dataset.mq;if(id.startsWith('tab:')){tab=id.slice(4);render();return}if(id==='journal'){bridge.journal();return}if(Object.hasOwn(links,id))bridge.open(id);};
 render();
}
window.MementoQuality={mount};
})();