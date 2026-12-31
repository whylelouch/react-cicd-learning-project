import { useState } from "react";
import { ArrowLeft, ChevronRight, GitCompareArrows } from "lucide-react";
import { messages, type Language } from "../i18n";
import { metrics } from "./coverage";
import { categories } from "./lighthouse";
import { outcomes, stats, type SavedRun } from "./history";
import { Timeline } from "./Timeline";
import "./history.css";

const copy = {
  en: {
    branches: "All branches",
    statuses: "All statuses",
    status: "Status",
    rate: "Pass rate",
    duration: "Duration",
    average: "Avg. duration",
    lines: "Avg. line coverage",
    chart: "Duration and outcome · oldest first",
    note: "Pass rate and average duration exclude stopped runs. Coverage uses measured runs only.",
    compare: "Compare",
    pick: "Select for comparison",
    clear: "Clear selection",
    none: "No runs match these filters.",
    legacy: "Only the log and basic results are available for this older run.",
    jobs: "Jobs",
    failed: "Failed jobs",
    change: "Change",
    errors: "Failures",
    metric: "Metric",
  },
  ru: {
    branches: "Все ветки",
    statuses: "Все статусы",
    status: "Статус",
    rate: "Успешность",
    duration: "Длительность",
    average: "Среднее время",
    lines: "Среднее покрытие строк",
    chart: "Длительность и результат · сначала старые",
    note: "Успешность и среднее время исключают остановленные запуски. Покрытие учитывается только при наличии замеров.",
    compare: "Сравнить",
    pick: "Выбрать для сравнения",
    clear: "Снять выбор",
    none: "По этим фильтрам запусков нет.",
    legacy:
      "Для этого старого запуска доступны только лог и основные результаты.",
    jobs: "Этапы",
    failed: "Этапы с ошибками",
    change: "Изменение",
    errors: "Ошибки",
    metric: "Метрика",
  },
};
type Props = {
  runs: SavedRun[];
  language: Language;
  translate: (text: string) => string;
};
const value = (n: number | undefined, suffix: string) =>
  n === undefined ? "—" : n + suffix;
function date(run: SavedRun, language: Language) {
  return run.time.endsWith("Z")
    ? new Date(run.time).toLocaleString(language)
    : run.time;
}
function failures(run: SavedRun) {
  return run.snapshot?.chart.rows
    .filter((row) => row.status === "failed")
    .map((row) => row.name)
    .join(", ");
}
function Results({ runs, language }: Pick<Props, "runs" | "language">) {
  const t = messages[language],
    c = copy[language];
  const [first, second] = runs;
  const labels = [c.duration, ...metrics.map((m) => t[m]), ...categories];
  const measures = (r: SavedRun) => [
    r.duration,
    ...metrics.map((m) => r.snapshot?.coverage?.[m]),
    ...categories.map((m) => r.snapshot?.scores?.[m]),
  ];
  const a = measures(first),
    b = second ? measures(second) : [];
  const names = Array.from(
    new Set(
      runs.flatMap((r) => r.snapshot?.chart.rows.map((row) => row.name) ?? []),
    ),
  );
  return (
    <>
      <div className="rh-summary">
        {runs.map((run) => (
          <div key={run.id}>
            <strong>
              #{run.id} · {run.branch}
            </strong>{" "}
            <span className={"rh-" + run.status}>{t[run.status]}</span>
            <small>{date(run, language)}</small>
            {failures(run) && (
              <p>
                {c.failed} · {failures(run)}
              </p>
            )}
            {!run.snapshot && <p>{c.legacy}</p>}
          </div>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>{c.metric}</th>
            {runs.map((r) => (
              <th key={r.id}>#{r.id}</th>
            ))}
            {second && <th>{c.change}</th>}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => {
            if (a[i] === undefined && b[i] === undefined) return null;
            const suffix =
              i === 0 ? " " + t.seconds : i <= metrics.length ? "%" : "";
            const delta =
              a[i] !== undefined && b[i] !== undefined
                ? b[i] - a[i]
                : undefined;
            return (
              <tr key={label}>
                <th>{label}</th>
                <td>{value(a[i], suffix)}</td>
                {second && (
                  <>
                    <td>{value(b[i], suffix)}</td>
                    <td>
                      {delta !== undefined && delta > 0 ? "+" : ""}
                      {value(
                        delta,
                        i && suffix
                          ? " " + (language === "ru" ? "п. п." : "pp")
                          : suffix,
                      )}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {second && names.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{c.jobs}</th>
              {runs.map((r) => (
                <th key={r.id}>#{r.id}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((name) => (
              <tr key={name}>
                <th>{name}</th>
                {runs.map((run) => {
                  const job = run.snapshot?.chart.rows.find(
                    (row) => row.name === name,
                  );
                  return (
                    <td key={run.id} className={job ? "rh-" + job.status : ""}>
                      {job ? t[job.status] : "—"}
                      {job?.start !== undefined &&
                        " · " + job.elapsed + " " + t.seconds}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export function RunHistory({ runs, language, translate }: Props) {
  const c = copy[language],
    t = messages[language];
  const [branch, setBranch] = useState("");
  const [status, setStatus] = useState("");
  const [ids, pick] = useState<number[]>([]);
  const picked = runs.filter((run) => ids.includes(run.id));
  const [detail, show] = useState<SavedRun[]>([]);
  if (!runs.length) return <p>{t.empty}</p>;
  if (detail.length) {
    const [run, other] = detail;
    return (
      <div className="rh">
        <button autoFocus className="rh-back" onClick={() => show([])}>
          <ArrowLeft size={16} />
          {t.back}
        </button>
        <Results runs={detail} language={language} />
        {!other && (
          <>
            {run.snapshot && (
              <Timeline
                chart={run.snapshot.chart}
                seconds={run.duration}
                status={run.status}
                language={language}
              />
            )}
            <h3>{t.terminal}</h3>
            <pre>{run.logs.map(translate).join("\n")}</pre>
          </>
        )}
      </div>
    );
  }
  const filtered = runs.filter(
    (r) => (!branch || branch === r.branch) && (!status || status === r.status),
  );
  const summary = stats(filtered);
  const max = Math.max(1, ...filtered.map((r) => r.duration));
  return (
    <div className="rh">
      <div className="rh-tools">
        <select
          aria-label={t.branch}
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
        >
          <option value="">{c.branches}</option>
          {Array.from(new Set(runs.map((r) => r.branch))).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label={c.status}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{c.statuses}</option>
          {outcomes.map((key) => (
            <option key={key} value={key}>
              {t[key]}
            </option>
          ))}
        </select>
        {picked.length > 0 && (
          <button onClick={() => pick([])}>{c.clear}</button>
        )}
        <button
          className="outlineBtn"
          disabled={picked.length !== 2}
          onClick={() => show([...picked].sort((a, b) => a.id - b.id))}
        >
          <GitCompareArrows size={16} />
          {c.compare} {picked.length}/2
        </button>
      </div>
      {!filtered.length ? (
        <p>{c.none}</p>
      ) : (
        <>
          <dl className="rh-stats">
            <div>
              <dt>{c.rate}</dt>
              <dd>{value(summary.rate, "%")}</dd>
            </div>
            <div>
              <dt>{c.average}</dt>
              <dd>{value(summary.duration, " " + t.seconds)}</dd>
            </div>
            <div>
              <dt>{c.lines}</dt>
              <dd>{value(summary.lines, "%")}</dd>
            </div>
            <div>
              <dt>{c.errors}</dt>
              <dd>{summary.failed}</dd>
            </div>
          </dl>
          <h3>{c.chart}</h3>
          <div className="rh-chart">
            {[...filtered].reverse().map((run) => {
              const label =
                "#" +
                run.id +
                " · " +
                t[run.status] +
                " · " +
                run.duration +
                " " +
                t.seconds;
              return (
                <button
                  className={"rh-" + run.status}
                  key={run.id}
                  title={label}
                  aria-label={label}
                  onClick={() => show([run])}
                >
                  <small>
                    {run.duration} {t.seconds}
                  </small>
                  <span
                    style={{
                      height: Math.max(4, (run.duration / max) * 58) + "%",
                    }}
                  />
                  <small>#{run.id}</small>
                </button>
              );
            })}
          </div>
          <div className="rh-counts">
            {outcomes.map((key) => (
              <span className={"rh-" + key} key={key}>
                {t[key]} · {key === "success" ? summary.passed : summary[key]}
              </span>
            ))}
          </div>
          <p>{c.note}</p>
          {filtered.map((run) => {
            const checked = picked.includes(run);
            return (
              <div key={run.id} className="rh-row">
                <input
                  type="checkbox"
                  aria-label={c.pick + " #" + run.id}
                  checked={checked}
                  disabled={!checked && picked.length === 2}
                  onChange={() =>
                    pick(
                      checked
                        ? picked.filter((r) => r !== run).map((r) => r.id)
                        : [...picked.map((r) => r.id), run.id],
                    )
                  }
                />
                <button
                  aria-label={
                    "#" +
                    run.id +
                    " · " +
                    run.branch +
                    " · " +
                    t[run.status] +
                    " · " +
                    run.duration +
                    " " +
                    t.seconds
                  }
                  onClick={() => show([run])}
                >
                  <strong>
                    #{run.id} · {run.branch}
                  </strong>
                  <span className={"rh-" + run.status}>{t[run.status]}</span>
                  <span>
                    {run.duration} {t.seconds}
                  </span>
                  <small>{date(run, language)}</small>
                  <ChevronRight size={15} />
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
