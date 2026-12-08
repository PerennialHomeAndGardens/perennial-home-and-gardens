(() => {
  const sources = {
    map: {key: 'phgGardenMapDraft', href: '/tools/garden-planner/', label: 'Garden Map'},
    studio: {key: 'phg-home-garden-v2-layout', href: '/home-garden/', label: 'Home Garden Studio'}
  };
  const plantGroups = new Set(['fruit', 'trees', 'shrubs', 'herbs', 'flowers', 'vegetables', 'vines', 'garden']);
  // Approximate spring windows relative to the last frost. Adjust against local conditions.
  const crops = {
    Tomato: [['Start indoors', -49, -35], ['Transplant', 7, 24]],
    Pepper: [['Start indoors', -56, -42], ['Transplant', 14, 28]],
    Cucumber: [['Direct sow', 7, 21]],
    Lettuce: [['Direct sow', -28, -14]]
  };
  const cropPatterns = {
    Tomato: /\btomato(?:es)?\b/i, Pepper: /\bpeppers?\b/i,
    Cucumber: /\bcucumbers?\b/i, Lettuce: /\blettuce\b/i
  };
  const harvestDays = {Tomato:[65,90], Pepper:[72,90], Cucumber:[50,65], Lettuce:[40,80]};
  const plantingBasis = {Tomato:'the day you transplanted outdoors', Pepper:'the day you transplanted outdoors',
    Cucumber:'the day you sowed outdoors', Lettuce:'the day you sowed outdoors'};
  const day = 86400000;
  const settingsKey = 'phgMappedCalendarV1';
  const harvestKey = 'phgHarvestRecordsV1';
  const harvestHref = '/tools/harvest-records/';
  const dateLabel = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', timeZone:'UTC'});

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function mappedLocation(plant, locations, source) {
    // The Studio stores positions in pixels and dimensions in feet.
    const size = feet => source === 'studio' ? Math.max(55, feet * 13) : feet;
    const x = plant.x + size(plant.w) / 2;
    const y = plant.y + size(plant.h ?? plant.d) / 2;
    let match;
    let area = Infinity;
    for (const bed of locations) {
      const width = size(bed.w);
      const depth = size(bed.h ?? bed.d);
      const angle = -(bed.rot || 0) * Math.PI / 180;
      const dx = x - (bed.x + width / 2);
      const dy = y - (bed.y + depth / 2);
      const relativeX = (dx * Math.cos(angle) - dy * Math.sin(angle)) / (width / 2);
      const relativeY = (dx * Math.sin(angle) + dy * Math.cos(angle)) / (depth / 2);
      const inside = bed.oval ? relativeX ** 2 + relativeY ** 2 <= 1 : Math.max(Math.abs(relativeX), Math.abs(relativeY)) <= 1;
      if (inside && bed.name && width * depth < area) {
        match = bed.name;
        area = width * depth;
      }
    }
    return match;
  }

  function isPlant(source, object) {
    return source === 'map' ? object?.type === 'plant' : plantGroups.has(String(object?.asset || '').split('/')[0]);
  }

  function ensurePlantIds(source, objects) {
    const ids = new Set();
    let added = false;
    for (const object of objects) {
      if (!isPlant(source, object)) continue;
      if (!/^[0-9a-f-]{36}$/i.test(object.plantingId || '') || ids.has(object.plantingId)) {
        object.plantingId = crypto.randomUUID();
        added = true;
      }
      ids.add(object.plantingId);
    }
    return added;
  }

  function plantEntries(source, supplied) {
    const saved = read(sources[source].key, {});
    const objects = supplied ?? (source === 'studio' ? saved.items : saved.garden?.objects);
    if (!Array.isArray(objects)) return [];
    if (!supplied && ensurePlantIds(source, objects)) write(sources[source].key, saved);
    const locations = objects.filter(object => source === 'studio'
      ? String(object?.asset || '').startsWith('beds/') : ['bed', 'container'].includes(object?.type));
    const entries = [];
    for (const object of objects) {
      if (!isPlant(source, object)) continue;
      const asset = String(object?.asset || '');
      const name = String(object.name || '').trim();
      if (!name) continue;
      const crop = Object.keys(cropPatterns).find(key => cropPatterns[key].test(String(object.artworkId || asset).replace(/[_-]/g, ' ') + ' ' + name));
      entries.push({name, crop, location:mappedLocation(object, locations, source), plantingId:object.plantingId});
    }
    return entries.sort((a,b) => a.name.localeCompare(b.name));
  }

  function groupPlants(entries) {
    const grouped = new Map();
    for (const {name, crop, location} of entries) {
      const key = crop || name.toLowerCase();
      const entry = grouped.get(key) || {name: crop || name, count: 0, crop, locations: new Set()};
      entry.count++;
      if (location) entry.locations.add(location);
      grouped.set(key, entry);
    }
    return [...grouped.values()].sort((a,b) => a.name.localeCompare(b.name));
  }

  function plants(source, supplied) { return groupPlants(plantEntries(source, supplied)); }

  function frostValue(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '';
    const date = new Date(value + 'T00:00:00Z');
    return Number.isNaN(+date) || date.toISOString().slice(0,10) !== value ? '' : value;
  }

  function upcoming(entries, frost, now = new Date()) {
    if (!frostValue(frost)) return [];
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const [, month, date] = frost.split('-').map(Number);
    const year = new Date(today).getUTCFullYear();
    return entries.flatMap(entry => (crops[entry.crop] || []).map(([action, from, through]) => {
      let season = year;
      let anchor = Date.UTC(season, month - 1, date);
      if (anchor + through * day < today) anchor = Date.UTC(++season, month - 1, date);
      const start = anchor + from * day;
      const end = anchor + through * day;
      return {...entry, action, start, end, id: [entry.crop, action, season].join('|'), thisWeek: start <= today + 6 * day};
    })).sort((a,b) => a.start - b.start || a.name.localeCompare(b.name));
  }

  function dateToday() {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0,10);
  }

  function agenda(entries, settings, source) {
    const planted = settings.plantings?.[source] || {};
    const today = Date.parse(dateToday() + 'T00:00:00Z');
    const planned = upcoming(groupPlants(entries.filter(entry => !frostValue(planted[entry.plantingId]))), settings.frost);
    const harvests = entries.flatMap(entry => {
      const date = frostValue(planted[entry.plantingId]);
      const days = harvestDays[entry.crop];
      if (!date || !days) return [];
      const anchor = Date.parse(date + 'T00:00:00Z');
      const [start, end] = days.map(offset => anchor + offset * day);
      if (end < today) return [];
      return [{...entry, action:'Estimated harvest', start, end, id:['harvest', entry.plantingId, date].join('|'),
        thisWeek:start <= today + 6 * day, locations:entry.location ? [entry.location] : []}];
    });
    return [...planned, ...harvests].sort((a,b) => a.start - b.start || a.name.localeCompare(b.name));
  }

  function plantingControl(parent, source, entry, saveMap) {
    parent.replaceChildren();
    if (!entry?.plantingId) return;
    const settings = read(settingsKey, {});
    const current = frostValue(settings.plantings?.[source]?.[entry.plantingId]);
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    const setDate = value => {
      if (value && (!frostValue(value) || value > dateToday())) {
        status.textContent = 'Choose a planting date on or before today.';
        return;
      }
      if (value === current) return;
      if (saveMap?.() === false) {
        status.textContent = 'This browser could not save the map.';
        return;
      }
      const latest = read(settingsKey, {});
      const sourceDates = {...latest.plantings?.[source]};
      if (value) sourceDates[entry.plantingId] = value;
      else delete sourceDates[entry.plantingId];
      if (!write(settingsKey, {...latest, plantings:{...latest.plantings, [source]:sourceDates}})) {
        status.textContent = 'This browser could not save the planting date.';
        return;
      }
      window.dispatchEvent(new Event('phg-planting-date-change'));
    };
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'planting-log-button';
    if (current) {
      const label = document.createElement('label');
      label.textContent = 'Planting date ';
      const input = document.createElement('input');
      input.type = 'date';
      input.value = current;
      input.max = dateToday();
      input.setAttribute('aria-label', 'Planting date for ' + entry.name);
      input.addEventListener('change', () => setDate(input.value || current));
      label.append(input);
      parent.append(label);
      button.textContent = 'Undo planting date';
      button.addEventListener('click', () => setDate(''));
    } else {
      button.textContent = 'I planted this today';
      button.setAttribute('aria-label', 'I planted this today: ' + entry.name);
      button.addEventListener('click', () => setDate(dateToday()));
      const hint = document.createElement('p');
      hint.textContent = plantingBasis[entry.crop] ? 'Log ' + plantingBasis[entry.crop] + '.' : 'Save this plant’s date as a garden record.';
      parent.append(hint);
    }
    parent.append(button, status);
    harvestControl(parent, source, entry, saveMap);
  }

  function harvestControl(parent, source, entry, saveMap) {
    const add = (container, tag, text = '') => {
      const element = document.createElement(tag);
      element.textContent = text;
      container.append(element);
      return element;
    };
    const details = add(parent, 'details');
    details.className = 'phg-harvest-control';
    add(details, 'summary', 'Record a harvest');
    const saved = read(harvestKey, {})?.records;
    const matching = Array.isArray(saved) ? saved.filter(record => record?.plantingId === entry.plantingId && record.gardenSource === source) : [];
    const last = matching.sort((a,b) => String(b.date).localeCompare(String(a.date)))[0];
    if (last && frostValue(last.date)) add(details, 'p', 'Last recorded harvest: ' + dateLabel.format(Date.parse(last.date + 'T00:00:00Z')));
    const form = add(details, 'form');
    const field = (text, type, value = '') => {
      const label = add(form, 'label', text + ' ');
      const input = add(label, 'input');
      input.type = type;
      input.value = value;
      return input;
    };
    const units = (text, options) => {
      const select = add(add(form, 'label', text + ' '), 'select');
      for (const option of options) add(select, 'option', option).value = option;
      return select;
    };
    const date = field('Harvest date', 'date', dateToday());
    date.required = true;
    date.max = dateToday();
    const count = field('Count (optional)', 'number');
    count.min = '0';
    count.step = '1';
    const countUnit = units('Count unit', ['pieces','bunches','heads','ears','pods','stems','flowers','baskets']);
    const weight = field('Weight (optional)', 'number');
    weight.min = '0';
    weight.step = '.01';
    const weightUnit = units('Weight unit', ['lb','oz','kg','g']);
    const button = add(form, 'button', 'Save harvest');
    button.type = 'submit';
    const link = add(details, 'a', 'View Harvest Records');
    link.href = harvestHref;
    const status = add(form, 'p');
    status.setAttribute('role','status');
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity() || !frostValue(date.value) || date.value > dateToday()) return;
      let latest;
      try {
        latest = JSON.parse(localStorage.getItem(harvestKey) || '{"records":[]}');
        if (!Array.isArray(latest?.records)) throw new Error('Invalid harvest records');
      } catch {
        status.textContent = 'Your existing harvest records could not be read.';
        return;
      }
      if (saveMap?.() === false) {
        status.textContent = 'This browser could not save the map.';
        return;
      }
      const planted = frostValue(read(settingsKey, {}).plantings?.[source]?.[entry.plantingId]);
      const age = planted && date.value >= planted ? (Date.parse(date.value) - Date.parse(planted)) / day : null;
      const record = {id:'h-'+crypto.randomUUID(), date:date.value, crop:entry.crop || entry.name, variety:'',
        location:entry.location || '', count:Number(count.value), countUnit:countUnit.value,
        weight:Number(weight.value), weightUnit:weightUnit.value, quality:'', use:'', storage:'',
        days:age, notes:'', created:new Date().toISOString(), plantingId:entry.plantingId, gardenSource:source};
      if (!write(harvestKey, {...latest, records:[record, ...latest.records]})) {
        status.textContent = 'This browser could not save the harvest.';
        return;
      }
      // Keep the success feedback and prevent this form from submitting the same entry twice.
      form.replaceChildren(status);
      status.textContent = 'Harvest saved.';
      link.focus();
      const again = add(details, 'button', 'Record another harvest');
      again.type = 'button';
      again.addEventListener('click', () => {details.remove(); harvestControl(parent, source, entry, saveMap); parent.lastElementChild.open = true;});
    });
  }

  function preview(element, source, objects) {
    const entries = plantEntries(source, objects);
    const next = agenda(entries, read(settingsKey, {}), source)[0];
    element.textContent = next
      ? next.action + ' ' + next.name.toLowerCase() + ' · ' + dateLabel.format(next.start)
      : entries.length ? groupPlants(entries).length + ' plant types on your calendar' : 'Add a plant to connect it to your calendar.';
  }

  window.PHGPlantingCalendar = {sources, plants, plantEntries, ensurePlantIds, agenda, plantingControl, frostValue, dateLabel, settingsKey, harvestKey, read, write, preview};
})();
