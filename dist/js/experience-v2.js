/* V2: progressive sideways scroll, touch carousel and accessible controls. */
(() => {
  'use strict';
  const start=()=>{
    const stage=document.getElementById('v2-showcase');
    if(!stage)return;
    const viewport=stage.querySelector('.v2-viewport'), track=stage.querySelector('.v2-track');
    const slides=[...track.querySelectorAll('.v2-scene')], photos=slides.map(s=>s.querySelector('.v2-scene-photo'));
    const tabs=[...stage.querySelectorAll('[data-scene-go]')], prev=stage.querySelector('[data-scene-step="-1"]'), next=stage.querySelector('[data-scene-step="1"]');
    const bar=stage.querySelector('.v2-progress span'), count=stage.querySelector('.v2-frame-count');
    const desktop=matchMedia('(min-width:1024px) and (min-height:690px) and (pointer:fine)');
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let trigger=null, tween=null, active=0, raf=0, resizeTimer=0, rebuilding=false;
    const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
    const enabled=()=>!reduced.matches && (window.RetroMotion?.isEnabled() ?? true);
    const offset=i=>slides[i].offsetLeft-slides[0].offsetLeft;
    const distance=()=>Math.max(1,offset(slides.length-1));
    const closest=x=>slides.reduce((best,_,i)=>Math.abs(offset(i)-x)<Math.abs(offset(best)-x)?i:best,0);
    function update(x){
      if(rebuilding)return;
      const index=closest(x);
      active=index;
      tabs.forEach((b,i)=>i===index?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
      prev.disabled=index===0; next.disabled=index===slides.length-1;
      const fraction=clamp(x/distance(),0,1);
      bar.style.transform='scaleX('+((1+fraction*(slides.length-1))/slides.length)+')';
      count.textContent=String(index+1).padStart(2,'0')+' — '+String(slides.length).padStart(2,'0');
      if(!enabled()){
        photos.forEach(p=>{p.style.removeProperty('--v2-photo-x');p.style.removeProperty('--v2-photo-y');});
        return;
      }
      const rect=viewport.getBoundingClientRect();
      if(rect.bottom< -60 || rect.top>innerHeight+60)return;
      const center=rect.top+rect.height/2;
      const vertical=desktop.matches?0:clamp((center-innerHeight/2)/innerHeight,-.7,.7)*16;
      slides.forEach((s,i)=>{
        const relative=clamp((offset(i)-x)/Math.max(1,viewport.clientWidth),-1,1);
        const amount=Math.min(34,s.querySelector('.v2-scene-visual').clientWidth*.065);
        photos[i].style.setProperty('--v2-photo-x',(-relative*amount).toFixed(2)+'px');
        photos[i].style.setProperty('--v2-photo-y',vertical.toFixed(2)+'px');
      });
    }
    function nativeUpdate(){
      if(raf)return;
      raf=requestAnimationFrame(()=>{
        raf=0;
        if(trigger){ if(trigger.isActive) update(-Number(window.gsap.getProperty(track,'x')||0)); }
        else update(viewport.scrollLeft);
      });
    }
    function go(i,instant=false){
      i=clamp(i,0,slides.length-1);
      const smooth=enabled()&&!instant?'smooth':'instant';
      if(trigger){
        const target=trigger.start+(trigger.end-trigger.start)*offset(i)/distance();
        window.scrollTo({top:Math.max(0,target),behavior:smooth});
      }else{
        viewport.scrollTo({left:offset(i),behavior:smooth});
      }
    }
    function clearPin(){
      if(trigger){trigger.kill(true);trigger=null;}
      if(tween){tween.kill();tween=null;}
      stage.classList.remove('v2-pinned');
      if(window.gsap)window.gsap.set(track,{clearProps:'transform'});
    }
    function build(){
      const old=active, hadPin=!!trigger, restoreNative=!hadPin;
      rebuilding=true;
      clearPin();
      if(desktop.matches && enabled() && window.gsap && window.ScrollTrigger){
        viewport.scrollLeft=0;
        stage.classList.add('v2-pinned');
        tween=window.gsap.to(track,{x:()=>-distance(),ease:'none',scrollTrigger:{
          trigger:stage,pin:true,start:'top 94px',end:()=>'+='+Math.round(distance()*.85),
          scrub:0.45,invalidateOnRefresh:true,anticipatePin:1,
          onUpdate:()=>{if(tween)update(-Number(window.gsap.getProperty(track,'x')||0));}
        },onUpdate:()=>update(-Number(window.gsap.getProperty(track,'x')||0))});
        trigger=tween.scrollTrigger;
      } else {
        viewport.scrollLeft=offset(old);
      }
      rebuilding=false;
      if(trigger){
        // Do not move the page when a resize or a setting change creates a pin.
        update(-Number(window.gsap.getProperty(track,'x')||0));
      }else{
        update(viewport.scrollLeft);
      }
      window.RetroMotion?.refresh();
    }
    tabs.forEach((button,i)=>button.addEventListener('click',()=>go(i)));
    prev.addEventListener('click',()=>go(active-1));
    next.addEventListener('click',()=>go(active+1));
    viewport.addEventListener('scroll',nativeUpdate,{passive:true});
    window.addEventListener('scroll',nativeUpdate,{passive:true});
    viewport.addEventListener('keydown',event=>{
      if(event.target!==viewport)return;
      if(event.key==='ArrowRight'||event.key==='ArrowLeft'||event.key==='Home'||event.key==='End'){
        event.preventDefault();
        go(event.key==='Home'?0:event.key==='End'?slides.length-1:active+(event.key==='ArrowRight'?1:-1));
      }
    });
    viewport.addEventListener('focusin',event=>{
      const i=slides.indexOf(event.target.closest('.v2-scene'));
      if(i>=0&&i!==active){
        if(trigger) viewport.scrollLeft=0;
        go(i,true);
      }
    });
    stage.addEventListener('click',event=>{
      const button=event.target.closest('[data-show-category]');
      if(!button)return;
      const category=button.dataset.showCategory;
      const tab=document.querySelector('.service-tabs [data-category="'+category+'"]');
      tab?.click();
      const target=document.getElementById('v2-catalog');
      target?.scrollIntoView({behavior:enabled()?'smooth':'instant',block:'start'});
    });
    document.getElementById('motion-toggle')?.addEventListener('click',build);
    desktop.addEventListener('change',build);
    reduced.addEventListener('change',build);
    window.addEventListener('resize',()=>{
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(()=>{if(trigger)window.RetroMotion?.refresh();nativeUpdate();},140);
    },{passive:true});
    build();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();