import type { Degrees, FiredRule, InferenceResult, Inputs, RiskLabel, Rule } from './types.ts';
import { inputMembership, model, outputMembership, riskLabels, rules as defaultRules, scale } from './knowledge-base/index.ts';

/** Runs Mamdani max–min fuzzy inference and center-of-area defuzzification. */
export function infer(inputs: Inputs, rules: readonly Rule[] = defaultRules): InferenceResult {
  const { speed, capacity } = inputs;
  if (![speed, capacity].every((value) => Number.isFinite(value) && value >= 0 && value <= scale)) {
    throw new RangeError(`Speed and capacity must be finite values from 0 to ${scale}.`);
  }

  const normalized = { speed: speed / scale, capacity: capacity / scale };
  const memberships = {
    speed: inputMembership(normalized.speed),
    capacity: inputMembership(normalized.capacity),
  };

  const firedRules: FiredRule[] = rules.map((rule) => ({
    ...rule,
    strength: Math.min(memberships.speed[rule.when.speed], memberships.capacity[rule.when.capacity]),
  }));

  const caps: Record<RiskLabel, number> = { low: 0, normal: 0, high: 0 };
  for (const rule of firedRules) {
    caps[rule.then.risk] = Math.max(caps[rule.then.risk], rule.strength);
  }

  const aggregate = (normalizedRisk: number): number => {
    const outputDegrees = outputMembership(normalizedRisk);
    return Math.max(...riskLabels.map((label) => Math.min(caps[label], outputDegrees[label])));
  };

  // Equal-width midpoint slices: the common slice width cancels in moment / area.
  let area = 0;
  let moment = 0;
  const slices = model.centroidSlices;
  for (let index = 0; index < slices; index++) {
    const risk = (index + 0.5) / slices;
    const degree = aggregate(risk);
    area += degree;
    moment += risk * degree;
  }
  if (area === 0) throw new Error('The rule base produced an empty output.');

  const sampleCount = model.curveSamples;
  const curve = Array.from({ length: sampleCount }, (_, index) => {
    const risk = index / (sampleCount - 1);
    return { risk, degree: aggregate(risk) };
  });

  const centroid = moment / area;
  return {
    inputs: { speed, capacity },
    normalized,
    memberships,
    rules: firedRules,
    caps: caps as Degrees<RiskLabel>,
    centroid,
    scaledScore: centroid * model.originalOutputScale,
    curve,
  };
}
