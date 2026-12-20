(() => {
  if (window.__siteAppSupport || window.top !== window.self) return;
  window.__siteAppSupport = true;
  const brand = {"name": "Perennial Home & Gardens", "high": "#dce4bf", "mid": "#a3b27d", "low": "#7c915d", "ink": "#203218", "desktop": ".newActions", "mobile": "#navlinks", "paper": "#f0eee8", "copy": "#242424", "header": ".newActions", "mediaTrigger": "#music", "audioSources": "#audio", "generic": true, "slug": "perennial-home-and-gardens", "divider": 8};
  const loader = new URL(document.currentScript.src);
  const footerOnly = document.currentScript.hasAttribute('data-footer-only');
  let pending = null, installed = false;
  const controls = [];
  const standalone = () => installed || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const style = document.createElement('style');
  style.textContent = `
  button.site-app-button.site-app-button.site-app-button.site-app-button{--app-high:${brand.high};--app-mid:${brand.mid};--app-low:${brand.low};--app-ink:${brand.ink};position:relative!important;isolation:isolate;display:inline-flex;align-items:center!important;justify-content:center!important;gap:7px!important;flex:0 0 auto!important;box-sizing:border-box!important;min-height:32px!important;width:auto!important;max-width:100%!important;padding:7px 10px!important;margin:6px!important;border:1px solid var(--app-high)!important;border-radius:999px!important;background:linear-gradient(125deg,var(--app-high),var(--app-mid) 55%,var(--app-low))!important;color:var(--app-ink)!important;-webkit-text-fill-color:var(--app-ink)!important;font:600 11px/1.2 Georgia,serif!important;text-decoration:none!important;letter-spacing:normal!important;text-transform:none!important;white-space:nowrap!important;cursor:pointer;overflow:hidden!important;box-shadow:inset 0 1px 0 #fff7,0 4px 12px #0003!important;animation:site-app-float 5.5s ease-in-out infinite!important;transition:box-shadow .25s ease!important}
  button.site-app-button.site-app-button.site-app-button.site-app-button::after{content:''!important;position:absolute!important;inset:-60% auto -60% -70%!important;width:40%!important;background:linear-gradient(90deg,transparent,#fff8,transparent)!important;pointer-events:none!important;transform:skewX(-22deg);animation:site-app-shine 6.5s ease-in-out infinite!important;z-index:1}
  button.site-app-button.site-app-button.site-app-button.site-app-button:hover,button.site-app-button.site-app-button.site-app-button.site-app-button:focus-visible{animation:site-app-shimmy .55s ease-in-out!important;box-shadow:inset 0 1px 0 #fff9,0 6px 20px #0005!important}
  button.site-app-button.site-app-button.site-app-button.site-app-button:focus-visible{outline:2px solid var(--app-high)!important;outline-offset:4px!important}
  button.site-app-button.site-app-button.site-app-button.site-app-button .site-app-icon{width:17px!important;height:17px!important;min-width:17px!important;fill:none!important;stroke:currentColor!important;stroke-width:1.8!important;display:block!important}
  .site-app-mobile,.site-app-mobile-slot{display:none!important}.site-app-footer{text-align:center;padding:10px 0 18px}.site-app-mobile-rail{text-align:right;padding:8px 12px;position:relative;z-index:2}
  [data-site-app-installed] button.site-app-button.site-app-button.site-app-button.site-app-button,[data-site-app-installed] [data-pwa-install],[data-site-app-installed] [onclick*="installBasketballBrilliance"],button.site-app-button.site-app-button.site-app-button.site-app-button[hidden]{display:none!important}
  @keyframes site-app-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
  @keyframes site-app-shine{0%,64%{left:-70%}85%,100%{left:145%}}
  @keyframes site-app-shimmy{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-2px) rotate(-1.5deg)}60%{transform:translateY(-2px) rotate(1.5deg)}}
  @media(max-width:800px){.site-app-mobile-slot{display:block!important}.site-app-desktop{display:none!important}.site-app-mobile:not([hidden]){display:inline-flex!important}button.site-app-button.site-app-button.site-app-button.site-app-button{min-height:42px!important;font-size:12px!important;padding:9px 12px!important}.site-app-mobile-rail:has(button.site-app-button.site-app-button.site-app-button.site-app-button[hidden]){display:none}}
  @media(prefers-reduced-motion:reduce){button.site-app-button.site-app-button.site-app-button.site-app-button,button.site-app-button.site-app-button.site-app-button.site-app-button::after,button.site-app-button.site-app-button.site-app-button.site-app-button:hover,button.site-app-button.site-app-button.site-app-button.site-app-button:focus-visible{animation:none!important;transition:none!important}}
  `;
  document.head.append(style);
  function sync() {
    const hide = standalone();
    document.documentElement.toggleAttribute('data-site-app-installed', hide);
    controls.forEach(control => control.hidden = hide);
  }
  addEventListener('beforeinstallprompt', event => { event.preventDefault(); pending = event; });
  addEventListener('appinstalled', () => { installed = true; pending = null; sync(); });
  matchMedia('(display-mode: standalone)').addEventListener('change', sync);
  function guide() {
    let dialog = document.getElementById('site-app-install-help');
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.id = 'site-app-install-help';
      dialog.setAttribute('aria-labelledby', 'site-app-install-title');
      Object.assign(dialog.style, {maxWidth:'min(440px, calc(100vw - 48px))', padding:'24px', border:`1px solid ${brand.mid}`, borderRadius:'14px', background:brand.paper, color:brand.copy, font:'17px/1.6 Georgia, serif'});
      const title = document.createElement('h2'); title.id = 'site-app-install-title'; title.textContent = `Install ${brand.name}`; title.style.cssText = 'font:600 1.3em/1.3 Georgia,serif;color:inherit';
      const text = document.createElement('p'); text.style.color = 'inherit';
      const ua = navigator.userAgent;
      text.textContent = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        ? 'In Safari, tap Share, choose Add to Home Screen, then Add. Leave Open as Web App turned on if offered.'
        : /android/i.test(ua) ? 'Open this page in Chrome or Samsung Internet. In the browser menu, choose Install app or Add to Home screen, then confirm.'
        : 'In Chrome, open the three-dot menu, then Cast, save, and share → Install page as app. In Edge, choose More tools → Apps → Install this site as an app. In Safari on a Mac, choose File → Add to Dock. Browser labels may vary. If this app is already installed, open it from your apps list.';
      const close = makeButton('Close'); close.addEventListener('click', () => dialog.close());
      dialog.append(title, text, close); document.body.append(dialog);
      dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
    }
    dialog.showModal();
  }
  async function install() {
    if (standalone()) return;
    if (!pending) { guide(); return; }
    const event = pending; pending = null;
    try { await event.prompt(); await event.userChoice; } catch (_) { guide(); }
  }
  function makeButton(label = 'Install App', kind = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'site-app-button '+kind;
    if (label === 'Install App') {
      b.setAttribute('aria-label',`Install ${brand.name} app`);
      b.innerHTML = '<svg class="site-app-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m-4-4 4 4 4-4M5 15v5h14v-5"/></svg><span>Install App</span>';
      b.addEventListener('click', install);
    } else b.textContent = label;
    controls.push(b); return b;
  }
  window.siteInstallApp=install;
  window.__siteExperienceConfig=brand;
  if (!footerOnly) {
    const experience = document.createElement('script');
    experience.src = new URL('site-experience.js' + loader.search, loader).href;
    document.head.append(experience);
  }
  function fallbackInstall(footer) {
    if (!footer) return;
    const host = footer.querySelector('.footerLegal,.footer-word-links,.footer-links,.footer-nav,.legal-links,nav') || footer;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'site-app-footer-text';
    button.textContent = 'Install App';
    host.append(button);
    bindFooterInstall(button);
  }
  function bindFooterInstall(button) {
    button.addEventListener('click', install);
    controls.push(button);
    sync();
  }
  function initFooter() {
    const button = document.querySelector('[data-phg-footer-install]');
    if (button) bindFooterInstall(button);
    else if (!footerOnly) fallbackInstall(document.querySelector('footer.phg-footer') || document.querySelector('footer'));
  }
  function init() {
    if (!footerOnly) {
      const mobileHost = document.querySelector(brand.mobile);
      if (mobileHost) mobileHost.append(makeButton('Install App', 'site-app-menu'));
      const legacy = document.querySelectorAll('[data-pwa-install], [onclick*="installBasketballBrilliance"]');
      legacy.forEach(button => { button.hidden = true; button.style.setProperty('display', 'none', 'important'); });
      document.querySelectorAll('.site-app-footer').forEach(node => node.remove());
    }
    sync();
    initFooter();
  }
  // Keep older install buttons on the same prompt, without duplicate prompts.
  document.addEventListener('click', event => {
    const legacy = event.target.closest?.('[data-pwa-install], [onclick*="installBasketballBrilliance"]');
    if (legacy) {event.preventDefault();event.stopImmediatePropagation();install();}
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();


/* Shared plant context; no account, location request or data transfer. */
(()=>{if(window.__phgLifecycleLoader)return;window.__phgLifecycleLoader=true;
if(!/^\/(articles|recipes|tools|home-garden)(\/|$)/.test(location.pathname))return;
const load=()=>{if(!document.querySelector('link[href*="seasonal-garden.css"]')){const c=document.createElement('link');c.rel='stylesheet';c.href='/app-assets/seasonal-garden.css?v=20261220-seasons';document.head.append(c)}if(!document.querySelector('script[src*="plant-lifecycle.js"]')){const j=document.createElement('script');j.src='/app-assets/plant-lifecycle.js?v=20261220-seasons';document.body.append(j)}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();})();
