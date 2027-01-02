import { expect, test } from "vitest";
import { engine, type Simulation } from "./engine";
import { timeline } from "./timelineModel";

function advance(run: Simulation, seconds: number) {
  for (let i = 0; i < seconds; i++) run = engine.tick(run);
  return run;
}

test("planned and completed times count each matrix lane once, including tied critical paths", () => {
  const run = engine.start("main");
  const planned = timeline(run);
  expect(planned).toMatchObject({ parallel: 12, serial: 21, planned: true });
  expect(planned.rows).toHaveLength(12);
  expect(planned.rows.filter((r) => r.critical).map((r) => r.name)).toEqual([
    "Checkout",
    "Install",
    "TypeCheck",
    "windows-latest, Node 22",
    "windows-latest, Node 24",
    "Build",
    "E2E Tests",
    "Deploy",
  ]);
  const done = timeline(advance(run, 12));
  expect(done).toMatchObject({ parallel: 12, serial: 21, planned: false });
  expect(done.rows.map((r) => [r.start, r.end])).toEqual(
    planned.rows.map((r) => [r.from, r.from! + r.length]),
  );
  expect(done.rows.find((r) => r.name === "Lighthouse CI")?.critical).toBe(
    false,
  );
});

test("pull requests exclude deploy from estimates and actual work", () => {
  const pr = engine.start("feature/demo");
  for (const step of [pr, advance(pr, 10)]) {
    const model = timeline(step);
    expect(model).toMatchObject({ parallel: 10, serial: 19, scale: 10 });
    expect(model.rows.at(-1)).toMatchObject({ length: 0, critical: false });
    expect(model.rows.find((r) => r.name === "Lighthouse CI")?.critical).toBe(
      true,
    );
  }
});

test("stopping distinguishes completed, interrupted and never started runners", () => {
  const live = advance(engine.start("main"), 5);
  expect(timeline(live).rows[6]).toMatchObject({
    start: 4,
    elapsed: 1,
    end: undefined,
    status: "running",
  });
  const stopped = timeline(engine.stop(live));
  expect(stopped).toMatchObject({ parallel: 5, serial: 10 });
  expect(stopped.rows[4]).toMatchObject({
    start: 4,
    end: 5,
    status: "success",
  });
  expect(stopped.rows[6]).toMatchObject({
    start: 4,
    end: 5,
    status: "cancelled",
  });
  expect(stopped.rows[8]).toMatchObject({
    start: undefined,
    end: undefined,
    status: "cancelled",
  });
  expect(timeline(engine.stop(advance(live, 1))).rows[8]).toMatchObject({
    start: 6,
    end: 6,
    length: 0,
  });
});

test("failure keeps actual timings and gives no duration to blocked jobs", () => {
  const done = timeline(
    advance(engine.start("main", { job: "unit", environment: "Ubuntu 22" }), 6),
  );
  expect(done).toMatchObject({ parallel: 6, serial: 13 });
  expect(done.rows[4]).toMatchObject({
    status: "failed",
    end: 5,
    critical: false,
  });
  expect(done.rows[8]).toMatchObject({
    status: "blocked",
    length: 0,
    critical: false,
  });
});
