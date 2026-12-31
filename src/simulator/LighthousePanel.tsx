import { RotateCcw } from "lucide-react";
import { messages, type Language } from "../i18n";
import type { Simulation } from "./engine";
import {
  categories,
  sampleScores,
  target,
  timings,
  warnings,
  type Scores,
} from "./lighthouse";

const copy = {
  en: {
    sample: "Simulated scores",
    glossary: "What do these metrics mean?",
    definitions: {
      FCP: "Time to the first visible text or image",
      LCP: "Time to display the largest visible content element",
      CLS: "Unexpected layout shifts, measured without units",
      TBT: "Total blocking time from long main-thread tasks",
      "Speed Index": "How quickly visible content appears",
    },
    preview: "Preview",
    note: "Only Performance and Accessibility have CI targets. Warnings allow deployment.",
    metrics: "Example metrics linked to Performance",
    noTarget: "No CI target",
    warning: "Below target",
    good: "On target",
    Performance: "Compress the largest image and defer nonessential scripts.",
    Accessibility: "Check form labels, keyboard focus and text contrast.",
    "Best Practices": "Serve resources over HTTPS and check browser errors.",
    SEO: "Add a descriptive page title and a meta description.",
  },
  ru: {
    sample: "Учебные оценки",
    glossary: "Что означают метрики?",
    definitions: {
      FCP: "Время до появления первого текста или изображения",
      LCP: "Время до отображения самого крупного элемента в области просмотра",
      CLS: "Оценка неожиданных сдвигов макета без единиц измерения",
      TBT: "Суммарное время блокировки основного потока долгими задачами",
      "Speed Index": "Как быстро заполняется видимая часть страницы",
    },
    preview: "Предпросмотр",
    note: "В CI заданы пороги только для Performance и Accessibility. Предупреждения не блокируют деплой.",
    metrics: "Примеры метрик в зависимости от Performance",
    noTarget: "Без порога CI",
    warning: "Ниже порога",
    good: "Порог достигнут",
    Performance:
      "Сожмите самое крупное изображение и отложите загрузку второстепенных скриптов.",
    Accessibility:
      "Проверьте подписи полей, видимость фокуса и контраст текста.",
    "Best Practices":
      "Загружайте ресурсы по HTTPS и проверьте ошибки в браузере.",
    SEO: "Добавьте информативный заголовок и метаописание страницы.",
  },
};
export function LighthousePanel({
  run,
  language,
  changeScores,
}: {
  run: Simulation;
  language: Language;
  changeScores: (scores: Scores) => void;
}) {
  const t = messages[language],
    c = copy[language];
  const status = run.states.lighthouse.status;
  const locked = run.status === "running";
  const scores = run.scores;
  const missed = warnings(scores);
  return (
    <>
      <div className="report-heading">
        <strong>
          {c.sample} · {status === "idle" ? c.preview : t[status]}
        </strong>
        <button
          disabled={
            locked || categories.every((k) => scores[k] === sampleScores[k])
          }
          onClick={() => changeScores(sampleScores)}
        >
          <RotateCcw size={14} />
          {t.restoreScores}
        </button>
      </div>
      <div className="scores gauges">
        {categories.map((key) => {
          const value = scores[key],
            min = target(key);
          return (
            <label
              className={
                "score " + (value < 50 ? "low" : value < 90 ? "caution" : "")
              }
              key={key}
            >
              <strong>{key}</strong>
              <span
                className="dial"
                style={{
                  background: `conic-gradient(var(--score) ${value}%, #303846 0)`,
                }}
              >
                <b>{value}</b>
              </span>
              <input
                aria-label={key}
                type="range"
                min={0}
                max={100}
                disabled={locked}
                value={value}
                onChange={(e) =>
                  changeScores({ ...scores, [key]: Number(e.target.value) })
                }
              />
              <span className={missed.includes(key) ? "caution" : ""}>
                {min
                  ? (missed.includes(key) ? c.warning : c.good) + " · " + min
                  : c.noTarget}
              </span>
            </label>
          );
        })}
      </div>
      <div aria-live="polite">
        {categories
          .filter((k) => scores[k] < 90 || missed.includes(k))
          .map((k) => (
            <p key={k}>
              <strong>{k}</strong> — {c[k]}
            </p>
          ))}
      </div>
      <p>{c.note}</p>
      <p>{c.metrics}</p>
      <dl className="timings">
        {Object.entries(timings(scores.Performance)).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <details className="metric-key">
        <summary>{c.glossary}</summary>
        {Object.entries(c.definitions).map(([name, description]) => (
          <p key={name}>
            <strong>{name}</strong> — {description}
          </p>
        ))}
      </details>
    </>
  );
}
