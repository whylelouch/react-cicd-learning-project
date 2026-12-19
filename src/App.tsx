import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Activity,
  ScanLine,
  Braces,
  MonitorCheck,
  ArrowUpRight,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleStop,
  Clock3,
  Copy,
  Download,
  FileCode2,
  FlaskConical,
  GitBranch,
  GitFork,
  BookMarked,
  GitPullRequest,
  History,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  Rocket,
  SquareTerminal,
  Target,
  Globe2,
  Trash2,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import workflow from "../.github/workflows/pipeline.yml?raw";
import { canDeploy, completesTask } from "./pipeline";

import { messages, type Language } from "./i18n";

const matrix = ["Ubuntu 22", "Ubuntu 24", "Windows 22", "Windows 24"];
const stages = [
  {
    name: "Checkout",
    icon: GitPullRequest,
    color: "#ae91ff",
    command: "actions/checkout",
    info: "checkout",
    result: "Repository checked out",
  },
  {
    name: "Install",
    icon: Download,
    color: "#67afff",
    command: "npm ci",
    info: "install",
    result: "Dependencies installed",
  },
  {
    name: "Linting",
    icon: ScanLine,
    color: "#6ae1c7",
    command: "eslint . && prettier . --check",
    info: "lint",
    result: "ESLint + Prettier passed",
  },
  {
    name: "TypeCheck",
    icon: Braces,
    color: "#78baff",
    command: "tsc --noEmit",
    info: "types",
    result: "TypeScript passed",
  },
  {
    name: "Unit Tests",
    icon: FlaskConical,
    color: "#f2c362",
    command: "vitest run --coverage",
    info: "test",
    result: "Tests and coverage passed",
  },
  {
    name: "Build",
    icon: Box,
    color: "#f58fa9",
    command: "npm run build",
    info: "build",
    result: "Production build created in dist/",
  },
  {
    name: "E2E Tests",
    icon: MonitorCheck,
    color: "#b69bff",
    command: "npx playwright test",
    info: "e2e",
    result: "Playwright + axe-core passed",
  },
  {
    name: "Deploy",
    icon: Rocket,
    color: "#5ce7ac",
    command: "GitHub Pages",
    info: "deploy",
    result: "Deployment successful (simulation)",
  },
];
const tasks = [
  ["first", "firstBody", "firstHint"],
  ["branchTask", "branchBody", "branchHint"],
  ["breakTask", "breakBody", "breakHint"],
  ["fixTask", "fixBody", "fixHint"],
  ["readTask", "readBody", "readHint"],
];
const initial = [
  "CI/CD Learning Project CLI v1.0.0",
  "initialized",
  "ready",
  "start",
];
type Run = {
  branch: string;
  time: string;
  status: string;
  duration: number;
  logs: string[];
};
const time = (n: number) => `00:${String(n).padStart(2, "0")}`;
function Github() {
  return (
    <svg viewBox="0 0 16 16" width="19" height="19" fill="currentColor">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.39v-1.49c-2.23.48-2.7-.95-2.7-.95-.36-.92-.89-1.16-.89-1.16-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.88.31-1.59.82-2.15-.08-.2-.35-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.43 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.88 3.75-3.66 3.95.29.25.55.74.55 1.49v2.21c0 .22.15.46.55.39A8 8 0 0 0 8 0" />
    </svg>
  );
}
const repository = "https://github.com/whylelouch/react-cicd-learning-project";
const archive = "./ci-cd-learning-project.zip";

export function GitHubMenu({
  language,
  onGuide,
}: {
  language: Language;
  onGuide: () => void;
}) {
  const t = messages[language];
  const [expanded, setExpanded] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node))
        setExpanded(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded]);

  function close() {
    setExpanded(false);
    trigger.current?.focus();
  }

  return (
    <div
      className="github-menu"
      ref={container}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setExpanded(false);
      }}
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") close();
      }}
    >
      <button
        ref={trigger}
        className="github outlineBtn"
        aria-label="GitHub"
        aria-expanded={expanded}
        aria-controls="github-links"
        onClick={() => setExpanded((value) => !value)}
      >
        <Github /> <span>GitHub</span> <ChevronDown size={15} />
      </button>
      <div id="github-links" className="github-links" hidden={!expanded}>
        <a href={repository} target="_blank" rel="noreferrer" onClick={close}>
          <BookMarked size={17} /> {t.viewRepo} <ArrowUpRight size={15} />
        </a>
        <a href={archive} download onClick={close}>
          <Download size={17} /> {t.download}
        </a>
        <a
          href={`${repository}/fork`}
          target="_blank"
          rel="noreferrer"
          onClick={close}
        >
          <GitFork size={17} /> {t.fork} <ArrowUpRight size={15} />
        </a>
        <hr />
        <button
          onClick={() => {
            close();
            onGuide();
          }}
        >
          <BookOpen size={17} /> {t.github} <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() =>
    localStorage.getItem("language") === "ru" ? "ru" : "en",
  );
  const t = messages[language];
  function translate(key: string) {
    if (Object.prototype.hasOwnProperty.call(t, key))
      return t[key as keyof typeof t];
    // Older runs saved status labels and stop messages in Russian.
    const legacy = (Object.keys(messages.ru) as (keyof typeof t)[]).find(
      (k) => messages.ru[k] === key,
    );
    return legacy ? t[legacy] : key;
  }
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("language", language);
  }, [language]);
  const [branch, branchSet] = useState("main"),
    [bug, setBug] = useState(""),
    [target, setTarget] = useState(matrix[0]),
    [status, setStatus] = useState("idle"),
    [seconds, tick] = useState(0);
  const [logs, write] = useState(initial),
    [yaml, showYaml] = useState(false),
    [modal, open] = useState(""),
    [hint, toggleHint] = useState(false),
    [copied, copy] = useState(false);
  const [progress, setProgress] = useState(() =>
      Number(localStorage.getItem("progress") || 0),
    ),
    [runs, save] = useState<Run[]>(() =>
      JSON.parse(localStorage.getItem("runs") || "[]"),
    );
  const consoleRef = useRef<HTMLDivElement>(null);
  const running = status === "running",
    active = Math.floor(seconds / 2),
    failed = status === "failed",
    done = status === "success",
    task = tasks[progress],
    stage = stages.find((s) => s.name === modal);
  function advance() {
    setProgress(progress + 1);
    toggleHint(false);
  }
  function reset() {
    setStatus("idle");
    tick(0);
    write(initial);
    showYaml(false);
  }
  function finish(result: string, list: string[], duration: number) {
    setStatus(result);
    write(list);
    save(
      [
        {
          branch,
          status: result,
          duration,
          logs: list,
          time: new Date().toISOString(),
        },
        ...runs,
      ].slice(0, 20),
    );
    if (completesTask(progress, branch, result)) advance();
  }
  useEffect(() => {
    localStorage.setItem("progress", String(progress));
    localStorage.setItem("runs", JSON.stringify(runs));
  }, [progress, runs]);
  useEffect(() => {
    if (consoleRef.current)
      consoleRef.current.scrollTop = yaml ? 0 : consoleRef.current.scrollHeight;
  }, [logs, yaml]);
  const onTick = useEffectEvent(() => {
    const next = seconds + 1;
    tick(next);
    const results = (start: number) =>
      matrix
        .slice(start, start + 2)
        .map(
          (env) =>
            `${env === bug ? "✗" : "✓"} Vitest • ${env.replace(" ", " / Node ")}`,
        );
    if (next === 5) {
      write([...logs, `✓ ${stages[2].result}`, ...results(0)]);
      return;
    }
    if (next % 2) return;
    const list = [...logs];
    if (next === 6) {
      list.push(`✓ ${stages[3].result}`, ...results(2));
      if (matrix.includes(bug)) {
        finish(
          "failed",
          [
            ...list,
            "✗ FAIL canDeploy: expected false, received true",
            "✗ Build, E2E and Deploy blocked",
          ],
          next,
        );
        return;
      }
    }
    if (next === 10 && bug === "E2E") {
      finish(
        "failed",
        [...list, "✗ Playwright: browser assertion failed", "✗ Deploy blocked"],
        next,
      );
      return;
    }
    const index = active < 2 ? active : active + 2;
    list.push(`✓ ${stages[index].result}`);
    if (next === 12) finish("success", list, next);
    else if (next === 10 && !canDeploy(branch, true))
      finish("success", [...list, "→ Deploy skipped: not main"], next);
    else if (next === 4)
      write([
        ...list,
        ...stages.slice(2, 5).map((job) => `$ ${job.command}`),
        "→ Node 22 / 24 × Ubuntu / Windows • fail-fast: false",
      ]);
    else
      write([
        ...list,
        ...(next === 8 ? ["→ Download build artifact: dist/"] : []),
        `$ ${stages[index + 1].command}`,
      ]);
  });
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => onTick(), 1000);
    return () => clearTimeout(timer);
  }, [running, seconds]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") open("");
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  function node(i: number) {
    const { name, icon: Icon, color, command } = stages[i];
    const parallel = i >= 2 && i <= 4;
    const phase = parallel ? 2 : i > 4 ? i - 2 : i;
    const skipped =
      (done && i === 7 && branch !== "main") || (failed && phase >= active);
    const bad = (i === 4 && matrix.includes(bug)) || (i === 6 && bug === "E2E");
    const complete = active > phase || (i === 2 && seconds >= 5);
    const pass = complete && !bad;
    const live = running && phase === active && !complete;
    const state = skipped
      ? t.skipped
      : pass
        ? t.success
        : live
          ? t.running
          : bad && complete
            ? t.failed
            : bad
              ? t.failureSet
              : t.idle;
    return (
      <button
        key={name}
        className={`stage ${pass ? "pass" : ""} ${live ? "live" : ""} ${parallel ? "check-job" : ""} ${skipped ? "blocked" : ""}`}
        style={{ color }}
        onClick={() => open(name)}
        aria-label={`${name} · ${state}`}
      >
        <div className="tile">
          <Icon size={parallel ? 21 : 32} strokeWidth={1.8} />
          {(bad || pass || live || skipped) && (
            <span className={bad && !live && !skipped ? "bad" : ""}>
              {skipped ? (
                "–"
              ) : live ? (
                <LoaderCircle className="animate-spin" />
              ) : bad ? (
                <X />
              ) : (
                <Check />
              )}
            </span>
          )}
        </div>
        <strong>{name}</strong>
        {i === 4 ? (
          <div className="matrix">
            {matrix.map((env, k) => {
              const ready = seconds >= (k < 2 ? 5 : 6);
              const broken = bug === env;
              return (
                <span
                  key={env}
                  className={
                    ready ? (broken ? "red" : "green") : live ? "working" : ""
                  }
                >
                  {ready ? (broken ? "✗" : "✓") : live ? "◌" : "·"}{" "}
                  {env.replace(" ", " / ")}
                </span>
              );
            })}
          </div>
        ) : (
          <small>
            {skipped
              ? t.skipped
              : i === 2
                ? "ESLint + Prettier"
                : i === 6
                  ? "Playwright + axe"
                  : command}
          </small>
        )}
        {[0, 5, 6].includes(i) && (
          <div className="link">
            <ChevronRight size={17} />
          </div>
        )}
      </button>
    );
  }
  const selected = runs[Number(modal.split("#")[1])];
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="logo">
            <svg
              viewBox="0 0 46 32"
              width="44"
              height="32"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M27 11 30 8C40-2 51 20 38 25 27 29 18 1 8 7-3 13 6 34 17 23L20 20"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path d="m13 18 10-2-2 10" fill="currentColor" />
            </svg>
            <div>
              CI/CD <span>Learning Project</span>
            </div>
          </div>
          <nav>
            {[
              [Workflow, "simulator"],
              [History, "history"],
              [BookOpen, "guide"],
            ].map(([I, label]) => (
              <button
                key={translate(String(label))}
                className={
                  modal === label ||
                  (!["history", "guide"].includes(modal) &&
                    label === "simulator")
                    ? "current"
                    : ""
                }
                onClick={() => open(label === "simulator" ? "" : String(label))}
              >
                <I size={17} />
                {translate(String(label))}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <div className="languages">
              <Globe2 size={16} aria-hidden="true" />
              {(["en", "ru"] as const).map((lang) => (
                <button
                  key={lang}
                  lang={lang}
                  aria-label={lang === "en" ? "English" : "Русский"}
                  aria-pressed={language === lang}
                  onClick={() => setLanguage(lang)}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            <GitHubMenu language={language} onGuide={() => open("github")} />
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="intro flex justify-between items-center gap-6">
          <div>
            <div className="flex items-center gap-4">
              <h1>{t.title}</h1>
              <span className="react">
                <svg
                  width="19"
                  height="19"
                  viewBox="-13 -13 26 26"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.4"
                >
                  <circle r="2" fill="currentColor" />
                  {[0, 60, 120].map((n) => (
                    <ellipse
                      key={n}
                      rx="12"
                      ry="4.6"
                      transform={`rotate(${n})`}
                    />
                  ))}
                </svg>
                React
              </span>
            </div>
            <p>{t.subtitle}</p>
          </div>
          <div className="flex gap-3">
            <button
              title={t.reset}
              disabled={running}
              className="reset outlineBtn"
              onClick={() => {
                reset();
                setBug("");
                branchSet("main");
              }}
            >
              <RotateCcw size={19} />
            </button>
            <button
              className="primary"
              onClick={() => {
                if (running) finish("stopped", [...logs, "stopLog"], seconds);
                else {
                  reset();
                  setStatus("running");
                  write([`→ ${branch} • simulation`, "$ actions/checkout"]);
                }
              }}
            >
              {running ? (
                <CircleStop size={19} />
              ) : (
                <Play size={17} fill="currentColor" />
              )}
              {running ? t.stop : t.run}
            </button>
          </div>
        </section>
        <section className="panel">
          <div className="bar">
            <div className="group">
              <Workflow size={20} />
              <b>{t.pipeline}</b>
              <label>
                <GitBranch size={15} />
                {branch}
                <ChevronDown size={14} />
                <select
                  aria-label={t.branch}
                  disabled={running}
                  value={branch}
                  onChange={(e) => {
                    branchSet(e.target.value);
                    reset();
                  }}
                >
                  <option>main</option>
                  <option>feature/demo</option>
                </select>
              </label>
            </div>
            <div className="group">
              <span
                className={
                  "badge " + (failed ? "red" : running || done ? "green" : "")
                }
              >
                <i />
                {translate(status)}
              </span>
              <span className="timer">
                <Clock3 size={16} />
                {time(seconds)}
              </span>
            </div>
          </div>
          <div className="graph">
            {node(0)}
            {node(1)}
            <div className="fork">
              <div className="parallel">
                <div className="parallel-title">
                  <GitFork size={14} />
                  {t.parallel}
                  <span>Node 22 / 24</span>
                </div>
                {node(2)}
                {node(3)}
                {node(4)}
              </div>
            </div>
            {node(5)}
            {node(6)}
            {node(7)}
          </div>
        </section>
        <div className="lower">
          <section className="panel terminal">
            <div className="bar">
              <div className="flex h-full">
                <button
                  className={!yaml ? "on" : ""}
                  onClick={() => showYaml(false)}
                >
                  <SquareTerminal size={18} />
                  {t.terminal}
                </button>
                <button
                  className={yaml ? "on" : ""}
                  onClick={() => {
                    showYaml(true);
                    if (progress === 4) advance();
                  }}
                >
                  <FileCode2 size={17} />
                  pipeline.yml
                </button>
              </div>
              <div className="group">
                <button
                  title={t.copy}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        yaml ? workflow : logs.map(translate).join("\n"),
                      );
                      copy(true);
                      setTimeout(() => copy(false), 1600);
                    } catch {
                      open("manual");
                    }
                  }}
                >
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                </button>
                {!yaml && (
                  <button
                    title={t.clear}
                    disabled={running}
                    onClick={() => write([])}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            </div>
            <div className="output" ref={consoleRef}>
              {yaml ? (
                <pre>{workflow}</pre>
              ) : (
                <>
                  {logs.map((line, i) => (
                    <div
                      key={i}
                      className={
                        line.startsWith("✗")
                          ? "red"
                          : line.startsWith("✓") ||
                              (logs === initial && i === 0)
                            ? "green"
                            : ""
                      }
                    >
                      <em>{i + 1}</em>
                      {logs === initial && (
                        <span className={i === 3 ? "blue" : "green"}>
                          {["$", "✓", "✓", "→"][i]}{" "}
                        </span>
                      )}
                      {translate(line)}
                    </div>
                  ))}
                  <div>
                    <em>{logs.length + 1}</em>
                    <span className="green">$ </span>
                    <span className="cursor" />
                  </div>
                </>
              )}
            </div>
          </section>
          <section className="panel practice">
            <div className="bar">
              <div className="group">
                <Target size={20} className="green" />
                <b>{t.practice}</b>
              </div>
              <span className="count">{progress} / 5</span>
            </div>
            <div className="lesson">
              <div className="segments">
                {tasks.map((_, i) => (
                  <i key={i} className={i <= progress ? "lit" : ""} />
                ))}
              </div>
              <h2>
                {task ? `${progress + 1}. ${translate(task[0])}` : t.complete}
              </h2>
              <p>{task ? translate(task[1]) : t.next}</p>
              {task ? (
                <>
                  <button className="hint" onClick={() => toggleHint(!hint)}>
                    <Lightbulb size={17} />
                    {hint ? t.hide : t.hint}
                    <ChevronDown
                      size={15}
                      className={hint ? "rotate-180" : ""}
                    />
                  </button>
                  {hint && <p>{translate(task[2])}</p>}
                </>
              ) : (
                <button
                  className="hint"
                  onClick={() => {
                    setProgress(0);
                    reset();
                  }}
                >
                  {t.restart}
                </button>
              )}
            </div>
          </section>
        </div>
        <footer>
          <span>
            <Activity size={15} /> {t.local}
          </span>
          <span>
            <Zap size={14} /> GitHub Actions
          </span>
        </footer>
      </main>
      {modal && (
        <div className="overlay" onClick={() => open("")}>
          <div
            className="panel"
            role="dialog"
            aria-modal
            aria-labelledby="dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bar">
              <h2 id="dialog-title">
                {selected
                  ? `${t.runLabel} #${Number(modal.split("#")[1]) + 1}`
                  : translate(modal)}
              </h2>
              <button autoFocus aria-label={t.close} onClick={() => open("")}>
                <X size={20} />
              </button>
            </div>
            <div className="body">
              {stage && (
                <>
                  <code>{stage.command}</code>
                  <p>{translate(stage.info)}</p>
                  {stage.info === "test" && (
                    <label className="target">
                      {t.environment}
                      <select
                        disabled={running || !!bug}
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                      >
                        {matrix.map((env) => (
                          <option value={env} key={env}>
                            {env.replace(" ", " / Node ")}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {(stage.info === "test" || stage.info === "e2e") && (
                    <button
                      className="primary"
                      disabled={
                        running ||
                        (!!bug &&
                          (stage.info === "test"
                            ? bug === "E2E"
                            : bug !== "E2E"))
                      }
                      onClick={() => {
                        setBug(
                          bug ? "" : stage.info === "test" ? target : "E2E",
                        );
                        reset();
                        open("");
                      }}
                    >
                      {(
                        stage.info === "test"
                          ? matrix.includes(bug)
                          : bug === "E2E"
                      )
                        ? t.fix
                        : t.fail}
                    </button>
                  )}
                </>
              )}
              {modal === "history" &&
                (!runs.length ? (
                  <p>{t.empty}</p>
                ) : (
                  runs.map((r, i) => (
                    <button
                      className="row"
                      key={i}
                      onClick={() => open(`run #${i}`)}
                    >
                      {r.time.endsWith("Z")
                        ? new Date(r.time).toLocaleString(language)
                        : r.time}{" "}
                      · {r.branch} · {translate(r.status)} · {r.duration}{" "}
                      {t.seconds} <ChevronRight size={16} />
                    </button>
                  ))
                ))}
              {selected && (
                <>
                  <pre>{selected.logs.map(translate).join("\n")}</pre>
                  <button className="hint" onClick={() => open("history")}>
                    {t.back}
                  </button>
                </>
              )}
              {modal === "guide" && (
                <>
                  <b>{t.ci}</b>
                  <p>{t.ciBody}</p>
                  <b>{t.cd}</b>
                  <p>{t.cdBody}</p>
                  <b>Workflow → Job → Step</b>
                  <p>{t.structure}</p>
                  {stages.map((s) => (
                    <button
                      key={s.name}
                      className="row"
                      onClick={() => open(s.name)}
                    >
                      {s.name}
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </>
              )}
              {modal === "github" && (
                <>
                  <p>{t.source}</p>
                  <a className="primary" href={archive} download>
                    <Download size={18} />
                    {t.download}
                  </a>
                  <p>{t.create}</p>
                  <p>{t.pages}</p>
                  <p>{t.push}</p>
                  <a
                    className="hint"
                    href="https://github.com/new"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t.repo} <ArrowUpRight size={16} />
                  </a>
                </>
              )}
              {modal === "manual" && (
                <pre>{yaml ? workflow : logs.map(translate).join("\n")}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
