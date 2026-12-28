(()=>{'use strict';
 function fold(el,title){if(!el||el.parentElement?.classList.contains('memento-disclosure'))return;const d=document.createElement('details');d.className='memento-disclosure';const summary=document.createElement('summary');summary.textContent=title;el.before(d);d.append(summary,el);return d;}
 for(const card of document.querySelectorAll('#view-settings .settings-card')){const title=card.querySelector('h3')?.textContent;if(['Categorieën','Privacy & betrouwbaarheid'].includes(title))fold(card,title);}
 document.addEventListener('change',e=>{if(!e.target.matches('#lifeRoomFilter,#lifeRepeatFilter,#lifeCategoryFilter'))return;const d=e.target.closest('.memento-filter-drawer');if(d){const n=[...d.querySelectorAll('select')].filter(s=>s.value!=='all').length;d.querySelector('summary').textContent=n?'Filters · '+n+' actief':'Filters';}});
})();
