(() => {
  const calendar = window.PHGPlantingCalendar;
  const byId = id => document.getElementById(id);
  const source = byId('calendarMapSource');
  const frost = byId('calendarFrost');
  const plantArt = {
    Tomato: 'bush_tomato_plant_with_colorful_fruit_clusters_3a336a52.webp',
    Pepper: 'realistic_bell_pepper_plant_with_colorful_peppers_f5160b94.webp',
    Cucumber: 'realistic_cucumber_vine_with_blossoms_01a704f3.webp',
    Lettuce: 'dewy_butterhead_lettuce_on_soil_7bd245dd.webp'
  };
  const requestedSource = new URLSearchParams(location.search).get('garden');
  const loadSettings = () => calendar.read(calendar.settingsKey, {});
  const savedSource = loadSettings().source;
  const defaultSource = calendar.plants('map').length || !calendar.plants('studio').length ? 'map' : 'studio';
  source.value = [requestedSource, savedSource, defaultSource].find(key => Object.hasOwn(calendar.sources, key));
  frost.value = calendar.frostValue(loadSettings().frost);

  function add(parent, tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function render({remember = false} = {}) {
    const garden = source.value;
    const data = calendar.sources[garden];
    const entries = calendar.plants(garden);
    const settings = loadSettings();
    const mapped = calendar.plantEntries(garden);
    const tasks = calendar.agenda(mapped, {...settings, frost:frost.value}, garden);
    const saved = settings.completed?.[garden];
    const completed = new Set(Array.isArray(saved) ? saved : []);
    if (remember) {
      const found = calendar.write(calendar.settingsKey, {...settings, source:garden, frost:frost.value});
      byId('calendarSaveStatus').textContent = found ? '' : 'This browser could not save your calendar settings.';
    }
    byId('calendarMapLink').href = data.href;
    byId('calendarMapLink').textContent = 'Open ' + data.label;
    byId('calendarTimingNote').hidden = Boolean(frost.value);
    byId('calendarMappedCount').textContent = entries.length ? entries.length + ' plant types' : '';
    byId('calendarPlantList').hidden = !entries.length;
    byId('calendarPlantEmpty').hidden = Boolean(entries.length);
    const seasonal = byId('calendarSeasonalIdea');
    const month = new Date().getMonth();
    seasonal.hidden = tasks.some(task => task.thisWeek);
    seasonal.textContent = months[month] + ' garden idea: ' + D[month][0][1] + '.';
    const plantList = byId('calendarPlants');
    plantList.replaceChildren();
    for (const entry of mapped) {
      const plant = add(plantList, 'li', entry.name);
      if (entry.location) add(plant, 'small', entry.location);
      if (!entry.crop) add(plant, 'small', 'See care in your map');
      const controls = add(plant, 'div', '', 'calendar-planting-log');
      calendar.plantingControl(controls, garden, entry);
      controls.id = 'planting-' + entry.plantingId;
    }
    for (const [id, visibleTasks, empty] of [
      ['calendarNow', tasks.filter(task => task.thisWeek), 'No mapped planting windows this week.'],
      ['calendarNext', tasks.filter(task => !task.thisWeek).slice(0, 5), 'No upcoming windows to show.']
    ]) {
      const list = byId(id);
      list.replaceChildren();
      for (const task of visibleTasks) {
        const row = add(list, 'li', '', 'mapped-task');
        const art = add(row, 'img', '', 'mapped-art');
        art.src = '/app-assets/garden-elements/vegetables/' + plantArt[task.crop];
        art.alt = '';
        art.width = 52;
        art.height = 52;
        art.loading = 'lazy';
        art.addEventListener('error', () => art.remove(), {once:true});
        const title = add(row, 'div', '', 'mapped-task-copy');
        add(title, 'span', task.action, 'mapped-action');
        add(title, 'strong', task.name);
        const dates = calendar.dateLabel.format(task.start) + '–' + calendar.dateLabel.format(task.end);
        add(title, 'span', [dates, ...task.locations].join(' · '), 'mapped-date');
        if (task.action === 'Estimated harvest') {
          add(title, 'small', 'Timing varies with variety and weather.');
          const link = add(title, 'a', 'Record a harvest');
          const planting = 'planting-' + task.plantingId;
          link.href = '#' + planting;
          link.addEventListener('click', event => {
            const details = byId(planting)?.querySelector('.phg-harvest-control');
            if (!details) return;
            event.preventDefault();
            byId('calendarPlantList').open = true;
            details.open = true;
            details.querySelector('input').focus();
          });
        }
        if (task.thisWeek && task.action !== 'Estimated harvest') {
          const label = add(row, 'label', '', 'mapped-done');
          const input = add(label, 'input', '');
          input.type = 'checkbox';
          input.checked = completed.has(task.id);
          input.setAttribute('aria-label', 'Done: ' + task.action + ' ' + task.name);
          label.append('Done');
          input.addEventListener('change', () => {
            if (input.checked) completed.add(task.id);
            else completed.delete(task.id);
            const current = loadSettings();
            if (!calendar.write(calendar.settingsKey, {...current, completed:{...current.completed, [garden]:[...completed]}})) {
              input.checked = !input.checked;
              byId('calendarSaveStatus').textContent = 'This browser could not save the checkmark.';
            }
          });
        }
      }
      const placeholders = list.nextElementSibling;
      placeholders.hidden = Boolean(visibleTasks.length);
      placeholders.textContent = !entries.length ? 'Add plants in your map to get started.' : !frost.value
        ? 'Add a local frost date to see planting windows.' : empty;
    }
  }

  source.addEventListener('change', () => render({remember:true}));
  frost.addEventListener('change', () => render({remember:true}));
  window.addEventListener('pageshow', () => render());
  window.addEventListener('phg-planting-date-change', () => render());
  window.addEventListener('storage', event => {
    if (event.key !== null && ![calendar.settingsKey, calendar.harvestKey, calendar.sources.map.key, calendar.sources.studio.key].includes(event.key)) return;
    frost.value = calendar.frostValue(loadSettings().frost);
    render();
  });
  render();
})();
