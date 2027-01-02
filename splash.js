/* HTDC by BHH: illustrated, non-blocking opening veil for web and installed app. */
(function(){
  'use strict';
  const doc=document;
  if(doc.readyState!=='loading'||!doc.body||window.__HTDCSplashMounted)return;
  const nav=window.performance?.getEntriesByType?.('navigation')?.[0];
  // Full entry only; not refresh, history restoration, or SPA navigation.
  if(nav&&nav.type!=='navigate')return;
  window.__HTDCSplashMounted=true;
  const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const script=doc.currentScript;
  const asset=path=>new URL(path,script?.src||new URL('/splash.js',window.location.href)).href;
  const el=(tag,cls,text)=>{const node=doc.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node};
  const overlay=el('div','htdc-launch-splash');overlay.setAttribute('aria-hidden','true');
  const mark=el('div','htdc-launch-mark');
  mark.append(el('span','htdc-launch-eyebrow','BHH LABS · HẢI TRÌNH'));
  const crest=el('div','htdc-launch-crest'),ring=el('div','htdc-launch-ring');
  const mascot=el('img','htdc-launch-mascot');mascot.alt='';mascot.width=351;mascot.height=384;
  mascot.addEventListener('error',()=>mascot.remove(),{once:true});mascot.src=asset('assets/mam-hai-tac.webp?v=3');
  crest.append(ring,mascot);
  const title=el('strong','htdc-launch-title','Sổ Tay HTDC');
  const subtitle=el('p','htdc-launch-subtitle','Chào thuyền trưởng!');
  const loading=el('div','htdc-launch-progress');loading.append(el('i',''));
  mark.append(crest,title,subtitle,loading,el('small','htdc-launch-label','Đang mở Sổ Tay…'));overlay.append(mark);doc.body.prepend(overlay);
  // No artificial minimum wait or fake percent. Remove when document parsing and deferred scripts finish.
  let hideTimer,cleanupTimer,closing=false;
  const remove=()=>{clearTimeout(hideTimer);clearTimeout(cleanupTimer);overlay.remove();doc.removeEventListener('DOMContentLoaded',hide);window.removeEventListener('pagehide',remove);};
  const hide=()=>{
    if(closing)return;closing=true;
    if(reduced){remove();return;}
    overlay.classList.add('htdc-launch-leave');overlay.addEventListener('transitionend',remove,{once:true});cleanupTimer=setTimeout(remove,200);
  };
  doc.addEventListener('DOMContentLoaded',hide,{once:true});
  window.addEventListener('pagehide',remove,{once:true});
  // Never block navigation if parsing or network stalls.
  hideTimer=setTimeout(remove,1100);
})();
