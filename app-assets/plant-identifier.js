(() => {
  const endpoint = document.querySelector('meta[name="phg-plant-scan"]')?.content;
  const scan = $('identifierScan');
  const status = $('identifierStatus');
  const photoResults = $('identifierMatches');
  const guide = $('identifierGuide');
  const plant = $('plantName');
  const modes = document.querySelectorAll('.mode');
  const guidance = {
    plant: ['Show the whole plant', 'Start with one clear photo. Add a leaf, flower or fruit from the same plant if the matches are close.', 'Identify from photo'],
    disease: ['Show the affected area', 'Start with a close-up of the damage. A whole-plant photo can help show where it’s spreading.', 'Check photo for disease'],
    pest: ['Show the insect or its damage', 'Get close enough to show details. A photo of the leaf underside can help.', '']
  };

  function updateMode() {
    const [title, hint, action] = guidance[mode];
    $('identifierPhotoTitle').textContent = title;
    $('identifierHint').textContent = hint;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    guide.hidden = mode === 'plant';
    $('identifierManual').hidden = mode !== 'plant';
    $('identifierAttribution').hidden = mode === 'pest' || !endpoint;
    $('identifierExternal').hidden = mode !== 'plant' || Boolean(endpoint);
    scan.hidden = mode === 'pest' || !endpoint;
    scan.textContent = action;
    status.textContent = '';
    photoResults.replaceChildren();
    photoResults.hidden = true;
    $('results').classList.remove('show');
  }

  modes.forEach(button => button.addEventListener('click', updateMode));
  updateMode();

  for (const [buttonId, inputId] of [['identifierTake', 'identifierCamera'], ['identifierChoose', 'identifierUpload']]) {
    const input = $(inputId);
    $(buttonId).addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      const slot = mode === 'plant' ? 'whole' : 'close';
      const file = input.files?.[0];
      if (!file) return;
      input.value = '';
      $('identifierExtra').open = true;
      status.textContent = 'Reading photo…';
      scan.disabled = true;
      try {
        await readPhoto(slot, file);
        status.textContent = $('photo-status-' + slot).textContent;
      } finally {
        scan.disabled = false;
      }
    });
  }

  function addText(parent, tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    parent.append(element);
    return element;
  }

  function addLink(parent, value, href) {
    const link = addText(parent, 'a', value);
    link.href = href;
    return link;
  }

  function renderPlantMatches(matches) {
    addText(photoResults, 'h3', 'Possible plant matches');
    addText(photoResults, 'p', 'Compare the leaf shape, flowers or fruit before choosing a match.');
    const list = document.createElement('ul');
    for (const {name, scientificName} of matches) {
      const row = addText(list, 'li', '');
      addText(row, 'strong', name || scientificName);
      if (name && name !== scientificName) addText(row, 'em', ' · ' + scientificName);
      const choose = addText(row, 'button', 'Check this plant’s health');
      choose.type = 'button';
      choose.addEventListener('click', () => {
        plant.value = name && name !== scientificName ? name + ' — ' + scientificName : scientificName;
        document.querySelector('[data-mode="disease"]').click();
        plant.focus();
      });
      row.append(document.createTextNode(' '));
      const profile = libraryProfiles.find(entry => entry.scientificName?.toLowerCase() === scientificName.toLowerCase());
      addLink(row, profile?.id ? 'View PHG plant profile' : 'Open Garden Library',
        '/tools/garden-library/' + (profile?.id ? '#plant-' + encodeURIComponent(profile.id) : ''));
    }
    photoResults.append(list);
    if (matches.length > 1) addText(photoResults, 'p', 'Still unsure? Add a clear leaf, flower or fruit photo and scan again.');
  }

  async function jpegFromPhoto(photo) {
    const img = new Image();
    img.src = photo.data;
    await img.decode();
    const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d', {alpha: false});
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('image')), 'image/jpeg', .84));
  }

  scan.addEventListener('click', async () => {
    const scanMode = mode;
    const images = Object.values(photos);
    photoResults.replaceChildren();
    photoResults.hidden = true;
    if (!images.length) {
      status.textContent = 'Take or upload a photo to start.';
      return;
    }
    const usable = images.filter(({analysis}) => analysis.edge >= photoMinimumEdge && analysis.brightness >= 45 && analysis.brightness <= 220);
    if (!usable.length) {
      status.textContent = 'Try a sharper, well-lit photo. Hold the phone steady and tap the plant to focus.';
      return;
    }
    if (scanMode === 'disease' && !window.PHGPlantHealth.find(plant.value)) {
      status.textContent = 'Choose a supported plant for a disease photo scan, or continue with the symptom check below.';
      plant.focus();
      return;
    }
    status.textContent = 'Checking your photo…';
    scan.disabled = true;
    const savedPlant = plant.value;
    try {
      const body = new FormData();
      for (const image of usable) body.append('images', await jpegFromPhoto(image), image.type + '.jpg');
      if (scanMode === 'disease') body.set('plant', window.PHGPlantHealth.find(savedPlant).name);
      const response = await fetch(endpoint.replace(/\/$/, '') + '/' + scanMode, {
        method: 'POST', body, signal: AbortSignal.timeout(22000)
      });
      if (mode !== scanMode || (mode === 'disease' && plant.value !== savedPlant)) return;
      if (response.status === 429) {
        status.textContent = 'Today’s free photo scans have all been used. Garden Library and the symptom check are still available.';
        if (mode === 'plant') $('identifierExternal').hidden = false;
        return;
      }
      if (!response.ok) throw Error('scan request');
      const {matches} = await response.json();
      if (!matches.length) {
        status.textContent = 'No clear match. Try another angle, or use the Garden Library or symptom check.';
        return;
      }
      status.textContent = '';
      if (scanMode === 'plant') renderPlantMatches(matches);
      else {
        addText(photoResults, 'h3', 'Photo clues for ' + savedPlant);
        addText(photoResults, 'p', matches.map(match => match.name).join(' · '));
        addText(photoResults, 'p', 'Use the symptom check below to compare these clues with what you see on the plant.');
      }
      photoResults.hidden = false;
    } catch {
      if (mode === scanMode) status.textContent = 'Photo scans are temporarily unavailable. You can still look up a plant or check symptoms.';
    } finally {
      scan.disabled = false;
    }
  });

  const legacyIdentify = identify;
  identify = function () {
    if (mode !== 'disease') return legacyIdentify();
    const crop = window.PHGPlantHealth.find(plant.value);
    const cards = $('cards');
    cards.replaceChildren();
    lastMatches = crop ? window.PHGPlantHealth.rank(crop, plant.value, state) : [];
    $('resultTitle').textContent = 'What to check next';
    $('resultMeta').textContent = crop ? 'Guided health check · ' + crop.name : 'Guided health check';
    if (!lastMatches.length) {
      const card = addText(cards, 'article', '', 'card');
      addText(card, 'h4', 'More information would help');
      addText(card, 'p', !plant.value.trim()
        ? 'Enter the plant name first, or use Identify a Plant.'
        : crop ? 'Choose the affected part and the symptoms you actually see. A close-up and a photo of the whole plant can help you compare.'
          : 'Crop-specific checks currently cover tomatoes, apples, pears, cucumbers, squash and roses. Use Extension for help with this plant.');
      addLink(card, 'Ask Maryland Extension', 'https://extension.umd.edu/resource/ask-extension-get-answers-your-gardening-questions/');
    }
    for (const match of lastMatches) {
      const card = addText(cards, 'article', '', 'card plant-health-card');
      addText(card, 'h4', match.name);
      addText(card, 'span', match.category + ' · possible cause', 'confidence');
      addText(card, 'p', match.clue, 'identifier-check-first');
      addText(card, 'p', 'You selected: ' + match.matched.join(', ') + '.');
      addLink(card, 'Compare photos and guidance from Extension', match.source);
    }
    $('results').classList.add('show');
    $('saveReport').textContent = 'Save to My Garden';
    reportLines(lastMatches);
    $('results').scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  $('identify').onclick = () => identify();
})();
