import { useState, type CSSProperties } from "react";
import {
  ChartGantt,
  FileCode2,
  Network,
  Route,
  ChevronRight,
  CircleDashed,
  CircleStop,
  Check,
  LoaderCircle,
  LockKeyhole,
  SkipForward,
  X,
} from "lucide-react";
import { messages, type Language } from "../i18n";
import { PipelineGraph } from "./PipelineGraph";
import { timeline } from "./timelineModel";

import type { Simulation, Failure } from "./engine";
import "./timeline.css";

const copy = {
  en: {
    view: "Pipeline view",
    graph: "Dependencies",
    timeline: "Timeline",
    critical: "Critical path",
    serial: "Sequential",
    parallel: "Parallel",
    saved: "Saved",
    estimate: "Estimate",
    actual: "Actual",
    sec: "s",
    start: "Start",
    end: "End",
    duration: "Duration",
    inspect: "Job details",
    planned: "Planned",
    elapsed: "Elapsed",
    blocked: "Blocked by",
    skip: "Deploy only runs on main.",
    never: "Did not start",
    tip: "Highlighted jobs determine the total duration. Tied paths are shown together.",
    partial: "Work up to interruption",
  },
  ru: {
    view: "Вид пайплайна",
    graph: "Зависимости",
    timeline: "Таймлайн",
    critical: "Критический путь",
    serial: "Последовательно",
    parallel: "Параллельно",
    saved: "Экономия",
    estimate: "Прогноз",
    actual: "Итог",
    sec: "с",
    start: "Старт",
    end: "Конец",
    duration: "Длительность",
    inspect: "Об этапе",
    planned: "По плану",
    elapsed: "Прошло",
    blocked: "Причина блокировки",
    skip: "Деплой выполняется только в main.",
    never: "Не запускалось",
    tip: "Выделены задания, определяющие общую длительность. При равной длине показаны все критические пути.",
    partial: "До прерывания",
  },
};
const icons = {
  idle: CircleDashed,
  running: LoaderCircle,
  success: Check,
  failed: X,
  blocked: LockKeyhole,
  skipped: SkipForward,
  cancelled: CircleStop,
};
type Props = {
  language: Language;
  run: Simulation;
  failure: Failure | null;
  open: (name: string) => void;
};
export function PipelineView(props: Props) {
  const [showTime, setTime] = useState(false);
  const c = copy[props.language];
  return (
    <>
      <div className="pipeline-views" role="group" aria-label={c.view}>
        <button aria-pressed={!showTime} onClick={() => setTime(false)}>
          <Network size={16} />
          {c.graph}
        </button>
        <button aria-pressed={showTime} onClick={() => setTime(true)}>
          <ChartGantt size={16} />
          {c.timeline}
        </button>
        <button aria-haspopup="dialog" onClick={() => props.open("editor")}>
          <FileCode2 size={16} />
          {messages[props.language].editor}
        </button>
      </div>
      {showTime ? (
        <Timeline
          language={props.language}
          chart={timeline(props.run)}
          seconds={props.run.seconds}
          status={props.run.status}
          open={props.open}
        />
      ) : (
        <PipelineGraph {...props} />
      )}
    </>
  );
}

export function Timeline({
  chart,
  seconds,
  status,
  language,
  open,
}: {
  chart: ReturnType<typeof timeline>;
  seconds: number;
  status: Simulation["status"];
  language: Language;
  open?: Props["open"];
}) {
  const [selected, setSelected] = useState(0);
  const [highlight, setHighlight] = useState(false);
  const c = copy[language],
    t = messages[language];
  const { rows, scale, serial, parallel, planned } = chart;
  const row = rows[selected];
  const blocker = rows.find((entry) => entry.job.id === row.blockedBy)?.job;
  const time = (n?: number) => (n === undefined ? "—" : n + " " + c.sec);
  const percent = (n: number) => (n / scale) * 100 + "%";
  const partial = status === "failed" || status === "stopped";
  return (
    <section className="timeline" aria-label={c.timeline}>
      <div className="tl-head">
        <div className="tl-totals">
          <strong>
            {planned ? c.estimate : partial ? c.partial : c.actual}
          </strong>
          <span>
            {c.serial} <b>{time(serial)}</b>
          </span>
          <span>
            {c.parallel} <b>{time(parallel)}</b>
          </span>
          <span>
            {c.saved} <b>{time(serial - parallel)}</b>
          </span>
        </div>
        <button
          aria-pressed={highlight}
          onClick={() => setHighlight(!highlight)}
        >
          <Route size={16} />
          {c.critical}
        </button>
      </div>
      {highlight && <p>{c.tip}</p>}
      <div
        className="tl-grid"
        style={
          {
            "--step": percent(1),
            "--now": percent(seconds),
          } as CSSProperties
        }
      >
        <div className="tl-axis">
          <strong>{time(seconds)}</strong>
          <div>
            {Array.from({ length: scale + 1 }, (_, i) =>
              i % 2 === 0 || i === scale ? (
                <span key={i} style={{ left: percent(i) }}>
                  {i}
                </span>
              ) : null,
            )}
          </div>
          <span>{c.sec}</span>
        </div>
        {rows.map((entry, i) => {
          const Icon = icons[entry.status];
          const critical = highlight && entry.critical;
          const duration =
            entry.start !== undefined
              ? time(entry.elapsed)
              : planned && entry.length
                ? time(entry.length)
                : "—";
          const label =
            entry.job.id === "unit"
              ? entry.job.name + " · " + entry.name
              : entry.name;
          return (
            <button
              key={entry.name}
              className={
                "tl-row " + entry.status + (critical ? " tl-critical" : "")
              }
              aria-pressed={i === selected}
              aria-label={[
                label,
                t[entry.status],
                duration,
                critical ? c.critical : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              onClick={() => setSelected(i)}
            >
              <span className="tl-name">
                <Icon size={14} />
                {entry.name}
              </span>
              <span className="tl-track" aria-hidden="true">
                {entry.from !== undefined && entry.length > 0 && (
                  <span
                    className="tl-slot"
                    style={{
                      left: percent(entry.from),
                      width: percent(entry.length),
                    }}
                  >
                    <i
                      style={{
                        width: (100 * entry.elapsed) / entry.length + "%",
                      }}
                    />
                  </span>
                )}
              </span>
              <span className="tl-duration">{duration}</span>
            </button>
          );
        })}
      </div>
      <div className="tl-detail" aria-live="polite">
        <strong>
          {row.job.id === "unit" ? row.job.name + " · " : ""}
          {row.name} · {t[row.status]}
        </strong>
        {row.start !== undefined ? (
          <>
            <span>
              {c.start} <b>{time(row.start)}</b>
            </span>
            <span>
              {c.end} <b>{time(row.end)}</b>
            </span>
            <span>
              {row.status === "running" ? c.elapsed : c.duration}{" "}
              <b>{time(row.elapsed)}</b>
            </span>
          </>
        ) : blocker ? (
          <span>
            {c.blocked} · {blocker.name}
          </span>
        ) : row.status === "cancelled" ? (
          <span>{c.never}</span>
        ) : row.from === undefined ? (
          <span>{c.skip}</span>
        ) : (
          <span>
            {c.planned} · {time(row.from)} – {time(row.from + row.length)}
          </span>
        )}
        {open && (
          <button onClick={() => open(row.job.name)}>
            {c.inspect}
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </section>
  );
}
