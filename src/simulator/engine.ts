import { sampleScores, warnings, target, type Scores } from "./lighthouse";
import {
  belowThreshold,
  metrics,
  sampleCoverage,
  thresholds,
  type Coverage,
} from "./coverage";
import { canDeploy } from "../pipeline";
import {
  dependencyLevels,
  jobs,
  matrix,
  type Job,
  type JobId,
} from "./workflow";

export type Failure = { job: "unit"; environment: string } | { job: "e2e" };
export type JobStatus =
  | "idle"
  | "running"
  | "success"
  | "failed"
  | "blocked"
  | "skipped"
  | "cancelled";
export type JobState = {
  status: JobStatus;
  elapsed: number;
  startedAt?: number;
  blockedBy?: JobId;
};

export type Simulation = {
  scores: Scores;
  coverage: Coverage;
  branch: string;
  failure: Failure | null;
  seconds: number;
  status: "idle" | "running" | "success" | "failed" | "stopped";
  states: Record<JobId, JobState>;
  logs: string[];
};

export function environmentStatus(
  run: Simulation,
  env: (typeof matrix)[number],
): JobStatus {
  const unit = run.states.unit;
  if (unit.elapsed < env.duration) return unit.status;
  if (belowThreshold(run.coverage).length) return "failed";
  return run.failure?.job === "unit" && run.failure.environment === env.name
    ? "failed"
    : "success";
}

function startJob(job: Job, run: Simulation) {
  const { states, logs } = run;
  const blockedBy = job.needs.find((id) =>
    ["failed", "blocked", "skipped"].includes(states[id].status),
  );
  if (blockedBy) {
    states[job.id] = { status: "blocked", elapsed: 0, blockedBy };
    logs.push(`✗ ${job.name} blocked (${blockedBy})`);
    return;
  }
  if (!job.needs.every((id) => states[id].status === "success")) return;
  if (job.mainOnly && !canDeploy(run.branch, true)) {
    states[job.id] = { status: "skipped", elapsed: 0 };
    logs.push(`→ ${job.name} skipped: not main`);
    return;
  }
  states[job.id] = { status: "running", elapsed: 0, startedAt: run.seconds };
  if (job.needs.includes("build"))
    logs.push(`→ Download build artifact: dist/ → ${job.name}`);
  logs.push(`$ ${job.command}`);
  if (job.id === "unit")
    logs.push("→ Node 22 / 24 × Ubuntu / Windows • fail-fast: false");
}

function advanceJob(job: Job, run: Simulation) {
  const { states, logs, failure } = run;
  const elapsed = states[job.id].elapsed + 1;
  states[job.id] = { ...states[job.id], elapsed };
  if (job.id === "unit") {
    for (const env of matrix) {
      if (elapsed !== env.duration) continue;
      const failed = environmentStatus(run, env) === "failed";
      logs.push(
        `${failed ? "✗" : "✓"} Vitest • ${env.name.replace(" ", " / Node ")}`,
      );
    }
  }
  if (elapsed < job.duration) return;
  if (job.id === "unit") {
    const missed = belowThreshold(run.coverage);
    logs.push(
      "→ Coverage · " +
        metrics.map((key) => key + " " + run.coverage[key] + "%").join(" · "),
    );
    if (missed.length) {
      states.unit.status = "failed";
      for (const key of missed)
        logs.push(
          `✗ Coverage: ${key} ${run.coverage[key]}% < ${thresholds[key]}%`,
        );
      return;
    }
  }
  if (failure?.job === job.id) {
    states[job.id].status = "failed";
    logs.push(
      job.id === "unit"
        ? "✗ FAIL canDeploy: expected false, received true"
        : "✗ Playwright: browser assertion failed",
    );
  } else {
    states[job.id].status = "success";
    if (job.id === "lighthouse") {
      logs.push(
        "→ Lighthouse · " +
          Object.entries(run.scores)
            .map(([name, value]) => name + " " + value)
            .join(" · "),
      );
      for (const key of warnings(run.scores))
        logs.push(
          `⚠ Lighthouse: ${key} ${run.scores[key]} < ${target(key)} (warn)`,
        );
    }
    logs.push(`✓ ${job.result}`);
  }
}

export function createEngine(definitions: Job[]) {
  const levels = dependencyLevels(definitions);
  const order = levels.flat();
  const idle: Simulation = {
    scores: sampleScores,
    coverage: sampleCoverage,
    branch: "main",
    failure: null,
    seconds: 0,
    status: "idle",
    logs: [],
    states: Object.fromEntries(
      order.map(({ id }) => [id, { status: "idle", elapsed: 0 }]),
    ) as Simulation["states"],
  };

  function start(
    branch: string,
    failure: Failure | null = null,
    coverage: Coverage = sampleCoverage,
    scores: Scores = sampleScores,
  ): Simulation {
    if (
      failure?.job === "unit" &&
      !matrix.some((env) => env.name === failure.environment)
    )
      throw new Error("Unknown matrix environment");
    const run: Simulation = {
      ...idle,
      coverage: { ...coverage },
      scores: { ...scores },
      branch,
      failure,
      status: "running",
      states: { ...idle.states },
      logs: [`→ ${branch} • simulation`],
    };
    for (const job of levels[0]) startJob(job, run);
    return run;
  }

  function tick(previous: Simulation): Simulation {
    if (previous.status !== "running") return previous;
    const run: Simulation = {
      ...previous,
      seconds: previous.seconds + 1,
      states: { ...previous.states },
      logs: [...previous.logs],
    };
    // Finish running work first. Propagate blockers and start eligible jobs at
    // this same instant, without consuming a second of newly started work.
    for (const job of order) {
      if (previous.states[job.id].status === "running") advanceJob(job, run);
    }
    for (const job of order) {
      if (run.states[job.id].status === "idle") startJob(job, run);
    }
    const statuses = order.map(({ id }) => run.states[id].status);
    if (!statuses.includes("running")) {
      run.status = statuses.includes("failed") ? "failed" : "success";
    }
    return run;
  }

  function stop(previous: Simulation): Simulation {
    if (previous.status !== "running") return previous;
    const states = { ...previous.states };
    for (const { id } of order) {
      const job = states[id];
      if (job.status === "running" || job.status === "idle")
        states[id] = { ...job, status: "cancelled" };
    }
    return {
      ...previous,
      status: "stopped",
      states,
      logs: [...previous.logs, "stopLog"],
    };
  }
  return { levels, idle, start, tick, stop };
}

export const engine = createEngine(jobs);
