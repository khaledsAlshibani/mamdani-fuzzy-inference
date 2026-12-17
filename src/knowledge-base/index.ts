import type { Degrees, InputLabel, ModelConfig, RiskLabel, Rule } from '../types.ts';
import modelConfig from './model.json' with { type: 'json' };
import ruleDefinitions from './rules.json' with { type: 'json' };

export const model: ModelConfig = modelConfig;
export const rules: readonly Rule[] = ruleDefinitions as readonly Rule[];
export const defaults = Object.freeze({ ...model.defaults });
export const scale = model.scale;

export const inputLabels: readonly InputLabel[] = ['low', 'medium', 'high'] as const;
export const riskLabels: readonly RiskLabel[] = ['low', 'normal', 'high'] as const;

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

/** Evaluates illustrative triangular and shoulder memberships on the normalized [0, 1] input domain. */
export function inputMembership(normalizedValue: number): Degrees<InputLabel> {
  const { midpoint } = model.inputMembership;
  return {
    low: clampUnit(1 - normalizedValue / midpoint),
    medium: clampUnit(1 - Math.abs(normalizedValue - midpoint) / midpoint),
    high: clampUnit((normalizedValue - midpoint) / midpoint),
  };
}

/** Evaluates illustrative risk output memberships approximating the assignment slide sketch. */
export function outputMembership(normalizedRisk: number): Degrees<RiskLabel> {
  const { low, normal, high } = model.outputMembership;
  return {
    low: clampUnit((low.zeroAt - normalizedRisk) / (low.zeroAt - low.flatEnd)),
    normal: Math.min(
      clampUnit((normalizedRisk - normal.zeroLeft) / (normal.flatStart - normal.zeroLeft)),
      clampUnit((normal.zeroRight - normalizedRisk) / (normal.zeroRight - normal.flatEnd)),
    ),
    high: clampUnit((normalizedRisk - high.zeroAt) / (high.flatStart - high.zeroAt)),
  };
}
