(() => {
  const md = 'https://extension.umd.edu/resource/';
  const mn = 'https://extension.umn.edu/';
  const crops = [
    {
      name: 'Tomato', names: /\b(tomato(?:es)?|solanum lycopersicum)\b/i,
      checks: [
        ['Early blight', 'Disease', ['brown spots', 'rings'], ['leaves'], 'Look for brown spots with concentric rings, especially on older lower leaves.', md + 'early-blight-tomatoes', 'Water at the soil line and mulch beneath the plant to reduce soil splashing onto lower leaves.'],
        ['Septoria leaf spot', 'Disease', ['brown spots', 'black specks'], ['leaves'], 'Look for many small round spots with gray centers, dark rims, and tiny black dots.', md + 'septoria-leaf-spot-tomatoes', 'Reduce soil splash with mulch and water at the plant base. Remove confirmed infected leaves during the growing season.'],
        ['Blossom-end rot', 'Growing conditions', ['brown spots', 'blackened tissue'], ['fruit'], 'Turn the fruit over. The dark, sunken patch starts at the end opposite the stem.', md + 'blossom-end-rot-vegetables', 'Remove affected fruit and keep soil moisture steady with mulch and deep watering.']
      ]
    },
    {
      name: 'Apple', names: /\b(apples?|crabapple|malus)\b/i,
      checks: [
        ['Apple scab', 'Disease', ['brown spots', 'leaf drop'], ['leaves', 'fruit'], 'Check for dull olive or brown lesions on leaves and raised, corky spots on fruit.', mn + 'plant-diseases/apple-scab'],
        ['Cedar-apple rust', 'Disease', ['orange spots', 'brown spots', 'rust powder'], ['leaves', 'fruit'], 'Look for vivid yellow-orange spots and small projections on the underside of older spots.', mn + 'plant-diseases/cedar-apple-rust'],
        ['Fire blight', 'Disease', ['blackened tissue', 'wilting', 'rapid collapse'], ['stems', 'new growth', 'buds', 'flowers'], 'Look for blackened shoot tips that bend into a hook, with dead leaves that remain attached.', mn + 'plant-diseases/fire-blight']
      ]
    },
    {
      name: 'Pear', names: /\b(pears?|pyrus)\b/i,
      checks: [
        ['Fire blight', 'Disease', ['blackened tissue', 'wilting', 'rapid collapse'], ['stems', 'new growth', 'buds', 'flowers'], 'Check new shoots for a hooked tip and blackened leaves still attached.', mn + 'plant-diseases/fire-blight'],
        ['Pear leaf spot or fruit spot', 'Disease', ['brown spots', 'leaf drop'], ['leaves', 'fruit'], 'Check whether distinct dark spots occur on both leaves and fruit. Use the pear disease guide to compare patterns.', 'https://agsci.psu.edu/research/centers-facilities/extension/frec/growing-season-information/diseases']
      ]
    },
    {
      name: 'Cucumber or squash', names: /\b(cucumbers?|squash|pumpkins?|zucchini|courgette|cucumis sativus|cucurbita)\b/i,
      checks: [
        ['Downy mildew', 'Disease', ['yellow patches', 'gray underside', 'brown spots'], ['leaves'], 'Look for angular yellow patches bounded by veins. Check the underside for gray or purplish growth.', md + 'downy-mildew-vegetables', 'Water at the soil line and give plants space for airflow. Check lower and inner leaves for new spots.'],
        ['Powdery mildew', 'Disease', ['white coating', 'yellowing'], ['leaves'], 'Check whether white, powdery patches spread across the leaf surface.', md + 'powdery-mildew-vegetables', 'Check how much of the plant is affected. Clear old vines at the end of the season and look for resistant varieties when replanting.'],
        ['Squash vine borer', 'Pest', ['wilting', 'rapid collapse', 'holes'], ['stems', 'crown', 'whole plant'], 'On squash or pumpkin, look for a hole and sawdust-like material at the base of the stem.', md + 'squash-vine-borer-vegetables', 'Look for sawdust-like material at the crown to confirm damage. For the next planting, use floating row cover until flowering.', /\b(squash|pumpkins?|zucchini|courgette|cucurbita)\b/i]
      ]
    },
    {
      name: 'Rose', names: /\b(roses?|rosa)\b/i,
      checks: [
        ['Rose black spot', 'Disease', ['brown spots', 'yellowing', 'leaf drop'], ['leaves'], 'Look for black spots with fringed edges, yellowing around them, and lower leaves dropping first.', md + 'black-spot-disease-roses', 'Pick up fallen rose leaves. If you confirm black spot, use the Extension guide to identify and prune infected canes.'],
        ['Rose sawfly', 'Pest', ['holes', 'ragged chewing'], ['leaves'], 'Turn the leaf over. Look for small green larvae and translucent window-like patches between veins.', 'https://ask.extension.org/kb/faq.php?id=929295', 'If you find larvae, a firm stream of water directed under the leaves can knock them off.']
      ]
    }
  ];

  function find(plantName) {
    return crops.find(crop => crop.names.test(plantName.trim()));
  }

  function rank(crop, plantName, state) {
    return crop.checks.flatMap(([name, category, symptoms, areas, clue, source, nextStep, host]) => {
      if (host && !host.test(plantName)) return [];
      if (!symptoms.some(symptom => state.sym.has(symptom))) return [];
      if (state.areas.size && !areas.some(area => state.areas.has(area))) return [];
      const matched = symptoms.filter(symptom => state.sym.has(symptom));
      return [{name, category, matched, clue, source, nextStep}];
    }).sort((first, second) => second.matched.length - first.matched.length).slice(0, 3);
  }

  window.PHGPlantHealth = {find, rank};
})();
