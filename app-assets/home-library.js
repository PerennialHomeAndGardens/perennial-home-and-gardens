(() => {
  'use strict';

  const { groups, terms } = window.PHGHomeTerms;
  const byId = id => document.getElementById(id);
  const section = byId('phgHome');
  const stages = byId('phg-home-stages');
  const field = byId('phg-home-query');
  const results = byId('phg-home-results');
  const more = byId('phg-home-more');
  const batch = 12;
  let stage = '';
  let limit = batch;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  const alphabetized = [...terms].sort((a, b) => a.title.localeCompare(b.title));
  const byTermId = new Map(terms.map(term => [term.id, term]));
  const clean = text => text.toLowerCase().replace(/[\W_]+/g, ' ').trim();
  const searchable = new Map(terms.map(term => [
    term.id, clean([term.title, term.definition, term.use, ...term.aliases].join(' ')),
  ]));
  const buttons = new Map();
  for (const { label, summary } of [{ label:'', summary:'' }, ...groups]) {
    const button = node('button', label || 'All home terms');
    button.type = 'button';
    if (summary) button.append(node('small', summary));
    button.addEventListener('click', () => {
      stage = label;
      limit = batch;
      render();
    });
    stages.append(button);
    buttons.set(label, button);
  }

  function card(term) {
    const article = node('article', '', 'phg-home-term');
    article.id = 'home-term-' + term.id;
    const heading = node('h3', term.title);
    heading.tabIndex = -1;
    const use = node('p', '', 'phg-home-use');
    use.append(node('strong', 'Where it matters'), document.createTextNode(' ' + term.use));
    article.append(node('small', term.group), heading, node('p', term.definition), use);
    return article;
  }

  function render() {
    const words = clean(field.value).split(' ').filter(Boolean);
    const matches = alphabetized.filter(term =>
      (!stage || term.group === stage) &&
      words.every(word => searchable.get(term.id).includes(word))
    );
    for (const [label, button] of buttons) {
      button.setAttribute('aria-pressed', String(stage === label));
    }
    byId('phg-home-count').textContent = matches.length
      ? matches.length + (matches.length === 1 ? ' home term' : ' home terms')
      : 'No terms found. Try a different word or choose All home terms.';
    results.replaceChildren(...matches.slice(0, limit).map(card));
    more.hidden = matches.length <= limit;
  }

  const refresh = () => {
    limit = batch;
    render();
  };
  field.addEventListener('input', refresh);
  byId('phg-home-form').addEventListener('submit', event => {
    event.preventDefault();
    refresh();
  });
  more.addEventListener('click', () => {
    const firstNew = limit;
    limit += batch;
    render();
    results.children[firstNew]?.querySelector('h3').focus();
  });

  function openTerm() {
    if (!location.hash.startsWith('#home-term-')) return;
    const term = byTermId.get(location.hash.slice(11));
    if (!term) return;
    stage = term.group;
    field.value = term.title;
    limit = batch;
    render();
    const target = byId('home-term-' + term.id);
    if (target) requestAnimationFrame(() => {
      target.scrollIntoView({ block:'start' });
      target.querySelector('h3').focus({ preventScroll:true });
    });
  }

  section.querySelector('h2').tabIndex = -1;
  addEventListener('hashchange', openTerm);
  render();
  openTerm();
})();
