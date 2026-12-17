import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { infer } from '../src/inference-engine.ts';
import { defaults, inputMembership, outputMembership } from '../src/knowledge-base/index.ts';

function loadKnowledgeBaseFile(name) {
  const fileUrl = new URL(`../src/knowledge-base/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileUrl, 'utf8'));
}

const rules = loadKnowledgeBaseFile('rules');
const model = loadKnowledgeBaseFile('model');

test('uses unique rule IDs, valid labels, and explanations throughout the knowledge base', () => {
  const inputLabels = new Set(['low', 'medium', 'high']);
  const riskLabels = new Set(['low', 'normal', 'high']);
  assert.equal(rules.length, 9);
  assert.equal(new Set(rules.map((rule) => rule.id)).size, rules.length);
  for (const rule of rules) {
    assert.ok(inputLabels.has(rule.when.speed), `${rule.id} has unknown speed label`);
    assert.ok(inputLabels.has(rule.when.capacity), `${rule.id} has unknown capacity label`);
    assert.ok(riskLabels.has(rule.then.risk), `${rule.id} has unknown risk label`);
    assert.ok(rule.explanation.length > 0, `${rule.id} is missing an explanation`);
  }
  assert.equal(model.defaults.speed, 200);
  assert.equal(model.defaults.capacity, 500);
});

test('normalizes slide inputs and activates only R02 and R05', () => {
  const result = infer(defaults);
  assert.deepEqual(result.normalized, { speed: 0.2, capacity: 0.5 });
  assert.deepEqual(result.memberships.speed, { low: 0.6, medium: 0.4, high: 0 });
  assert.deepEqual(result.memberships.capacity, { low: 0, medium: 1, high: 0 });
  assert.equal(result.rules.length, 9);
  assert.deepEqual(
    result.rules.filter((rule) => rule.strength > 0).map(({ id, then, strength }) => [id, then.risk, strength]),
    [['R02', 'low', 0.6], ['R05', 'normal', 0.4]],
  );
  assert.deepEqual(result.caps, { low: 0.6, normal: 0.4, high: 0 });
});

test('midpoint centroid and aggregation agree with the hand-check', () => {
  const result = infer(defaults);
  assert.equal(result.centroid.toFixed(4), '0.3204');
  assert.equal(result.scaledScore.toFixed(2), '32.04');
  assert.deepEqual(result.curve[0], { risk: 0, degree: 0.6 });
  assert.deepEqual(result.curve.at(-1), { risk: 1, degree: 0 });
  assert.ok(result.curve.every((point) => point.degree >= 0 && point.degree <= 0.6));
});

test('reaches every rule across the nine canonical input combinations', () => {
  const grid = [0, 500, 1000];
  const firedIds = new Set();
  for (const speed of grid) {
    for (const capacity of grid) {
      const result = infer({ speed, capacity });
      const active = result.rules.filter((rule) => rule.strength > 0);
      assert.equal(active.length, 1);
      assert.equal(active[0].strength, 1);
      firedIds.add(active[0].id);
    }
  }
  assert.equal(firedIds.size, rules.length);
});

test('capacity extremes exercise different rule consequents', () => {
  assert.deepEqual(infer({ speed: 1000, capacity: 0 }).caps, { low: 0, normal: 0, high: 1 });
  assert.deepEqual(infer({ speed: 1000, capacity: 1000 }).caps, { low: 0, normal: 1, high: 0 });
});

test('outputs remain in range for domain boundaries and fractional input', () => {
  for (const speed of [0, 0.5, 1000]) {
    for (const capacity of [0, 500.25, 1000]) {
      const result = infer({ speed, capacity });
      assert.ok(result.centroid >= 0 && result.centroid <= 1);
      assert.ok(result.scaledScore >= 0 && result.scaledScore <= 100);
    }
  }
});

test('membership breakpoints and caps remain explicit', () => {
  assert.deepEqual(inputMembership(0.5), { low: 0, medium: 1, high: 0 });
  assert.deepEqual(outputMembership(0.45), { low: 0, normal: 1, high: 0 });
  assert.equal(outputMembership(0.79).high, 1);
});

test('invalid numbers fail instead of being clamped silently', () => {
  for (const speed of [-1, 1000.001, NaN, Infinity, undefined, '200']) {
    assert.throws(() => infer({ speed, capacity: 500 }), RangeError);
  }
  for (const capacity of [-1, 1001, NaN]) {
    assert.throws(() => infer({ speed: 200, capacity }), RangeError);
  }
});
