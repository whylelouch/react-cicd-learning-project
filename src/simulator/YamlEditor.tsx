import { useEffect, useRef, useState } from "react";
import {
  Play,
  Square,
  RotateCcw,
  Download,
  FileCode2,
  TriangleAlert,
  Check,
} from "lucide-react";
import workflow from "../../.github/workflows/pipeline.yml?raw";
import { messages, type Language } from "../i18n";
import {
  starter,
  parseWorkflow,
  issues,
  schedule,
  statusAt,
} from "./yamlModel";
import "./yamlEditor.css";

const copy = {
  en: {
    exercise: "Exercise",
    project: "Project copy",
    reset: "Reset draft",
    download: "Download YAML",
    edit: "YAML source",
    run: "Run YAML",
    graph: "Dependency graph",
    valid: "Valid model",
    line: "Line",
    hint: "Make build wait for both lint and test. Then run the workflow.",
    done: "Both checks gate build.",
    pass: "Exercise complete",
    fail: "Simulate failure",
    fix: "Remove failure",
    none: "No dependencies",
    note: "Local simulation only. Each step takes 1 s. Commands never execute. Triggers, matrices, expressions and step conditions are not evaluated. Supports the project’s main-only deploy condition.",
    memory: "Drafts last until reload.",
    waiting: "Fix the YAML to preview the graph.",
    steps: "Steps",
    jobs: "Jobs",
    stop: "Stop YAML",
    jump: "Go to line",
  },
  ru: {
    exercise: "Задание",
    project: "Копия проекта",
    reset: "Сбросить черновик",
    download: "Скачать YAML",
    edit: "Исходный код YAML",
    run: "Запустить YAML",
    graph: "Граф зависимостей",
    valid: "Модель корректна",
    line: "Строка",
    hint: "Сделайте так, чтобы build ждал и lint, и test. Затем запустите workflow.",
    done: "Обе проверки включены в needs для build.",
    pass: "Задание выполнено",
    fail: "Имитировать ошибку",
    fix: "Снять ошибку",
    none: "Нет зависимостей",
    note: "Локальная симуляция. Шаг занимает 1 с. Команды не выполняются. Триггеры, матрицы, выражения и условия шагов не вычисляются. Поддерживается условие деплоя из main, как в проекте.",
    memory: "Черновики хранятся до перезагрузки.",
    waiting: "Исправьте YAML для просмотра графа.",
    steps: "Шаги",
    jobs: "Заданий",
    stop: "Остановить YAML",
    jump: "Перейти к строке",
  },
};
export const initialDrafts = {
  mode: "example" as "example" | "project",
  example: starter,
  project: workflow,
};
type Drafts = typeof initialDrafts;
type Props = {
  language: Language;
  branch: string;
  drafts: Drafts;
  setDrafts: (drafts: Drafts) => void;
};

function highlight(line: string) {
  const key = line.match(/^(\s*(?:-\s+)?)([\w.-]+:)(.*)$/);
  if (line.trimStart().startsWith("#"))
    return <span className="yc-comment">{line}</span>;
  return key ? (
    <>
      {key[1]}
      <span className="yc-key">{key[2]}</span>
      {key[3]}
    </>
  ) : (
    line
  );
}
function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/yaml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "pipeline.yml";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function YamlEditor({ language, branch, drafts, setDrafts }: Props) {
  const c = copy[language],
    t = messages[language];
  const { mode } = drafts,
    text = drafts[mode];
  const source = useRef<HTMLTextAreaElement>(null),
    paint = useRef<HTMLPreElement>(null),
    gutter = useRef<HTMLPreElement>(null);
  const [selected, select] = useState("build");
  const [fail, setFail] = useState<string | null>(null);
  const [second, tick] = useState<number | null>(null);
  const [stopped, stop] = useState(false);
  const result = parseWorkflow(text);
  const levels = "levels" in result ? result.levels : [];
  const problem = "issue" in result ? result : null;
  const plan = schedule(levels, branch, fail);
  const running = second !== null && !stopped && second < plan.duration;
  const current = plan.jobs.find((j) => j.id === selected) ?? plan.jobs[0];
  const lines = text.split("\n");
  const build = plan.jobs.find((j) => j.id === "build");
  const solved = build?.needs.includes("lint") && build.needs.includes("test");
  const passed =
    build?.result === "success" &&
    !plan.jobs.some((j) => j.result === "failed");
  const finished = second !== null && !running && !stopped;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => tick((n) => (n ?? 0) + 1), 1000);
    return () => clearTimeout(timer);
  }, [running, second]);
  function reset() {
    tick(null);
    stop(false);
    setFail(null);
  }
  function update(next: Drafts) {
    reset();
    setDrafts(next);
  }
  function go(line: number) {
    const el = source.current;
    if (!el) return;
    const offset =
      lines.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    el.focus();
    el.setSelectionRange(offset, offset + (lines[line - 1]?.length ?? 0));
    el.scrollTop = Math.max(0, (line - 3) * 21);
  }
  const columns = Math.max(1, ...levels.map((l) => l.length));
  const width = columns * 134;
  const positions = new Map(
    levels.flatMap((level, y) =>
      level.map(
        (job, x) =>
          [
            job.id,
            {
              x: width / 2 + (x - (level.length - 1) / 2) * 134,
              y: 16 + y * 84,
            },
          ] as const,
      ),
    ),
  );
  return (
    <div className="yaml-lab">
      <div className="yc-tools">
        <div>
          {(["example", "project"] as const).map((key) => (
            <button
              key={key}
              disabled={running}
              aria-pressed={mode === key}
              onClick={() => {
                update({ ...drafts, mode: key });
                select("build");
              }}
            >
              {key === "example" ? c.exercise : c.project}
            </button>
          ))}
        </div>
        <button
          disabled={running || text === initialDrafts[mode]}
          onClick={() => update({ ...drafts, [mode]: initialDrafts[mode] })}
        >
          <RotateCcw size={15} />
          {c.reset}
        </button>
        <button disabled={!text.trim()} onClick={() => download(text)}>
          <Download size={15} />
          {c.download}
        </button>
      </div>
      {mode === "example" && (
        <p className="yc-task">
          {!solved ? c.hint : finished && passed ? c.pass : c.done}
        </p>
      )}
      <div className="yc-layout">
        <div>
          <div className="yc-caption">
            <span>
              <FileCode2 size={16} />
              pipeline.yml
            </span>
            <span>{branch}</span>
          </div>
          <div className="yc-source">
            <pre ref={gutter} aria-hidden="true">
              {lines.map((_, i) => (
                <span
                  key={i}
                  className={problem?.line === i + 1 ? "yc-error" : ""}
                >
                  {i + 1}
                  {"\n"}
                </span>
              ))}
            </pre>
            <pre ref={paint} aria-hidden="true">
              {lines.map((line, i) => (
                <span key={i}>
                  {highlight(line)}
                  {"\n"}
                </span>
              ))}
            </pre>
            <textarea
              ref={source}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label={c.edit}
              aria-invalid={!!problem}
              aria-describedby="yc-diagnostic"
              wrap="off"
              readOnly={running}
              value={text}
              onChange={(e) => update({ ...drafts, [mode]: e.target.value })}
              onScroll={(e) => {
                if (paint.current && gutter.current) {
                  paint.current.scrollTop = gutter.current.scrollTop =
                    e.currentTarget.scrollTop;
                  paint.current.scrollLeft = e.currentTarget.scrollLeft;
                }
              }}
            />
          </div>
          <div id="yc-diagnostic" role="status">
            {problem ? (
              <button className="yc-error" onClick={() => go(problem.line)}>
                <TriangleAlert size={16} />
                {c.line} {problem.line} · {issues[language][problem.issue]}{" "}
                {problem.detail}
              </button>
            ) : (
              <span className="yc-valid">
                <Check size={16} />
                {c.valid} · {c.jobs} · {plan.jobs.length}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="yc-caption">
            <strong>{c.graph}</strong>
            <span>
              {second ?? 0} / {plan.duration} {t.seconds}
            </span>
          </div>
          {problem ? (
            <p>{c.waiting}</p>
          ) : (
            <>
              <div className="yc-scroll">
                <div
                  className="yc-graph"
                  style={{ width, height: levels.length * 84 }}
                >
                  <svg
                    aria-hidden="true"
                    width={width}
                    height={levels.length * 84}
                  >
                    {plan.jobs.map((job) =>
                      job.needs.map((id) => {
                        const a = positions.get(id)!,
                          b = positions.get(job.id)!;
                        return (
                          <path
                            key={id + ":" + job.id}
                            d={
                              b.y - a.y > 84
                                ? `M${a.x} ${a.y + 52} V${a.y + 66} H2 V${b.y - 14} H${b.x} V${b.y}`
                                : `M${a.x} ${a.y + 52} C${a.x} ${a.y + 72}, ${b.x} ${b.y - 20}, ${b.x} ${b.y}`
                            }
                            className={
                              current.id === id || current.id === job.id
                                ? "yc-edge"
                                : ""
                            }
                          />
                        );
                      }),
                    )}
                  </svg>
                  {plan.jobs.map((job) => {
                    const pos = positions.get(job.id)!;
                    const status = statusAt(job, second, stopped);
                    return (
                      <button
                        key={job.id}
                        style={{ left: pos.x - 61, top: pos.y }}
                        title={job.id}
                        aria-pressed={job.id === current.id}
                        data-status={status}
                        data-fail={job.id === fail}
                        onClick={() => select(job.id)}
                      >
                        <b>{job.id}</b>{" "}
                        <span>
                          {t[status]} · {job.duration} {t.seconds}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="yc-actions">
                <button
                  className="primary"
                  onClick={() => {
                    if (running) stop(true);
                    else {
                      tick(0);
                      stop(false);
                    }
                  }}
                >
                  {running ? <Square size={15} /> : <Play size={15} />}
                  {running ? c.stop : c.run}
                </button>
                <strong role="status">
                  {stopped
                    ? t.stopped
                    : running
                      ? t.running
                      : finished
                        ? plan.jobs.some((j) => j.result === "failed")
                          ? t.failed
                          : t.success
                        : ""}
                </strong>
              </div>
              <div className="yc-inspect">
                <button onClick={() => go(current.line)} title={c.jump}>
                  {current.id} · {c.line} {current.line}
                </button>
                <p>
                  {current.needs.length
                    ? "needs · " + current.needs.join(", ")
                    : c.none}
                </p>
                <strong>{c.steps}</strong>
                <ol>
                  {current.steps.map((step, i) => (
                    <li
                      key={i}
                      aria-current={
                        running &&
                        statusAt(current, second, stopped) === "running" &&
                        second === current.start + i
                          ? "step"
                          : undefined
                      }
                    >
                      {step}
                    </li>
                  ))}
                </ol>
                <button
                  className="outlineBtn"
                  disabled={running || current.result === "skipped"}
                  aria-pressed={fail === current.id}
                  onClick={() => {
                    reset();
                    setFail(fail === current.id ? null : current.id);
                  }}
                >
                  {fail === current.id ? c.fix : c.fail} · {current.id}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <p>
        {c.note} {c.memory}
      </p>
    </div>
  );
}
