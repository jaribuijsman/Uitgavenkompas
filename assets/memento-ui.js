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
  // Only opacity changes. Keep focus, scroll and hit testing at the final position.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const running=new Map();
  function stop(){
    for(const animation of running.values())animation.cancel();
    running.clear();
  }
  reduced.addEventListener?.('change',stop);
  function fade(el,kind,from,to){
    if(!el?.isConnected||!el.animate||reduced.matches)return;
    const tokens=getComputedStyle(document.documentElement);
    const duration=parseFloat(tokens.getPropertyValue('--m-motion-'+kind)); // tokens in ms
    if(!duration)return;
    running.get(el)?.cancel();
    const animation=el.animate([{opacity:from},{opacity:to}],{
      duration,easing:tokens.getPropertyValue('--m-motion-ease').trim()
    });
    running.set(el,animation);
    const clear=()=>{if(running.get(el)===animation)running.delete(el)};
    animation.finished.then(clear,clear);
    return animation;
  }
  window.MementoFeedback={
    success:el=>signal(el,'memento-confirmed'),filter:el=>signal(el,'memento-filter-changed'),
    reveal:el=>fade(el,'expand',.55,1)
  };

  // CSS owns the final image and theme. Cover it only while the previous scene
  // fades out. A route change may dispatch twice when switching areas.
  let previous,plane,frame;
  function paintScene(){
    const shell=document.querySelector(document.body.dataset.compassArea==='finance'?'body>.app':'#lifeApp');
    if(!shell)return;
    const css=getComputedStyle(shell),image=css.backgroundImage;
    const old=previous;
    const theme=document.documentElement.dataset.mementoTheme;
    previous={image,color:css.backgroundColor,theme};
    if(!old||image==='none'||reduced.matches||!shell.animate)return;
    const layer=document.createElement('div');
    layer.className='memento-scene-exit';
    layer.setAttribute('aria-hidden','true');
    const lightOnly=old.image===image||theme!==old.theme;
    layer.style.backgroundColor=lightOnly?css.backgroundColor:old.color;
    layer.style.backgroundImage=lightOnly?'none':old.image;
    shell.append(layer);
    plane=layer;
    const remove=()=>{layer.remove();if(plane===layer)plane=null};
    const animation=fade(layer,'screen',lightOnly ? .22 : 1,0);
    if(animation)animation.finished.then(remove,remove);
    else remove();
  }
  function scheduleScene(){
    stop();
    plane?.remove();
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(paintScene);
  }
  window.addEventListener('memento-route-change',scheduleScene);
  scheduleScene();
  reserveNotice();update();
})();
