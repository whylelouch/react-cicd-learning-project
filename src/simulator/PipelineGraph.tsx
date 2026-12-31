import { useLayoutEffect, useRef, useState } from "react";
import {
  Box,
  Braces,
  Check,
  CircleAlert,
  CircleDashed,
  CircleStop,
  Download,
  FlaskConical,
  Gauge,
  GitPullRequest,
  LoaderCircle,
  LockKeyhole,
  MonitorCheck,
  Rocket,
  ScanLine,
  SkipForward,
  X,
} from "lucide-react";
import { messages, type Language } from "../i18n";
import {
  engine,
  environmentStatus,
  type Simulation,
  type Failure,
} from "./engine";
import { jobs, matrix, type Job, type JobId } from "./workflow";
import { belowThreshold } from "./coverage";
import "./graph.css";

const appearance = {
  checkout: [GitPullRequest, "#b599ff", "Git"],
  install: [Download, "#76b7ff", "npm ci"],
  lint: [ScanLine, "#68e5c7", "npm run lint"],
  typecheck: [Braces, "#81bfff", "tsc --noEmit"],
  unit: [FlaskConical, "#f2c362", "Node 22 / 24"],
  build: [Box, "#f58fa9", "dist/"],
  e2e: [MonitorCheck, "#baa2ff", "Playwright + axe"],
  lighthouse: [Gauge, "#ffae76", "Lighthouse"],
  deploy: [Rocket, "#5ce7ac", "GitHub Pages"],
} as const;

const indicators = {
  idle: CircleDashed,
  running: LoaderCircle,
  success: Check,
  failed: X,
  skipped: SkipForward,
  blocked: LockKeyhole,
  cancelled: CircleStop,
  failureSet: CircleAlert,
};

type Edge = { from: JobId; to: JobId; path: string; arrow: string };

// Measure the actual buttons so that edges also follow translated and wrapped labels.
function measureEdges(graph: HTMLDivElement) {
  const box = graph.getBoundingClientRect();
  const vertical = getComputedStyle(graph).flexDirection === "column";
  const anchors = new Map<JobId, DOMRect>();
  for (const { id } of jobs) {
    const button = graph.querySelector<HTMLElement>(`[data-job="${id}"]`)!;
    const anchor =
      vertical || button.closest(".parallel-level")
        ? button
        : button.querySelector(".job-icon")!;
    anchors.set(id, anchor.getBoundingClientRect());
  }
  return jobs.flatMap(({ id: to, needs }) =>
    needs.map((from): Edge => {
      const a = anchors.get(from)!;
      const b = anchors.get(to)!;
      const x1 = a.left - box.left + (vertical ? a.width / 2 : a.width + 3);
      const y1 = a.top - box.top + (vertical ? a.height + 2 : a.height / 2);
      const x2 = b.left - box.left + (vertical ? b.width / 2 : -5);
      const y2 = b.top - box.top + (vertical ? -5 : b.height / 2);
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const curve = vertical
        ? `${x1} ${midY} ${x2} ${midY}`
        : `${midX} ${y1} ${midX} ${y2}`;
      return {
        from,
        to,
        path: `M${x1} ${y1} C${curve} ${x2} ${y2}`,
        arrow: `M${x2} ${y2} ${vertical ? "l-4 -5 m4 5 l4 -5" : "l-5 -4 m5 4 l-5 4"}`,
      };
    }),
  );
}

function edgeState(run: Simulation, { from, to }: Edge) {
  const source = run.states[from].status;
  const target = run.states[to].status;
  if (source === "failed" || source === "blocked") return "blocked";
  if (target === "skipped" || target === "cancelled") return target;
  if (source === "success" && target === "running") return "running";
  return source === "success" ? "success" : "idle";
}

type GraphProps = {
  language: Language;
  run: Simulation;
  failure: Failure | null;
  open: (name: string) => void;
};

function JobButton({
  job,
  run,
  language,
  failure,
  open,
  highlight,
}: GraphProps & { job: Job; highlight: (id: JobId | null) => void }) {
  const t = messages[language];
  const { name, id } = job;
  const [Icon, color, caption] = appearance[id];
  const { status, elapsed } = run.states[id];
  const state =
    status === "idle" && failure?.job === id ? "failureSet" : status;
  const Indicator = indicators[state];
  const subtitle = id === "lighthouse" ? t.advisory : caption;
  const timed = state === "success" || state === "running";
  const inactive =
    state === "blocked" || state === "skipped" || state === "cancelled";
  return (
    <button
      className="graph-job"
      data-job={id}
      data-state={state}
      onPointerEnter={() => highlight(id)}
      onPointerLeave={() => highlight(null)}
      onFocus={() => highlight(id)}
      onBlur={() => highlight(null)}
      onClick={() => open(name)}
      aria-label={`${name} · ${t[state]}`}
      aria-description={
        id === "unit"
          ? matrix
              .map((env) => `${env.name} · ${t[environmentStatus(run, env)]}`)
              .join(", ")
          : undefined
      }
    >
      <span
        className="job-icon"
        style={{ color: inactive ? "#919bad" : color }}
      >
        <Icon size={24} strokeWidth={1.8} />
        {state !== "idle" && (
          <span className="job-indicator">
            <Indicator size={13} strokeWidth={2.5} />
          </span>
        )}
      </span>
      <span className="job-label">
        <strong>{name}</strong>
        <small>
          {state === "idle" ? subtitle : t[state]}
          {timed && (
            <span className="job-duration">
              {" "}
              · {elapsed}
              {t.seconds}
            </span>
          )}
        </small>
      </span>
      {id === "unit" && (
        <span className="matrix">
          {matrix.map((env) => {
            const result = environmentStatus(run, env);
            const Mark = indicators[result];
            return (
              <span key={env.name} data-state={result}>
                <Mark size={12} />
                {env.name}
              </span>
            );
          })}
        </span>
      )}
    </button>
  );
}

export function PipelineGraph(props: GraphProps) {
  const { run, language } = props;
  const t = messages[language];
  const graph = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [highlighted, highlight] = useState<JobId | null>(null);
  useLayoutEffect(() => {
    const element = graph.current!;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setEdges(measureEdges(element)));
    observer.observe(element);
    element
      .querySelectorAll(".graph-job")
      .forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, []);
  let reason = null;
  if (run.status === "stopped") reason = t.cancelledRun;
  else if (run.states.unit.status === "failed" && run.failure?.job === "unit")
    reason = `${run.failure.environment.replace(" ", " / Node ")} · ${t.unitBlocked}`;
  else if (
    run.states.unit.status === "failed" &&
    belowThreshold(run.coverage).length
  )
    reason = t.lowCoverage;
  else if (run.states.e2e.status === "failed") reason = t.e2eBlocked;
  else if (run.states.deploy.status === "skipped") reason = t.prSkipped;
  return (
    <div className="graph-surface">
      <div
        className="pipeline-graph"
        ref={graph}
        role="group"
        aria-label={t.dependencies}
      >
        <svg className="graph-edges" aria-hidden="true">
          {edges.map((edge) => (
            <g
              key={edge.from + "-" + edge.to}
              data-state={edgeState(run, edge)}
              className={
                highlighted &&
                (highlighted === edge.from || highlighted === edge.to)
                  ? "direct-edge"
                  : undefined
              }
            >
              <path d={edge.path} />
              <path d={edge.arrow} />
            </g>
          ))}
        </svg>
        {engine.levels.map((level) => (
          <div
            className={
              level.length > 1 ? "job-level parallel-level" : "job-level"
            }
            key={level[0].id}
          >
            {level.map((job) => (
              <JobButton
                key={job.id}
                {...props}
                job={job}
                highlight={highlight}
              />
            ))}
          </div>
        ))}
      </div>
      <div aria-live="polite" className="graph-reason" data-state={run.status}>
        {reason}
      </div>
    </div>
  );
}

export function JobRelations({
  job,
  language,
  run,
}: {
  job: Job;
  language: Language;
  run: Simulation;
}) {
  const t = messages[language];
  const groups = [
    { label: t.needs, related: jobs.filter((j) => job.needs.includes(j.id)) },
    {
      label: t.requiredBy,
      related: jobs.filter((j) => j.needs.includes(job.id)),
    },
  ];
  return (
    <dl className="job-relations">
      {groups.map(({ label, related }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {related.length
              ? related.map(({ id, name }) => (
                  <span key={id} data-state={run.states[id].status}>
                    {name} · {t[run.states[id].status]}
                  </span>
                ))
              : "—"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
