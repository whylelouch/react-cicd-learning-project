import config from "../../.lighthouserc.json";

export const sampleScores = {
  Performance: 94,
  Accessibility: 100,
  "Best Practices": 96,
  SEO: 92,
};
export type Scores = typeof sampleScores;
export const categories = Object.keys(sampleScores) as (keyof Scores)[];

const { assertions } = config.ci.assert;
export function target(category: keyof Scores) {
  const key = `categories:${category.toLowerCase()}`;
  if (key !== "categories:performance" && key !== "categories:accessibility")
    return;
  const rule = assertions[key][1];
  if (typeof rule === "object") return Math.round(rule.minScore * 100);
}

export function warnings(scores: Scores) {
  return categories.filter((key) => scores[key] < (target(key) ?? 0));
}

// Illustrative profiles, not the Lighthouse scoring algorithm.
export function timings(score: number) {
  const gap = (100 - score) / 100;
  return {
    FCP: (1 + gap * 5).toFixed(1) + " s",
    LCP: (1.6 + gap * 8).toFixed(1) + " s",
    CLS: (0.02 + gap * 0.5).toFixed(2),
    TBT: Math.round(50 + gap * 1200) + " ms",
    "Speed Index": (2 + gap * 10).toFixed(1) + " s",
  };
}
