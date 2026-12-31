import { expect, test } from "vitest";
import { engine, type Simulation } from "./engine";
import { capture, readHistory, stats } from "./history";
import { sampleCoverage } from "./coverage";

function finish(run: Simulation) {
  for (let i = 0; i < 12; i++) run = engine.tick(run);
  return capture(run, "12:00");
}

test("only measured runs contribute to coverage, and stops do not affect pass rate", () => {
  const runs = [
    finish(engine.start("main")),
    finish(engine.start("main", { job: "unit", environment: "Ubuntu 22" })),
    finish(engine.stop(engine.start("main"))),
    finish(engine.start("main", null, { ...sampleCoverage, lines: 0 })),
  ].map((run, i) => ({ ...run, id: i + 1 }));
  expect(runs[1].snapshot?.coverage).toBeUndefined();
  expect(runs[3].snapshot?.scores).toBeUndefined();
  expect(stats(runs)).toEqual({
    passed: 1,
    failed: 2,
    stopped: 1,
    rate: 33.3,
    duration: 8,
    lines: 47,
  });
  expect(stats([runs[2]]).rate).toBeUndefined();
  expect(readHistory(JSON.stringify(runs))).toEqual(runs);
});

test("invalid saved data cannot prevent startup", () => {
  expect(readHistory("{")).toEqual([]);
  expect(readHistory("{}")).toEqual([]);
  expect(readHistory('[null,{"branch":"main"}]')).toEqual([]);
  expect(() => capture(engine.idle, "")).toThrow();
});
