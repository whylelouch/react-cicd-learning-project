import { LineCounter, parseDocument } from "yaml";
import { dependencyLevels, DependencyCycle } from "./workflow";
import type { JobStatus } from "./engine";

export const starter = `name: Learn CI
on: push

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: npm run lint
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm test
  build:
    needs: lint
    runs-on: ubuntu-latest
    steps:
      - run: npm run build
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "Ready"
`;

type DraftJob = {
  id: string;
  needs: string[];
  duration: number;
  steps: string[];
  line: number;
  mainOnly: boolean;
};
export const issues = {
  en: {
    size: "Use up to 32,000 characters.",
    syntax: "Invalid YAML",
    jobs: "Define 1–24 jobs under jobs.",
    id: "Invalid job ID",
    runner: "Expected runs-on and a non-empty steps list",
    step: "Each step needs either run or uses",
    needs: "Use a job ID or a list of unique IDs for needs",
    missing: "Unknown dependency",
    cycle: "Circular dependency",
    condition: "Unsupported job condition",
    alias: "Aliases or unsupported tags are not supported",
  },
  ru: {
    size: "Допустимо до 32 000 символов.",
    syntax: "Ошибка YAML",
    jobs: "Опишите от 1 до 24 заданий в jobs.",
    id: "Недопустимый ID задания",
    runner: "Укажите runs-on и непустой список steps",
    step: "Каждому шагу нужен либо run, либо uses",
    needs: "В needs укажите ID или список уникальных ID",
    missing: "Неизвестная зависимость",
    cycle: "Циклическая зависимость",
    condition: "Условие задания не поддерживается",
    alias: "Ссылки YAML и нестандартные теги не поддерживаются",
  },
};
type Problem = { issue: keyof typeof issues.en; line: number; detail: string };
type Result = Problem | { levels: DraftJob[][] };
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function parseWorkflow(text: string): Result {
  const counter = new LineCounter();
  function error(issue: Problem["issue"], line = 1, detail = ""): Problem {
    return { issue, line, detail };
  }
  if (text.length > 32000) return error("size");
  try {
    const doc = parseDocument(text, {
      lineCounter: counter,
      prettyErrors: false,
    });
    const problem = doc.errors[0] ?? doc.warnings[0];
    if (problem)
      return error(
        "syntax",
        counter.linePos(problem.pos[0]).line,
        problem.message,
      );
    function at(...path: (string | number)[]) {
      const node = doc.getIn(["jobs", ...path], true);
      return node &&
        typeof node === "object" &&
        "range" in node &&
        Array.isArray(node.range)
        ? counter.linePos(node.range[0]).line
        : 1;
    }
    const input: unknown = doc.toJS({ maxAliasCount: 0 });
    if (!object(input) || !object(input.jobs)) return error("jobs");
    const entries = Object.entries(input.jobs);
    if (!entries.length || entries.length > 24) return error("jobs", at());
    const jobs: DraftJob[] = [];
    for (const [id, job] of entries) {
      const line = at(id);
      if (!/^[a-zA-Z_][\w-]*$/.test(id)) return error("id", line, id);
      if (
        !object(job) ||
        typeof job["runs-on"] !== "string" ||
        !job["runs-on"].trim() ||
        !Array.isArray(job.steps) ||
        !job.steps.length
      )
        return error("runner", line, id);
      const steps: string[] = [];
      for (const [i, step] of job.steps.entries()) {
        if (
          !object(step) ||
          !("run" in step || "uses" in step) ||
          ("run" in step && "uses" in step)
        )
          return error("step", at(id, "steps", i), id);
        const action = step.run ?? step.uses;
        if (typeof action !== "string" || !action.trim())
          return error("step", at(id, "steps", i), id);
        steps.push(typeof step.name === "string" ? step.name : action);
      }
      const needs =
        job.needs === undefined
          ? []
          : Array.isArray(job.needs)
            ? job.needs
            : [job.needs];
      if (
        needs.some((key) => typeof key !== "string") ||
        new Set(needs).size !== needs.length
      )
        return error("needs", at(id, "needs"), id);
      for (const key of needs)
        if (!Object.prototype.hasOwnProperty.call(input.jobs, key))
          return error("missing", at(id, "needs"), id + " → " + key);
      if (
        job.if !== undefined &&
        job.if !==
          "github.event_name != 'pull_request' && github.ref == 'refs/heads/main'" &&
        job.if !== "github.ref == 'refs/heads/main'"
      )
        return error("condition", at(id, "if"), id);
      jobs.push({
        id,
        line,
        steps,
        needs,
        duration: steps.length,
        mainOnly: job.if !== undefined,
      });
    }
    try {
      return { levels: dependencyLevels(jobs) };
    } catch (e) {
      if (e instanceof DependencyCycle)
        return error("cycle", at(e.path[0], "needs"), e.path.join(" → "));
      throw e;
    }
  } catch {
    return error("alias");
  }
}

export function schedule(
  levels: DraftJob[][],
  branch: string,
  fail: string | null,
) {
  const finish = new Map<string, number>();
  const unavailable = new Set<string>();
  const jobs = levels.flat().map((job) => {
    const start = Math.max(0, ...job.needs.map((id) => finish.get(id)!));
    const blocked = job.needs.some((id) => unavailable.has(id));
    const skipped = job.mainOnly && branch !== "main";
    const result = blocked
      ? "blocked"
      : skipped
        ? "skipped"
        : job.id === fail
          ? "failed"
          : "success";
    const end = start + (blocked || skipped ? 0 : job.duration);
    finish.set(job.id, end);
    if (result !== "success") unavailable.add(job.id);
    return { ...job, start, end, result } as const;
  });
  return { jobs, duration: Math.max(0, ...finish.values()) };
}
export function statusAt(
  job: ReturnType<typeof schedule>["jobs"][number],
  second: number | null,
  stopped: boolean,
): JobStatus {
  if (second === null) return "idle";
  if (second >= job.end) return job.result;
  if (stopped) return "cancelled";
  return second >= job.start ? "running" : "idle";
}
