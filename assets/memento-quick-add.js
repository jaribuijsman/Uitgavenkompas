/* Memento Plus — approved v01 gesture, original artwork, no record writes. */
(()=>{'use strict';
 if(typeof window.MementoAndroidVersion!=='string')return;
 const dock=document.getElementById('mementoQuickNav');
 if(!dock||!window.MementoNavigation?.openInput||!window.MementoFinanceBridgeV9?.openInput||!window.MementoIllustratedIcons)return;
 const opts=[['task','Taak','tasks',-139,-85],['appointment','Afspraak','agenda',-59,-153],['note','Notitie','notes',59,-153],['transaction','Transactie','transactions',139,-85]];
 const root=document.createElement('div');root.id='mementoPlus';root.hidden=true;
 root.innerHTML='<div class="mp-scrim" aria-hidden="true"></div><svg class="mp-trail" aria-hidden="true"><path/><circle r="4"/></svg><div id="mementoPlusChoices" role="group" aria-label="Snel toevoegen" inert>'+opts.map(([kind,label,icon,x,y])=>'<button type="button" class="mp-choice" data-memento-create="'+kind+'" style="--mp-x:'+x+'px;--mp-y:'+y+'px"><span class="mp-medal">'+window.MementoIllustratedIcons.svg(icon)+'</span><span class="mp-label">'+label+'</span></button>').join('')+'</div><button id="mementoPlusButton" type="button" aria-label="Snel toevoegen" aria-expanded="false" aria-controls="mementoPlusChoices"><span class="mp-art" aria-hidden="true"><span class="mp-normal"></span><span class="mp-intro-base"></span><span class="mp-leaves mp-leaves-left"></span><span class="mp-leaves mp-leaves-right"></span></span><span class="mp-close-symbol" aria-hidden="true">×</span></button><span class="mp-status" role="status" aria-live="polite"></span>';
 document.body.append(root);
 const fab=root.querySelector('#mementoPlusButton'),choices=root.querySelector('#mementoPlusChoices'),buttons=[...choices.querySelectorAll('button')],trail=root.querySelector('.mp-trail'),line=trail.querySelector('path'),dot=trail.querySelector('circle'),status=root.querySelector('.mp-status');
 const mobile=matchMedia('(max-width:800px)'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let opened=false,gesture=null,selected=null,introTimer=0,noticeTimer=0,ready=false,pendingIntro=false;
 const visible=el=>!!el&&el.getClientRects().length>0&&!el.closest('[hidden]');
 const locked=()=>document.body.classList.contains('pin-locked')||!!window.MementoAndroidPin?.locked?.();
 const obstructed=()=>['memento-editing','memento-menu-open','memento-start-open'].some(c=>document.body.classList.contains(c))||[...document.querySelectorAll('#lifeDialog.open,#modalBackdrop.open,dialog[open],#mementoMenuLayer:not([hidden])')].some(visible);
 const available=()=>ready&&mobile.matches&&!locked()&&!obstructed()&&visible(dock);
 function stopIntro(){clearTimeout(introTimer);root.classList.remove('mp-intro');}
 function notice(message){clearTimeout(noticeTimer);status.textContent=message;root.classList.toggle('mp-notice',!!message);if(message)noticeTimer=setTimeout(()=>{status.textContent='';root.classList.remove('mp-notice')},2800);}
 function setSelection(kind){if(selected===kind)return;selected=kind;for(const b of buttons)b.classList.toggle('mp-selected',b.dataset.mementoCreate===kind);if(kind&&gesture?.moved&&!motion.matches){try{if(localStorage.getItem('memento_android_haptics_v1')!=='off')navigator.vibrate?.(8)}catch{}}}
 function releaseCapture(){const g=gesture;gesture=null;if(g&&fab.hasPointerCapture?.(g.id))try{fab.releasePointerCapture(g.id)}catch{}}
 function close(focus=false){const was=opened||!!gesture;releaseCapture();opened=false;root.classList.remove('mp-open','mp-dragging');choices.inert=true;fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-label','Snel toevoegen');setSelection(null);if(focus&&was&&available()&&!root.hidden)fab.focus({preventScroll:true});return was;}
 function sync(){const can=available();if(!can){close();stopIntro();}if(root.hidden===can)root.hidden=!can;}
 function show(){if(!available()||root.hidden)return false;stopIntro();notice('');if(!opened){opened=true;root.classList.add('mp-open');choices.inert=false;fab.setAttribute('aria-expanded','true');fab.setAttribute('aria-label','Snelmenu sluiten')}return true;}
 function center(){const r=fab.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};}
 function pick(e){const c=center(),dx=e.clientX-c.x,dy=e.clientY-c.y,r=Math.hypot(dx,dy);if(e.clientX<0||e.clientX>innerWidth||e.clientY<0||e.clientY>innerHeight||r<52||dy>-24||r>220)return null;const angle=Math.atan2(dy,dx);let best=null,dist=Infinity;for(const [kind,,,x,y] of opts){const delta=Math.abs(angle-Math.atan2(y,x));if(delta<dist){best=kind;dist=delta}}return dist<.43?best:null;}
 function draw(e){const c=center(),r=root.getBoundingClientRect();line.setAttribute('d','M'+(c.x-r.left)+' '+(c.y-r.top)+' L'+(e.clientX-r.left)+' '+(e.clientY-r.top));dot.setAttribute('cx',String(e.clientX-r.left));dot.setAttribute('cy',String(e.clientY-r.top));}
 function launch(kind){if(!opened||!opts.some(o=>o[0]===kind))return;const can=available();close(true);if(!can)return;let ok=false;try{ok=kind==='transaction'?window.MementoFinanceBridgeV9.openInput():window.MementoNavigation.openInput(kind)}catch{}if(ok!==true&&available())notice('Sla eerst je openstaande invoer op of sluit deze.');sync();}
 fab.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||gesture||!available())return;const wasOpen=opened;if(!show())return;e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,wasOpen};try{fab.setPointerCapture(e.pointerId)}catch{close(true)}});
 fab.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)gesture.moved=true;if(gesture.moved){root.classList.add('mp-dragging');setSelection(pick(e));draw(e);}});
 fab.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture,moved=g.moved||Math.hypot(e.clientX-g.x,e.clientY-g.y)>12,kind=moved?pick(e):null;releaseCapture();root.classList.remove('mp-dragging');if(moved){if(kind)launch(kind);else close(true)}else if(g.wasOpen)close(true);else show();});
 fab.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId)close(true)});
 fab.addEventListener('lostpointercapture',e=>{if(gesture?.id===e.pointerId)close(true)});
 document.addEventListener('pointerdown',e=>{if(gesture&&e.pointerId!==gesture.id){e.preventDefault();e.stopPropagation();close(true)}},true);
 fab.addEventListener('click',e=>{if(e.detail!==0)return;if(opened)close(true);else if(show())buttons[0].focus({preventScroll:true});});
 choices.addEventListener('click',e=>{const b=e.target.closest('[data-memento-create]');if(b&&opened)launch(b.dataset.mementoCreate)});
 root.querySelector('.mp-scrim').addEventListener('click',()=>close(true));
 document.addEventListener('keydown',e=>{if(!opened)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return}if(e.key==='Tab'){const all=[fab,...buttons],i=all.indexOf(document.activeElement);e.preventDefault();all[(i<0?0:(i+(e.shiftKey?-1:1)+all.length)%all.length)].focus({preventScroll:true});}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){close();stopIntro();}else sync()});
 window.addEventListener('blur',()=>{close();stopIntro()});
 window.addEventListener('memento-route-change',()=>{pendingIntro=false;close();stopIntro();sync()});
 document.addEventListener('focusin',()=>sync());document.addEventListener('focusout',()=>requestAnimationFrame(sync));document.addEventListener('toggle',()=>sync(),true);
 const observer=new MutationObserver(sync);observer.observe(document.body,{attributes:true,attributeFilter:['class']});for(const id of ['pinLock','lifeDialog','modalBackdrop','mementoMenuLayer']){const el=document.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['class','hidden','open']});}
 mobile.addEventListener('change',sync);motion.addEventListener('change',()=>{if(motion.matches)stopIntro()});window.addEventListener('resize',()=>{if(opened)close();sync()});
 function intro(){if(motion.matches||opened||document.body.dataset.compassArea!=='life'||document.getElementById('lifeApp')?.dataset.lifeView!=='today')return false;if(!ready){pendingIntro=true;return false}sync();if(root.hidden)return false;stopIntro();root.classList.add('mp-intro');introTimer=setTimeout(stopIntro,840);return true;}
 window.MementoQuickAdd={close:()=>close(true),intro};
 const asset=new Image();asset.onload=()=>{ready=true;document.documentElement.dataset.mementoPlusReady='true';sync();if(pendingIntro){pendingIntro=false;intro()}};asset.onerror=()=>{root.remove();delete window.MementoQuickAdd;observer.disconnect()};asset.src='./assets/memento-plus-sprite.webp';
})();
