import { useCodeQL } from "./simulator/CodeQLPanel";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleStop,
  Clock3,
  Copy,
  Download,
  FileCode2,
  GitBranch,
  GitFork,
  BookMarked,
  History,
  Lightbulb,
  Play,
  RotateCcw,
  SquareTerminal,
  Target,
  Globe2,
  Trash2,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import workflow from "../.github/workflows/pipeline.yml?raw";
import { completesTask } from "./pipeline";
import { engine, type Failure, type Simulation } from "./simulator/engine";
import { belowThreshold } from "./simulator/coverage";
import { newHistory, integrate, addCommit } from "./simulator/gitHistory";
import { PullRequest } from "./simulator/PullRequest";
import { useSimulatorStorage } from "./simulator/useSimulatorStorage";
import { capture } from "./simulator/history";
import { YamlEditor, initialDrafts } from "./simulator/YamlEditor";
import { RunHistory } from "./simulator/RunHistory";
import { RunReports } from "./simulator/RunReports";
import { jobs, matrix } from "./simulator/workflow";
import { PipelineView } from "./simulator/Timeline";
import { JobRelations } from "./simulator/PipelineGraph";

import { messages, type Language } from "./i18n";

const tasks = [
  ["first", "firstBody", "firstHint"],
  ["branchTask", "branchBody", "branchHint"],
  ["breakTask", "breakBody", "breakHint"],
  ["fixTask", "fixBody", "fixHint"],
  ["readTask", "readBody", "readHint"],
];
const initial = ["CI/CD Simulator v2.0", "initialized", "ready", "start"];
const time = (n: number) => `00:${String(n).padStart(2, "0")}`;
const scenarioKey = "simulator-scenario";
function readScenario(): { branch: string; failure: Failure | null } {
  const fallback = { branch: "main", failure: null };
  try {
    const saved = JSON.parse(sessionStorage.getItem(scenarioKey) || "null");
    if (saved?.branch !== "main" && saved?.branch !== "feature/demo")
      return fallback;
    const failure = saved.failure;
    if (
      failure !== null &&
      failure?.job !== "e2e" &&
      (failure?.job !== "unit" ||
        !matrix.some((env) => env.name === failure.environment))
    )
      return fallback;
    return { branch: saved.branch, failure };
  } catch {
    return fallback;
  }
}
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

function DeployQuestion({
  language,
  onCorrect,
}: {
  language: Language;
  onCorrect: () => void;
}) {
  const t = messages[language];
  const [feedback, setFeedback] = useState<"prFeedback" | "branchFeedback">();
  return (
    <fieldset className="deploy-question">
      <legend>{t.deployQuestion}</legend>
      <button onClick={() => setFeedback("prFeedback")}>{t.pullRequest}</button>
      <button onClick={onCorrect}>{t.manualMain}</button>
      <button onClick={() => setFeedback("branchFeedback")}>
        {t.manualFeature}
      </button>
      <div role="status">{feedback && t[feedback]}</div>
    </fieldset>
  );
}

export default function App() {
  const {
    language,
    setLanguage,
    progress,
    setProgress,
    runs,
    saveRun,
    temporary,
  } = useSimulatorStorage(tasks.length);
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
  }, [language]);
  const [scenario] = useState(readScenario);
  const [branch, branchSet] = useState(scenario.branch);
  const [git, setGit] = useState(newHistory);
  const conflict = branch !== "main" && git.sync === "conflict";
  const [failure, setFailure] = useState<Failure | null>(scenario.failure);
  useEffect(() => {
    try {
      sessionStorage.setItem(scenarioKey, JSON.stringify({ branch, failure }));
    } catch {
      // The simulator remains usable when session storage is unavailable.
    }
  }, [branch, failure]);
  const [target, setTarget] = useState(matrix[0].name);
  const [simulation, setSimulation] = useState<Simulation>({
    ...engine.idle,
    branch: scenario.branch,
    logs: initial,
  });
  const { status, seconds, logs } = simulation;
  const scan = useCodeQL();
  const lowCoverage = belowThreshold(simulation.coverage).length > 0;
  const [drafts, setDrafts] = useState(initialDrafts);
  const [yaml, showYaml] = useState(false),
    [modal, open] = useState(""),
    [hint, toggleHint] = useState(false),
    [copied, copy] = useState(false);
  const consoleRef = useRef<HTMLDivElement>(null);
  const running = status === "running",
    failed = status === "failed",
    done = status === "success",
    task = tasks[progress],
    stage = jobs.find((s) => s.name === modal);
  function advance() {
    setProgress(progress + 1);
    toggleHint(false);
  }
  function reset(
    coverage = simulation.coverage,
    nextBranch = branch,
    scores = simulation.scores,
  ) {
    setSimulation({
      ...engine.idle,
      branch: nextBranch,
      scores,
      coverage,
      logs: initial,
    });
    showYaml(false);
  }
  function startRun(nextBranch: string, nextFailure: Failure | null) {
    showYaml(false);
    scan.scan();
    branchSet(nextBranch);
    setFailure(nextFailure);
    setSimulation(
      engine.start(
        nextBranch,
        nextFailure,
        simulation.coverage,
        simulation.scores,
      ),
    );
  }
  function resetRun() {
    setGit(newHistory());
    scan.reset();
    setFailure(null);
    branchSet("main");
    reset(engine.idle.coverage, "main", engine.idle.scores);
  }
  function updateRun(next: Simulation) {
    setSimulation(next);
    if (next.status === "running" || next.status === "idle") return;
    const run = capture(next, new Date().toISOString());
    saveRun(run);
    if (completesTask(progress, next.branch, next.status, next.failure?.job))
      advance();
  }
  useEffect(() => {
    if (consoleRef.current)
      consoleRef.current.scrollTop = yaml ? 0 : consoleRef.current.scrollHeight;
  }, [logs, yaml]);
  const onTick = useEffectEvent(() => updateRun(engine.tick(simulation)));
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
        {temporary && (
          <p className="mt-4 text-amber-200" role="status">
            {t.temporaryStorage}
          </p>
        )}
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
              onClick={resetRun}
            >
              <RotateCcw size={19} />
            </button>
            <button
              className="primary"
              disabled={conflict}
              onClick={() => {
                if (running) updateRun(engine.stop(simulation));
                else startRun(branch, failure);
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
        <section className="panel pipeline-panel">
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
                    setGit(newHistory());
                    branchSet(e.target.value);
                    reset(simulation.coverage, e.target.value);
                  }}
                >
                  <option>main</option>
                  <option>feature/demo</option>
                </select>
              </label>
              <span className="pipeline-event">
                {branch === "main" ? "Push" : "Pull request → main"}
              </span>
            </div>
            <div className="group">
              <span
                role="status"
                aria-label={t.pipeline}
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
          <PipelineView
            language={language}
            run={simulation}
            failure={failure}
            open={open}
          />
          <RunReports
            scan={scan}
            run={simulation}
            language={language}
            failure={failure}
            changeCoverage={reset}
            changeScores={(scores) =>
              reset(simulation.coverage, branch, scores)
            }
          />
          <PullRequest
            language={language}
            run={simulation}
            failure={failure}
            git={git}
            change={setGit}
            startPR={(nextFailure) => {
              if (branch === "main") setGit(newHistory());
              else if (nextFailure !== failure)
                setGit(addCommit(git, nextFailure ? "fail" : "fix"));
              startRun("feature/demo", nextFailure);
            }}
            merge={() => {
              setGit(integrate(git));
              startRun("main", null);
            }}
          />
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
                  onClick={() => showYaml(true)}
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
                    onClick={() => setSimulation({ ...simulation, logs: [] })}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            </div>
            <div
              className="output"
              ref={consoleRef}
              role="region"
              aria-label={yaml ? "pipeline.yml" : t.terminal}
              tabIndex={0}
            >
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
              <span className="count">
                {progress} / {tasks.length}
              </span>
            </div>
            <div className="lesson">
              <div className="segments">
                {tasks.map((_, i) => (
                  <i key={i} className={i < progress ? "lit" : ""} />
                ))}
              </div>
              <h2>
                {task ? `${progress + 1}. ${translate(task[0])}` : t.complete}
              </h2>
              {task?.[0] === "readTask" && yaml ? (
                <DeployQuestion language={language} onCorrect={advance} />
              ) : (
                <p>{task ? translate(task[1]) : t.next}</p>
              )}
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
                  disabled={running}
                  onClick={() => {
                    setProgress(0);
                    resetRun();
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
            className={
              modal === "editor"
                ? "panel editor-dialog"
                : modal === "history"
                  ? "panel history-dialog"
                  : "panel"
            }
            role="dialog"
            aria-modal
            aria-labelledby="dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bar">
              <h2 id="dialog-title">{translate(modal)}</h2>
              <button autoFocus aria-label={t.close} onClick={() => open("")}>
                <X size={20} />
              </button>
            </div>
            <div className="body">
              {modal === "editor" && (
                <YamlEditor
                  language={language}
                  branch={branch}
                  drafts={drafts}
                  setDrafts={setDrafts}
                />
              )}
              {stage && (
                <>
                  <code>{stage.command}</code>
                  <p>{t[stage.id]}</p>
                  <JobRelations
                    job={stage}
                    language={language}
                    run={simulation}
                  />
                  {stage.id === "unit" && (
                    <label className="target">
                      {t.environment}
                      <select
                        disabled={running || !!failure}
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                      >
                        {matrix.map(({ name: env }) => (
                          <option value={env} key={env}>
                            {env.replace(" ", " / Node ")}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {(stage.id === "unit" || stage.id === "e2e") &&
                    (lowCoverage ? (
                      <p>{t.lowCoverage}</p>
                    ) : (
                      <button
                        className="primary"
                        disabled={
                          running ||
                          conflict ||
                          (failure !== null && failure.job !== stage.id)
                        }
                        onClick={() => {
                          if (branch !== "main")
                            setGit(addCommit(git, failure ? "fix" : "fail"));
                          setFailure(
                            failure
                              ? null
                              : stage.id === "unit"
                                ? { job: "unit", environment: target }
                                : { job: "e2e" },
                          );
                          reset();
                          open("");
                        }}
                      >
                        {failure?.job === stage.id ? t.fix : t.fail}
                      </button>
                    ))}
                </>
              )}
              {modal === "history" && (
                <RunHistory
                  runs={runs}
                  language={language}
                  translate={translate}
                />
              )}
              {modal === "guide" && (
                <>
                  <b>{t.ci}</b>
                  <p>{t.ciBody}</p>
                  <b>{t.cd}</b>
                  <p>{t.cdBody}</p>
                  <b>Workflow → Job → Step</b>
                  <p>{t.structure}</p>
                  {jobs.map((s) => (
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
