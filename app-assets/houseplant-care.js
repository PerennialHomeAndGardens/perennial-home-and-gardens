(() => {
  'use strict';

  const careSource = 'https://plants.ces.ncsu.edu/plants/';
  const plants = [
    { id:'cast-iron', name:'Cast iron plant', species:'Aspidistra elatior', source:'aspidistra-elatior', light:['dim','bright'], pets:true, pace:'rare', ideal:'Low to moderate indirect light, away from strong direct sun.', water:'Check the top of the mix and let it begin to dry between waterings.', season:'Check less often when growth slows in winter.', trade:'Slow-growing foliage. Give it room to spread.' },
    { id:'parlor', name:'Parlor palm', species:'Chamaedorea elegans', source:'chamaedorea-elegans', light:['dim','bright'], pets:true, pace:'weekly', ideal:'Bright indirect light is preferred. It can tolerate a dimmer spot with daylight.', water:'Check for a dry surface before watering. Avoid leaving the root ball soggy.', season:'Check the soil as the room cools or days shorten. It may dry more slowly.', trade:'Tolerates lower light, but growth will be slower there.' },
    { id:'spider', name:'Spider plant', species:'Chlorophytum comosum', source:'chlorophytum-comosum', light:['bright','dim'], pets:true, pace:'weekly', ideal:'Medium or bright indirect light. It can tolerate deeper shade.', water:'Check the potting mix and allow it to dry slightly between waterings.', season:'Adjust check-ins as room light and temperature change.', trade:'An easy hanging plant. Growth and offsets may be slower in dim light.' },
    { id:'baby-rubber', name:'Baby rubber plant', species:'Peperomia obtusifolia', source:'peperomia-obtusifolia', light:['bright','dim'], pets:true, pace:'rare', ideal:'Bright indirect light. A green-leaved variety will tolerate lower light better than a variegated one.', water:'Let the surface dry between waterings. Its thick leaves store moisture.', season:'Expect the mix to dry more slowly in winter.', trade:'Compact for a shelf. Wet potting mix is a common setback.' },
    { id:'violet', name:'African violet', species:'Streptocarpus ionanthus', source:'streptocarpus-ionanthus', light:['bright'], pets:true, pace:'often', ideal:'Bright filtered light, away from strong afternoon sun.', water:'Check the mix and water when the surface begins to dry. Aim for evenly moist mix that still drains.', season:'Consider supplemental light if the window becomes too dim.', trade:'Can flower indoors with enough light and regular attention.' },
    { id:'snake', name:'Snake plant', species:'Dracaena trifasciata', source:'dracaena-trifasciata', light:['bright','dim','sun'], pets:false, pace:'rare', ideal:'Bright indirect light is suitable. It can tolerate low light or some direct sun after gradual adjustment.', water:'Let the mix dry well before watering again.', season:'Check less often in cool, dim winter conditions.', trade:'Forgives a missed check more readily than a wet pot.' },
    { id:'pothos', name:'Golden pothos', species:'Epipremnum aureum', source:'epipremnum-aureum', light:['bright','dim'], pets:false, pace:'weekly', ideal:'Bright indirect light. A greener variety can tolerate a dimmer spot.', water:'Check the top of the mix and allow it to dry before watering.', season:'In darker months, check the soil before following your summer routine.', trade:'A trailing vine that may lose some variegation in dim light.' },
    { id:'jade', name:'Jade plant', species:'Crassula ovata', source:'crassula-ovata', light:['sun'], pets:false, pace:'rare', ideal:'A bright window with some direct sun. Introduce stronger sunlight gradually.', water:'Let the mix dry before watering, then let the pot drain fully.', season:'Water less often as growth slows from fall to late winter.', trade:'Needs a brighter spot than the other choices.' },
  ];
  const byId = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const href = (text, url, className = 'hp-source') => {
    const a = make('a', text, className);
    a.href = url;
    return a;
  };
  const button = (text, handler) => {
    const element = make('button', text, 'hp-btn hp-secondary');
    element.type = 'button';
    element.addEventListener('click', handler);
    return element;
  };
  const today = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  };
  const dateText = value => new Intl.DateTimeFormat(undefined, { dateStyle:'medium' }).format(new Date(value + 'T12:00:00'));
  const storageKey = 'phg.houseplantCare.v1';
  const care = byId('hp-plant');
  const finderForm = byId('hp-finder');
  const matchStatus = byId('hp-match-status');
  const matches = byId('hp-matches');

  function showCare(plant) {
    const output = byId('hp-care-card');
    output.replaceChildren();
    if (!plant) return;
    const details = make('dl');
    for (const [label, description] of [
      ['Light', plant.ideal], ['Before watering', plant.water],
      ['Drainage', 'Use a pot with a drainage hole. Let excess water drain, then empty the saucer or outer pot.'],
      ['Seasonal care', plant.season],
    ]) {
      const part = make('div');
      part.append(make('dt', label), make('dd', description));
      details.append(part);
    }
    const actions = make('div', '', 'hp-actions');
    actions.append(href('Read the plant profile', careSource + plant.source + '/'));
    const save = href('Add to My Plants', '#my-plants', 'hp-btn hp-secondary');
    save.addEventListener('click', () => {
      clearRecordForm();
      byId('hp-record-name').value = plant.name;
    });
    actions.append(save);
    output.append(make('h3', plant.name), make('p', plant.species), details, actions);
  }

  for (const plant of plants) care.append(new Option(plant.name, plant.id));
  care.addEventListener('change', () => showCare(plants.find(plant => plant.id === care.value)));

  finderForm.addEventListener('submit', event => {
    event.preventDefault();
    const light = byId('hp-light').value;
    const pets = byId('hp-pets').value === 'yes';
    const rhythm = byId('hp-rhythm').value;
    matches.replaceChildren();
    if (light === 'none') {
      matchStatus.textContent = 'Try a spot with daylight or add a grow light. We have no match for a spot with little to no daylight.';
      return;
    }
    const suited = plants.filter(plant => plant.light.includes(light) && (!pets || plant.pets));
    suited.sort((a, b) => {
      const score = plant => (plant.light[0] === light ? 2 : 0) + (plant.pace === rhythm ? 3 : 0);
      return score(b) - score(a);
    });
    if (!suited.length) {
      matchStatus.textContent = 'This starter list has no match for your choices. If the room can work with filtered light, try that setting.';
      return;
    }
    const top = suited.slice(0,3);
    matchStatus.textContent = top.length === 1 ? '1 match for your spot.' : top.length + ' matches for your spot.';
    for (const plant of top) {
      const card = make('article', '', 'hp-card');
      const link = href('See care for ' + plant.name, '#care', 'hp-btn hp-secondary');
      link.addEventListener('click', () => {
        care.value = plant.id;
        showCare(plant);
      });
      card.append(make('h3', plant.name), make('p', plant.ideal), make('p', plant.trade), link);
      matches.append(card);
    }
  });

  byId('hp-triage').addEventListener('submit', event => {
    event.preventDefault();
    const symptom = byId('hp-symptom').value;
    const moisture = byId('hp-moisture').value;
    const drainage = byId('hp-drain').value;
    const recent = byId('hp-change').value;
    const steps = {
      yellow:'Yellow leaves can have several causes. Look at whether one older leaf is yellowing or several leaves are changing at once.',
      wilt:'A wilted plant can be too dry or have trouble taking up water. Check moisture below the surface first.',
      tips:'Look for a draft, dry air, inconsistent watering, or fertilizer or mineral buildup around the edge of the pot.',
      gnats:'Look closely for small flies emerging from damp potting mix. Persistent moisture can favor fungus gnats.',
    };
    const checks = [steps[symptom]];
    if (moisture === 'wet') checks.push('Let excess water drain and empty the outer pot or saucer. Check the mix again before watering.');
    if (moisture === 'dry') checks.push('Compare the dryness with the plant’s care guide. If it is ready for water, let the pot drain afterward.');
    if (moisture === 'moist' || moisture === 'unknown') checks.push('Check below the surface and pay attention to how quickly the pot dries before deciding what to do.');
    if (drainage === 'no') checks.push('Check for trapped water. A pot with a drainage hole makes it easier to manage moisture.');
    if (recent !== 'none') checks.push('Compare when the symptoms began with the recent change. Watch the plant in a stable spot and check its species-specific care.');
    byId('hp-triage-result').replaceChildren(make('h3', 'What to check next'), ...checks.map(line => make('p', line)));
  });

  let records = [];
  let editing = '';
  const recordForm = byId('hp-record-form');
  const recordStatus = byId('hp-record-status');
  function readRecords() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(stored) ? stored.filter(row => row && typeof row.id === 'string' && typeof row.name === 'string') : [];
    } catch {
      recordStatus.textContent = 'Saved plants could not be opened in this browser.';
      return [];
    }
  }
  function saveRecords(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      recordStatus.textContent = 'Your changes could not be saved. Check your browser’s site storage settings.';
      return false;
    }
    records = next;
    renderRecords();
    return true;
  }
  function clearRecordForm() {
    editing = '';
    recordForm.reset();
    byId('hp-record-submit').textContent = 'Save Plant';
    byId('hp-record-cancel').hidden = true;
  }
  function editRecord(row) {
    editing = row.id;
    byId('hp-record-name').value = row.name;
    byId('hp-record-room').value = row.room;
    byId('hp-record-next').value = row.next;
    byId('hp-record-notes').value = row.notes;
    byId('hp-record-submit').textContent = 'Update Plant';
    byId('hp-record-cancel').hidden = false;
    byId('hp-record-name').focus();
  }
  function renderRecords() {
    const list = byId('hp-records');
    list.replaceChildren();
    if (!records.length) {
      list.append(make('p', 'Your saved plants will appear here.'));
      return;
    }
    for (const row of records) {
      const article = make('article', '', 'hp-card');
      article.append(make('h3', row.name));
      if (row.room) article.append(make('p', row.room));
      if (row.next) article.append(make('p', (row.next <= today() ? 'Check due · ' : 'Next check · ') + dateText(row.next), 'hp-badge'));
      if (row.last) article.append(make('p', 'Last checked · ' + dateText(row.last)));
      if (row.notes) article.append(make('p', row.notes));
      const actions = make('div', '', 'hp-actions');
      actions.append(button('Mark Checked', () => {
        const next = readRecords().map(item => item.id === row.id ? {...item,last:today(),next:item.next <= today() ? '' : item.next} : item);
        if (saveRecords(next)) recordStatus.textContent = 'Check recorded.';
      }), button('Edit', () => editRecord(row)), button('Remove', () => {
        if (confirm('Remove ' + row.name + ' from My Plants?')) {
          if (saveRecords(readRecords().filter(item => item.id !== row.id))) {
            if (editing === row.id) clearRecordForm();
            recordStatus.textContent = 'Plant removed.';
          }
        }
      }));
      article.append(actions);
      list.append(article);
    }
  }
  recordForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = byId('hp-record-name').value.trim();
    if (!name) {
      recordStatus.textContent = 'Enter a plant name.';
      return;
    }
    const latest = readRecords();
    const prior = latest.find(row => row.id === editing);
    if (editing && !prior) {
      recordStatus.textContent = 'This record was removed in another tab. Cancel the edit to add a new plant.';
      return;
    }
    const row = {
      id: prior?.id || crypto.randomUUID(), name, room:byId('hp-record-room').value.trim(),
      next:byId('hp-record-next').value, notes:byId('hp-record-notes').value.trim(), last:prior?.last || '',
    };
    const next = prior ? latest.map(item => item.id === row.id ? row : item) : [...latest,row];
    if (saveRecords(next)) {
      clearRecordForm();
      recordStatus.textContent = prior ? 'Plant updated.' : 'Plant saved on this device.';
    }
  });
  byId('hp-record-cancel').addEventListener('click', clearRecordForm);
  byId('hp-export').addEventListener('click', () => {
    const file = new Blob([JSON.stringify({ plants:readRecords() }, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(file);
    const link = make('a');
    link.href = url;
    link.download = 'perennial-houseplants-' + today() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  addEventListener('storage', event => {
    if (event.key === null || event.key === storageKey) {
      records = readRecords();
      renderRecords();
    }
  });
  records = readRecords();
  renderRecords();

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
