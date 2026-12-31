import { messages } from "../i18n";
import type { Simulation } from "./engine";
import { timeline } from "./timelineModel";

export type Outcome = "success" | "failed" | "stopped";
export type SavedRun = {
  id: number;
  branch: string;
  status: Outcome;
  duration: number;
  time: string;
  logs: string[];
  snapshot?: {
    chart: ReturnType<typeof timeline>;
    coverage?: Simulation["coverage"];
    scores?: Simulation["scores"];
    failure: Simulation["failure"];
    states: Simulation["states"];
  };
};

export function capture(run: Simulation, time: string): Omit<SavedRun, "id"> {
  if (run.status === "idle" || run.status === "running")
    throw new Error("Run is still active");
  const unit = run.states.unit.status;
  const measured =
    unit === "success" || (unit === "failed" && run.failure?.job !== "unit");
  return {
    branch: run.branch,
    status: run.status,
    duration: run.seconds,
    time,
    logs: run.logs,
    snapshot: {
      chart: timeline(run),
      states: run.states,
      failure: run.failure,
      coverage: measured ? run.coverage : undefined,
      scores:
        run.states.lighthouse.status === "success" ? run.scores : undefined,
    },
  };
}

export const outcomes: Outcome[] = ["success", "failed", "stopped"];
export function readHistory(raw: string | null): SavedRun[] {
  if (!raw) return [];
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.slice(0, 20).flatMap((run, index) => {
    if (
      !run ||
      typeof run.branch !== "string" ||
      typeof run.time !== "string" ||
      !Number.isFinite(run.duration) ||
      run.duration < 0 ||
      !Array.isArray(run.logs) ||
      !run.logs.every((line: unknown) => typeof line === "string")
    )
      return [];
    const status = outcomes.find((key) =>
      [key, messages.ru[key], messages.en[key]].includes(run.status),
    );
    if (!status) return [];
    const snapshot = run.snapshot;
    const valid =
      Array.isArray(snapshot?.chart?.rows) &&
      snapshot.chart.rows.length > 0 &&
      snapshot.chart.rows.every(
        (row: ReturnType<typeof timeline>["rows"][number]) =>
          row?.job?.id &&
          snapshot.states?.[row.job.id] &&
          ["success", "failed", "cancelled", "blocked", "skipped"].includes(
            row.status,
          ),
      );
    return [
      {
        ...run,
        id: Number.isSafeInteger(run.id) ? run.id : data.length - index,
        status,
        snapshot: valid ? snapshot : undefined,
      },
    ];
  });
}

export function stats(runs: SavedRun[]) {
  const passed = runs.filter((r) => r.status === "success").length;
  const failed = runs.filter((r) => r.status === "failed").length;
  const completed = passed + failed;
  const average = (values: number[]) =>
    values.length
      ? Math.round(
          (values.reduce((sum, n) => sum + n, 0) / values.length) * 10,
        ) / 10
      : undefined;
  return {
    passed,
    failed,
    stopped: runs.length - completed,
    rate: completed ? Math.round((passed / completed) * 1000) / 10 : undefined,
    duration: average(
      runs.filter((r) => r.status !== "stopped").map((r) => r.duration),
    ),
    lines: average(
      runs.flatMap((r) =>
        r.snapshot?.coverage ? [r.snapshot.coverage.lines] : [],
      ),
    ),
  };
}
