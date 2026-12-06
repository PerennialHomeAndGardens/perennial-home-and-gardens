import evidence from '../../app-assets/plant-disease-evidence.json' with {type: 'json'};

// Trial cutoffs. The scores rank provider suggestions and are not calibrated probabilities.
const MINIMUM_SCORE = .12;
const MINIMUM_LEAD = .05;

export function getDiseaseEvidence(crop, observation) {
  if (!Object.hasOwn(evidence, crop)) return undefined;
  return evidence[crop].find(option => option.id === observation);
}

export function corroborateDisease(results, observation) {
  const ranked = results
    .filter(result => Number.isFinite(result?.score) && result.score >= 0 && result.score <= 1)
    .sort((a, b) => b.score - a.score);

  const [first] = ranked;
  if (!first || !observation.codes.includes(first.name) || first.score < MINIMUM_SCORE) return [];
  const competitor = ranked.find(result => !observation.codes.includes(result.name));
  if (first.score - (competitor?.score ?? 0) < MINIMUM_LEAD) return [];
  return [{name: observation.name, clue: observation.label, source: observation.source}];
}
