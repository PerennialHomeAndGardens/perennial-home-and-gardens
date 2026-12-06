import evidence from '../../app-assets/plant-disease-evidence.json' with {type: 'json'};

// Trial cutoffs. The scores rank provider suggestions and are not calibrated probabilities.
const MINIMUM_SCORE = .12;
const MINIMUM_LEAD = .05;

export function getDiseaseEvidence(crop, observation) {
  if (!Object.hasOwn(evidence, crop)) return undefined;
  return evidence[crop].find(option => option.id === observation);
}

function selectDisease(results, options) {
  const ranked = results
    .filter(result => Number.isFinite(result?.score) && result.score >= 0 && result.score <= 1)
    .sort((a, b) => b.score - a.score);

  const [first] = ranked;
  if (!first || first.score < MINIMUM_SCORE) return undefined;
  const observation = options.find(option => option.codes.includes(first.name));
  if (!observation) return undefined;
  const competitor = ranked.find(result => !observation.codes.includes(result.name));
  return first.score - (competitor?.score ?? 0) >= MINIMUM_LEAD ? observation : undefined;
}

export function corroborateDisease(results, observation) {
  const match = selectDisease(results, [observation]);
  return match ? [{name: match.name, clue: match.label, source: match.source}] : [];
}

export function matchDiseasePhoto(results, crop) {
  if (!Object.hasOwn(evidence, crop)) return [];
  const match = selectDisease(results, evidence[crop]);
  if (!match) return [];
  // On field photos, both tomato suggestions can be confused with other leaf spots.
  if (crop === 'Tomato') return [{kind: 'tomato-leaf-spots'}];
  return [{name: match.name, source: match.source}];
}
