(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const groupedCategories = new Map([
    ['Soups', 'Soups & Stews'],
    ['Stews & Chili', 'Soups & Stews'],
  ]);
  const categoryName = value => groupedCategories.get(value) || value;
  const catalog = window.PHGRecipeCatalog.map(recipe => {
    const category = categoryName(recipe.category);
    return category === recipe.category ? recipe : { ...recipe, category };
  });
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
  let pantryTerms = [];
  const pantryInput = byId('rk-on-hand');
  const quickOnly = byId('rk-quick-only');
  const cookDialog = byId('rk-cook');
  const bookCollection = byId('rk-book-collection');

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

  const timing = recipe => (recipe.timeLabel || recipe.time + ' min') + (recipe.category === 'Drinks' ? (recipe.alcoholic ? ' · Alcoholic · Non-alcoholic option' : ' · Non-alcoholic') : '');
  const assetVersion = recipe => recipe.assetRevision ? '?v=' + encodeURIComponent(recipe.assetRevision) : '';

  function recipeLink(recipe) {
    const anchor = link(recipe.title, '#' + recipe.id);
    anchor.append(element('small', timing(recipe) + ' · ' + recipe.category));
    return anchor;
  }

  function recipePhoto(recipe, alt = '') {
    const photo = element('img');
    photo.src = recipe.photo || '/app-assets/recipe-images/' + recipe.id + '.webp' + assetVersion(recipe);
    photo.alt = alt;
    photo.width = 480;
    photo.height = 320;
    photo.decoding = 'async';
    return photo;
  }

  function photoRecipeLink(recipe) {
    const anchor = link('', '#' + recipe.id);
    const photo = recipePhoto(recipe);
    photo.loading = 'lazy';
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
    if (preview >= recipes.length || controls.querySelector('a[href]')) return;
    controls.replaceChildren();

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

  const featuredRecipes = [
    'goose-creek-tomato-pie',
    'smothered-garden-string-beans',
    'peach-cobbler-thyme',
    'white-garden-lasagna',
    'maple-yams-rainbow-carrots',
    'chive-skillet-cornbread',
    'winter-sausage-kale-soup',
    'jalapeno-mac',
    'rosemary-chicken-and-dumplings',
    'apple-cider-sage-turkey-gravy',
  ];
  const featuredCards = featuredRecipes.map(id => {
    const recipe = index.get(id);
    return id === 'jalapeno-mac'
      ? { ...recipe, photo: '/app-assets/recipe-images/jalapeno-mac-featured.webp?v=creamy-elbows-corn-jalapeno-v2' }
      : recipe;
  });
  renderCollection('rk-featured', featuredCards, featuredCards.length);
  const dessertHighlights = ['peach-cobbler-thyme', 'pink-lemonade-blueberry-tartlets', 'berry-cups', 'apple-crisp'];
  const collectionHighlights = {
    drinks: ['backyard-agua-fresca', 'harvest-mary', 'twilight-lavender', 'rosemary-paloma', 'orange-rosemary-dark-chocolate-cocoa'],
    italian: ['garden-spaghetti-meatballs', 'white-garden-lasagna', 'garden-eggplant-parmesan', 'fresh-basil-marinara', 'turkey-sausage-lasagna'],
    soul: ['goose-creek-tomato-pie','smothered-garden-string-beans', 'garden-spatchcock-chicken', 'jalapeno-mac', 'maple-yams-rainbow-carrots', 'chive-skillet-cornbread'],
  };

  function prioritize(recipes, highlights) {
    const byRecipeId = new Map(recipes.map(recipe => [recipe.id, recipe]));
    return [...highlights.filter(id => byRecipeId.has(id)).map(id => byRecipeId.get(id)),
      ...recipes.filter(recipe => !highlights.includes(recipe.id))];
  }

  for (const id of ['asian', 'drinks', 'winter', 'gravy', 'italian', 'soul', 'seafood']) {
    const picks = collectionHighlights[id] || [];
    const recipes = prioritize(catalog.filter(recipe => recipe.collection === id), picks);
    renderCollection('rk-' + id, recipes, 5);
  }
  const recipeTypes = [...new Set(catalog.map(recipe => recipe.category))].sort();
  for (const value of recipeTypes) category.add(new Option(value, value));
  const initialCategory = categoryName(new URLSearchParams(location.search).get('category'));
  if (recipeTypes.includes(initialCategory)) category.value = initialCategory;
  for (const value of ['', 'Starters', ...recipeTypes.filter(type => type !== 'Starters')]) {
    const button = element('button', value || 'All');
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

  const pantryTokens = value => (normalize(value).replace(/yellow summer squash/g, 'yellow squash').match(/[a-z]+/g) || [])
    .map(word => word.replace(/(?:atoes|oes)$/, end => end === 'atoes' ? 'ato' : 'o').replace(/([^s])s$/, '$1'));
  const pantryIngredients = new Map(catalog.map(recipe => [
    recipe.id, recipe.ingredients.map(([, name]) => ' ' + pantryTokens(name).join(' ') + ' '),
  ]));
  function pantryMatches(recipe) {
    const names = pantryIngredients.get(recipe.id);
    return pantryTerms.filter(term => names.some(name => name.includes(' ' + term + ' ')));
  }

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
    const matches = new Map();
    const matchingRecipes = alphabetized.filter(recipe => {
      if (category.value && recipe.category !== category.value) return false;
      if (pantryTerms.length && quickOnly.checked && recipe.time > 30) return false;
      if (!pantryTerms.length) return words.every(word => searchText.get(recipe.id).includes(word));
      const found = pantryMatches(recipe);
      matches.set(recipe.id, found);
      return found.length > 0;
    });
    if (pantryTerms.length) matchingRecipes.sort((a, b) => matches.get(b.id).length - matches.get(a.id).length);
    const orderedRecipes = category.value === 'Desserts' && !pantryTerms.length
      ? prioritize(matchingRecipes, dessertHighlights)
      : matchingRecipes;
    const found = letter ? orderedRecipes.filter(recipe => firstLetter(recipe) === letter) : orderedRecipes;
    const message = found.length === 1 ? '1 recipe found' : found.length + ' recipes found';
    const status = found.length ? message : 'No recipes match these filters.';
    count.textContent = status;
    indexCount.textContent = status;
    results.replaceChildren(...found.slice(0, limit).map(recipe => {
      const card = photoRecipeLink(recipe);
      if (pantryTerms.length) {
        const names = matches.get(recipe.id);
        const extras = recipe.ingredients.map(([, name]) => name.replace(/^cups? |^tbsp |^tsp |^oz |^lb /, '').split(',')[0])
          .filter(name => !names.some(term => (' ' + pantryTokens(name).join(' ') + ' ').includes(' ' + term + ' ')) &&
            !/^(?:(?:fine |flaky )?salt|black pepper|ice|(?:cold )?water)$/.test(name)).slice(0, 3);
        const copy = card.querySelector('.rk-photo-copy');
        copy.append(element('small', 'Matches ' + names.length + ' of ' + pantryTerms.length + ': ' + names.join(', '), 'rk-match'));
        if (extras.length) copy.append(element('small', 'Also calls for ' + extras.join(', ')));
      }
      return card;
    }));
    for (const button of categories.children) {
      button.setAttribute('aria-pressed', String(button.dataset.category === category.value));
    }
    const availableLetters = new Set(matchingRecipes.map(firstLetter));
    for (const button of letters.children) {
      const initial = button.dataset.letter;
      button.setAttribute('aria-pressed', String(initial === letter));
      button.disabled = Boolean(initial) && !availableLetters.has(initial);
    }
    clearFilters.hidden = !category.value && !letter && !query.value && !pantryTerms.length;
    more.hidden = found.length <= limit;
  }

  function resetResults() {
    letter = '';
    limit = pageSize;
    showResults();
  }
  clearFilters.addEventListener('click', () => {
    query.value = '';
    pantryInput.value = '';
    quickOnly.checked = false;
    pantryTerms = [];
    category.value = '';
    resetResults();
    categories.firstElementChild.focus();
  });
  query.addEventListener('input', () => {
    pantryTerms = [];
    resetResults();
  });
  quickOnly.addEventListener('change', () => { if (pantryTerms.length) resetResults(); });
  byId('rk-pantry-form').addEventListener('submit', event => {
    event.preventDefault();
    const tokens = pantryInput.value.split(',').map(term => pantryTokens(term).join(' ')).filter(Boolean);
    pantryTerms = [...new Set(tokens)].slice(0, 12);
    if (!pantryTerms.length) {
      count.textContent = 'Enter an ingredient to find matches.';
      pantryInput.focus();
      return;
    }
    query.value = '';
    resetResults();
    byId('recipe-index').scrollIntoView();
  });
  category.addEventListener('change', resetResults);
  byId('rk-search').addEventListener('submit', event => {
    event.preventDefault();
    pantryTerms = [];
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
    photo.src = '/app-assets/recipe-ingredients/' + recipe.id + '.webp' + assetVersion(recipe);
    photo.alt = 'Overhead view of the prepared ingredients for ' + recipe.title;
    photo.width = 480;
    photo.height = 320;
    photo.decoding = 'async';
    figure.append(photo, element('figcaption', 'Approximate portions for 4 servings'));
    return figure;
  }

  function scaledSteps(recipe, servings) {
    const steps = [...recipe.steps];
    if (servings === 4) return steps;
    if (recipe.instructionQuantityScaling === 'linear' || recipe.assetRevision === 'asian-nine-20261220') {
      const factor = servings / 4;
      return steps.map(step => step.replace(/(\d+(?:\/\d+)?) (tbsp|tsp|cup)\b/g, (_, quantity, unit) => {
        const parts = quantity.split('/').map(Number);
        const value = parts.length === 2 ? parts[0] / parts[1] : parts[0];
        return amountText(value * factor) + ' ' + unit;
      })) .map((step, i) => i === 0 ? step + ' For this serving size, use a pan large enough to avoid crowding; cook in batches as needed. Cooking times do not multiply with servings.' : step);
    }
    if (recipe.id === 'goose-creek-tomato-pie') {
      steps[1] = 'Heat oven to 400°F. ' + ({2:'Roll to 9 inches for a 6-inch pie plate.',6:'Divide dough 2 to 1. Roll to 12 and 9 inches for 9-inch and 6-inch plates respectively. Divide filling in the same ratio.',8:'Divide dough and filling equally between two pies. Roll each crust to 12 inches for a 9-inch plate.'})[servings] + ' Fit, crimp and chill 15 minutes. Check smaller pies early at each bake.';
    }
    if (recipe.id === 'jalapeno-mac') {
      const dish = {2:'a shallow 1-quart dish',6:'a shallow 3-quart dish',8:'two shallow 2-quart dishes'}[servings];
      steps[0] = steps[0].replace('a shallow 2-quart ovenproof dish for 4 servings', dish + ' for ' + servings + ' servings');
      if (servings === 8) steps[3] = steps[3].replace('into the baking dish', 'evenly between the baking dishes');
    }
    if (recipe.id === 'garden-spatchcock-chicken') {
      if (servings === 2) {
        steps[0] = 'Heat oven to 425°F. Pat one split chicken half dry on a poultry board. Wash hands and clean the work surface after handling raw chicken.';
        steps[2] = steps[2].replace('Roast about 40–55 minutes, until', 'Begin checking earlier than the whole-bird timing. Roast until');
      } else {
        const pieces = servings === 6 ? 'one whole bird and one split half' : 'two whole birds';
        steps[0] += ' For ' + servings + ' servings, prepare ' + pieces + '.';
        steps[2] += ' Use separate pans if crowded and check each piece with the thermometer.';
      }
      steps[3] = steps[3].split(' For smaller batches')[0];
    }
    if (recipe.id === 'elephant-kale-yellow-squash') {
      steps[0] = steps[0].replace('the tablespoon of oil', 'the listed oil for the squash');
    }
    if (recipe.id === 'rosemary-garlic-knots') {
      steps[0] = steps[0].replace('eight pieces', (servings * 2) + ' pieces');
    }
    return steps;
  }

  function plainIngredient(ingredient, servings) {
    const row = ingredientRow(ingredient[0], ingredient[1], ingredient[2], servings);
    row.firstChild.remove();
    return row.textContent;
  }

  const speech = window.speechSynthesis;
  const canReadAloud = speech && typeof window.SpeechSynthesisUtterance === 'function';
  const fractionParts = { '⅛':'1/8', '¼':'1/4', '⅜':'3/8', '½':'1/2', '⅝':'5/8', '¾':'3/4', '⅞':'7/8' };
  const fractionUnits = {
    2:['half', 'halves'], 3:['third', 'thirds'], 4:['quarter', 'quarters'],
    6:['sixth', 'sixths'], 8:['eighth', 'eighths'], 12:['twelfth', 'twelfths'],
  };
  const spokenUnits = { tbsp:'tablespoon', tsp:'teaspoon', oz:'ounce', lb:'pound' };

  function spokenRecipeText(text) {
    return text
      .replace(/(\d)?([⅛¼⅜½⅝¾⅞])/g, (_, digit, fraction) =>
        (digit ? digit + ' ' : '') + fractionParts[fraction])
      .replace(/(?:(\d+)\s+)?(\d+)\/(2|3|4|6|8|12)\b/g, (_, whole, top, bottom) => {
        const [singular, plural] = fractionUnits[bottom];
        const fraction = top === '1' ? (whole ? 'a ' : 'one ') + singular : top + ' ' + plural;
        return whole ? whole + ' and ' + fraction : fraction;
      })
      .replace(/\b(tbsp|tsp|oz|lb)\b/gi, (unit, _, offset, line) => {
        const amount = line.slice(0, offset);
        const single = /(?:^|[^\d.])1\s*$/.test(amount) || /^one (half|third|quarter|sixth|eighth|twelfth)\s+$/.test(amount);
        return spokenUnits[unit.toLowerCase()] + (single ? '' : 's');
      })
      .replace(/(\d)\s*°\s*([FC])\b/g, (_, digit, scale) =>
        digit + ' degrees ' + (scale === 'F' ? 'Fahrenheit' : 'Celsius'))
      .replace(/(\d)\s*[–—-]\s*(?=\d)/g, '$1 to ');
  }

  function recipeAudio(getIngredients, getDirections, openDirections) {
    if (!canReadAloud) return null;
    const details = element('details', '', 'rk-audio');
    const summary = element('summary', 'Read Aloud', 'hp-btn hp-secondary');
    const speaker = element('span', '🔊︎');
    speaker.setAttribute('aria-hidden', 'true');
    summary.prepend(speaker);
    const controls = element('div', '', 'rk-audio-controls');
    const status = element('p');
    status.setAttribute('role', 'status');
    let mode = '';
    let utterance;
    let paused = false;
    const pause = action('Pause', () => {
      if (paused) speech.resume();
      else speech.pause();
      paused = !paused;
      update();
    });
    const replay = action('Replay', () => read(mode));
    const stopButton = action('Stop', () => stop());

    function update() {
      pause.disabled = !utterance;
      pause.textContent = paused ? 'Resume' : 'Pause';
      replay.disabled = !mode;
      stopButton.disabled = !mode;
    }

    function stop() {
      if (utterance) {
        utterance = null;
        speech.cancel();
        if (paused) speech.resume();
      }
      mode = '';
      paused = false;
      status.textContent = '';
      update();
    }

    function read(section) {
      stop();
      mode = section;
      const lines = section === 'ingredients' ? getIngredients() : getDirections();
      const queue = lines.map(spokenRecipeText);
      function speakNext() {
        if (!queue.length) {
          utterance = null;
          status.textContent = 'Reading complete.';
          update();
          return;
        }
        const part = new SpeechSynthesisUtterance(queue.shift());
        utterance = part;
        part.lang = 'en-US';
        part.rate = .95;
        part.onend = () => {
          if (utterance === part) speakNext();
        };
        part.onerror = () => {
          if (utterance !== part) return;
          stop();
          status.textContent = 'Your browser couldn’t play the audio. Try Read Aloud again.';
        };
        speech.speak(part);
        update();
      }
      speakNext();
    }

    controls.append(
      action('Ingredients', () => read('ingredients')),
      action('Directions', openDirections || (() => read('directions'))),
      pause, replay, stopButton, status
    );
    details.append(summary, controls);
    details.addEventListener('toggle', () => { if (!details.open) stop(); });
    update();
    return { details, read, stop, readingDirections: () => mode === 'directions' };
  }

  const stepPhotography = {
    "thai-basil-pork-garden-beans-eggplant": ["Thai Basil Pork with Garden Green Beans & Eggplant - Step 1: Trim and cut the vegetables", "Thai Basil Pork with Garden Green Beans & Eggplant - Step 2: Heat 1 tbsp oil in a wide skillet over medium-high", "Thai Basil Pork with Garden Green Beans & Eggplant - Step 3: Add the remaining oil, eggplant and beans", "Thai Basil Pork with Garden Green Beans & Eggplant - Step 4: Uncover", "Thai Basil Pork with Garden Green Beans & Eggplant - Step 5: Remove from heat"],
    "chinese-beef-harvest-vegetables": ["Chinese Beef & Harvest Vegetable Stir-Fry - Step 1: Toss beef with 1 tsp cornstarch, 1 tbsp soy sauce and 2 tbsp water", "Chinese Beef & Harvest Vegetable Stir-Fry - Step 2: Heat 1 tbsp oil in a wide skillet over medium-high", "Chinese Beef & Harvest Vegetable Stir-Fry - Step 3: Heat remaining oil", "Chinese Beef & Harvest Vegetable Stir-Fry - Step 4: Add garlic, ginger, scallion whites and bok choy leaves", "Chinese Beef & Harvest Vegetable Stir-Fry - Step 5: Return beef and juices"],
    "vietnamese-lemongrass-pork-lettuce-wraps": ["Vietnamese Lemongrass Pork & Herb Lettuce Wraps - Step 1: Mix lemongrass, two-thirds of the garlic, shallot, 1 tbsp fish sauce, 1 tsp sugar and oil", "Vietnamese Lemongrass Pork & Herb Lettuce Wraps - Step 2: Toss carrot and radish with vinegar, 2 tbsp water and 1/2 tsp sugar in a clean bowl", "Vietnamese Lemongrass Pork & Herb Lettuce Wraps - Step 3: For the dip, stir remaining fish sauce, garlic, water and sugar with lime juice and optional chili", "Vietnamese Lemongrass Pork & Herb Lettuce Wraps - Step 4: Heat a grill pan or skillet over medium-high", "Vietnamese Lemongrass Pork & Herb Lettuce Wraps - Step 5: Arrange lettuce, cucumber, herbs and drained pickles on a platter"],
    "ginger-scallion-chicken-garden-greens": ["Cantonese-Style Ginger-Scallion Chicken with Garden Greens - Step 1: Separate leaves from stems", "Cantonese-Style Ginger-Scallion Chicken with Garden Greens - Step 2: Bring a saucepan of water to a boil", "Cantonese-Style Ginger-Scallion Chicken with Garden Greens - Step 3: Heat 1 tbsp oil in a wide skillet over medium-high", "Cantonese-Style Ginger-Scallion Chicken with Garden Greens - Step 4: Reduce heat to medium", "Cantonese-Style Ginger-Scallion Chicken with Garden Greens - Step 5: Return chicken and drained vegetables"],
    "sichuan-green-beans-minced-pork": ["Sichuan-Style Dry-Fried Green Beans with Minced Pork - Step 1: Trim beans and dry thoroughly to reduce splattering", "Sichuan-Style Dry-Fried Green Beans with Minced Pork - Step 2: Heat 1 tbsp oil in a wide skillet over medium-high", "Sichuan-Style Dry-Fried Green Beans with Minced Pork - Step 3: Add remaining oil and pork", "Sichuan-Style Dry-Fried Green Beans with Minced Pork - Step 4: Stir in garlic, ginger, scallion whites and chili bean paste for 30 seconds", "Sichuan-Style Dry-Fried Green Beans with Minced Pork - Step 5: Toss 1-2 minutes until hot and nearly dry"],
    "japanese-ginger-soy-pork-cabbage": ["Japanese Ginger-Soy Pork & Cabbage Skillet (Niku Yasai Itame) - Step 1: Stir together soy sauce, mirin, sake or broth, oyster sauce and sugar in a small cup", "Japanese Ginger-Soy Pork & Cabbage Skillet (Niku Yasai Itame) - Step 2: Heat sesame oil in a wide skillet over medium-high; do not let it smoke", "Japanese Ginger-Soy Pork & Cabbage Skillet (Niku Yasai Itame) - Step 3: In the same skillet, stir-fry carrot and green pepper 1-2 minutes", "Japanese Ginger-Soy Pork & Cabbage Skillet (Niku Yasai Itame) - Step 4: Add sprouts, pork and accumulated juices"],
    "chicken-keema-garden-peas-spinach": ["Indian Spiced Chicken Keema with Garden Peas, Tomatoes & Spinach - Step 1: Heat oil or ghee in a deep skillet over medium-high", "Indian Spiced Chicken Keema with Garden Peas, Tomatoes & Spinach - Step 2: Stir in garlic, ginger and chili for 1 minute", "Indian Spiced Chicken Keema with Garden Peas, Tomatoes & Spinach - Step 3: Stir in coriander, turmeric and chili powder for 30 seconds", "Indian Spiced Chicken Keema with Garden Peas, Tomatoes & Spinach - Step 4: For fresh peas, add during the final 5-8 minutes of the covered simmer and cook until tender", "Indian Spiced Chicken Keema with Garden Peas, Tomatoes & Spinach - Step 5: Taste, scatter with cilantro and serve with naan or basmati rice"],
    "filipino-chicken-garden-guisado": ["Filipino Chicken & Garden Vegetable Guisado - Step 1: Prepare the vegetables", "Filipino Chicken & Garden Vegetable Guisado - Step 2: Heat oil in a large skillet or Dutch oven over medium-high", "Filipino Chicken & Garden Vegetable Guisado - Step 3: Add chicken, fish sauce or soy sauce and pepper", "Filipino Chicken & Garden Vegetable Guisado - Step 4: Add broth and bring to a simmer", "Filipino Chicken & Garden Vegetable Guisado - Step 5: Add green beans and cabbage"],
    "baingan-bharta-garden-dip": ["Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 1: Pierce eggplant several times and brush lightly with oil", "Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 2: Cool about 5 minutes until safe to handle", "Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 3: While the eggplant cooks, heat 2 tbsp oil in a skillet over medium", "Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 4: Stir in garlic, ginger and optional chili for 1 minute", "Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 5: Fold in the mashed eggplant", "Charred Eggplant & Tomato Dip (Baingan Bharta Dip) - Step 6: Remove from heat"],

    "goose-creek-tomato-pie": [
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 1 · Mix flour, benne, pepper, thyme and half the fine salt",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 2 · Heat oven to 400°F",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 3 · Line with parchment and fill with pie weights",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 4 · Meanwhile, cut tomatoes into 1/2-inch slices",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 5 · Cook onion in the remaining butter over medium-low heat, stirring often, until soft and golden, 20 to 25 minutes",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 6 · Mix cheddar, mayonnaise, cream cheese, chives and half the basil",
        "Gullah Geechee Goose Creek Tomato & Benne Crust Pie · 7 · Top with reserved slices"
    ],
    "chinese-garden-shrimp": [
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 1 · Separate gai lan leaves",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 2 · Blanch stems and carrots in boiling water for 45 seconds",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 3 · Whisk broth, oyster sauce, soy, sugar and measured white pepper",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 4 · Pat shrimp dry and season lightly with salt and white pepper",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 5 · Stir-fry onion 2 minutes",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 6 · Pour in broth mixture and bring to a simmer",
        "Chinese Garden Vegetables and Shrimp in Garlic Butter Glaze · 7 · Fold shrimp back in just long enough to coat"
    ],
    "harvest-mary": [
        "Vine-Ripened Harvest Mary · 1 · Whisk tomato and lemon juices with both sauces, horseradish, celery salt and pepper",
        "Vine-Ripened Harvest Mary · 2 · Add vodka or cucumber juice",
        "Vine-Ripened Harvest Mary · 3 · Strain over fresh ice"
    ],
    "greenhouse-gazpacho": [
        "The Greenhouse Gazpacho · 1 · Lightly crush cucumber, peppers and cilantro with lime, agave and salt",
        "The Greenhouse Gazpacho · 2 · Working in small batches, shake with tequila, gin or water and ice for 15 seconds",
        "The Greenhouse Gazpacho · 3 · Pour through a shaker strainer and a fine sieve over fresh ice"
    ],
    "root-zing": [
        "Root & Zing Margarita · 1 · Rub lime along half of each rim and dip in seasoning",
        "Root & Zing Margarita · 2 · Shake carrot, lime, ginger, agave and tequila or orange juice with ice in batches for 12 seconds",
        "Root & Zing Margarita · 3 · Strain over ice, keeping the seasoned rims dry"
    ],
    "velvet-soil": [
        "Velvet Soil Mule · 1 · Press basil gently into lime juice and syrup",
        "Velvet Soil Mule · 2 · Stir in beet juice and vodka or water",
        "Velvet Soil Mule · 3 · Top with chilled ginger beer and stir once"
    ],
    "crisp-stalk": [
        "Crisp Stalk Fizz · 1 · Stir celery juice, lemon and syrup together",
        "Crisp Stalk Fizz · 2 · Shake with gin or cucumber juice and ice in batches until cold",
        "Crisp Stalk Fizz · 3 · Pour in club soda and tuck a celery top into each glass"
    ],
    "porch-swing": [
        "Porch Swing Mint Smash · 1 · Press lemon wedges into syrup to release their juice",
        "Porch Swing Mint Smash · 2 · Stir in bourbon, rum or tea",
        "Porch Swing Mint Smash · 3 · Stir until frosty, mound more crushed ice on top and add mint sprigs"
    ],
    "rosemary-paloma": [
        "Sun-Baked Rosemary Paloma · 1 · For the syrup, simmer 1/4 cup each sugar and water with two rosemary sprigs for 5 minutes",
        "Sun-Baked Rosemary Paloma · 2 · Stir grapefruit, lime, syrup and tequila or extra grapefruit juice together",
        "Sun-Baked Rosemary Paloma · 3 · Top with sparkling water and garnish with rosemary"
    ],
    "dewdrop-cooler": [
        "Dewdrop Cucumber Cooler · 1 · Reserve a cucumber slice per glass",
        "Dewdrop Cucumber Cooler · 2 · Shake in batches with gin, vodka or tea and ice until cold",
        "Dewdrop Cucumber Cooler · 3 · Fine-strain over fresh ice and slide cucumber against the glass"
    ],
    "bramble-thyme": [
        "Bramble & Thyme Bourbon · 1 · Stir equal parts honey and warm water until dissolved",
        "Bramble & Thyme Bourbon · 2 · Crush berries and remaining thyme with syrup and lemon",
        "Bramble & Thyme Bourbon · 3 · Fine-strain over ice"
    ],
    "backyard-agua-fresca": [
        "Backyard Agua Fresca · 1 · Blend fruit and cold water until smooth",
        "Backyard Agua Fresca · 2 · Pulse in herbs, lime and honey",
        "Backyard Agua Fresca · 3 · Taste, add more honey if needed and pour over ice"
    ],
    "twilight-lavender": [
        "Twilight Lavender Lemonade · 1 · Heat one quarter of the water with sugar, stirring until dissolved",
        "Twilight Lavender Lemonade · 2 · Add lavender, cover and steep 15 minutes",
        "Twilight Lavender Lemonade · 3 · Stir in lemon juice and remaining cold water"
    ],
    "heirloom-spritz": [
        "Heirloom Garden Spritz · 1 · Combine tomatoes, vinegar, sugar and oregano in a clean jar",
        "Heirloom Garden Spritz · 2 · Strain and press gently",
        "Heirloom Garden Spritz · 3 · Divide sparkling water among glasses"
    ]
,
    'jalapeno-mac': [
      "Elbow macaroni, sweet corn, chopped jalapeño, grated cheddar and Monterey Jack, milk, butter and flour ready to use.",
      "Sweet corn kernels charred in a skillet with diced green jalapeño.",
      "Smooth golden cheddar and Monterey Jack sauce coating a wooden spoon.",
      "Oven-baked sweet corn macaroni with a cheddar and Jack topping browned in patches.",
      "A firm serving of baked sweet corn macaroni with a golden top and darker toasted cheese patches.",
    ],
    'sunday-chive-potato-salad': [
      'Diced potatoes steam-drying after draining.',
      'Hard-cooked eggs, cooled and chopped for the salad.',
      'Potatoes, eggs, onion, celery, and chives being folded into the creamy dressing.',
      'Chilled potato salad finished with snipped fresh chives.',
    ],
    'garden-spatchcock-chicken': [
      'A raw spatchcocked chicken opened flat on a dedicated poultry board, with kitchen shears beside it.',
      'A seasoned flattened chicken and a separate bowl of prepared root vegetables.',
      'The chicken and root vegetables on a rimmed roasting pan, with a thermometer checking the breast.',
      'Chicken resting on a platter as the pan juices are spooned over the vegetables.',
    ],
    'broccoli-pasta': [
      'Chopped broccoli on a board beside a pot of boiling pasta.',
      'Sliced garlic warming in olive oil next to a mug of reserved pasta water.',
      'Lemon broccoli pasta finished with Parmesan and lemon zest.',
    ],
    'pepper-chickpeas': [
      'Sliced bell peppers and chickpeas ready to roast.',
      'Paprika-seasoned bell peppers and chickpeas on a sheet pan.',
      'Roasted peppers and chickpeas over rice with chopped parsley.',
    ],
    'kale-white-beans': [
      'Destemmed curly kale chopped on a board.',
      'Curly kale wilting in a skillet with garlic.',
      'Tender kale and white beans in broth.',
    ],
    'white-garden-lasagna': [
      'Roasted garden vegetables beside wilted spinach and lasagna noodles.',
      'White sauce coating a spoon above a saucepan.',
      'Noodles, roasted vegetables, ricotta and white sauce layered in a square dish.',
      'Baked vegetable lasagna with a golden top and visible vegetable layers.',
    ],
    'turkey-sausage-lasagna': [
      'Ground turkey browning beside sliced cooked sausage and diced vegetables.',
      'Thick tomato sauce with turkey, sausage rounds and basil.',
      'Tomato sauce, lasagna noodles, ricotta and mozzarella in a square dish.',
      'Baked turkey and sausage lasagna with browned mozzarella.',
    ],
    'garden-spaghetti-meatballs': [
      'Fresh tomato sauce simmering in a saucepan.',
      'Oven-browned meatballs on a sheet pan.',
      'Spaghetti and meatballs coated with tomato-basil sauce.',
    ],
    'garden-eggplant-parmesan': [
      'Eggplant rounds beside separate bowls of flour, egg and breadcrumbs.',
      'Golden breaded eggplant rounds on a baking sheet.',
      'Thick tomato and basil sauce in a saucepan.',
      'Baked eggplant Parmesan with melted mozzarella.',
    ],
    'pepperoni-garden-patch-pizza': [
      'A risen ball of pizza dough in a mixing bowl.',
      'Pizza dough stretched in a round pan beside the prepared vegetables.',
      'Pepperoni and garden vegetable pizza with a golden crust and fresh basil.',
    ],
    'thyme-smothered-pork-chops': [
      'Bone-in pork chops searing in a skillet.',
      'Golden onions simmering with thyme in a skillet gravy.',
      'Finished pork chops covered in golden onion and thyme gravy.',
    ],
    "winter-butternut-soup": [
      "Butternut squash, apple, and onion roasting on a sheet pan.",
      "Roasted squash, apple, and sage simmering in a soup pot.",
      "Smooth orange squash soup topped with sage.",
    ],
    "winter-sausage-kale-soup": [
      "Crumbled sausage and chopped onion browning in a soup pot.",
      "Potatoes and browned sausage cooking in broth.",
      "Creamy sausage and potato soup with wilted kale.",
    ],
    "winter-chicken-rice-soup": [
      "Chopped onion, carrot, and celery softening in a pot.",
      "Rice cooking in broth with chicken and vegetables.",
      "Lemon chicken and rice soup with shredded chicken and dill.",
    ],
    "winter-mushroom-barley-soup": [
      "Sliced mushrooms browning in a soup pot.",
      "Browned mushrooms, carrots, and barley ready for broth.",
      "Finished soup with browned mushrooms and plump barley.",
    ],
    "winter-carrot-ginger-soup": [
      "Chopped onion cooking with ginger and turmeric.",
      "Sliced carrots simmering in broth.",
      "Purée of carrot and ginger with a coconut milk drizzle.",
    ],
    "winter-turkey-chili": [
      "Browning ground turkey with prepared peppers and onions nearby.",
      "Turkey, black beans, tomatoes, and peppers in a slow cooker.",
      "Turkey and black bean chili finished with cilantro.",
    ],
    "winter-beef-stew": [
      "Seared beef cubes and chopped root vegetables.",
      "Broth and thyme over beef and roots in the slow cooker.",
      "Finished beef stew with glossy broth and root vegetables.",
    ],
    "winter-rosemary-chicken-stew": [
      "Chicken, rosemary, carrots, and broth in the slow cooker.",
      "Shredded chicken and white beans in the slow cooker.",
      "Rosemary chicken and white bean stew ready to serve.",
    ],
    "winter-sweet-potato-stew": [
      "Onion, garlic, and spices warming in oil.",
      "Sweet potatoes, chickpeas, and tomatoes simmering in broth.",
      "Sweet potato and chickpea stew with wilted spinach.",
    ],
    "winter-lentil-parsnip-stew": [
      "Chopped carrots, parsnips, and onion softening with thyme.",
      "Lentils and root vegetables simmering in broth.",
      "Finished lentil and parsnip stew with parsley.",
    ],
    "rosemary-chicken-and-dumplings": [
      "Onion, carrot, and celery cooking as broth is added to the stew pot.",
      "Shredded chicken and green peas simmering in the stew.",
      "Thick rosemary dumpling dough in a mixing bowl.",
      "Fluffy drop dumplings on top of the chicken stew.",
    ],
    "rosemary-potatoes": [
      "Halved baby potatoes resting on a clean kitchen towel.",
      "Rosemary-seasoned potato halves arranged on a sheet pan.",
      "Roasted baby potatoes with golden cut sides and rosemary.",
    ],
    "skillet-squash": [
      "Yellow summer squash sliced into rounds on a cutting board.",
      "Squash rounds browning in a skillet with chopped garlic.",
      "Golden summer squash finished with fresh basil and lemon.",
    ],
    "acorn-squash": [
      "Green-skinned acorn squash cut into wedges with the seeds removed.",
      "Acorn squash wedges roasting on a rimmed pan.",
      "Maple-glazed acorn squash topped with crumbled bacon.",
    ],
    "green-beans": [
      "Bright green beans draining after a brief boil.",
      "Green beans and minced garlic in a hot skillet.",
      "Sautéed green beans served with lemon.",
    ],
    "roasted-carrots": [
      "Raw carrots cut into evenly sized sticks.",
      "Carrot sticks roasting in a single layer on a sheet pan.",
      "Roasted carrot sticks with honey glaze and thyme.",
    ],
    "elephant-kale-yellow-squash": [
      "Yellow summer squash browning in a single layer in a skillet.",
      "Chopped kale beginning to wilt with garlic and red pepper flakes.",
      "Wilted kale simmering in a little broth.",
      "Sautéed kale folded together with golden slices of yellow squash.",
    ],
    "maple-yams-rainbow-carrots": [
      "Long rainbow carrots and sweet potato wedges arranged on a sheet pan.",
      "Maple-thyme glaze being brushed onto roasted rainbow carrots and sweet potatoes.",
      "Caramelized rainbow carrots and sweet potato wedges on a platter.",
    ],
    "smoked-turkey-collards": [
      "Destemmed collard leaves sliced into ribbons.",
      "A smoked turkey leg simmering in broth with aromatics.",
      "Tender collard greens simmering with shredded smoked turkey.",
      "Cooked collard greens and smoked turkey served with their broth.",
    ],
    "chive-skillet-cornbread": [
      "Cornmeal and flour being whisked beside a cast-iron skillet.",
      "Cornbread batter flecked with chopped chives.",
      "Golden baked chive cornbread in a cast-iron skillet.",
    ],
    "chicken-pan-gravy": [
      "Chicken drippings being strained into a measuring cup.",
      "Lightly golden roux being whisked with broth in a saucepan.",
      "Rosemary and thyme chicken gravy coating a spoon.",
    ],
    "mushroom-thyme-gravy": [
      "Browned sliced mushrooms and chopped shallots in a skillet.",
      "Broth being whisked into flour and browned mushrooms.",
      "Thick mushroom and thyme gravy coating a spoon.",
    ],
    "black-pepper-chive-white-gravy": [
      "A whisk in pale butter-and-flour roux.",
      "Smooth white gravy clinging to the back of a spoon.",
      "White gravy speckled with black pepper and chopped chives.",
    ],
    "beef-onion-thyme-gravy": [
      "Thinly sliced onions turning golden in butter.",
      "Beef stock going into a skillet of golden onions.",
      "Glossy beef gravy with golden onions coating a spoon.",
    ],
    "apple-cider-sage-turkey-gravy": [
      "Roast turkey drippings straining into a clear measuring cup.",
      "Apple cider going into the turkey drippings mixture.",
      "Amber turkey gravy coating a spoon beside a sprig of sage.",
    ],
    "fresh-basil-marinara": [
      "A box grater and freshly grated tomato pulp.",
      "Fresh grated tomatoes simmering with chopped onions.",
      "Thick garden tomato marinara with a spoon trail and torn basil.",
    ],
    "basil-pesto": [
      "Basil, walnuts, Parmesan, and garlic in a food processor.",
      "Olive oil being drizzled into bright green basil and walnut pesto.",
      "Finished basil and walnut pesto with fresh lemon nearby.",
    ],
    "corn-salsa": [
      "Sweet corn, diced onion, jalapeño, and cilantro in a bowl.",
      "A fresh lime half over the corn and jalapeño salsa.",
      "Finished corn and jalapeño salsa ready to serve.",
    ],
    "cucumber-salad": [
      "Thin rounds of cucumber on a cutting board.",
      "Lemon juice, olive oil, salt, and pepper being whisked into a dressing.",
      "Cucumber rounds tossed with fresh mint and lemon dressing.",
    ],
    "tomato-bruschetta": [
      "Diced fresh tomatoes and basil tossed with olive oil.",
      "Baguette slices toasted on a rimmed sheet pan.",
      "Garlic-rubbed baguette toasts topped with diced tomatoes and basil.",
    ],
    "zucchini-fritters": [
      "Coarsely grated zucchini draining in a clean kitchen towel.",
      "Thick zucchini and scallion fritter batter in a bowl.",
      "Flat zucchini and scallion fritters browning in a skillet.",
    ],
    "radish-toast": [
      "Thin radish slices beside freshly toasted bread.",
      "Butter and thin radish rounds layered on toast.",
      "Radish toast finished with chopped chives and flaky salt.",
    ],
    "pea-spread": [
      "Green peas draining after cooking.",
      "Cooked green peas being mashed with lemon and fresh mint.",
      "Chunky minted pea spread served on toast.",
    ],
    "beet-salad": [
      "Roasted beets resting in opened foil packets.",
      "Peeled beet wedges and sliced oranges on a cutting board.",
      "Roasted beet and orange salad topped with parsley.",
    ],
    "cabbage-slaw": [
      "Apple matchsticks and grated carrot on a cutting board.",
      "Vinegar, mustard, oil, and salt being whisked together.",
      "Shredded cabbage tossed with apple matchsticks and grated carrot.",
    ],
    "ricotta-garden-bruschetta": [
      "Blistered cherry tomatoes on a rimmed tray.",
      "Golden toasts and a cut garlic clove.",
      "Ricotta bruschetta topped with blistered cherry tomatoes and basil.",
    ],
    "spinach-artichoke-dip": [
      "Fresh spinach wilting in a skillet.",
      "Wilted spinach and artichoke pieces folded into the creamy dip mixture.",
      "Baked spinach and artichoke dip with browned edges and baguette toast.",
    ],
    "rosemary-garlic-knots": [
      "Loose, unbaked dough knots spread out on an oiled sheet pan.",
      "Golden garlic knots fresh from the oven.",
      "Baked garlic knots brushed with melted rosemary-garlic butter.",
    ],
    "apple-crisp": [
      "Thin cinnamon-coated apple slices in a baking dish.",
      "An oat and brown sugar crumble scattered over the sliced apples.",
      "Baked apple crisp with a golden oat topping and bubbling fruit.",
    ],
    "berry-cups": [
      "Honey and lemon zest being stirred into yogurt.",
      "Serving glasses layered with lemon yogurt and fresh blueberries.",
      "Blueberry lemon yogurt cups topped with crisp granola.",
    ],
    "strawberry-basil-lemonade": [
      "Clear sugar syrup warming in a small saucepan.",
      "Lightly crushed strawberries and basil in a pitcher of lemonade.",
      "Strawberry basil lemonade served over ice.",
    ],
    "peach-thyme-iced-tea": [
      "Tea bags steeping in freshly boiled water.",
      "Peach slices and thyme simmering in syrup.",
      "Finished peach and thyme iced tea served over ice.",
    ],
    "watermelon-mint-agua-fresca": [
      "Watermelon blended into a pink juice, with lime nearby.",
      "Fresh mint and blended watermelon in a glass pitcher.",
      "Watermelon and mint agua fresca served over ice.",
    ],
    "cucumber-lime-cooler": [
      "Blended cucumber and lime juice straining into a pitcher.",
      "Sparkling cucumber and lime cooler served over ice.",
    ],
    "cranberry-rosemary-fizz": [
      "Rosemary steeping in clear sugar syrup.",
      "Cranberry and orange juices combined in a glass pitcher.",
      "Cranberry and orange fizz with ice and a rosemary sprig.",
    ],
    "peach-cobbler-thyme": [
      "Sliced peaches with fresh thyme in a small baking dish.",
      "Unbaked drop biscuit dough spaced over the peach filling.",
      "Golden biscuits over bubbling peach filling in the baked cobbler.",
    ],
    "strawberry-rhubarb-crumble": [
      "Strawberries and sliced rhubarb in the baking dish.",
      "Oat and butter crumble topping scattered over the fruit.",
      "Golden strawberry rhubarb crumble with ruby fruit filling.",
    ],
    "pink-lemonade-blueberry-tartlets": [
      "Lemon zest and mascarpone beside softly whipped cream.",
      "Small baked tart shells filled with lemon mascarpone cream.",
      "Tartlets topped with fresh rose-pink blueberries.",
    ],
    "pear-ginger-galette": [
      "Sliced pears with lemon and ginger beside a round of pie dough.",
      "Unbaked galette with the dough folded up around the pears.",
      "Finished pear galette with a golden folded pastry edge.",
    ],
    "sweet-potato-kale-maple-dijon-salad": [
      "Roasted sweet potato cubes browned at the edges.",
      "Curly kale being tossed with maple-Dijon dressing.",
      "Sweet potato and kale salad finished with shallots and pepitas.",
    ],
    "grilled-zucchini-white-bean-salad": [
      "Zucchini planks cooking with visible grill marks.",
      "Cannellini beans and chopped parsley tossed with lemon dressing.",
      "Grilled zucchini, white beans, and flat-leaf parsley in a serving bowl.",
    ],
    "orange-rosemary-dark-chocolate-cocoa": [
      "A strip of orange peel and a small rosemary sprig steeping in warm milk.",
      "Dark chocolate cocoa being whisked smooth after the orange peel and rosemary have been strained out.",
      "Dark hot chocolate in a clear mug with an orange twist hooked outside the rim.",
    ],
    "shrimp-grits-bites-tomato-okra": [
      "Cheddar and chive grits spread in a parchment-lined pan to chill.",
      "Crisp grit squares on a sheet pan beside tomato and okra dip.",
      "Shrimp searing in a single layer, with the flesh turning pearly and opaque.",
    ],
    "garden-stuffed-flounder-packets": [
      "Sautéed spinach and leeks mixed with parsley, lemon zest, and panko.",
      "Stacked flounder fillets with filling and thin vegetable ribbons in an open packet.",
      "An open baked flounder packet and a thermometer checking the stuffing.",
    ],
    "maryland-jumbo-lump-crab-cakes-garden-parsley": [
      "Large lumps of blue crab being folded into the binder.",
      "Unbaked lump crab cakes shaped on a parchment-lined pan.",
      "Golden baked Maryland crab cakes with visible lump crab.",
    ],
    "pepper-jack-tuna-cucumber-cups": [
      "Thick cucumber rounds with shallow wells scooped into them.",
      "Flaked tuna mixed with egg, celery, and red onion.",
      "Cucumber cups filled with tuna salad and topped with thin pepper Jack.",
    ],
    "seared-scallops-charred-scallion-corn-relish": [
      "Sweet corn, chopped scallions, and red pepper browning in a skillet.",
      "Sea scallops searing with space between them in a hot skillet.",
      "Golden seared scallops served over scallion and corn relish.",
    ],
    'smothered-garden-string-beans': [
      "A generous pile of long fresh string beans beside rainbow carrot rounds, halved gold potatoes, sliced garlic, chopped vegetables, bacon and smoked beef sausage.",
      "Smoked beef sausage coins browning in an enamel Dutch oven beside crisp bacon.",
      "Diced onion and red bell pepper softening with garlic and tomato paste in a Dutch oven.",
      "String beans and thyme beginning to simmer in light brown gravy in a Dutch oven.",
      "Golden potatoes, rainbow carrot slices, smoked sausage and plenty of string beans simmering in a Dutch oven.",
      "A bowl of smothered string beans, gold potatoes, rainbow carrots and smoked sausage finished with crisp bacon.",
    ],
  };

  function cookingVideo(recipe) {
    if (!Object.hasOwn(stepPhotography, recipe.id)) return null;
    const tutorial = element('details', '', 'rk-cook-video');
    const player = element('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'none';
    player.width = 640;
    player.height = 608;
    player.setAttribute('aria-label', recipe.title + ' visual walkthrough');
    const status = element('p');
    status.setAttribute('role', 'status');
    status.hidden = true;
    player.addEventListener('error', () => {
      status.textContent = 'The video could not load. Follow the written steps below.';
      status.hidden = false;
    });
    tutorial.append(
      element('summary', 'Watch the recipe'),
      element('p', 'A short visual walkthrough with on-screen instructions.'),
      player,
      status
    );
    tutorial.addEventListener('toggle', () => {
      if (!tutorial.open) {
        player.pause();
        return;
      }
      if (!player.hasAttribute('src')) player.src = '/recipes/media/' + recipe.id + '.mp4' + assetVersion(recipe);
    });
    return {tutorial, player};
  }

  function openCook(recipe, servings, readFirstStep = false) {
    const steps = scaledSteps(recipe, servings);
    let step = 0;
    let wakeLock;
    let timer;
    let deadline = 0;
    let keepAwake = true;
    const header = element('div', '', 'rk-cook-header');
    const title = element('h2', recipe.title);
    title.id = 'rk-cook-title';
    const close = action('×', () => cookDialog.close());
    close.setAttribute('aria-label', 'Close');
    close.classList.add('rk-cook-close');
    header.append(title, close);
    const checklist = element('details', '', 'rk-cook-ingredients');
    checklist.append(element('summary', 'View ingredient checklist · ' + servings + ' servings'));
    const items = element('ul', '', 'rk-cook-checklist');
    for (const ingredient of recipe.ingredients) {
      const row = element('li');
      const label = element('label');
      const box = element('input');
      box.type = 'checkbox';
      label.append(box, element('span', plainIngredient(ingredient, servings)));
      row.append(label);
      items.append(row);
    }
    checklist.append(items);
    const video = cookingVideo(recipe);
    const resources = element('div', '', 'rk-cook-resources');
    resources.append(checklist);
    if (video) resources.append(video.tutorial);
    const stage = element('section', '', 'rk-cook-step');
    stage.tabIndex = -1;
    const heading = element('h3');
    const directions = element('p');
    const audio = recipeAudio(
      () => recipe.ingredients.map(ingredient => plainIngredient(ingredient, servings)),
      () => ['Step ' + (step + 1) + '. ' + steps[step]]
    );
    const timerChoices = element('div', '', 'rk-cook-buttons');
    const photos = stepPhotography[recipe.id];
    const stepPhoto = photos ? element('img', '', 'rk-cook-step-image') : null;
    if (stepPhoto) {
      stepPhoto.width = 720;
      stepPhoto.height = 480;
      stepPhoto.decoding = 'async';
    }
    stage.append(heading);
    if (stepPhoto) stage.append(stepPhoto);
    stage.append(directions, timerChoices);
    const timerBox = element('div', '', 'rk-cook-buttons');
    timerBox.hidden = true;
    const timerText = element('output');
    timerText.setAttribute('aria-live', 'off');
    const cancelTimer = action('Clear timer', () => {
      clearInterval(timer);
      deadline = 0;
      timerBox.hidden = true;
    });
    const announcement = element('p');
    announcement.setAttribute('role', 'status');
    timerBox.append(timerText, cancelTimer, announcement);
    function updateTimer() {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      timerText.textContent = remaining ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0') : 'Timer finished';
      if (!remaining) {
        clearInterval(timer);
        deadline = 0;
        announcement.textContent = 'Cooking timer finished.';
      }
    }
    function startTimer(seconds) {
      if (deadline && !confirm('Replace the running timer?')) return;
      clearInterval(timer);
      announcement.textContent = '';
      deadline = Date.now() + seconds * 1000;
      timerBox.hidden = false;
      updateTimer();
      timer = setInterval(updateTimer, 250);
    }
    const nav = element('div', '', 'rk-cook-buttons rk-cook-nav');
    const previous = action('Previous step', () => showStep(step - 1, true));
    const next = action('Next step', () => {
      if (step + 1 === steps.length) cookDialog.close();
      else showStep(step + 1, true);
    });
    previous.classList.add('rk-cook-previous');
    next.classList.add('rk-cook-next');
    previous.classList.remove('hp-secondary');
    next.classList.remove('hp-secondary');
    nav.append(previous, next);
    function showStep(number, focus) {
      step = number;
      heading.textContent = 'Step ' + (step + 1) + ' of ' + steps.length;
      directions.textContent = steps[step];
      if (stepPhoto) {
        stepPhoto.alt = photos[step];
        stepPhoto.src = '/app-assets/recipe-steps/' + recipe.id + '-' + (step + 1) + '.webp' + assetVersion(recipe);
      }
      const durations = new Map();
      for (const match of directions.textContent.matchAll(/(?:(?:\d+)\s*[–-]\s*)?(\d+)\s*(seconds?|minutes?|hours?)\b/gi)) {
        const length = Number(match[1]);
        const unit = match[2].toLowerCase();
        const seconds = length * (unit.startsWith('hour') ? 3600 : unit.startsWith('minute') ? 60 : 1);
        if (seconds) durations.set(seconds, length + ' ' + unit.replace(/s$/, '') + (length === 1 ? '' : 's'));
      }
      timerChoices.replaceChildren(...Array.from(durations, ([seconds, label]) =>
        action('Set timer · ' + label, () => startTimer(seconds))));
      previous.disabled = step === 0;
      next.textContent = step + 1 === steps.length ? 'Finish cooking' : 'Next step';
      if (focus && audio?.readingDirections()) audio.read('directions');
      if (focus) stage.focus();
    }
    const screen = element('label', '', 'rk-cook-screen');
    const screenOption = element('input');
    screenOption.type = 'checkbox';
    screenOption.checked = true;
    const screenStatus = element('small');
    screen.append(screenOption, document.createTextNode('Keep screen awake'));
    async function requestWake() {
      if (!keepAwake || !cookDialog.open || document.hidden || (wakeLock && !wakeLock.released)) return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (!cookDialog.open || !keepAwake) await lock.release();
        else wakeLock = lock;
      } catch {
        screenStatus.textContent = 'Your browser could not keep the screen awake.';
      }
    }
    screen.hidden = !navigator.wakeLock;
    screenOption.addEventListener('change', () => {
      keepAwake = screenOption.checked;
      screenStatus.textContent = '';
      if (keepAwake) requestWake();
      else wakeLock?.release().catch(() => {});
    });
    cookDialog.addEventListener('close', () => {
      keepAwake = false;
      audio?.stop();
      video?.player.pause();
      clearInterval(timer);
      wakeLock?.release().catch(() => {});
      document.removeEventListener('visibilitychange', requestWake);
    }, { once:true });
    cookDialog.replaceChildren(header, resources, stage, nav);
    if (audio) cookDialog.append(audio.details);
    cookDialog.append(timerBox, screen, screenStatus);
    showStep(0, false);
    cookDialog.showModal();
    stage.focus({preventScroll:true});
    cookDialog.scrollTop = 0;
    document.addEventListener('visibilitychange', requestWake);
    if (readFirstStep && audio) {
      audio.details.open = true;
      audio.read('directions');
    }
    requestWake();
  }

  let activeId = '';
  let recipePageAudio;
  let updateRecipeFavorite;
  const servingById = new Map();
  function renderRecipe(recipe) {
    recipePageAudio?.stop();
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
    });
    updateRecipeFavorite = book => {
      const saved = book.saved.includes(recipe.id);
      favorite.textContent = saved ? 'Remove from My Cookbook' : 'Save to My Cookbook';
      favorite.setAttribute('aria-pressed', String(saved));
    };
    updateRecipeFavorite(readBook());
    const pdf = link('Download Recipe PDF · 4 servings', '/recipes/pdfs/' + recipe.id + '.pdf' + assetVersion(recipe), 'hp-btn hp-secondary');
    pdf.download = recipe.id + '.pdf';
    const pdfMessage = element('p');
    pdfMessage.setAttribute('role','status');
    const customPdf = action('Download Recipe PDF', async () => {
      const size = Number(servings.value);
      if (customPdf.getAttribute('aria-busy') === 'true') return;
      customPdf.setAttribute('aria-busy','true');
      pdfMessage.textContent = 'Preparing the ' + size + '-serving PDF…';
      try {
        await window.downloadPHGRecipe({
          recipe, servings:size,
          ingredients:recipe.ingredients.map(ingredient => plainIngredient(ingredient,size)),
          steps:scaledSteps(recipe,size),
        });
        pdfMessage.textContent = size + '-serving PDF downloaded.';
      } catch {
        pdfMessage.textContent = 'The ' + size + '-serving PDF could not download. Please try again.';
      } finally {
        customPdf.removeAttribute('aria-busy');
      }
    });
    function startCooking(readFirstStep = false) {
      recipePageAudio?.stop();
      openCook(recipe, Number(servings.value), readFirstStep);
    }
    recipePageAudio = recipeAudio(
      () => recipe.ingredients.map(ingredient => plainIngredient(ingredient, Number(servings.value))),
      null,
      () => startCooking(true)
    );
    const cook = action('Start Cooking', () => startCooking());
    for (const button of [cook, pdf, customPdf]) button.classList.add('rk-recipe-primary');
    tools.append(label, cook, favorite, pdf, customPdf);
    if (recipePageAudio) tools.append(recipePageAudio.details);
    tools.append(link('My Cookbook', '#my-cookbook', 'hp-source'));

    const instructions = element('div', '', 'rk-instructions');
    const ingredients = element('section');
    const steps = element('section');
    const updated = element('ul');
    const directionList = element('ol');
    updated.setAttribute('aria-label', 'Ingredients for ' + servings.value + ' servings');
    function scale() {
      recipePageAudio?.stop();
      const size = Number(servings.value);
      servingById.set(recipe.id, servings.value);
      pdf.hidden = size !== 4;
      customPdf.hidden = size === 4;
      customPdf.textContent = 'Download Recipe PDF · ' + size + ' servings';
      pdfMessage.textContent = '';
      directionList.replaceChildren(...scaledSteps(recipe,size).map(step => element('li',step)));
      updated.setAttribute('aria-label', 'Ingredients for ' + size + ' servings');
      updated.replaceChildren(...recipe.ingredients.map(([base, singular, plural]) => ingredientRow(base, singular, plural, size)));
    }
    servings.addEventListener('change', scale);
    scale();
    ingredients.classList.add('rk-ingredients');
    ingredients.append(element('h3', 'Ingredients'));
    ingredients.append(ingredientPhoto(recipe));
    ingredients.append(updated);
    steps.append(element('h3', 'Directions'), directionList);
    instructions.append(ingredients, steps);

    if (recipe.id === 'garden-spatchcock-chicken') tools.append(link('Make chicken pan gravy', '#chicken-pan-gravy', 'hp-source'));
    if (recipe.id === 'pepperoni-garden-patch-pizza') tools.append(link('Make fresh marinara', '#fresh-basil-marinara', 'hp-source'));
    const overview = element('div', '', 'rk-recipe-overview');
    const photo = recipePhoto(recipe, recipe.title + ', ready to serve');
    photo.className = 'rk-finished-photo';
    const summary = element('div', '', 'rk-recipe-summary');
    summary.append(element('p', timing(recipe) + ' · ' + recipe.category + ' · ' + recipe.description), tools);
    overview.append(photo, summary);
    reader.replaceChildren(title, overview);
    reader.append(pdfMessage, instructions, element('p', 'Ingredient amounts scale. Cooking time stays approximate. Use a larger pan or cook in batches if needed.'));
    if (recipe.variation) {
      const variation = element('aside', '', 'rk-recipe-variation');
      variation.append(element('h3', 'Make it your own'), element('p', recipe.variation));
      reader.append(variation);
    }
    if (recipe.credit) reader.append(element('small', recipe.credit));
    if (recipe.timeLabel && /slow cooker/i.test([recipe.title, ...recipe.steps].join(' '))) reader.append(element('p', 'Use thawed meat and a slow cooker sized for the batch. Follow the cooker’s fill guidelines.'));

    reader.hidden = false;
    requestAnimationFrame(() => {
      reader.scrollIntoView({ block:'start' });
      title.focus({ preventScroll:true });
    });
  }

  function openFromHash() {
    const id = location.hash.slice(1);
    if (id !== activeId) recipePageAudio?.stop();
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
  document.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || !activeId || link.hash !== location.hash || link.hash !== '#' + activeId) return;
    event.preventDefault();
    reader.scrollIntoView({ block:'start' });
    reader.querySelector('h2')?.focus({ preventScroll:true });
  });
  addEventListener('hashchange', openFromHash);
  addEventListener('pagehide', () => {
    if (cookDialog.open) cookDialog.close();
    recipePageAudio?.stop();
  });
  openFromHash();

  function validEntry(value) {
    return value && typeof value.id === 'string' && /^[\w-]{1,80}$/.test(value.id) &&
      typeof value.title === 'string' && value.title.trim() && value.title.length <= 100 &&
      typeof value.ingredients === 'string' && value.ingredients.trim() && value.ingredients.length <= 2500 &&
      typeof value.steps === 'string' && value.steps.trim() && value.steps.length <= 4500 &&
      typeof value.notes === 'string' && value.notes.length <= 1200;
  }

  function readDetails(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([id, item]) =>
      /^(public|family)-[\w-]{1,80}$/.test(id) && item &&
      typeof item.note === 'string' && item.note.length <= 1200 &&
      typeof item.collection === 'string' && item.collection.length <= 60
    ));
  }

  function bookEntries(book) {
    const saved = book.saved.map(id => ({ recipe:index.get(id), public:true }));
    return [...saved, ...book.recipes.map(recipe => ({ recipe, public:false }))].map(entry => {
      const id = (entry.public ? 'public-' : 'family-') + entry.recipe.id;
      return { ...entry, id, details:book.details[id] || { note:'', collection:'' } };
    });
  }

  function bookMetadata(entry) {
    const panel = element('details', '', 'rk-book-details');
    panel.append(element('summary', entry.details.note || entry.details.collection ? 'Edit note or collection' : 'Add note or collection'));
    if (entry.details.collection) panel.append(element('p', entry.details.collection, 'rk-book-label'));
    if (entry.details.note) panel.append(element('p', entry.details.note, 'rk-book-note'));
    const fields = element('form');
    const title = element('label', 'Collection');
    const group = element('input');
    group.maxLength = 60;
    group.placeholder = 'For example, Sunday Dinner';
    group.value = entry.details.collection;
    title.append(group);
    const message = element('label', 'Private note');
    const note = element('textarea');
    note.rows = 2;
    note.maxLength = 1200;
    note.value = entry.details.note;
    message.append(note);
    const save = element('button', 'Save note and collection', 'hp-btn hp-secondary');
    save.type = 'submit';
    fields.append(title, message, save);
    fields.addEventListener('submit', event => {
      event.preventDefault();
      const book = readBook();
      const collection = group.value.trim();
      const previous = bookEntries(book).find(item =>
        item.details.collection.toLowerCase() === collection.toLowerCase());
      book.details[entry.id] = { collection: previous?.details.collection || collection, note:note.value.trim() };
      if (writeBook(book)) {
        feedback.textContent = 'Cookbook note and collection saved.';
        byId('rk-book-collection').focus();
      }
    });
    panel.append(fields);
    return panel;
  }

  bookCollection.addEventListener('change', drawBook);
  byId('rk-print-book').addEventListener('click', () => {
    const collection = bookCollection.value;
    const entries = bookEntries(readBook()).filter(item => !collection || item.details.collection === collection);
    if (!entries.length) return;
    const print = element('main', '', 'rk-book-print');
    print.append(element('p','Perennial Home & Gardens'), element('h1', collection || 'My Cookbook'));
    for (const {recipe, details, public:isPublic} of entries) {
      const section = element('section');
      const ingredients = isPublic ? recipe.ingredients.map(ingredient => {
        const row = ingredientRow(ingredient[0], ingredient[1], ingredient[2], 4);
        row.firstChild.remove();
        return row.textContent;
      }) : lines(recipe.ingredients);
      section.append(element('h2', recipe.title));
      if (isPublic) section.append(element('p', timing(recipe) + ' · 4 servings'));
      section.append(element('h3', 'Ingredients'), list('ul', ingredients),
        element('h3', 'Directions'), list('ol', isPublic ? recipe.steps : lines(recipe.steps)));
      if (!isPublic && recipe.notes) section.append(element('p', recipe.notes, 'rk-book-note'));
      if (details.note) section.append(element('h3','My note'), element('p', details.note, 'rk-book-note'));
      print.append(section);
    }
    print.append(element('p','perennialhomeandgardens.com'));
    document.querySelector('.rk-book-print')?.remove();
    document.body.append(print);
    window.print();
  });
  addEventListener('afterprint', () => document.querySelector('.rk-book-print')?.remove());

  function readBook() {
    try {
      const book = JSON.parse(localStorage.getItem(key));
      if (book && Array.isArray(book.saved) && Array.isArray(book.recipes)) {
        return {
          saved:book.saved.filter(id => index.has(id)),
          recipes:book.recipes.filter(validEntry),
          details:readDetails(book.details),
        };
      }
    } catch {
      // Browse and adjust public recipes even if storage is blocked.
    }
    return { saved:[], recipes:[], details:{} };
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
    updateRecipeFavorite?.(book);
    const output = byId('rk-saved');
    output.replaceChildren();
    if (!book.saved.length && !book.recipes.length) output.append(element('p', 'Save a recipe you like or add one of your own.'));
    const group = bookCollection.value;
    const collections = [...new Set(bookEntries(book).map(entry => entry.details.collection).filter(Boolean))].sort();
    bookCollection.replaceChildren(new Option('All recipes', ''), ...collections.map(name => new Option(name, name)));
    bookCollection.value = collections.includes(group) ? group : '';
    byId('rk-book-tools').hidden = !book.saved.length && !book.recipes.length;
    const visible = bookEntries(book).filter(entry => !bookCollection.value || entry.details.collection === bookCollection.value);
    const saved = visible.filter(entry => entry.public);
    if (saved.length) {
      output.append(element('h3', 'Saved recipes'));
      for (const entry of saved) {
        const card = element('article', '', 'rk-cookbook-item');
        card.append(recipeLink(entry.recipe), bookMetadata(entry));
        output.append(card);
      }
    }
    const family = visible.filter(entry => !entry.public);
    if (family.length) output.append(element('h3', 'Family recipes'));
    for (const item of family) {
      const entry = item.recipe;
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
        delete current.details['family-' + entry.id];
        if (writeBook(current)) {
          if (editing === entry.id) clearEdit();
          feedback.textContent = 'Family recipe deleted.';
        }
      }));
      recipe.append(bookMetadata(item), tools);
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
      const details = { ...readDetails(backup.details), ...book.details };
      if (writeBook({ saved, recipes:[...recipes.values()], details })) feedback.textContent = 'Cookbook restored. Current recipes and notes were kept.';
    } catch {
      feedback.textContent = 'Could not read this cookbook backup. Choose a file downloaded from My Cookbook.';
    }
  });
  addEventListener('storage', event => {
    if (event.key === null || event.key === key) drawBook();
  });
  drawBook();
})();


