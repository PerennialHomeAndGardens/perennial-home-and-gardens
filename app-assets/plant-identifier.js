(() => {
  const endpoint = document.querySelector('meta[name="phg-plant-scan"]')?.content;
  const scan = $('identifierScan');
  const diseaseTrial = document.querySelector('meta[name="phg-disease-scan"]')?.content;
  const automaticDiseaseTrial = diseaseTrial === 'automatic';
  const clueDiseaseTrial = diseaseTrial === 'enabled';
  const diseasePhotoEnabled = automaticDiseaseTrial || clueDiseaseTrial;
  const status = $('identifierStatus');
  const photoResults = $('identifierMatches');
  const guide = $('identifierGuide');
  const plant = $('plantName');
  const modes = document.querySelectorAll('.mode');
  const observationField = $('identifierObservation');
  const healthSymptoms = state.sym;
  const pestSymptoms = new Set();
  const pestProfiles = DATA.filter(profile => profile.kind === 'pest');
  const distinctivePestSigns = new Set([
    'tiny white insects', 'slime trail', 'tiny jumping beetles', 'winding tunnels',
    'bronze egg clusters', 'flat gray insects', 'sawdust-like frass', 'cottony insects', 'metallic beetles',
    'pincer-tailed insects', 'curled caterpillar', 'striped rounded beetles'
  ]);
  const pestSigns = [...new Set([...distinctivePestSigns, ...pestProfiles.flatMap(profile => profile.sym)])];
  const pestReferences = {
    aphids: 'https://extension.umd.edu/resource/aphids-home-gardens',
    fleabeetle: 'https://extension.umd.edu/resource/flea-beetles-vegetables',
    slugs: 'https://extension.umd.edu/resource/slugs-and-snails-vegetables'
  };
  let evidenceProfiles;

  function updateObservations() {
    const crop = window.PHGPlantHealth?.find(plant.value)?.name;
    const choices = evidenceProfiles?.[crop] ?? [];
    const selection = observationField.value;
    observationField.replaceChildren(new Option('Choose a visible clue', ''));
    for (const choice of choices) observationField.add(new Option(choice.label, choice.id));
    observationField.add(new Option('None of these or unsure', 'unsure'));
    if (choices.some(choice => choice.id === selection)) observationField.value = selection;
    $('identifierEvidence').hidden = mode !== 'disease' || !clueDiseaseTrial || !choices.length;
  }

  if (clueDiseaseTrial) {
    fetch('/app-assets/plant-disease-evidence.json')
      .then(response => response.ok ? response.json() : {})
      .then(profiles => { evidenceProfiles = profiles; updateObservations(); })
      .catch(() => { evidenceProfiles = {}; updateObservations(); });
    plant.addEventListener('input', updateObservations);
  }
  const cameraPanel = $('identifierWebcam');
  const video = $('identifierVideo');
  const capture = $('identifierCapture');
  const upload = $('identifierUpload');
  let cameraStream;
  let cameraRequest = 0;
  const webcamOpen = $('identifierWebcamOpen');
  webcamOpen.hidden = !navigator.mediaDevices?.getUserMedia;
  let scanInProgress = false;
  let scanRevision = 0;

  function clearPhotoResult() {
    photoResults.replaceChildren();
    photoResults.hidden = true;
  }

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
    status.textContent = '';
    webcamOpen.focus();
  });
  window.addEventListener('pagehide', closeCamera);
  $('identifierAngleLink').addEventListener('click', () => {
    $('identifierExtra').open = true;
  });

  const guidance = {
    plant: ['Photograph a plant', 'Start with a clear flower, fruit or leaf photo. For a tree, you can also photograph the bark.', 'Identify from photo'],
    disease: ['Show the affected area', 'Start with a close-up of the damage. A whole-plant photo can help show where it’s spreading.', 'Check photo for disease'],
    pest: ['Check signs of garden pests', 'Choose the signs you see below. You can add a close-up for your notes.', '']
  };

  function activePhoto() {
    return mode === 'plant' ? 'whole' : 'close';
  }

  function refreshPhoto() {
    const photo = photos[activePhoto()];
    $('identifierPreview').hidden = !photo;
    $('identifierPhotoTips').hidden = Boolean(photo);
    if (photo) $('identifierPreviewImage').src = photo.data;
    else $('identifierPreviewImage').removeAttribute('src');
    scan.disabled = scanInProgress || readingPhotos.size > 0;
  }

  function updateMode() {
    scanRevision++;
    closeCamera();
    const [title, hint, action] = guidance[mode];
    const scanAvailable = Boolean(endpoint) && (mode === 'plant' || (mode === 'disease' && diseasePhotoEnabled));
    $('identifierPhotoTitle').textContent = title;
    let photoHint = hint;
    if (mode === 'disease' && clueDiseaseTrial) {
      photoHint = 'Take a close-up of one affected apple or tomato leaf, then choose the clue you can see.';
    } else if (mode === 'disease' && automaticDiseaseTrial) {
      photoHint = 'Enter Apple or Tomato and take a sharp close-up of an affected leaf.';
    }
    $('identifierHint').textContent = photoHint;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    guide.hidden = mode === 'plant';
    $('identifierManual').hidden = mode !== 'plant';
    $('identifierLibrary').hidden = mode !== 'plant';
    $('identifierAttribution').hidden = !scanAvailable;
    $('identifierHealthNote').hidden = mode !== 'disease' || diseasePhotoEnabled;
    $('identifierExternal').hidden = mode !== 'plant' || Boolean(endpoint);
    scan.hidden = !scanAvailable;
    scan.textContent = action;
    $('identifierSymptomLabel').textContent = mode === 'pest' ? 'Visible pest signs' : 'Visible symptoms';
    $('identify').textContent = mode === 'pest' ? 'Check Pest Signs' : 'Check Symptoms';
    state.sym = mode === 'pest' ? pestSymptoms : healthSymptoms;
    makeChips('symptoms', mode === 'pest' ? pestSigns : SYM, state.sym);
    for (const button of $('symptoms').children) {
      const selected = state.sym.has(button.dataset.value);
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    updateObservations();
    status.textContent = '';
    clearPhotoResult();
    $('results').classList.remove('show');
    refreshPhoto();
  }

  modes.forEach(button => button.addEventListener('click', updateMode));
  if (automaticDiseaseTrial) {
    plant.addEventListener('input', () => {
      if (mode !== 'disease') return;
      scanRevision++;
      clearPhotoResult();
      status.textContent = '';
    });
  }
  updateMode();

  document.addEventListener('phg-photo-update', ({detail}) => {
    scanRevision++;
    clearPhotoResult();
    status.textContent = detail.message;
    refreshPhoto();
  });

  $('identifierRemove').addEventListener('click', () => {
    removePhoto(activePhoto());
    upload.focus();
  });

  for (const input of [$('identifierCamera'), upload]) {
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      closeCamera();
      void readPhoto(activePhoto(), file);
    });
  }

  webcamOpen.addEventListener('click', async () => {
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
    const request = cameraRequest;
    const slot = activePhoto();
    capture.disabled = true;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
    if (request !== cameraRequest) return;
    closeCamera();
    if (!blob) {
      status.textContent = 'Could not capture a photo. Try again or choose Upload Photo.';
      return;
    }
    await readPhoto(slot, new File([blob], 'camera.jpg', {type: 'image/jpeg'}));
    if (slot === activePhoto() && !scan.hidden) scan.focus();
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

  function renderTomatoLeafSpots(parent) {
    addText(parent, 'p', 'Several tomato problems look alike. If you see spots, compare them with these reference photos.');
    const comparisons = [
      ['Early blight', 'Larger brown spots can have rings like a target.', 'https://extension.umd.edu/resource/early-blight-tomatoes'],
      ['Septoria leaf spot', 'Small spots often have pale centers with tiny black dots.', 'https://extension.umd.edu/resource/septoria-leaf-spot-tomatoes'],
      ['Bacterial spot', 'Small brown spots may have a yellow halo or a hole in the center.', 'https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/bacterial-spot-of-tomato-and-pepper']
    ];
    const list = addText(parent, 'ul', '');
    for (const [name, sign, url] of comparisons) {
      const item = addText(list, 'li', '');
      addLink(item, name, url);
      item.append(' — ' + sign);
    }
    addText(parent, 'p', 'Water at the base and keep the leaves dry.');
  }

  function renderDiseaseRetake(crop) {
    addText(photoResults, 'h3', 'Try another photo');
    const hint = crop === 'Apple'
      ? 'In bright shade, fill the frame with one leaf. If the spots are clearer underneath, photograph that side.'
      : 'In bright shade, fill the frame with one leaf. Show the spots and some of the green tissue around them.';
    addText(photoResults, 'p', hint);
    const actions = addText(photoResults, 'div', '', 'identifier-actions identifier-retake');
    for (const [label, target] of [['Retake photo', 'identifierCamera'], ['Upload another photo', 'identifierUpload']]) {
      const button = addText(actions, 'button', label, 'btn secondary');
      button.type = 'button';
      button.addEventListener('click', () => $(target).click());
    }
    if (crop === 'Tomato') {
      const details = addText(photoResults, 'details', '');
      addText(details, 'summary', 'Compare common tomato leaf spots');
      renderTomatoLeafSpots(details);
    }
    photoResults.hidden = false;
  }

  let glossaryRequest;
  let lookupRevision = 0;

  function loadGlossary() {
    glossaryRequest ??= fetch('../garden-library/glossary.json').then(response => {
      if (!response.ok) throw Error('glossary');
      return response.json();
    }).catch(error => {
      glossaryRequest = undefined;
      throw error;
    });
    return glossaryRequest;
  }

  const searchable = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
  $('identifierLookup').addEventListener('submit', async event => {
    event.preventDefault();
    const query = searchable($('identifierQuery').value);
    if (!query) return;
    const revision = ++lookupRevision;
    const lookupStatus = $('identifierLookupStatus');
    const results = $('identifierLookupResults');
    results.replaceChildren();
    results.hidden = true;
    lookupStatus.hidden = false;
    lookupStatus.textContent = 'Searching the Garden Library…';
    const [, glossary] = await Promise.allSettled([libraryReady, loadGlossary()]);
    if (revision !== lookupRevision) return;

    const records = libraryProfiles.map(profile => ({
      title: profile.displayName || profile.scientificName,
      detail: profile.scientificName,
      names: [profile.displayName, profile.scientificName, ...(profile.commonNames || []), ...(profile.synonyms || [])],
      anchor: 'plant-' + encodeURIComponent(profile.id)
    }));
    for (const term of glossary.value || []) {
      records.push({title: term.term, detail: term.definition, names: [term.term],
        anchor: term.term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')});
    }
    const words = query.split(/\s+/);
    const matches = records.map(record => {
      const names = record.names.filter(name => typeof name === 'string').map(searchable);
      const score = names.includes(query) ? 3 : names.some(name => name.startsWith(query)) ? 2
        : names.some(name => words.every(word => name.includes(word))) ? 1 : 0;
      return {record, score};
    }).filter(match => match.score).sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title));
    for (const {record} of matches.slice(0, 8)) {
      const item = addText(results, 'li', '');
      addLink(item, record.title, '/tools/garden-library/#' + record.anchor);
      if (record.detail !== record.title) addText(item, 'p', record.detail);
    }
    results.hidden = !matches.length;
    lookupStatus.textContent = matches.length
      ? (matches.length > 8 ? 'Showing the top 8 matches.' : matches.length === 1 ? '1 match found.' : matches.length + ' matches found.')
      : !records.length ? 'The search is temporarily unavailable. Try the full Garden Library below.'
        : 'No matches found. Try a shorter name or a different spelling.';
  });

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
    list.className = 'identifier-plant-matches';
    for (const [index, {name, scientificName, photos: references = []}] of matches.entries()) {
      const row = addText(list, 'li', '');
      addText(row, 'h4', name || scientificName);
      if (name && name !== scientificName) addText(row, 'em', scientificName);
      const choose = addText(row, 'button', 'Check this plant’s health');
      choose.type = 'button';
      choose.addEventListener('click', () => {
        plant.value = name && name !== scientificName ? name + ' — ' + scientificName : scientificName;
        document.querySelector('[data-mode="disease"]').click();
        plant.focus();
      });
      row.append(document.createTextNode(' '));
      const profile = libraryProfiles.find(entry => entry.scientificName?.toLowerCase() === scientificName?.toLowerCase());
      addLink(row, profile?.id ? 'View PHG plant profile' : 'Open Garden Library',
        '/tools/garden-library/' + (profile?.id ? '#plant-' + encodeURIComponent(profile.id) : ''));
      if (profile?.id) addCareSummary(row, profile);
      if (references.length) {
        const details = addText(row, 'details', '', 'identifier-references');
        details.open = index === 0;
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
    const images = scanMode === 'disease' ? [photos.close].filter(Boolean) : Object.values(photos);
    clearPhotoResult();
    if (!images.length) {
      status.textContent = scanMode === 'disease' ? 'Add a clear close-up of one affected leaf to start.' : 'Take or upload a photo to start.';
      return;
    }
    const usable = images.filter(({analysis}) => analysis.edge >= photoMinimumEdge && analysis.brightness >= 45 && analysis.brightness <= 220);
    const savedPlant = plant.value;
    const crop = window.PHGPlantHealth?.find(savedPlant)?.name;
    const automaticPhoto = scanMode === 'disease' && automaticDiseaseTrial;
    if (!usable.length) {
      status.textContent = 'Try a sharper, well-lit photo. Hold the phone steady and tap the plant to focus.';
      if (automaticPhoto) renderDiseaseRetake(crop);
      return;
    }
    const observation = observationField.value;
    if (scanMode === 'disease') {
      if (crop !== 'Apple' && crop !== 'Tomato') {
        status.textContent = 'Photo checks currently cover selected apple and tomato leaf problems. You can still check symptoms below.';
        plant.focus();
        return;
      }
      if (clueDiseaseTrial && !evidenceProfiles?.[crop]?.some(choice => choice.id === observation)) {
        status.textContent = 'Choose a visible clue if you can. If you are unsure, check symptoms below.';
        observationField.focus();
        return;
      }
    }
    status.textContent = 'Checking your photo…';
    scanInProgress = true;
    scan.disabled = true;
    const revision = scanRevision;
    const photoRequest = photoRequests.close;
    const isCurrentScan = () => scanRevision === revision && mode === scanMode && (scanMode !== 'disease' || (plant.value === savedPlant &&
      (!clueDiseaseTrial || observationField.value === observation) && (!automaticPhoto || photoRequests.close === photoRequest)));
    try {
      const body = new FormData();
      for (const image of usable) body.append('images', await jpegFromPhoto(image), image.type + '.jpg');
      if (!isCurrentScan()) return;
      if (scanMode === 'disease') {
        body.set('plant', crop);
        if (clueDiseaseTrial) body.set('observation', observation);
      }
      let route = scanMode;
      if (scanMode === 'disease') route = automaticDiseaseTrial ? 'disease-photo' : 'disease-evidence';
      const response = await fetch(endpoint.replace(/\/$/, '') + '/' + route, {
        method: 'POST', body, signal: AbortSignal.timeout(22000)
      });
      if (!isCurrentScan()) return;
      if (response.status === 429) {
        status.textContent = 'Today’s free photo scans have all been used. Garden Library and the symptom check are still available.';
        if (mode === 'plant') $('identifierExternal').hidden = false;
        return;
      }
      if (!response.ok) throw Error('scan request');
      const {matches} = await response.json();
      if (!isCurrentScan()) return;
      if (!matches.length) {
        if (scanMode !== 'disease') {
          status.textContent = 'No clear match. Try another angle, or look up the plant in the Garden Library.';
        } else if (automaticPhoto) {
          status.textContent = 'No clear match.';
          renderDiseaseRetake(crop);
        } else {
          status.textContent = 'The photo and leaf clue did not give a strong match. Use the symptom check below.';
        }
        return;
      }
      status.textContent = '';
      if (scanMode === 'plant') renderPlantMatches(matches);
      else if (matches[0].kind === 'tomato-leaf-spots') {
        addText(photoResults, 'h3', 'Possible tomato leaf spot');
        renderTomatoLeafSpots(photoResults);
      }
      else {
        addText(photoResults, 'h3', 'Possible match: ' + matches[0].name);
        const resultHint = automaticDiseaseTrial
          ? 'Compare your plant with the reference photos before deciding what to do.'
          : 'The photo and your leaf observation both point to this possibility. Compare the symptoms before deciding what to do.';
        addText(photoResults, 'p', resultHint);
        addLink(photoResults, 'Compare with Extension photos and guidance', matches[0].source);
      }
      photoResults.hidden = false;
    } catch {
      if (isCurrentScan()) {
        status.textContent = 'Photo scans are temporarily unavailable. You can still look up a plant or check symptoms.';
        if (scanMode === 'plant') $('identifierExternal').hidden = false;
      }
    } finally {
      scanInProgress = false;
      refreshPhoto();
    }
  });

  const legacyIdentify = identify;
  function identifyPest() {
    const cards = $('cards');
    cards.replaceChildren();
    lastMatches = pestProfiles.map(profile => ({
      ...profile, observed: profile.sym.filter(sign => state.sym.has(sign))
    })).filter(profile => profile.observed.length > 1 || profile.observed.some(sign => distinctivePestSigns.has(sign)))
      .sort((a, b) => b.observed.length - a.observed.length).slice(0, 3);
    $('resultTitle').textContent = 'Pest signs to compare';
    $('resultMeta').textContent = 'Guided pest check';
    if (!lastMatches.length) {
      const card = addText(cards, 'article', '', 'card');
      addText(card, 'h4', 'Look for one more clue');
      addText(card, 'p', 'Check the underside of a leaf for insects, eggs, fine webbing or trails. Holes and yellowing can have several causes.');
    }
    for (const match of lastMatches) {
      const card = addText(cards, 'article', '', 'card');
      addText(card, 'h4', match.name);
      addText(card, 'p', 'You saw ' + match.observed.join(', ') + '.');
      addText(card, 'p', match.why);
      addLink(card, 'Compare with Extension resources', pestReferences[match.id] || searchUrl(match.q));
    }
    $('results').classList.add('show');
    $('saveReport').textContent = 'Save to My Garden';
    reportLines(lastMatches);
    $('results').scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  identify = function () {
    if (mode === 'pest') return identifyPest();
    if (mode !== 'disease') return legacyIdentify();
    const crop = window.PHGPlantHealth?.find(plant.value);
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
