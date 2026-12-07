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
  const day = 86400000;
  const settingsKey = 'phgMappedCalendarV1';
  const dateLabel = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', timeZone:'UTC'});

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function mappedLocation(plant, locations) {
    const x = plant.x + plant.w / 2;
    const y = plant.y + (plant.h ?? plant.d) / 2;
    let match;
    let area = Infinity;
    for (const bed of locations) {
      const depth = bed.h ?? bed.d;
      const angle = -(bed.rot || 0) * Math.PI / 180;
      const dx = x - (bed.x + bed.w / 2);
      const dy = y - (bed.y + depth / 2);
      const relativeX = (dx * Math.cos(angle) - dy * Math.sin(angle)) / (bed.w / 2);
      const relativeY = (dx * Math.sin(angle) + dy * Math.cos(angle)) / (depth / 2);
      const inside = bed.oval ? relativeX ** 2 + relativeY ** 2 <= 1 : Math.max(Math.abs(relativeX), Math.abs(relativeY)) <= 1;
      if (inside && bed.name && bed.w * depth < area) {
        match = bed.name;
        area = bed.w * depth;
      }
    }
    return match;
  }

  function plants(source, supplied) {
    const saved = read(sources[source].key, {});
    const objects = supplied ?? (source === 'studio' ? saved.items : saved.garden?.objects);
    if (!Array.isArray(objects)) return [];
    const locations = objects.filter(object => source === 'studio'
      ? String(object?.asset || '').startsWith('beds/') : ['bed', 'container'].includes(object?.type));
    const grouped = new Map();
    for (const object of objects) {
      if (source === 'map' && object?.type !== 'plant') continue;
      const asset = String(object?.asset || '');
      if (source === 'studio' && !plantGroups.has(asset.split('/')[0])) continue;
      const name = String(object.name || '').trim();
      if (!name) continue;
      const crop = Object.keys(cropPatterns).find(key => cropPatterns[key].test((object.artworkId || asset).replace(/[_-]/g, ' ') + ' ' + name));
      const key = crop || name.toLowerCase();
      const entry = grouped.get(key) || {name: crop || name, count: 0, crop, locations: new Set()};
      entry.count++;
      const location = mappedLocation(object, locations);
      if (location) entry.locations.add(location);
      grouped.set(key, entry);
    }
    return [...grouped.values()].sort((a,b) => a.name.localeCompare(b.name));
  }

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

  function preview(element, source, objects) {
    const entries = plants(source, objects);
    const next = upcoming(entries, read(settingsKey, {}).frost)[0];
    element.textContent = next
      ? next.action + ' ' + next.name.toLowerCase() + ' · ' + dateLabel.format(next.start)
      : entries.length ? entries.length + ' plant types on your calendar' : 'Add a plant to connect it to your calendar.';
  }

  window.PHGPlantingCalendar = {sources, plants, upcoming, frostValue, dateLabel, settingsKey, read, write, preview};
})();
