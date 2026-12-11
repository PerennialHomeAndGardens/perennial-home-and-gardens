(() => {
  'use strict';

  const careSource = 'https://plants.ces.ncsu.edu/plants/';
  const plants = window.PHGHouseplants;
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
  const habits = {
    dry: {
      pot:'Use a container with drainage and a fast-draining mix. Empty the saucer after watering.',
      feeding:'Feed sparingly while growth is active, following the label. Pause during slow growth.',
      repot:'Check whether the plant is crowded or the mix is breaking down. Step up only one pot size when needed.',
      pests:'Look at leaf joints and undersides for cottony mealybugs or hard scale bumps.',
    },
    tropical: {
      pot:'Use a well-draining indoor potting mix and a pot with a drainage hole. Empty collected water.',
      feeding:'Follow the fertilizer label during active growth. Pause if the plant is stressed or growing slowly.',
      repot:'Repot when roots crowd the container or the mix loses its structure. Choose a slightly wider pot.',
      pests:'Look under leaves for fine webbing, sticky patches, or small bumps along stems.',
    },
    moist: {
      pot:'Choose a draining container and a mix that retains some moisture without staying saturated.',
      feeding:'Feed during active growth according to the label. Watch for buildup on the soil surface.',
      repot:'Check for crowded roots and mix that dries unevenly. Move up a single pot size if needed.',
      pests:'Look for fine webbing under leaves or small flies around persistently wet mix.',
    },
    violet: {
      pot:'Use a small pot with drainage and a loose African violet mix. Empty the saucer after watering.',
      feeding:'Choose a fertilizer labeled for African violets and follow the directions during active growth.',
      repot:'Refresh compacted mix. A small, shallow pot is often enough for a standard plant.',
      pests:'Check flowers and new growth for thrips or cottony mealybugs.',
    },
    orchid: {
      pot:'Choose an airy orchid bark mix and a well-drained orchid pot. Let the roots drain completely.',
      feeding:'Use orchid fertilizer according to its label while leaves or roots are actively growing.',
      repot:'After flowering, check whether the bark is breaking down or the roots need more room.',
      pests:'Inspect leaf joints, flower spikes, and leaf undersides for mealybugs or scale.',
    },
  };

  const finderKey = 'phg.houseplantFinder.v1';
  const storeFinder = selection => {
    try { sessionStorage.setItem(finderKey, JSON.stringify(selection)); }
    catch { /* The finder still works in browsers that block storage. */ }
  };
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
      ['Pot and drainage', habits[plant.type].pot],
      ['Seasonal care', plant.season],
      ['Feeding', habits[plant.type].feeding],
      ['When to repot', habits[plant.type].repot],
      ['Pests to look for', habits[plant.type].pests],
    ]) {
      const part = make('div');
      part.append(make('dt', label), make('dd', description));
      details.append(part);
    }
    const actions = make('div', '', 'hp-actions');
    actions.append(href('Check a symptom', '#problems'));
    const save = href('Add to My Plants', '#my-plants', 'hp-btn hp-secondary');
    save.addEventListener('click', () => {
      clearRecordForm();
      byId('hp-record-name').value = plant.name;
    });
    actions.append(save);
    const refs = make('details', '', 'hp-guide-sources');
    const profile = href('NC State Extension plant profile', careSource + plant.source + '/');
    profile.target = '_blank';
    profile.rel = 'noopener';
    refs.append(make('summary', 'Care references'), profile);
    const video = make('div', '', 'hp-video');
    video.append(make('p', 'Video guide · Royal Horticultural Society'));
    const [videoId, videoLabel] = plant.type === 'orchid'
      ? ['EDHclvaTUHA', 'Watch orchid care basics']
      : ['EJDuUeZ-f08', 'Watch houseplant care basics'];
    const play = button(videoLabel, () => {
      const frame = make('iframe');
      frame.title = 'Royal Horticultural Society: ' + videoLabel;
      frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?autoplay=1';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      play.replaceWith(frame);
    });
    video.append(play);
    output.append(make('h3', plant.name), make('p', plant.species), details, video, actions, refs);
  }

  for (const plant of [...plants].sort((a,b) => a.name.localeCompare(b.name))) care.append(new Option(plant.name, plant.id));
  care.addEventListener('change', () => showCare(plants.find(plant => plant.id === care.value)));

  const lightLabels = { dim:'Dim daylight', bright:'Bright, indirect light', sun:'Direct sun', none:'Little to no daylight' };
  const nurseryTip = byId('hp-nursery-tip');
  const nurseryDefault = nurseryTip.textContent;
  const openLightFromLink = () => {
    if (location.hash === '#hp-light-check') byId('hp-light-check').open = true;
  };
  openLightFromLink();
  addEventListener('hashchange', openLightFromLink);
  byId('hp-light-form').addEventListener('submit', event => {
    event.preventDefault();
    const direct = byId('hp-direct').value;
    const brightness = byId('hp-daylight').value;
    const light = direct === 'hours' ? 'sun' : brightness;
    byId('hp-light').value = light;
    byId('hp-light-result').textContent = lightLabels[light] + ' selected in the finder above.';
    byId('hp-finder').requestSubmit();
  });

  finderForm.addEventListener('submit', event => {
    event.preventDefault();
    const light = byId('hp-light').value;
    const pets = byId('hp-pets').value === 'yes';
    const rhythm = byId('hp-rhythm').value;
    storeFinder({ light, pets: pets ? 'yes' : 'no', rhythm });
    matches.replaceChildren();
    nurseryTip.textContent = nurseryDefault;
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
    nurseryTip.textContent = 'Ask for ' + new Intl.ListFormat('en', { type:'disjunction' }).format(top.map(plant => plant.name)) +
      '. Tell the nursery your spot gets ' + lightLabels[light].toLowerCase() + ' and confirm the botanical name.';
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

  let lastMatch;
  try { lastMatch = JSON.parse(sessionStorage.getItem(finderKey)); }
  catch { /* The first visit starts with an empty finder. */ }
  if (lastMatch) {
    for (const [id, value] of [['hp-light', lastMatch.light], ['hp-pets', lastMatch.pets], ['hp-rhythm', lastMatch.rhythm]]) {
      const field = byId(id);
      if (Array.from(field.options).some(option => option.value === value)) field.value = value;
    }
    if (byId('hp-light').value) finderForm.requestSubmit();
  }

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
})();
