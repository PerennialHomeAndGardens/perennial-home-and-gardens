(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const nav = byId('navlinks');
  const menu = document.querySelector('.cleanMenu');
  const showMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && !nav.contains(event.target)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  document.querySelector('[data-houseplant-join]').addEventListener('click', () => {
    location.assign('/#free-resources');
  });
  document.querySelector('[data-houseplant-share]').addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title:document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        alert('Page link copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') prompt('Copy this page link:', url);
    }
  });
  const music = byId('music');
  const audio = new Audio('/assets/51928fe5789d.mp3');
  audio.loop = true;
  audio.preload = 'none';
  music.addEventListener('click', async () => {
    if (!audio.paused) audio.pause();
    else {
      try { await audio.play(); }
      catch { return; }
    }
    music.classList.toggle('musicOn', !audio.paused);
    music.setAttribute('aria-pressed', String(!audio.paused));
  });

  const header = document.querySelector('.hp-sticky');
  const updateJump = () => document.documentElement.style.setProperty('--hp-jump', (header.offsetHeight + 14) + 'px');
  updateJump();
  if ('ResizeObserver' in window) new ResizeObserver(updateJump).observe(header);
  else addEventListener('resize', updateJump);
})();
