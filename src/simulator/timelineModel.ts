import { engine, environmentStatus, type Simulation } from "./engine";
import { matrix, matrixEnvironmentName, type JobId } from "./workflow";
import { canDeploy } from "../pipeline";

// Each runner is a separate interval. Build waits for the longest matrix job.
export function timeline(run: Simulation) {
  const ends = new Map<JobId, number>();
  const planned = run.status === "idle" || run.status === "running";
  const rows = engine.levels.flat().flatMap((job) => {
    const state = run.states[job.id];
    const skip = job.mainOnly && !canDeploy(run.branch, true);
    const scheduled = Math.max(0, ...job.needs.map((id) => ends.get(id)!));
    ends.set(job.id, scheduled + (skip ? 0 : job.duration));
    const environments = job.id === "unit" ? matrix : [null];
    return environments.map((env) => {
      const duration = env?.duration ?? job.duration;
      const status = env ? environmentStatus(run, env) : state.status;
      const start = state.startedAt;
      const elapsed = Math.min(state.elapsed, duration);
      const end =
        start !== undefined && status !== "running"
          ? start + elapsed
          : undefined;
      const forecast = planned && !skip;
      return {
        job: { id: job.id, name: job.name, needs: job.needs },
        blockedBy: state.blockedBy,
        name: env ? matrixEnvironmentName(env) : job.name,
        status,
        start,
        end,
        elapsed,
        from: forecast ? scheduled : start,
        length: forecast ? duration : elapsed,
        critical: false,
      };
    });
  });
  const scale = Math.max(...ends.values());
  const parallel = planned ? scale : run.seconds;
  const serial = rows.reduce((sum, row) => sum + row.length, 0);
  // Walk all tight dependencies backwards, including ties on parallel lanes.
  const required = new Map<JobId, number>();
  for (const row of [...rows].reverse()) {
    if (row.from === undefined || !row.length) continue;
    const finish = row.from + row.length;
    if (finish !== parallel && finish !== required.get(row.job.id)) continue;
    row.critical = true;
    for (const id of row.job.needs) required.set(id, row.from);
  }
  return { rows, scale, serial, parallel, planned };
}
