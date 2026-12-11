(() => {
  let records = [];
  let ready = false;
  let unavailable = 0;
  let kind = 'all';
  let limit = 18;
  const input = document.getElementById('phgUnifiedInput');
  const results = document.getElementById('phgUnifiedResults');
  const status = document.getElementById('phgUnifiedStatus');
  const recent = document.getElementById('phgRecentSearches');
  const filters = [...document.querySelectorAll('.phg-unified-type')];
  const recentKey = 'phgGardenLibraryRecentSearches';
  const groups = [
    { id: 'home', title: 'Home', icon: '⌂' },
    { id: 'plant', title: 'Plants', icon: '🌿' },
    { id: 'term', title: 'Definitions', icon: 'Aa' },
    { id: 'book', title: 'Books', icon: '▥' },
    { id: 'resource', title: 'Resources', icon: '↗' },
  ];

  function clean(value) {
    return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function score(record, query, words) {
    const { title, aliases, body } = record.index;
    let total = title === query ? 120 : title.startsWith(query) ? 80 : title.includes(query) ? 55 : 0;
    total += aliases === query ? 85 : aliases.includes(query) ? 45 : 0;
    total += body.includes(query) ? 20 : 0;
    for (const word of words) {
      if (title.includes(word)) total += 10;
      if (aliases.includes(word)) total += 8;
      if (body.includes(word)) total += 3;
    }
    return total;
  }

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function recentSearches() {
    try {
      const data = JSON.parse(localStorage.getItem(recentKey) || '[]');
      return Array.isArray(data) ? data.filter(value => typeof value === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveRecent(query) {
    const updated = [query, ...recentSearches().filter(value => clean(value) !== clean(query))].slice(0, 6);
    try {
      localStorage.setItem(recentKey, JSON.stringify(updated));
    } catch {
      return;
    }
    renderRecent();
  }

  function renderRecent() {
    recent.replaceChildren();
    const saved = recentSearches();
    if (saved.length) recent.append(node('span', 'Recent:'));
    for (const query of saved) {
      const button = node('button', query);
      button.type = 'button';
      button.onclick = () => {
        input.value = query;
        limit = 18;
        search(true);
      };
      recent.append(button);
    }
  }

  function setFilter(selected) {
    kind = selected;
    for (const filter of filters) {
      const active = filter.dataset.kind === kind;
      filter.classList.toggle('active', active);
      filter.setAttribute('aria-pressed', String(active));
    }
  }

  function renderCard(record, group) {
    const row = node('a', '', 'phg-unified-result');
    row.href = record.href;
    const icon = node('span', group.icon, 'phg-unified-icon');
    icon.setAttribute('aria-hidden', 'true');
    const details = node('div');
    details.append(node('small', record.subtitle), node('h3', record.title), node('p', record.summary));
    const arrow = node('span', '→', 'phg-unified-open');
    arrow.setAttribute('aria-hidden', 'true');
    if (group.id === 'resource') {
      row.target = '_blank';
      row.rel = 'noopener';
    }
    row.append(icon, details, arrow);
    return row;
  }

  function renderGroup(group, matches) {
    const section = node('section', '', 'phg-result-group');
    section.dataset.resultKind = group.id;
    const heading = node('h3', group.title, 'phg-result-group-title');
    heading.id = 'library-results-' + group.id;
    heading.tabIndex = -1;
    section.setAttribute('aria-labelledby', heading.id);
    section.append(heading, node('p', matches.length.toLocaleString() + (matches.length === 1 ? ' match' : ' matches'), 'phg-result-group-count'));
    const visible = kind === 'all' ? 4 : limit;
    for (const match of matches.slice(0, visible)) section.append(renderCard(match, group));
    if (matches.length > visible) {
      const more = node('button', kind === 'all' ? 'View more ' + group.title.toLowerCase() : 'Show more ' + group.title.toLowerCase(), 'phg-result-more');
      more.type = 'button';
      more.onclick = () => {
        const wasAll = kind === 'all';
        const previous = limit;
        setFilter(group.id);
        limit = wasAll ? 18 : limit + 18;
        search();
        const next = document.getElementById(heading.id);
        if (wasAll) next?.focus();
        else next?.parentElement.querySelectorAll('.phg-unified-result')[previous]?.focus();
      };
      section.append(more);
    }
    return section;
  }

  function search(commit = false) {
    const original = input.value.trim();
    const query = clean(original);
    results.replaceChildren();
    results.classList.toggle('show', Boolean(query));
    const note = unavailable ? ' Some library sources are temporarily unavailable.' : '';
    if (!query) {
      if (ready) status.textContent = records.length.toLocaleString() + ' searchable library records.' + note;
      return;
    }
    if (commit) saveRecent(original);
    if (!ready) {
      status.textContent = 'Loading the Home and Garden Library index…';
      return;
    }
    const words = query.split(/[^a-z0-9]+/).filter(Boolean);
    const matches = records
      .filter(record => kind === 'all' || record.kind === kind)
      .map(record => ({ record, score: score(record, query, words) }))
      .filter(match => match.score > 0)
      .sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title));
    status.textContent = matches.length.toLocaleString() + (matches.length === 1 ? ' matching result.' : ' matching results.') + note;
    if (!matches.length) {
      results.append(node('p', 'No matches here. Try a different word or choose All.', 'phg-unified-empty'));
      return;
    }
    for (const group of groups) {
      const items = matches.filter(match => match.record.kind === group.id).map(match => match.record);
      if (items.length) results.append(renderGroup(group, items));
    }
  }

  function index(kind, href, title, subtitle, summary, aliases = [], searchable = '') {
    return { kind, href, title, subtitle, summary, index: { title: clean(title), aliases: clean(aliases.join(' ')), body: clean(summary + ' ' + searchable) } };
  }

  function resourceLink(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const url = new URL(value, location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  }

  async function load(url, books = false) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Unavailable index');
      const data = await response.json();
      const entries = books ? data.books : data;
      if (!Array.isArray(entries)) throw new Error('Invalid index');
      return entries;
    } catch {
      unavailable++;
      return [];
    }
  }

  for (const filter of filters) {
    filter.onclick = () => {
      limit = 18;
      setFilter(filter.dataset.kind);
      search();
    };
  }
  setFilter('all');
  input.oninput = () => { limit = 18; search(); };
  const run = () => { limit = 18; search(true); };
  document.getElementById('phgUnifiedGo').onclick = run;
  input.addEventListener('keydown', event => { if (event.key === 'Enter') run(); });

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = document.getElementById('phgUnifiedMic');
  if (Recognition) {
    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    mic.onclick = () => {
      try {
        recognition.start();
        mic.classList.add('listening');
      } catch {}
    };
    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
      mic.classList.remove('listening');
      run();
    };
    recognition.onerror = recognition.onend = () => mic.classList.remove('listening');
  } else {
    mic.onclick = () => alert('Voice search is not supported by this browser. You can still type your search.');
  }

  renderRecent();
  Promise.all([load('plant_profiles.json'), load('glossary.json'), load('/books/catalog.json', true), load('resource_index.json')])
    .then(([plants, terms, books, resources]) => {
      records = [
        ...(window.PHGHomeTerms?.terms || []).map(item => index('home', '#home-term-' + item.id, item.title, item.group, item.definition, item.aliases, item.use)),

        ...plants.map(item => index('plant', '#plant-' + encodeURIComponent(item.id), item.displayName || item.scientificName, item.scientificName, item.family || 'Verified plant profile', [...(item.commonNames || []), ...(item.synonyms || [])])),
        ...terms.map(item => index('term', '#' + item.term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), item.term, item.category, item.definition)),
        ...books.map(item => index('book', '/books/' + encodeURIComponent(item.slug) + '.html', item.title, item.authors.join(' · '), item.bestFor || item.summary, item.authors, item.category + ' ' + item.summary)),
        ...resources.flatMap(item => {
          const href = resourceLink(item.url);
          return href ? [index('resource', href, item.title, item.category, item.description, item.tags || [])] : [];
        }),
      ];
      ready = true;
      search();
    });

  // Existing record viewers resolve plant and definition fragments and their saved state on page load.
  results.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hash.startsWith('#home-term-') || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    location.hash = link.hash;
    location.reload();
  });
})();
