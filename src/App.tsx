import { useEffect, useRef, useState } from "react";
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
  GitPullRequest,
  History,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  Rocket,
  SquareTerminal,
  Target,
  Terminal,
  Trash2,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import workflow from "../.github/workflows/pipeline.yml?raw";
import { canDeploy } from "./pipeline";

const stages = [
  {
    name: "Checkout",
    icon: GitPullRequest,
    color: "#ae91ff",
    command: "actions/checkout",
    info: "Runner получает код выбранной ветки. В workflow за это отвечает actions/checkout. Затем setup-node подготавливает Node.js 22.",
    result: "Repository checked out",
  },
  {
    name: "Install",
    icon: Download,
    color: "#67afff",
    command: "npm ci",
    info: "Устанавливает точные версии зависимостей из package-lock.json. Если он расходится с package.json, установка завершится ошибкой.",
    result: "Dependencies installed",
  },
  {
    name: "Test",
    icon: FlaskConical,
    color: "#f2c362",
    command: "vitest run",
    info: "Сначала TypeScript проверяет типы, затем Vitest проверяет логику публикации. Ошибка остановит сборку. Для эксперимента включите ошибку тестов.",
    result: "TypeScript OK • 3 tests passed",
  },
  {
    name: "Build",
    icon: Box,
    color: "#f58fa9",
    command: "npm run build",
    info: "Vite собирает оптимизированное приложение в dist. Для main эта папка передаётся следующему заданию как артефакт GitHub Pages.",
    result: "Production build created in dist/",
  },
  {
    name: "Deploy",
    icon: Rocket,
    color: "#5ce7ac",
    command: "GitHub Pages",
    info: "Отдельное задание deploy ждёт успеха ci благодаря needs. Публикация на Pages разрешена для main, но не для pull request.",
    result: "Deployment successful (simulation)",
  },
];
const tasks = [
  [
    "Первый запуск",
    "Запустите пайплайн и проследите, как код проходит все этапы от Checkout до Deploy.",
    "Выберите main и нажмите зелёную кнопку запуска. Дождитесь завершения всех пяти этапов.",
  ],
  [
    "Проверка ветки",
    "Переключитесь на feature/demo и запустите проверку. Посмотрите, что произойдёт с Deploy.",
    "Нажмите на название ветки над схемой. Этот запуск имитирует pull request в main.",
  ],
  [
    "Сломайте тест",
    "Откройте этап Test, включите ошибку и запустите пайплайн. Какие этапы не выполнятся?",
    "Нажмите на колбу и выберите «Включить ошибку». Ошибка в CI блокирует публикацию.",
  ],
  [
    "Исправьте сборку",
    "Отключите ошибку в Test и выполните успешный деплой из main.",
    "Откройте Test, исправьте ошибку и вернитесь в main перед запуском.",
  ],
  [
    "Изучите workflow",
    "Откройте вкладку pipeline.yml и найдите условие запуска задания deploy.",
    "Ищите строку if после needs: ci. Она проверяет событие и имя ветки.",
  ],
];
const initial = [
  "DeployLab CLI v1.0.0",
  "Проект react-app инициализирован",
  "Пайплайн готов к запуску.",
  "Нажмите «Запустить пайплайн», чтобы начать.",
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
export default function App() {
  const [branch, branchSet] = useState("main"),
    [bug, setBug] = useState(false),
    [status, setStatus] = useState("Ожидание"),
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
  const running = status === "В процессе",
    active = Math.floor(seconds / 2),
    failed = status === "Ошибка",
    done = status === "Успешно",
    task = tasks[progress],
    stage = stages.find((s) => s.name === modal);
  function advance() {
    setProgress(progress + 1);
    toggleHint(false);
  }
  function reset() {
    setStatus("Ожидание");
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
          time: new Date().toLocaleString("ru"),
        },
        ...runs,
      ].slice(0, 20),
    );
    if (
      (result === "Успешно" &&
        ((branch === "main" && [0, 3].includes(progress)) ||
          (branch !== "main" && progress === 1))) ||
      (progress === 2 && result === "Ошибка")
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
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const next = seconds + 1;
      tick(next);
      if (next % 2) return;
      const list = [...logs, `✓ ${stages[active].result}`];
      if (active === 2 && bug)
        finish(
          "Ошибка",
          [
            ...logs,
            "✗ FAIL canDeploy: expected false, received true",
            "✗ Build and Deploy blocked",
          ],
          next,
        );
      else if (active === 4) finish("Успешно", list, next);
      else if (active === 3 && !canDeploy(branch, true))
        finish("Успешно", [...list, "→ Deploy skipped: not main"], next);
      else write([...list, `$ ${stages[active + 1].command}`]);
    }, 1000);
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
            <span>
              <Terminal size={24} strokeWidth={3} />
            </span>
            DeployLab
          </div>
          <nav>
            {[
              [Workflow, "Тренажёр"],
              [History, "История"],
              [BookOpen, "Справочник"],
            ].map(([I, label]) => (
              <button
                key={String(label)}
                className={
                  modal === label ||
                  (!["История", "Справочник"].includes(modal) &&
                    label === "Тренажёр")
                    ? "current"
                    : ""
                }
                onClick={() => open(label === "Тренажёр" ? "" : String(label))}
              >
                <I size={17} />
                {String(label)}
              </button>
            ))}
          </nav>
          <button
            className="github outlineBtn"
            onClick={() => open("Проект на GitHub")}
          >
            <Github />
            GitHub <ArrowUpRight size={15} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="intro flex justify-between items-center gap-6">
          <div>
            <div className="flex items-center gap-4">
              <h1>CI/CD-пайплайн</h1>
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
            <p>Изучайте CI/CD на практике в интерактивной песочнице</p>
          </div>
          <div className="flex gap-3">
            <button
              title="Сбросить запуск"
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
                if (running)
                  finish(
                    "Остановлен",
                    [...logs, "→ Остановлено пользователем"],
                    seconds,
                  );
                else {
                  reset();
                  setStatus("В процессе");
                  write([`→ ${branch} • simulation`, "$ actions/checkout"]);
                }
              }}
            >
              {running ? (
                <CircleStop size={19} />
              ) : (
                <Play size={17} fill="currentColor" />
              )}
              {running ? "Остановить" : "Запустить пайплайн"}
            </button>
          </div>
        </section>
        <section className="panel">
          <div className="bar">
            <div className="group">
              <Workflow size={20} />
              <b>Пайплайн</b>
              <label>
                <GitBranch size={15} />
                {branch}
                <ChevronDown size={14} />
                <select
                  aria-label="Ветка"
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
                {status}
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
                  <small>{skipped ? "Пропущено" : command}</small>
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
                  Терминал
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
                  title="Копировать"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        yaml ? workflow : logs.join("\n"),
                      );
                      copy(true);
                      setTimeout(() => copy(false), 1600);
                    } catch {
                      open("Скопируйте текст вручную");
                    }
                  }}
                >
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                </button>
                {!yaml && (
                  <button
                    title="Очистить терминал"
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
                      {line}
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
                <b>Практика</b>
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
                {task
                  ? `${progress + 1}. ${task[0]}`
                  : "Все задания выполнены!"}
              </h2>
              <p>
                {task?.[1] ||
                  "Теперь настройте GitHub Actions в своём репозитории."}
              </p>
              {task ? (
                <>
                  <button className="hint" onClick={() => toggleHint(!hint)}>
                    <Lightbulb size={17} />
                    {hint ? "Скрыть подсказку" : "Подсказка"}
                    <ChevronDown
                      size={15}
                      className={hint ? "rotate-180" : ""}
                    />
                  </button>
                  {hint && <p>{task[2]}</p>}
                </>
              ) : (
                <button
                  className="hint"
                  onClick={() => {
                    setProgress(0);
                    reset();
                  }}
                >
                  Начать заново
                </button>
              )}
            </div>
          </section>
        </div>
        <footer>
          <span>
            <Activity size={15} /> Локальная симуляция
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
              <h2>{modal}</h2>
              <button autoFocus aria-label="Закрыть" onClick={() => open("")}>
                <X size={20} />
              </button>
            </div>
            <div className="body">
              {stage && (
                <>
                  <code>{stage.command}</code>
                  <p>{stage.info}</p>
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
                      {bug ? "Исправить ошибку" : "Включить ошибку"}
                    </button>
                  )}
                </>
              )}
              {modal === "История" &&
                (!runs.length ? (
                  <p>Здесь появятся последние 20 запусков в этом браузере.</p>
                ) : (
                  runs.map((r, i) => (
                    <button
                      className="row"
                      key={i}
                      onClick={() => open(`Запуск #${i}`)}
                    >
                      {r.time} · {r.branch} · {r.status} · {r.duration} с{" "}
                      <ChevronRight size={16} />
                    </button>
                  ))
                ))}
              {selected && (
                <>
                  <pre>{selected.logs.join("\n")}</pre>
                  <button className="hint" onClick={() => open("История")}>
                    К истории
                  </button>
                </>
              )}
              {modal === "Справочник" && (
                <>
                  <b>CI — непрерывная интеграция</b>
                  <p>
                    При каждом pull request в main GitHub автоматически
                    проверяет типы, тесты и сборку на отдельной машине — runner.
                  </p>
                  <b>CD — непрерывное развёртывание</b>
                  <p>
                    После успешной проверки изменений в main GitHub публикует
                    готовую сборку на Pages.
                  </p>
                  <b>Workflow → Job → Step</b>
                  <p>
                    Файл YAML описывает процесс. Он состоит из заданий, а каждое
                    задание — из последовательных шагов. Выберите этап, чтобы
                    узнать больше.
                  </p>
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
              {modal === "Проект на GitHub" && (
                <>
                  <p>
                    Тренажёр работает локально. Чтобы запустить настоящий CI/CD,
                    скачайте исходники с workflow и распакуйте архив.
                  </p>
                  <a className="primary" href="./deploylab.zip" download>
                    <Download size={18} />
                    Скачать проект (.zip)
                  </a>
                  <p>1. Создайте пустой репозиторий на GitHub.</p>
                  <p>
                    2. В Settings → Pages выберите GitHub Actions как источник
                    публикации.
                  </p>
                  <p>
                    3. Отправьте файлы в main по инструкции в README.md. На
                    вкладке Actions откройте React CI/CD.
                  </p>
                  <a
                    className="hint"
                    href="https://github.com/new"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Создать репозиторий <ArrowUpRight size={16} />
                  </a>
                </>
              )}
              {modal === "Скопируйте текст вручную" && (
                <pre>{yaml ? workflow : logs.join("\n")}</pre>
              )}
            </div>
          </article>
        </div>
      )}
    </>
  );
}
