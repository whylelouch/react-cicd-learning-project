import { useEffect, useState } from "react";
import { Check, ChevronRight, ScanLine } from "lucide-react";
import type { Language } from "../i18n";

const examples = [
  {
    id: "permissions",
    reason: {
      en: "This job only reads the source. It needs no write access.",
      ru: "Этому заданию достаточно чтения исходников. Права на запись ему не нужны.",
    },
    level: "Critical",
    source: "actions",
    en: "Limit workflow permissions",
    ru: "Ограничьте права workflow",
    before: "permissions: write-all",
    after: "permissions:\n  contents: read",
  },
  {
    id: "text",
    reason: {
      en: "The message should appear as text. The browser would interpret HTML markup in the original version.",
      ru: "Сообщение должно выводиться как текст. В исходном варианте браузер интерпретирует HTML-разметку.",
    },
    level: "High",
    source: "javascript-typescript",
    en: "Show user input as plain text",
    ru: "Выводите ввод пользователя как текст",
    before: "label.innerHTML = message",
    after: "label.textContent = message",
  },
  {
    id: "logging",
    reason: {
      en: "A profile may contain personal data. Record only the event.",
      ru: "Профиль может содержать личные данные. Запишите в лог только событие.",
    },
    level: "Medium",
    source: "javascript-typescript",
    en: "Keep private details out of logs",
    ru: "Уберите личные данные из логов",
    before: "console.info(profile)",
    after: 'console.info("Profile updated")',
  },
  {
    id: "checkout",
    reason: {
      en: "Later steps do not need authenticated Git commands. Avoid retaining access after checkout.",
      ru: "Следующие шаги не обращаются к Git с авторизацией. Не сохраняйте доступ после checkout.",
    },
    level: "Low",
    source: "actions",
    en: "Disable unused checkout credentials",
    ru: "Отключите сохранение ненужных учётных данных",
    before: "- uses: actions/checkout@v6",
    after:
      "- uses: actions/checkout@v6\n  with:\n    persist-credentials: false",
  },
] as const;
const phases = ["Initialize", "Analyze", "Results"] as const;
type Phase = (typeof phases)[number] | "idle";
const copy = {
  en: {
    note: "Independent workflow · Alerts and severity levels are simulated. Deployment runs independently.",
    scan: "Run scan",
    again: "Scan again",
    apply: "Apply fix",
    pending: "Fix applied · scan again",
    clean: "No open alerts",
    open: "Open alerts",
    before: "Before",
    after: "After",
    reset: "Restore examples",
    loading: "Scanning both languages…",
    fixed: "Verified fixes",
  },
  ru: {
    note: "Учебные предупреждения и уровни риска. CodeQL запускается отдельно и не блокирует деплой.",
    scan: "Запустить анализ",
    again: "Проверить снова",
    apply: "Исправить",
    pending: "Исправлено · нужна проверка",
    clean: "Открытых предупреждений нет",
    open: "Открытые предупреждения",
    before: "До",
    after: "После",
    reset: "Вернуть примеры",
    loading: "Проверяем оба направления…",
    fixed: "Подтверждённые исправления",
  },
};

type ExampleId = (typeof examples)[number]["id"];
export function useCodeQL() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [applied, setApplied] = useState<ExampleId[]>([]);
  const [verified, setVerified] = useState<ExampleId[]>([]);
  const scanning = phase === "Initialize" || phase === "Analyze";
  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(() => {
      if (phase === "Initialize") setPhase("Analyze");
      else {
        setVerified(applied);
        setPhase("Results");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, scanning, applied]);
  function reset() {
    setApplied([]);
    setVerified([]);
    setPhase("idle");
  }
  return {
    phase,
    scanning,
    applied,
    verified,
    reset,
    scan: () => setPhase("Initialize"),
    fix: (id: ExampleId) => setApplied((prev) => [...prev, id]),
    open: examples.filter((item) => !verified.includes(item.id)),
  };
}
export function CodeQLPanel({
  scan,
  language,
}: {
  scan: ReturnType<typeof useCodeQL>;
  language: Language;
}) {
  const c = copy[language];
  return (
    <div className="code-scan">
      <div className="report-heading">
        <strong>CodeQL · javascript-typescript / actions</strong>
        <button disabled={scan.scanning} onClick={scan.scan}>
          <ScanLine size={17} />
          {scan.phase === "idle" ? c.scan : c.again}
        </button>
      </div>
      <p>{c.note}</p>
      <ol className="scan-steps" aria-label="CodeQL">
        {phases.map((step, i) => (
          <li
            key={step}
            aria-current={scan.phase === step ? "step" : undefined}
          >
            {i > 0 && <ChevronRight size={14} />}
            {step}
          </li>
        ))}
      </ol>
      <div role="status">
        {scan.scanning
          ? c.loading
          : scan.phase === "Results" &&
            (scan.open.length ? c.open + " · " + scan.open.length : c.clean)}
      </div>
      {scan.phase === "Results" && (
        <>
          {scan.open.map((item) => {
            const applied = scan.applied.includes(item.id);
            return (
              <details key={item.id}>
                <summary>
                  <span className={"severity " + item.level}>{item.level}</span>{" "}
                  {item[language]} <small>{item.source}</small>
                </summary>
                <p>{item.reason[language]}</p>
                <div className="comparison">
                  {(["before", "after"] as const).map((key) => (
                    <div key={key}>
                      {c[key]}
                      <pre>{item[key]}</pre>
                    </div>
                  ))}
                </div>
                <button disabled={applied} onClick={() => scan.fix(item.id)}>
                  <Check size={16} />
                  {applied ? c.pending : c.apply}
                </button>
              </details>
            );
          })}
          {scan.verified.length > 0 && (
            <p>
              {c.fixed} · {scan.verified.length}/{examples.length}
            </p>
          )}
          {scan.applied.length > 0 && (
            <button onClick={scan.reset}>{c.reset}</button>
          )}
        </>
      )}
    </div>
  );
}
