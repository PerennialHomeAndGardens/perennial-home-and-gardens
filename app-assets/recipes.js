(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const catalog = window.PHGRecipeCatalog;
  const index = new Map(catalog.map(recipe => [recipe.id, recipe]));
  const alphabetized = [...catalog].sort((a, b) => a.title.localeCompare(b.title));
  const reader = byId('rk-recipe');
  const query = byId('rk-query');
  const category = byId('rk-category');
  const count = byId('rk-count');
  const letters = byId('rk-letters');
  const categories = byId('rk-categories');
  const indexCount = byId('rk-index-count');
  const clearFilters = byId('rk-reset');
  const results = byId('rk-results');
  const more = byId('rk-more');
  const feedback = byId('rk-feedback');
  const key = 'phg.recipeCookbook.v1';
  const pageSize = 15;
  let letter = '';
  let limit = pageSize;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function action(label, handler) {
    const button = element('button', label, 'hp-btn hp-secondary');
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  }

  function link(label, url, className) {
    const anchor = element('a', label, className);
    anchor.href = url;
    return anchor;
  }

  function list(tag, items) {
    const node = element(tag);
    for (const item of items) node.append(element('li', item));
    return node;
  }

  const timing = recipe => recipe.timeLabel || recipe.time + ' min';

  function recipeLink(recipe) {
    const anchor = link(recipe.title, '#' + recipe.id);
    anchor.append(element('small', timing(recipe) + ' · ' + recipe.category));
    return anchor;
  }

  function photoRecipeLink(recipe) {
    const anchor = link('', '#' + recipe.id);
    const photo = element('img');
    photo.src = '/app-assets/recipe-images/' + recipe.id + '.webp';
    photo.alt = '';
    photo.width = 480;
    photo.height = 320;
    photo.loading = 'lazy';
    photo.decoding = 'async';
    const copy = element('span', '', 'rk-photo-copy');
    copy.append(element('span', recipe.title), element('small', timing(recipe) + ' · ' + recipe.category));
    anchor.append(photo, copy);
    return anchor;
  }
  function renderCollection(id, recipes, preview) {
    const grid = byId(id);
    const section = grid.closest('section');
    const controls = section.querySelector('.rk-collection-more');
    const heading = section.querySelector('h2').textContent;
    grid.append(...recipes.slice(0, preview).map(photoRecipeLink));
    if (preview >= recipes.length) return;

    const toggle = element('button', 'See more', 'rk-text-button');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'See more in ' + heading);
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        while (grid.children.length > preview) grid.lastElementChild.remove();
      } else {
        grid.append(...recipes.slice(preview).map(photoRecipeLink));
        grid.children[preview]?.focus();
      }
      toggle.textContent = expanded ? 'See more' : 'Show less';
      toggle.setAttribute('aria-expanded', String(!expanded));
      toggle.setAttribute('aria-label', (expanded ? 'See more in ' : 'Show less in ') + heading);
    });
    controls.append(toggle);
  }

  renderCollection('rk-featured', catalog.filter(recipe => recipe.featured), 5);
  const collectionHighlights = {
    italian: ['ricotta-garden-bruschetta', 'pepperoni-garden-patch-pizza', 'fresh-basil-marinara', 'garden-eggplant-parmesan', 'turkey-sausage-lasagna'],
    soul: ['garden-spatchcock-chicken', 'maple-yams-rainbow-carrots', 'sunday-chive-potato-salad', 'thyme-smothered-pork-chops', 'jalapeno-mac'],
  };
  for (const id of ['winter', 'gravy', 'italian', 'soul']) {
    const picks = collectionHighlights[id] || [];
    const recipes = [...picks.map(id => index.get(id)),
      ...catalog.filter(recipe => recipe.collection === id && !picks.includes(recipe.id))];
    renderCollection('rk-' + id, recipes, 5);
  }
  const recipeTypes = [...new Set(catalog.map(recipe => recipe.category))].sort();
  for (const value of recipeTypes) category.add(new Option(value, value));
  for (const value of ['', ...recipeTypes]) {
    const button = element('button', value || 'All recipes');
    button.type = 'button';
    button.dataset.category = value;
    button.addEventListener('click', () => {
      category.value = value;
      resetResults();
    });
    categories.append(button);
  }
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const searchText = new Map(catalog.map(recipe => [recipe.id, normalize([
    recipe.title, recipe.tags, ...recipe.ingredients.map(([, item]) => item),
  ].join(' '))]));

  const firstLetter = recipe => normalize(recipe.title)[0].toUpperCase();
  for (const option of ['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']) {
    const button = element('button', option || 'All letters');
    button.type = 'button';
    button.dataset.letter = option;
    button.addEventListener('click', () => {
      letter = option;
      limit = pageSize;
      showResults();
    });
    letters.append(button);
  }

  function showResults() {
    const words = normalize(query.value.trim()).match(/[a-z0-9]+/g) || [];
    const matchingRecipes = alphabetized.filter(recipe =>
      (!category.value || recipe.category === category.value) &&
      words.every(word => searchText.get(recipe.id).includes(word))
    );
    const found = letter ? matchingRecipes.filter(recipe => firstLetter(recipe) === letter) : matchingRecipes;
    const message = found.length === 1 ? '1 recipe found' : found.length + ' recipes found';
    const status = found.length ? message : 'No recipes match these filters.';
    count.textContent = status;
    indexCount.textContent = status;
    results.replaceChildren(...found.slice(0, limit).map(photoRecipeLink));
    for (const button of categories.children) {
      button.setAttribute('aria-pressed', String(button.dataset.category === category.value));
    }
    const availableLetters = new Set(matchingRecipes.map(firstLetter));
    for (const button of letters.children) {
      const initial = button.dataset.letter;
      button.setAttribute('aria-pressed', String(initial === letter));
      button.disabled = Boolean(initial) && !availableLetters.has(initial);
    }
    clearFilters.hidden = !category.value && !letter && !query.value;
    more.hidden = found.length <= limit;
  }

  function resetResults() {
    letter = '';
    limit = pageSize;
    showResults();
  }
  clearFilters.addEventListener('click', () => {
    query.value = '';
    category.value = '';
    resetResults();
    categories.firstElementChild.focus();
  });
  query.addEventListener('input', resetResults);
  category.addEventListener('change', resetResults);
  byId('rk-search').addEventListener('submit', event => {
    event.preventDefault();
    resetResults();
    byId('recipe-index').scrollIntoView();
  });
  more.addEventListener('click', () => {
    const firstNew = limit;
    limit += pageSize;
    showResults();
    results.children[firstNew]?.focus();
  });
  showResults();

  const fractions = new Map([[.125,'⅛'],[.25,'¼'],[.375,'⅜'],[.5,'½'],[.625,'⅝'],[.75,'¾'],[.875,'⅞']]);
  function amountText(amount) {
    const whole = Math.floor(amount);
    const remainder = amount - whole;
    if (!remainder) return String(whole);
    if (fractions.has(remainder)) return (whole ? whole + ' ' : '') + fractions.get(remainder);
    for (const denominator of [3, 6, 12]) {
      const numerator = Math.round(remainder * denominator);
      if (Math.abs(remainder - numerator / denominator) < 1e-8) {
        return (whole ? whole + ' ' : '') + numerator + '/' + denominator;
      }
    }
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
  }

  const ingredientSymbols = [
    [/\beggs?\b/i, '🥚'],
    [/\b(cheddar|parmesan|cheese)\b/i, '🧀'],
    [/\bbutter\b/i, '🧈'],
    [/\bmilk\b/i, '🥛'],
    [/\bgarlic\b/i, '🧄'],
    [/\b(onion|scallion)\b/i, '🧅'],
    [/\b(rosemary|basil|chives|cilantro|parsley|mint|thyme)\b/i, '🌿'],
    [/\blemon\b/i, '🍋'],
    [/\bsalt\b/i, '🧂'],
    [/\b(tomato|tomatoes)\b/i, '🍅'],
    [/\bpotatoes\b/i, '🥔'],
    [/\bcarrots?\b/i, '🥕'],
  ];

  function ingredientRow(base, singular, plural, servings) {
    const row = element('li');
    const symbol = element('span', ingredientSymbols.find(([match]) => match.test(singular))?.[1] || '•', 'rk-ingredient-symbol');
    symbol.setAttribute('aria-hidden', 'true');
    row.append(symbol);
    if (base === null) row.append(document.createTextNode(singular));
    else {
      const amount = base * servings / 4;
      row.append(element('strong', amountText(amount)), document.createTextNode(' ' + (amount > 1 && plural ? plural : singular)));
    }
    return row;
  }

  function ingredientPhoto(recipe) {
    const figure = element('figure', '', 'rk-ingredient-photo');
    const photo = element('img');
    photo.src = '/app-assets/recipe-ingredients/' + recipe.id + '.webp';
    photo.alt = 'Overhead view of the prepared ingredients for ' + recipe.title;
    photo.width = 480;
    photo.height = 320;
    photo.decoding = 'async';
    figure.append(photo, element('figcaption', 'Approximate portions for 4 servings'));
    return figure;
  }

  let activeId = '';
  const servingById = new Map();
  function renderRecipe(recipe) {
    const title = element('h2', recipe.title);
    title.tabIndex = -1;
    const tools = element('div', '', 'rk-serving');
    const label = element('label', 'Servings');
    const servings = element('select');
    label.append(servings);
    for (const number of [2, 4, 6, 8]) servings.add(new Option(String(number), number));
    servings.value = servingById.get(recipe.id) || '4';

    const favorite = action('', () => {
      const book = readBook();
      book.saved = book.saved.includes(recipe.id) ? book.saved.filter(id => id !== recipe.id) : [...book.saved, recipe.id];
      if (writeBook(book)) feedback.textContent = book.saved.includes(recipe.id) ? 'Saved to My Cookbook.' : 'Removed from My Cookbook.';
      refreshFavorite();
    });
    function refreshFavorite() {
      const saved = readBook().saved.includes(recipe.id);
      favorite.textContent = saved ? 'Remove from My Cookbook' : 'Save to My Cookbook';
      favorite.setAttribute('aria-pressed', String(saved));
    }
    refreshFavorite();
    const pdf = link('Download Recipe PDF · 4 servings', '/recipes/pdfs/' + recipe.id + '.pdf', 'hp-btn hp-secondary');
    pdf.download = recipe.id + '.pdf';
    tools.append(label, favorite, pdf, link('My Cookbook', '#my-cookbook', 'hp-source'));

    const instructions = element('div', '', 'rk-instructions');
    const ingredients = element('section');
    const steps = element('section');
    const updated = element('ul');
    updated.setAttribute('aria-label', 'Ingredients for ' + servings.value + ' servings');
    function scale() {
      const size = Number(servings.value);
      servingById.set(recipe.id, servings.value);
      updated.setAttribute('aria-label', 'Ingredients for ' + size + ' servings');
      updated.replaceChildren(...recipe.ingredients.map(([base, singular, plural]) => ingredientRow(base, singular, plural, size)));
    }
    servings.addEventListener('change', scale);
    scale();
    ingredients.classList.add('rk-ingredients');
    ingredients.append(element('h3', 'Ingredients'));
    ingredients.append(ingredientPhoto(recipe));
    ingredients.append(updated);
    steps.append(element('h3', 'Directions'), list('ol', recipe.steps));
    instructions.append(ingredients, steps);

    if (recipe.id === 'garden-spatchcock-chicken') tools.append(link('Make chicken pan gravy', '#chicken-pan-gravy', 'hp-source'));
    if (recipe.id === 'pepperoni-garden-patch-pizza') tools.append(link('Make fresh marinara', '#fresh-basil-marinara', 'hp-source'));
    reader.replaceChildren(title, element('p', timing(recipe) + ' · ' + recipe.category + ' · ' + recipe.description), tools);
    reader.append(instructions, element('p', 'Ingredient amounts scale. Cooking time stays approximate. Use a larger pan or cook in batches if needed.'));
    if (recipe.variation) {
      const variation = element('aside', '', 'rk-recipe-variation');
      variation.append(element('h3', 'Make it your own'), element('p', recipe.variation));
      reader.append(variation);
    }
    if (recipe.timeLabel) reader.append(element('p', 'Use thawed meat and a slow cooker sized for the batch. Follow the cooker’s fill guidelines.'));

    reader.hidden = false;
    requestAnimationFrame(() => {
      reader.scrollIntoView({ block:'start' });
      title.focus({ preventScroll:true });
    });
  }

  function openFromHash() {
    const id = location.hash.slice(1);
    if (id === activeId && id) {
      reader.scrollIntoView({ block:'start' });
      return;
    }
    const recipe = index.get(id);
    if (recipe) {
      activeId = id;
      renderRecipe(recipe);
    }
  }
  addEventListener('hashchange', openFromHash);
  openFromHash();

  function validEntry(value) {
    return value && typeof value.id === 'string' && /^[\w-]{1,80}$/.test(value.id) &&
      typeof value.title === 'string' && value.title.trim() && value.title.length <= 100 &&
      typeof value.ingredients === 'string' && value.ingredients.trim() && value.ingredients.length <= 2500 &&
      typeof value.steps === 'string' && value.steps.trim() && value.steps.length <= 4500 &&
      typeof value.notes === 'string' && value.notes.length <= 1200;
  }

  function readBook() {
    try {
      const book = JSON.parse(localStorage.getItem(key));
      if (book && Array.isArray(book.saved) && Array.isArray(book.recipes)) {
        return { saved:book.saved.filter(id => index.has(id)), recipes:book.recipes.filter(validEntry) };
      }
    } catch {
      // Browse and adjust public recipes even if storage is blocked.
    }
    return { saved:[], recipes:[] };
  }

  function writeBook(book) {
    try {
      localStorage.setItem(key, JSON.stringify(book));
    } catch {
      feedback.textContent = 'This browser could not save your cookbook. Check whether site storage is available.';
      return false;
    }
    drawBook();
    return true;
  }

  const form = byId('rk-personal');
  let editing = null;
  const fields = ['title','ingredients','steps','notes'];
  const lines = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const submit = form.querySelector('button[type="submit"]');
  function clearEdit() {
    editing = null;
    form.reset();
    submit.textContent = 'Save Family Recipe';
    cancel.hidden = true;
  }
  const cancel = action('Cancel edit', clearEdit);
  cancel.hidden = true;
  form.append(cancel);

  function drawBook() {
    const book = readBook();
    const output = byId('rk-saved');
    output.replaceChildren();
    if (!book.saved.length && !book.recipes.length) output.append(element('p', 'Save a recipe you like or add one of your own.'));
    if (book.saved.length) {
      const saved = element('div', '', 'rk-results');
      saved.append(...book.saved.map(id => recipeLink(index.get(id))));
      output.append(element('h3', 'Saved recipes'), saved);
    }
    if (book.recipes.length) output.append(element('h3', 'Family recipes'));
    for (const entry of book.recipes) {
      const recipe = element('details', '', 'rk-personal-card');
      recipe.append(element('summary', entry.title), element('h3', 'Ingredients'), list('ul', lines(entry.ingredients)), element('h3', 'Directions'), list('ol', lines(entry.steps)));
      if (entry.notes) recipe.append(element('p', entry.notes));
      const tools = element('div', '', 'hp-actions');
      tools.append(action('Edit recipe', () => {
        editing = entry.id;
        for (const field of fields) byId('rk-' + field).value = entry[field];
        byId('rk-add').open = true;
        submit.textContent = 'Update Family Recipe';
        cancel.hidden = false;
        byId('rk-title').focus();
      }), action('Delete recipe', () => {
        if (!confirm('Delete this family recipe?')) return;
        const current = readBook();
        current.recipes = current.recipes.filter(item => item.id !== entry.id);
        if (writeBook(current)) {
          if (editing === entry.id) clearEdit();
          feedback.textContent = 'Family recipe deleted.';
        }
      }));
      recipe.append(tools);
      output.append(recipe);
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const entry = { id:editing || crypto.randomUUID() };
    for (const field of fields) entry[field] = byId('rk-' + field).value.trim();
    if (!validEntry(entry)) {
      feedback.textContent = 'Enter a name, ingredients, and directions.';
      return;
    }
    const book = readBook();
    if (editing && !book.recipes.some(item => item.id === editing)) {
      feedback.textContent = 'That recipe was removed. Cancel the edit to add it again.';
      return;
    }
    book.recipes = editing ? book.recipes.map(item => item.id === editing ? entry : item) : [...book.recipes, entry];
    if (writeBook(book)) {
      feedback.textContent = editing ? 'Family recipe updated.' : 'Family recipe saved.';
      clearEdit();
      byId('rk-add').open = false;
    }
  });

  byId('rk-export').addEventListener('click', () => {
    const file = new Blob([JSON.stringify({ version:1, ...readBook() }, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(file);
    const anchor = link('', url);
    anchor.download = 'perennial-cookbook.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const input = byId('rk-file');
  byId('rk-import').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw Error();
      const backup = JSON.parse(await file.text());
      if (!backup || backup.version !== 1 || !Array.isArray(backup.saved) ||
          !Array.isArray(backup.recipes) || !backup.recipes.every(validEntry) ||
          !backup.saved.every(id => typeof id === 'string')) throw Error();
      const book = readBook();
      const recipes = new Map(backup.recipes.map(entry => [entry.id, entry]));
      for (const entry of book.recipes) recipes.set(entry.id, entry);
      const saved = [...new Set([...book.saved, ...backup.saved.filter(id => index.has(id))])];
      if (writeBook({ saved, recipes:[...recipes.values()] })) feedback.textContent = 'Cookbook restored. Current family recipes were kept.';
    } catch {
      feedback.textContent = 'Could not read this cookbook backup. Choose a file downloaded from My Cookbook.';
    }
  });
  addEventListener('storage', event => {
    if (event.key === null || event.key === key) drawBook();
  });
  drawBook();
})();
