import { expect, test } from "vitest";
import {
  createEngine,
  engine,
  environmentStatus,
  type Simulation,
} from "./engine";
import { jobs, matrix, dependencyLevels } from "./workflow";

function advance(run: Simulation, seconds: number, runner = engine) {
  for (let i = 0; i < seconds; i++) run = runner.tick(run);
  return run;
}

test("dependencies drive execution even with reversed input and unequal durations", () => {
  const custom = createEngine(
    [...jobs].reverse().map((job) => {
      if (job.id === "lint") return { ...job, duration: 4 };
      if (job.id === "lighthouse") return { ...job, duration: 6 };
      return job;
    }),
  );
  const before = advance(custom.start("main"), 6, custom);
  expect(before.states.unit.status).toBe("success");
  expect(before.states.build.status).toBe("idle");
  const after = advance(before, 6, custom);
  expect(after.states.deploy.status).toBe("running");
  expect(after.states.lighthouse.status).toBe("running");
  expect(advance(after, 2, custom).status).toBe("running");
  expect(advance(after, 4, custom).status).toBe("success");
  expect(before.states.build.status).toBe("idle");
  expect(before.logs.join(" ")).not.toContain("Production build created");
});

test("invalid dependencies fail before starting", () => {
  expect(() => dependencyLevels([])).toThrow(/empty/i);
  expect(() => dependencyLevels([{ ...jobs[0], duration: 0 }])).toThrow(
    /duration/i,
  );
  expect(() =>
    engine.start("main", { job: "unit", environment: "unknown" }),
  ).toThrow(/environment/i);
  expect(() => dependencyLevels([...jobs, jobs[0]])).toThrow(/duplicate/i);
  expect(() => dependencyLevels(jobs.filter((j) => j.id !== "unit"))).toThrow(
    /unknown/i,
  );
  expect(() =>
    dependencyLevels(
      jobs.map((j) => (j.id === "build" ? { ...j, needs: ["deploy"] } : j)),
    ),
  ).toThrow(/circular/i);
});

test("the normal run fans out after install and after build", () => {
  const run = engine.start("main");
  const checks = advance(run, 4);
  expect(
    jobs
      .filter((j) => checks.states[j.id].status === "running")
      .map((j) => j.id),
  ).toEqual(["lint", "typecheck", "unit"]);
  const built = advance(checks, 4);
  expect(built.states.e2e.status).toBe("running");
  expect(built.states.lighthouse.status).toBe("running");
  expect(built.states.deploy.status).toBe("idle");
  const done = advance(built, 4);
  expect(done.status).toBe("success");
  expect(done.states.deploy.status).toBe("success");
  expect(engine.tick(done)).toBe(done);
  expect(engine.stop(done)).toBe(done);
  expect(engine.start("main")).toEqual(run);
});

test("PR deployment is skipped by condition, independent of failure", () => {
  const run = advance(engine.start("feature/demo"), 10);
  expect(run.status).toBe("success");
  expect(run.states.deploy.status).toBe("skipped");
  expect(run.states.deploy.blockedBy).toBeUndefined();
});

test.each(matrix)(
  "a failed $name blocks the whole downstream chain after peers finish",
  (env) => {
    const run = advance(
      engine.start("main", { job: "unit", environment: env.name }),
      6,
    );
    expect(run.status).toBe("failed");
    expect(run.states.unit.status).toBe("failed");
    expect(
      matrix.filter((m) => environmentStatus(run, m) === "success"),
    ).toHaveLength(3);
    expect(run.states.build.blockedBy).toBe("unit");
    expect(run.states.e2e.blockedBy).toBe("build");
    expect(run.states.lighthouse.blockedBy).toBe("build");
    expect(run.states.deploy.blockedBy).toBe("e2e");
    expect(run.logs.join(" ")).not.toContain("npm run build");
  },
);

test("E2E failure leaves Lighthouse successful and blocks only deploy", () => {
  const run = advance(engine.start("main", { job: "e2e" }), 10);
  expect(run.states.lighthouse.status).toBe("success");
  expect(run.states.deploy.blockedBy).toBe("e2e");
  expect(run.logs).toContain("✓ Lighthouse reports ready");
});

test("stop preserves finished jobs and completed matrix entries", () => {
  const running = advance(
    engine.start("main", { job: "unit", environment: "Ubuntu 22" }),
    5,
  );
  const stopped = engine.stop(running);
  expect(stopped.status).toBe("stopped");
  expect(stopped.states.lint.status).toBe("success");
  expect(stopped.states.unit.status).toBe("cancelled");
  expect(stopped.states.build.status).toBe("cancelled");
  expect(matrix.map((env) => environmentStatus(stopped, env))).toEqual([
    "failed",
    "success",
    "cancelled",
    "cancelled",
  ]);
  expect(engine.tick(stopped)).toBe(stopped);
  expect(running.states.unit.status).toBe("running");
});
