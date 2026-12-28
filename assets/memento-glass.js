/* UI integration for the approved review. Moves existing controls; owns no data. */
(()=>{'use strict';
 const $=s=>document.querySelector(s);
 const openedExercises=new Set();let frame=0;
 function decorate(){
  frame=0;
  // Transaction filters are owned by the source-rendered selection sheet.
  const fitness=$('#mementoFitness');
  if(fitness){const panels=[...fitness.querySelectorAll('.ft-exercise-panel')];panels.forEach((panel,i)=>{if(panel.closest('.mg-exercise-fold'))return;const d=document.createElement('details');d.className='life-panel ft-panel mg-exercise-fold';d.open=openedExercises.has(panel.id)||(!openedExercises.size&&i===0);const head=document.createElement('summary');head.textContent=panel.querySelector('h2')?.textContent||'Oefening '+(i+1);d.append(head);panel.before(d);d.append(panel);d.addEventListener('toggle',()=>{if(d.open)openedExercises.add(panel.id);else openedExercises.delete(panel.id);});});
  }
  for(const card of document.querySelectorAll('#lifeContent>.life-panel,#lifeContent .ft-panel,#mementoFinanceV9 .m9-card,.kc-inbox')){
   if(card.dataset.mgLight)continue;card.dataset.mgLight='1';card.classList.add('mg-light','mg-lightfall');
  }
  window.MementoLayout?.refresh();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(decorate);}
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mgCooking!==undefined){const readable=$('.kc-readable');if(readable){const on=readable.classList.toggle('mg-cooking');b.textContent=on?'Normale weergave':'Kookstand';if(on&&!readable.querySelector('[data-mg-next-step]')){const next=document.createElement('button');next.type='button';next.className='kc-btn';next.dataset.mgNextStep='0';next.textContent='Volgende stap';readable.append(next);}}return;}
  if(b.dataset.mgNextStep!==undefined){const items=[...b.parentElement.querySelectorAll('p,li')];if(items.length){items.forEach(x=>x.classList.remove('mg-current-step'));const i=Number(b.dataset.mgNextStep)%items.length;items[i].classList.add('mg-current-step');items[i].scrollIntoView({block:'nearest'});b.dataset.mgNextStep=String(i+1);}return;}
  if(b.dataset.mgConfirmBalance){const input=$('#'+b.dataset.mgConfirmBalance);if(input){input.dataset.mgConfirm='1';input.dispatchEvent(new Event('change',{bubbles:true}));delete input.dataset.mgConfirm;}return;}
 });
 document.addEventListener('invalid',e=>{let n=e.target.parentElement;while(n){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement;}},true);
 document.addEventListener('change',schedule);
 // Text updates (including the training clock) do not change the control structure.
 // Observe app/modal roots for remaining structural decorators.
 const lifeRoot=$('#lifeApp');
 function hasElements(nodes){for(const node of nodes)if(node.nodeType===1)return true;return false;}
 const observer=new MutationObserver(records=>{
  let structure=false,lifeStructure=false;
  for(const record of records){
   if(!hasElements(record.addedNodes)&&!hasElements(record.removedNodes))continue;
   structure=true;
   if(lifeRoot?.contains(record.target))lifeStructure=true;
   if(lifeStructure)break;
  }
  // Financial changes cannot alter a Life menu's containing block.
  if(lifeStructure)releaseMenus();
  if(structure)schedule();
 });
 for(const root of document.querySelectorAll('#lifeApp,body>.app,#lifeDialog,#modalBackdrop'))observer.observe(root,{subtree:true,childList:true});
 // Only ancestors of an open menu need to release their glass containing block.
 const menuAncestors=new Set();
 function releaseMenus(){
  const next=new Set();
  for(const menu of document.querySelectorAll('#lifeApp .life-task-menu[open],#lifeApp .memento-day-note[open],#lifeApp .memento-day-add-menu[open]')){
   for(let n=menu.parentElement;n&&n!==document.body;n=n.parentElement)next.add(n);
  }
  for(const n of menuAncestors)if(!next.has(n))n.classList.remove('mg-menu-ancestor');
  for(const n of next)n.classList.add('mg-menu-ancestor');
  menuAncestors.clear();for(const n of next)menuAncestors.add(n);
 }
 document.addEventListener('toggle',e=>{if(e.target.matches('.life-task-menu,.memento-day-note,.memento-day-add-menu'))releaseMenus();},true);
 schedule();
})();

