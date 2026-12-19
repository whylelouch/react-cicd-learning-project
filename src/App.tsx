import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Activity,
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
import { canDeploy } from "./pipeline";

import { messages, type Language } from "./i18n";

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
    name: "Test",
    icon: FlaskConical,
    color: "#f2c362",
    command: "vitest run",
    info: "test",
    result: "TypeScript OK • 3 tests passed",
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

function GitHubMenu({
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
    [bug, setBug] = useState(false),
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
    if (
      (result === "success" &&
        ((branch === "main" && [0, 3].includes(progress)) ||
          (branch !== "main" && progress === 1))) ||
      (progress === 2 && result === "failed")
    )
      advance();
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
    if (next % 2) return;
    const list = [...logs, `✓ ${stages[active].result}`];
    if (active === 2 && bug)
      finish(
        "failed",
        [
          ...logs,
          "✗ FAIL canDeploy: expected false, received true",
          "✗ Build and Deploy blocked",
        ],
        next,
      );
    else if (active === 4) finish("success", list, next);
    else if (active === 3 && !canDeploy(branch, true))
      finish("success", [...list, "→ Deploy skipped: not main"], next);
    else write([...list, `$ ${stages[active + 1].command}`]);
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
                setBug(false);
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
            {stages.map(({ name, icon: Icon, color, command }, i) => {
              const skipped = done && i === 4 && branch !== "main",
                bad = (failed || bug) && i === 2,
                pass = i < active && !bad,
                live = running && active === i;
              return (
                <button
                  className={
                    "stage " + (pass ? "pass " : "") + (live ? "live" : "")
                  }
                  key={name}
                  style={{ color }}
                  onClick={() => open(name)}
                >
                  <div className="tile">
                    <Icon size={33} strokeWidth={1.8} />
                    {(bad || pass || live || skipped) && (
                      <span className={bad ? "bad" : ""}>
                        {live ? (
                          <LoaderCircle className="animate-spin" />
                        ) : bad ? (
                          <X />
                        ) : pass ? (
                          <Check />
                        ) : (
                          "–"
                        )}
                      </span>
                    )}
                  </div>
                  <strong>{name}</strong>
                  <small>{skipped ? t.skipped : command}</small>
                  {i < 4 && (
                    <div className="link">
                      <ChevronRight size={17} />
                    </div>
                  )}
                </button>
              );
            })}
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
          <article
            className="panel"
            role="dialog"
            aria-modal
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bar">
              <h2>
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
                  {stage.name === "Test" && (
                    <button
                      className="primary"
                      disabled={running}
                      onClick={() => {
                        setBug(!bug);
                        reset();
                        open("");
                      }}
                    >
                      {bug ? t.fix : t.fail}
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
          </article>
        </div>
      )}
    </>
  );
}
