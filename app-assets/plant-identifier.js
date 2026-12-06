(() => {
  const endpoint = document.querySelector('meta[name="phg-plant-scan"]')?.content;
  const scan = $('identifierScan');
  const diseasePhotoEnabled = document.querySelector('meta[name="phg-disease-scan"]')?.content === 'enabled';
  const status = $('identifierStatus');
  const photoResults = $('identifierMatches');
  const guide = $('identifierGuide');
  const plant = $('plantName');
  const modes = document.querySelectorAll('.mode');
  const cameraPanel = $('identifierWebcam');
  const video = $('identifierVideo');
  const capture = $('identifierCapture');
  const upload = $('identifierUpload');
  let cameraStream;
  let cameraRequest = 0;

  function closeCamera() {
    cameraRequest++;
    cameraStream?.getTracks().forEach(track => track.stop());
    cameraStream = null;
    video.srcObject = null;
    capture.disabled = true;
    cameraPanel.hidden = true;
  }

  $('identifierCancelCamera').addEventListener('click', () => {
    closeCamera();
    $('identifierTake').focus();
  });
  window.addEventListener('pagehide', closeCamera);

  const guidance = {
    plant: ['Photograph a plant', 'Start with a clear flower, fruit or leaf photo. For a tree, you can also photograph the bark.', 'Identify from photo'],
    disease: ['Show the affected area', 'Start with a close-up of the damage. A whole-plant photo can help show where it’s spreading.', 'Check photo for disease'],
    pest: ['Show the insect or its damage', 'Get close enough to show details. A photo of the leaf underside can help.', '']
  };

  function updateMode() {
    closeCamera();
    const [title, hint, action] = guidance[mode];
    const scanAvailable = Boolean(endpoint) && (mode === 'plant' || (mode === 'disease' && diseasePhotoEnabled));
    $('identifierPhotoTitle').textContent = title;
    $('identifierHint').textContent = hint;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    guide.hidden = mode === 'plant';
    $('identifierManual').hidden = mode !== 'plant';
    $('identifierAttribution').hidden = !scanAvailable;
    $('identifierHealthNote').hidden = mode !== 'disease' || diseasePhotoEnabled;
    $('identifierExternal').hidden = mode !== 'plant' || Boolean(endpoint);
    scan.hidden = !scanAvailable;
    scan.textContent = action;
    status.textContent = '';
    photoResults.replaceChildren();
    photoResults.hidden = true;
    $('results').classList.remove('show');
  }

  modes.forEach(button => button.addEventListener('click', updateMode));
  updateMode();

  async function loadPhoto(file) {
    if (!file) return;
    const slot = mode === 'plant' ? 'whole' : 'close';
    $('identifierExtra').open = true;
    status.textContent = 'Reading photo…';
    scan.disabled = true;
    try {
      await readPhoto(slot, file);
      status.textContent = $('photo-status-' + slot).textContent;
    } finally {
      scan.disabled = false;
    }
  }

  for (const input of [$('identifierCamera'), upload]) {
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = '';
      void loadPhoto(file);
    });
  }

  $('identifierChoose').addEventListener('click', () => {
    closeCamera();
    upload.click();
  });

  $('identifierTake').addEventListener('click', async () => {
    if (matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices?.getUserMedia) {
      $('identifierCamera').click();
      return;
    }
    if (!cameraPanel.hidden) return;
    const request = ++cameraRequest;
    status.textContent = 'Opening camera…';
    cameraPanel.hidden = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video: {width: {ideal: 1280}, height: {ideal: 960}}, audio: false});
      if (request !== cameraRequest) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      cameraStream = stream;
      video.srcObject = stream;
      await video.play();
      if (request !== cameraRequest) return;
      capture.disabled = false;
      status.textContent = '';
      capture.focus();
    } catch {
      if (request !== cameraRequest) return;
      closeCamera();
      status.textContent = 'Camera unavailable. Allow camera access or choose Upload Photo.';
    }
  });

  capture.addEventListener('click', async () => {
    if (!video.videoWidth || !video.videoHeight) return;
    capture.disabled = true;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
    closeCamera();
    if (!blob) {
      status.textContent = 'Could not capture a photo. Try again or choose Upload Photo.';
      return;
    }
    await loadPhoto(new File([blob], 'camera.jpg', {type: 'image/jpeg'}));
    if (!scan.hidden) scan.focus();
  });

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

  let careProfiles;

  function addCareSummary(row, profile) {
    const details = addText(row, 'details', '', 'identifier-references');
    addText(details, 'summary', 'Growing and care');
    const content = addText(details, 'div', '');
    details.addEventListener('toggle', async () => {
      if (!details.open || content.dataset.loaded) return;
      content.dataset.loaded = 'true';
      content.textContent = 'Loading care information…';
      try {
        careProfiles ??= fetch('/tools/garden-library/plant_care_enrichment.json')
          .then(response => {
            if (!response.ok) throw Error('care profiles');
            return response.json();
          }).catch(error => {
            careProfiles = undefined;
            throw error;
          });
        const care = (await careProfiles)[profile.id];
        content.replaceChildren();
        const rows = [['Light', care?.light], ['Soil and drainage', care?.soilDrainage], ['Space', care?.availableSpace], ['Hardiness zones', care?.usdaHardinessZones]]
          .filter(([, values]) => values?.length);
        if (!rows.length) {
          content.textContent = 'Open the PHG plant profile for available growing notes.';
          return;
        }
        const list = addText(content, 'dl', '', 'identifier-care');
        for (const [label, values] of rows) {
          addText(list, 'dt', label);
          addText(list, 'dd', values.join(' · '));
        }
        if (care.sourceUrl?.startsWith('https://plants.ces.ncsu.edu/')) addLink(content, 'NC State Extension care guide', care.sourceUrl);
      } catch {
        delete content.dataset.loaded;
        content.textContent = 'Care information could not load. Reopen this section to try again.';
      }
    });
  }

  function renderPlantMatches(matches) {
    addText(photoResults, 'h3', 'Possible plant matches');
    addText(photoResults, 'p', 'Compare the leaf shape, flowers or fruit before choosing a match.');
    const list = document.createElement('ul');
    for (const {name, scientificName, photos: references = []} of matches) {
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
      if (profile?.id) addCareSummary(row, profile);
      if (references.length) {
        const details = addText(row, 'details', '', 'identifier-references');
        addText(details, 'summary', 'Compare reference photos');
        const gallery = addText(details, 'div', '', 'identifier-gallery');
        for (const reference of references) {
          const figure = addText(gallery, 'figure', '');
          const image = addText(figure, 'img', '');
          image.src = reference.url;
          image.alt = (name || scientificName) + (reference.organ ? ' · ' + reference.organ : '');
          image.loading = 'lazy';
          image.width = 220;
          image.height = 160;
          const credit = addText(figure, 'figcaption', reference.author + ' / Pl@ntNet · ');
          addLink(credit, reference.license, reference.licenseUrl);
          credit.append(' · ');
          addLink(credit, 'Original', reference.original || reference.url);
        }
      }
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
      if (match.nextStep) {
        const step = addText(card, 'p', '');
        addText(step, 'strong', 'What you can do ');
        step.append(match.nextStep);
      }
      addLink(card, 'Compare photos and guidance from Extension', match.source);
    }
    $('results').classList.add('show');
    $('saveReport').textContent = 'Save to My Garden';
    reportLines(lastMatches);
    $('results').scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  $('identify').onclick = () => identify();
})();
