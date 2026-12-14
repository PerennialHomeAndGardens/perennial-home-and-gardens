(() => {
  'use strict';

  const key = 'phg.home-maintenance.v1';
  const backupFormat = 'phg-home-maintenance-v1';
  const definitions = {
    "water": {
      "title": "Look for leaks",
      "days": 30,
      "description": "Look for dampness under sinks, dripping faucets, or a toilet that keeps running. Record what you see and where.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "filter": {
      "title": "Check the HVAC filter",
      "days": 30,
      "description": "Record the filter size and last change date. Follow the equipment manual, or ask whoever services the system.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "outside": {
      "title": "Watch where rainwater goes",
      "days": 90,
      "description": "From ground level, note pooling near the house or water from a downspout that drains toward it.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "alarms": {
      "title": "Test smoke alarms",
      "days": 30,
      "description": "Use the test button and follow the manufacturer’s directions. Record missing alarms or units that need attention.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "appliances": {
      "title": "Review appliance service",
      "days": 90,
      "description": "Record the model, last service, and any unusual behavior. Use the manufacturer’s care instructions.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "fixtures": {
      "title": "Check floors, walls, and seals",
      "days": 90,
      "description": "Look for water stains, soft flooring, or gaps around tubs and sinks. Note the location and whether it changes.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "exterior": {
      "title": "Inspect from ground level",
      "days": 90,
      "description": "Look for loose siding, damaged trim, or visibly clogged gutters. Photograph anything that needs a closer look.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    },
    "projects": {
      "title": "Follow up on open repairs",
      "days": 30,
      "description": "Review outstanding repairs, service calls, quotes, and the next person to contact.",
      "rent": "If the owner or building handles this, record whom you contacted and when."
    }
  };
  const $ = (id) => document.getElementById(id);
  const empty = () => ({ tenure: '', areas: ['water'], records: {} });
  const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  const localDate = (date = new Date()) => [
    date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
  ].join('-');
  const dateObject = (value) => new Date(value + 'T12:00:00');
  const displayDate = (value) => formatDate.format(dateObject(value));
  const validDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > localDate()) return false;
    const parsed = dateObject(value);
    return Number.isFinite(parsed.getTime()) && localDate(parsed) === value;
  };
  const dueDate = (value, days) => {
    const date = dateObject(value);
    date.setDate(date.getDate() + days);
    return localDate(date);
  };
  const validArea = (area) => typeof area === 'string' && Object.hasOwn(definitions, area);

  function validate(raw) {
    if (!raw || !['', 'rent', 'own'].includes(raw.tenure) || !Array.isArray(raw.areas) || !raw.areas.every(validArea)) {
      throw new Error('Invalid setup');
    }
    if (!raw.records || typeof raw.records !== 'object' || Array.isArray(raw.records)) throw new Error('Invalid records');
    const records = {};
    for (const [area, record] of Object.entries(raw.records)) {
      if (!validArea(area) || !record || typeof record.note !== 'string' || record.note.length > 160
          || (record.last !== '' && !validDate(record.last))) {
        throw new Error('Invalid task');
      }
      records[area] = { last: record.last, note: record.note };
    }
    return { tenure: raw.tenure, areas: [...new Set(raw.areas)], records };
  }

  let state = empty();
  let pendingBackup;
  function announce(message) { $('notice').textContent = message; }
  try {
    const saved = localStorage.getItem(key);
    if (saved) state = validate(JSON.parse(saved));
  } catch {
    announce('Your saved plan couldn’t be opened. You can restore a backup below.');
  }

  function save(next, message) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      announce('Your changes couldn’t be saved. Check that this browser allows site storage.');
      return false;
    }
    state = next;
    renderTasks();
    announce(message);
    return true;
  }

  function readSetup() {
    for (const input of $('setup').elements) {
      if (input.name === 'tenure') input.checked = input.value === state.tenure;
      if (input.name === 'area') input.checked = state.areas.includes(input.value);
    }
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function addField(form, id, label, type, value) {
    const caption = el('label', label, 'field');
    caption.htmlFor = id;
    const input = el('input');
    Object.assign(input, { id, type, value });
    form.append(caption, input);
    return input;
  }

  function makeTask(area) {
    const task = definitions[area];
    const record = state.records[area] || { last: '', note: '' };
    const nextDue = record.last ? dueDate(record.last, task.days) : '';
    const overdue = !nextDue || nextDue <= localDate();
    const card = el('article', '', 'task');
    const status = nextDue
      ? (overdue ? 'Due now. ' : 'Next check ' + displayDate(nextDue) + '. ') + 'Last done ' + displayDate(record.last) + '.'
      : 'Ready for your first check.';
    card.append(el('h3', task.title), el('p', status, 'task-status'));
    const description = state.tenure === 'rent' ? task.description + ' ' + task.rent : task.description;
    card.append(el('p', description));
    if (record.note) card.append(el('p', 'Note: ' + record.note));
    const done = el('button', 'Mark done today', 'primary');
    done.type = 'button';
    done.addEventListener('click', () => updateRecord(area, localDate(), record.note, 'Recorded today.'));
    card.append(done);

    const details = el('details');
    details.append(el('summary', 'Edit date or note'));
    const form = el('form');
    const date = addField(form, 'date-' + area, 'Date last done', 'date', record.last);
    date.min = '1900-01-01';
    date.max = localDate();
    const note = addField(form, 'note-' + area, 'Who handled it, model, or next step', 'text', record.note);
    note.maxLength = 160;
    const submit = el('button', 'Save date and note', 'details-save');
    submit.type = 'submit';
    form.append(submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      updateRecord(area, date.value, note.value.trim(), 'Record updated.');
    });
    details.append(form);
    card.append(details);
    return { card, overdue };
  }

  function updateRecord(area, last, note, message) {
    if (last && !validDate(last)) return announce('Choose a valid date up to today.');
    const records = { ...state.records, [area]: { last, note } };
    if (save({ ...state, records }, message)) $('checklist-title').focus();
  }

  function renderTasks() {
    $('tasks').replaceChildren();
    $('completed').replaceChildren();
    let due = 0;
    let coming = 0;
    if (state.tenure) {
      for (const area of state.areas) {
        const task = makeTask(area);
        if (task.overdue) {
          $('tasks').append(task.card);
          due++;
        } else {
          $('completed').append(task.card);
          coming++;
        }
      }
    }
    $('summary').textContent = !state.tenure || !state.areas.length
      ? 'Choose reminders to see what’s due.'
      : due === 0 ? 'You’re caught up. See your next dates below.' : due === 1 ? '1 check due.' : due + ' checks due.';
    $('completed-panel').hidden = coming === 0;
    $('completed-count').textContent = '(' + coming + ')';
    $('interval-note').hidden = due + coming === 0;
  }

  $('setup').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const areas = data.getAll('area');
    if (!areas.length) return announce('Choose at least one reminder to see your checklist.');
    if (save({ ...state, tenure: data.get('tenure'), areas }, 'Your checklist is ready.')) $('checklist-title').focus();
  });

  $('export').addEventListener('click', () => {
    const file = new Blob([JSON.stringify({ format: backupFormat, state }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = el('a');
    link.href = url;
    link.download = 'perennial-home-maintenance-' + localDate() + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Backup downloaded.');
  });

  $('backup').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    $('restore').hidden = true;
    $('restore-description').textContent = '';
    pendingBackup = undefined;
    if (!file) return;
    try {
      if (file.size > 32768) throw new Error('Large file');
      const data = JSON.parse(await file.text());
      if (event.target.files[0] !== file) return;
      if (data.format !== backupFormat) throw new Error('Wrong format');
      pendingBackup = validate(data.state);
      $('restore-description').textContent = 'This will replace your current maintenance setup and records. Download a copy of your current plan first if you want to keep it.';
      $('restore').hidden = false;
    } catch {
      if (event.target.files[0] !== file) return;
      $('restore-description').textContent = 'Choose a valid Perennial Home Maintenance backup. Your current plan is still here.';
    }
  });

  $('restore').addEventListener('click', () => {
    if (pendingBackup && save(pendingBackup, 'Your backup is restored.')) {
      pendingBackup = undefined;
      $('backup').value = '';
      $('restore').hidden = true;
      $('restore-description').textContent = '';
      readSetup();
      $('checklist-title').focus();
    }
  });

  let printWasOpen;
  addEventListener('beforeprint', () => {
    printWasOpen = $('completed-panel').open;
    $('completed-panel').open = true;
  });
  addEventListener('afterprint', () => { $('completed-panel').open = Boolean(printWasOpen); });
  $('print').addEventListener('click', () => window.print());
  readSetup();
  renderTasks();
  $('workspace').hidden = false;
})();
