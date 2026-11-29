'use strict';

const menu = document.querySelector('.cleanMenu');
const menuLinks = document.getElementById('navlinks');

function setMenuOpen(open) {
  menuLinks.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}

window.toggleMenu = () => setMenuOpen(!menuLinks.classList.contains('open'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuLinks.classList.contains('open')) {
    setMenuOpen(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (menuLinks.classList.contains('open') && !menu.contains(event.target) &&
      !menuLinks.contains(event.target)) setMenuOpen(false);
});

window.toggleShare = async () => {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    window.alert('Page link copied.');
  } catch (error) {
    if (error.name !== 'AbortError') window.prompt('Copy this page link:', url);
  }
};

window.openJoin = () => window.location.assign('/?join=1');

const kit = document.querySelector('.ep-kit');
if (kit) {
  const boxes = [...kit.querySelectorAll('input[type="checkbox"]')];
  const progress = document.getElementById('ep-kit-progress');
  const storageKey = 'phg-emergency-supplies-v1';

  function updateProgress() {
    const checked = boxes.filter(box => box.checked);
    progress.textContent = `${checked.length} of ${boxes.length} ready`;
    return checked.map(box => box.value);
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) {
      for (const box of boxes) box.checked = saved.includes(box.value);
    }
  } catch {
    // The checklist still works when the browser blocks storage.
  }

  updateProgress();
  kit.addEventListener('change', () => {
    const checked = updateProgress();
    try {
      localStorage.setItem(storageKey, JSON.stringify(checked));
    } catch {
      // Leave the current checks in place for this visit.
    }
  });
}

for (const button of document.querySelectorAll('[data-print]')) {
  button.hidden = false;
  button.addEventListener('click', () => window.print());
}

const listen = document.querySelector('[data-listen]');
if (listen) {
  const status = document.getElementById('ep-audio-status');
  const audio = new Audio('/emergency-preparation/first-moves.mp3?v=3');
  audio.preload = 'none';

  function showPlayback(playing) {
    listen.textContent = playing ? 'Stop audio' : 'Listen';
    listen.setAttribute('aria-pressed', String(playing));
  }

  listen.hidden = false;
  audio.addEventListener('ended', () => showPlayback(false));
  listen.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      audio.currentTime = 0;
      showPlayback(false);
      return;
    }

    status.textContent = '';
    try {
      await audio.play();
      showPlayback(!audio.paused);
    } catch (error) {
      showPlayback(false);
      if (error.name !== 'AbortError') {
        status.textContent = 'Audio playback is unavailable. The first moves are listed below.';
      }
    }
  });
  window.addEventListener('pagehide', () => {
    audio.pause();
    showPlayback(false);
  });
}

const waterCalculator = document.querySelector('[data-water-calculator]');
if (waterCalculator) {
  const { people, days, total } = waterCalculator.elements;
  const gallons = new Intl.NumberFormat('en-US');

  function updateWater() {
    if (!people.validity.valid || !days.validity.valid) {
      total.value = 'Enter 1–100 people and 1–365 days.';
      return;
    }
    const minimum = people.valueAsNumber * days.valueAsNumber;
    total.value = `${gallons.format(minimum)} ${minimum === 1 ? 'gallon' : 'gallons'} minimum`;
  }

  waterCalculator.addEventListener('input', updateWater);
  waterCalculator.addEventListener('submit', event => event.preventDefault());
  updateWater();
  waterCalculator.hidden = false;
}
