import assert from 'node:assert/strict';
import { test } from 'node:test';
import { corroborateDisease, getDiseaseEvidence, matchDiseasePhoto } from './disease-evidence.mjs';

const scab = getDiseaseEvidence('Apple', 'olive-velvety');
const rings = getDiseaseEvidence('Tomato', 'target-rings');

test('matches only an observation valid for the selected crop', () => {
  assert.equal(scab.name, 'Apple scab');
  assert.equal(getDiseaseEvidence('Tomato', 'olive-velvety'), undefined);
  assert.equal(getDiseaseEvidence('Apple', 'unsure'), undefined);
  assert.equal(getDiseaseEvidence('Pear', 'olive-velvety'), undefined);
  assert.equal(getDiseaseEvidence('constructor', 'olive-velvety'), undefined);
});

test('shows an Extension-backed possibility when the top photo clue agrees', () => {
  assert.deepEqual(
    corroborateDisease([{name: 'GYMNJV', score: .06}, {name: 'VENTIN', score: .16}], scab),
    [{name: 'Apple scab', clue: scab.label, source: scab.source}]
  );
});

test('groups both documented causes of tomato early blight', () => {
  const candidates = [{name: 'ALTETP', score: .32}, {name: 'ALTESO', score: .30}, {name: 'SEPTLY', score: .16}];
  assert.equal(corroborateDisease(candidates, rings)[0].name, 'Early blight');
});

test('withholds weak, ambiguous, competing, and wrong-crop photo suggestions', () => {
  const cases = [
    [],
    [{name: 'ALTESO', score: .09}],
    [{name: 'ALTESO', score: .25}, {name: 'SEPTLY', score: .23}],
    [{name: 'PHYTIN', score: .75}, {name: 'ALTESO', score: .16}],
    [{name: 'VENTIN', score: .93}],
    [{name: 'ALTESO', score: 3}]
  ];
  for (const predictions of cases) assert.deepEqual(corroborateDisease(predictions, rings), []);
});

test('automatic tomato preview groups look-alikes without naming a single disease', () => {
  for (const name of ['ALTESO', 'ALTETP', 'SEPTLY']) {
    assert.deepEqual(matchDiseasePhoto([{name, score: .48}], 'Tomato'), [{kind: 'tomato-leaf-spots'}]);
  }
  assert.deepEqual(matchDiseasePhoto([{name: 'VENTIN', score: .48}], 'Apple'), [
    {name: 'Apple scab', source: scab.source}
  ]);
  assert.deepEqual(matchDiseasePhoto([{name: 'SEPTLY', score: .48}], 'Apple'), []);
  assert.deepEqual(matchDiseasePhoto([{name: 'SEPTLY', score: .48}, {name: 'ALTESO', score: .47}], 'Tomato'), []);
  assert.deepEqual(matchDiseasePhoto([{name: 'SEPTLY', score: .48}], 'constructor'), []);
});
