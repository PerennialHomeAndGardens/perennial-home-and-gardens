(()=>{'use strict';if(window.__phgNavigationPolish)return;window.__phgNavigationPolish=true;
let navigating=false,timer=null,whirl=null;const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function reset(){navigating=false;clearTimeout(timer);document.querySelector('.phg-portal')?.remove();document.documentElement.classList.remove('phg-arriving');}
function updateMainMenu() {
  const menu = document.querySelector('.phg-compact-header #navlinks');
  if (!menu) return;
  const library = menu.querySelector('a[href="/tools/garden-library/"]');
  if (library) library.textContent = 'Home and Garden Library';

  const garden = menu.querySelector('a[href="/#tools"], a[href="/tools/"], a[href="#tools"]');
  if (!garden) return;
  garden.href = '/tools/';
  garden.textContent = 'Garden Apps';

  menu.querySelectorAll([
    'a[href="/"]',
    'a[href="/#top"]',
    'a[href="/tools/home-maintenance/"]',
    'a[href="/recipes/#winter-recipes"]',
    'a[href="/home-living/houseplant-care/"]',
    'a[href="/emergency-preparation/"]',
  ].join(',')).forEach(link => link.remove());

  const destinations = [
    ['/#home-care', 'Home and Living'],
    ['/recipes/', 'Recipes'],
  ];
  for (const [path, title] of destinations) {
    const link = menu.querySelector('a[href="' + path + '"]') || document.createElement('a');
    link.href = path;
    link.textContent = title;
    if (location.pathname === path) link.setAttribute('aria-current', 'page');
    garden.before(link);
  }


  // Keep the dropdown order consistent on every page.
  const left = menu.querySelector('.navSideLeft');
  const resources = menu.querySelector('.navCenterFree');
  const articles = menu.querySelector('a[href="/articles/"]');
  const services = menu.querySelector('a[href="/#services"], a[href="#services"]');
  const courses = menu.querySelector('a[href="/#courses"], a[href="#courses"]');
  const collection = menu.querySelector('a[href="/#products"], a[href="#products"]');
  const structures = menu.querySelector('a[href="/#shop"], a[href="#shop"]');
  if (resources && left) left.before(resources);
  if (articles && courses) courses.before(articles);
  if (services && collection) collection.after(services);
  if (structures && collection) collection.after(structures);
  const installButton = menu.querySelector('button.site-app-menu');
  if (installButton) menu.append(installButton);

  const toggle = document.querySelector('.phg-compact-header .cleanMenu');
  if (toggle) {
    let wasOpen = menu.classList.contains('open');
    new MutationObserver(() => {
      const open = menu.classList.contains('open');
      if (open && !wasOpen) {
        menu.scrollTo({ top:0, behavior:'instant' });
        requestAnimationFrame(() => {
          if (menu.classList.contains('open')) menu.scrollTo({ top:0, behavior:'instant' });
        });
      }
      wasOpen = open;
      toggle.setAttribute('aria-expanded', String(open));
    }).observe(menu, { attributes:true, attributeFilter:['class'] });
  }
}

function enableJukebox() {
 const trigger = document.querySelector('.phg-compact-header #music');
 if (!trigger) return;
 trigger.setAttribute('aria-haspopup', 'dialog');
 trigger.setAttribute('aria-controls', 'site-shared-jukebox');
 trigger.removeAttribute('aria-pressed');
 let loading;
 function load() {
   if (window.PHGJukeboxReady) return window.PHGJukeboxReady;
   if (loading) return loading;
   loading = new Promise((resolve, reject) => {
     const script = document.createElement('script');
     script.src = '/app-assets/site-experience.js?v=phg-jukebox-restore';
     script.dataset.phgJukeboxOnly = '';
     script.onload = () => {
       if (window.PHGJukeboxReady) resolve(window.PHGJukeboxReady);
       else reject(Error('The jukebox did not initialize.'));
     };
     script.onerror = () => {
       script.remove();
       reject(Error('The jukebox could not load.'));
     };
     document.head.append(script);
   }).catch(error => {
     loading = null;
     throw error;
   });
   return loading;
 }
 document.addEventListener('click', async event => {
   if (!trigger.contains(event.target)) return;
   if (!window.PHGJukeboxReady && document.getElementById('site-shared-jukebox')) return;
   event.preventDefault();
   event.stopImmediatePropagation();
   if (trigger.getAttribute('aria-busy') === 'true') return;
   trigger.setAttribute('aria-busy', 'true');
   try {
     const open = await load();
     if (typeof open !== 'function') throw Error('The jukebox is unavailable.');
     open();
   } catch {
     const status = document.createElement('span');
     status.setAttribute('role', 'status');
     status.style.cssText = 'position:fixed;top:74px;right:12px;z-index:1000;padding:8px;background:#fffcf5;color:#243828;border:1px solid #849a6f;border-radius:8px';
     status.textContent = 'Jukebox could not load. Tap the music button to try again.';
     document.body.append(status);
     setTimeout(() => status.remove(), 5000);
   } finally {
     trigger.removeAttribute('aria-busy');
   }
 }, true);
}

function init(){
 updateMainMenu();
 enableJukebox();
 whirl=new Audio('/app-assets/audio/soft-whirl.wav');whirl.preload='auto';whirl.volume=.85;whirl.hidden=true;whirl.dataset.phgTransitionSound='';document.body.append(whirl);
 document.querySelectorAll('.phg-library-launches a[data-library-mode]').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.phg-modebtn[data-mode="'+a.dataset.libraryMode+'"]')?.click();}));
 document.querySelectorAll('.phg-back').forEach(a=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;let internal=false;try{internal=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch{}if(internal&&history.length>1){e.preventDefault();history.back();}}));
 document.addEventListener('click', event => {
   const link = event.target.closest?.('a[href]');
   if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
       event.shiftKey || event.altKey || (link.target && link.target !== '_self') ||
       link.hasAttribute('download') || link.classList.contains('phg-back')) return;

   const url = new URL(link.href, location.href);
   if (url.origin !== location.origin || url.pathname === location.pathname || reduce()) return;

   const isTool = /^\/tools\/[^/]+\/(?:index\.html)?$/.test(url.pathname);
   const isEmergencyExit = document.body.hasAttribute('data-emergency-preparation') &&
     !/^\/emergency-preparation(?:\/|$)/.test(url.pathname) && /(?:\/|\.html)$/.test(url.pathname);
   if (!isTool && !isEmergencyExit) return;

   event.preventDefault();
   if (navigating) return;
   navigating = true;
   try {
     sessionStorage.setItem('phg-app-arrival', JSON.stringify({path: url.pathname, at: Date.now()}));
   } catch {
     // The departure animation still works when storage is blocked.
   }

   const overlay = document.createElement('div');
   overlay.className = 'phg-portal active';
   overlay.setAttribute('aria-hidden', 'true');
   document.body.append(overlay);

   let departed = false;
   const depart = () => {
     if (departed) return;
     departed = true;
     clearTimeout(timer);
     whirl.onended = null;
     whirl.onerror = null;
     location.assign(url.href);
   };
   const silent = () => {
     clearTimeout(timer);
     timer = setTimeout(depart, 1350);
   };

   whirl.onended = depart;
   whirl.onerror = silent;
   whirl.currentTime = 0;
   timer = setTimeout(depart, 2200);
   whirl.play().catch(silent);
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('pageshow',e=>{if(e.persisted)reset();});window.addEventListener('pagehide',()=>{clearTimeout(timer);whirl?.pause();});
})();
