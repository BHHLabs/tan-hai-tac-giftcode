/* HTDC by BHH: non-blocking, standalone-only launch veil. */
(function(){
  'use strict';
  const doc=document;
  const standalone=window.navigator.standalone===true||
    (typeof window.matchMedia==='function'&&window.matchMedia('(display-mode: standalone)').matches);
  if(!standalone||doc.readyState!=='loading'||!doc.body||window.__HTDCSplashMounted)return;
  const nav=window.performance?.getEntriesByType?.('navigation')?.[0];
  // A refresh, history restoration, or SPA route switch is not an app launch.
  if(nav&&nav.type!=='navigate')return;
  window.__HTDCSplashMounted=true;
  const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const script=doc.currentScript;
  const logoUrl=new URL('assets/htdc-logo-static.webp?v=1',script?.src||new URL('/splash.js',window.location.href)).href;
  const overlay=doc.createElement('div');
  overlay.className='htdc-launch-splash';
  overlay.setAttribute('aria-hidden','true');
  const mark=doc.createElement('div');mark.className='htdc-launch-mark';
  const logo=doc.createElement('img');logo.className='htdc-launch-logo';
  logo.alt='';logo.width=760;logo.height=293;
  logo.addEventListener('load',()=>mark.classList.add('htdc-launch-art-ready'),{once:true});
  logo.addEventListener('error',()=>logo.remove(),{once:true});logo.src=logoUrl;
  const title=doc.createElement('strong');title.textContent='HTDC';
  const credit=doc.createElement('span');credit.textContent='by BHH';
  mark.append(logo,title,credit);overlay.append(mark);doc.body.prepend(overlay);
  // Fade as soon as parsing finishes, never wait on art/network/music or user input.
  // A hard deadline ensures there is no forced wait even on a stalled document.
  let hideTimer,cleanupTimer,closing=false;
  const remove=()=>{clearTimeout(hideTimer);clearTimeout(cleanupTimer);overlay.remove();doc.removeEventListener('DOMContentLoaded',hide);window.removeEventListener('pagehide',remove);};
  const hide=()=>{
    if(closing)return;closing=true;
    if(reduced){remove();return;}
    overlay.classList.add('htdc-launch-leave');
    overlay.addEventListener('transitionend',remove,{once:true});
    cleanupTimer=setTimeout(remove,180);
  };
  doc.addEventListener('DOMContentLoaded',hide,{once:true});
  window.addEventListener('pagehide',remove,{once:true});
  hideTimer=setTimeout(remove,700);
})();
