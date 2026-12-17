export type InputLabel = 'low' | 'medium' | 'high';
export type RiskLabel = 'low' | 'normal' | 'high';

export interface Inputs {
  speed: number;
  capacity: number;
}

export type Degrees<T extends string> = Readonly<Record<T, number>>;

export interface Rule {
  id: string;
  when: {
    speed: InputLabel;
    capacity: InputLabel;
  };
  then: {
    risk: RiskLabel;
  };
  explanation: string;
}

export interface FiredRule extends Rule {
  strength: number;
}

export interface ChartPoint {
  risk: number;
  degree: number;
}

export interface ModelConfig {
  defaults: Readonly<Inputs>;
  scale: number;
  originalOutputScale: number;
  centroidSlices: number;
  curveSamples: number;
  inputMembership: {
    midpoint: number;
  };
  outputMembership: {
    low: { flatEnd: number; zeroAt: number };
    normal: { zeroLeft: number; flatStart: number; flatEnd: number; zeroRight: number };
    high: { zeroAt: number; flatStart: number };
  };
}

export interface InferenceResult {
  inputs: Inputs;
  normalized: Inputs;
  memberships: {
    speed: Degrees<InputLabel>;
    capacity: Degrees<InputLabel>;
  };
  rules: FiredRule[];
  caps: Degrees<RiskLabel>;
  centroid: number;
  scaledScore: number;
  curve: ChartPoint[];
}
