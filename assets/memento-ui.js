/* Presentation only: give dialogs the visible viewport when a software keyboard opens. */
(()=>{"use strict";
  const viewport=window.visualViewport;
  function update(){
    document.documentElement.style.setProperty("--m-viewport-height",(viewport?.height||innerHeight)+"px");
    const focused=document.activeElement;
    document.body.classList.toggle("memento-editing",!!focused?.matches("input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]")&&!focused.closest("#pinLock"));
  }
  viewport?.addEventListener("resize",update,{passive:true});
  window.addEventListener("resize",update,{passive:true});
  document.addEventListener("focusin",update);
  document.addEventListener("focusout",()=>requestAnimationFrame(update));
  // Reserve the existing storage warning instead of allowing it to cover controls.
  // This is layout only: the guard still owns its text, dismissal and write decisions.
  let notice=null,noticeObserver=null,noticeHiddenObserver=null,noticeGap=-1;
  function reserveNotice(){
    const next=document.getElementById("mementoStorageNotice");
    if(next!==notice){
      noticeObserver?.disconnect();noticeHiddenObserver?.disconnect();notice=next;
      if(notice){
        if(window.ResizeObserver){noticeObserver=new ResizeObserver(reserveNotice);noticeObserver.observe(notice)}
        noticeHiddenObserver=new MutationObserver(reserveNotice);noticeHiddenObserver.observe(notice,{attributes:true,attributeFilter:["hidden"]});
      }
    }
    const height=notice&&!notice.hidden?notice.getBoundingClientRect().height+16:0;
    if(height!==noticeGap){noticeGap=height;document.documentElement.style.setProperty("--m-notice-gap",height+"px");}
  }
  new MutationObserver(reserveNotice).observe(document.body,{childList:true});
  const effects=new WeakMap();
  function signal(el,kind){if(!el)return;clearTimeout(effects.get(el));el.classList.remove('memento-confirmed','memento-filter-changed');void el.offsetWidth;el.classList.add(kind);effects.set(el,setTimeout(()=>el.classList.remove(kind),200));}
  // Presentation only. Use the existing route event, never intercept a click or move a hit target.
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'), activeMotion=new WeakMap(), running=new Set();
  const timing=kind=>{const s=getComputedStyle(document.documentElement).getPropertyValue('--m-motion-'+kind).trim(),m=/^([\d.]+)(ms|s)$/.exec(s);return m?Number(m[1])*(m[2]==='s'?1000:1):0;};
  function cancelMotion(el){const a=activeMotion.get(el);if(a){activeMotion.delete(el);running.delete(a);a.cancel();}}
  function fade(el,kind,from=.65){if(!el)return;cancelMotion(el);if(reduced.matches||!el.isConnected||!el.animate||!timing(kind))return;const a=el.animate([{opacity:from},{opacity:1}],{duration:timing(kind),easing:getComputedStyle(document.documentElement).getPropertyValue('--m-motion-ease').trim()||'ease-out'});activeMotion.set(el,a);running.add(a);const done=()=>{running.delete(a);if(activeMotion.get(el)===a)activeMotion.delete(el);};a.finished.then(done,done);return a;}
  reduced.addEventListener?.('change',()=>{if(reduced.matches)for(const a of [...running])a.cancel();});
  window.MementoFeedback={success:el=>signal(el,'memento-confirmed'),filter:el=>signal(el,'memento-filter-changed'),reveal:el=>fade(el,'expand',.48),sheet:el=>fade(el,'sheet',.55)};
  // Two decorative planes at most. Old artwork remains in place until the new local image decodes.
  // No per-frame JS, no background polling, no moving or fading entire interactive screens.
  let sceneHost=null,scenePlane=null,sceneKey='',sceneRequest=0,scenePending='',sceneFrame=0;
  function paintScene(){
    const area=document.body.dataset.compassArea;
    if(!['life','finance'].includes(area))return;
    const shell=document.querySelector(area==='life'?'#lifeApp':'body>.app');if(!shell)return;
    const css=getComputedStyle(shell),art=css.getPropertyValue('--m-scene-art').trim()||'none',veil=css.getPropertyValue('--m-scene-veil').trim(),base=css.getPropertyValue('--m-scene-base').trim();
    if(!veil||!base)return;
    const key=[art,veil,base].join('|');if(key===scenePending)return;
    if(key===sceneKey){scenePending='';sceneRequest++;return;}
    scenePending=key;const request=++sceneRequest;
    let planeArt=art;const install=()=>{
      if(request!==sceneRequest)return;scenePending='';sceneKey=key;
      if(!sceneHost){sceneHost=document.createElement('div');sceneHost.id='mementoScene';sceneHost.setAttribute('aria-hidden','true');document.body.prepend(sceneHost);}
      if(scenePlane){cancelMotion(scenePlane);for(const node of [...sceneHost.children])if(node!==scenePlane){cancelMotion(node);node.remove();}}
      const previous=scenePlane,plane=document.createElement('div');plane.className='memento-scene-plane';plane.style.setProperty('--scene-art',planeArt);plane.style.setProperty('--scene-veil',veil);plane.style.setProperty('--scene-base',base);sceneHost.append(plane);scenePlane=plane;
      document.body.style.setProperty('--m-scene-current-base',base);document.body.classList.add('memento-scene-ready');
      const animation=previous&&fade(plane,'screen',0);if(animation){const cleanup=()=>{if(previous!==scenePlane)previous.remove();};animation.finished.then(cleanup,cleanup);}else previous?.remove();
    };
    // Convert relative custom-property URLs against the existing CSS owner's asset directory.
    const match=/^url\(["']?(.*?)["']?\)$/.exec(art);
    if(!match){install();return;}
    const url=new URL(match[1],new URL('./assets/memento-glass.css',document.baseURI)).href;
    planeArt='url('+JSON.stringify(url)+')';const image=new Image();image.onload=()=>install();image.onerror=()=>{if(request===sceneRequest){scenePending='';sceneKey='';document.body.classList.remove('memento-scene-ready');sceneHost?.remove();sceneHost=null;scenePlane=null;}};image.src=url;
  }
  function scheduleScene(){if(sceneFrame)return;sceneFrame=requestAnimationFrame(()=>{sceneFrame=0;paintScene()});}
  window.addEventListener('memento-route-change',scheduleScene);
  new MutationObserver(scheduleScene).observe(document.documentElement,{attributes:true,attributeFilter:['data-memento-theme']});
  window.addEventListener('load',scheduleScene,{once:true});scheduleScene();
  reserveNotice();update();
})();
