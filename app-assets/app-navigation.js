(()=>{'use strict';if(window.__phgNavigationPolish)return;window.__phgNavigationPolish=true;
let navigating=false,timer=null,whirl=null;const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function reset(){navigating=false;clearTimeout(timer);document.querySelector('.phg-portal')?.remove();document.documentElement.classList.remove('phg-arriving');}
function addHomeEmergencyLink() {
  if (location.pathname !== '/' && location.pathname !== '/index.html') return;
  const menu = document.querySelector('.phg-compact-header #navlinks');
  const toggle = document.querySelector('.phg-compact-header .cleanMenu');
  if (!menu || !toggle || menu.querySelector('a[href="/emergency-preparation/"]')) return;

  const link = document.createElement('a');
  link.href = '/emergency-preparation/';
  link.textContent = 'Emergency Preparation';
  menu.prepend(link);
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(menu.classList.contains('open')));
  });
}

function init(){
 addHomeEmergencyLink();
 whirl=new Audio('/app-assets/audio/soft-whirl.wav');whirl.preload='auto';whirl.volume=.85;whirl.hidden=true;whirl.dataset.phgTransitionSound='';document.body.append(whirl);
 document.querySelectorAll('.phg-library-launches a[data-library-mode]').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.phg-modebtn[data-mode="'+a.dataset.libraryMode+'"]')?.click();}));
 document.querySelectorAll('.phg-back').forEach(a=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;let internal=false;try{internal=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch{}if(internal&&history.length>1){e.preventDefault();history.back();}}));
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank'||a.hasAttribute('download')||a.classList.contains('phg-back'))return;const url=new URL(a.href,location.href);if(url.origin!==location.origin||!/^\/tools\/[^/]+\/(?:index\.html)?$/.test(url.pathname)||url.pathname===location.pathname)return;if(reduce())return;e.preventDefault();if(navigating)return;navigating=true;try{sessionStorage.setItem('phg-app-arrival',JSON.stringify({path:url.pathname,at:Date.now()}));}catch{}const overlay=document.createElement('div');overlay.className='phg-portal active';overlay.setAttribute('aria-hidden','true');document.body.append(overlay);let departed=false;const depart=()=>{if(departed)return;departed=true;clearTimeout(timer);whirl.onended=null;whirl.onerror=null;location.assign(url.href);};const silent=()=>{clearTimeout(timer);timer=setTimeout(depart,1350);};whirl.onended=depart;whirl.onerror=silent;whirl.currentTime=0;timer=setTimeout(depart,2200);whirl.play().catch(silent);});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('pageshow',e=>{if(e.persisted)reset();});window.addEventListener('pagehide',()=>{clearTimeout(timer);whirl?.pause();});
})();
