export const thresholds = {
  statements: 80,
  branches: 75,
  functions: 80,
  lines: 80,
};
export type Coverage = typeof thresholds;
export const metrics = Object.keys(thresholds) as (keyof Coverage)[];
export const sampleCoverage: Coverage = {
  statements: 92,
  branches: 81,
  functions: 88,
  lines: 94,
};

export function belowThreshold(coverage: Coverage) {
  return metrics.filter((key) => coverage[key] < thresholds[key]);
}
