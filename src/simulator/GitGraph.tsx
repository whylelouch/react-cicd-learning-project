import { useEffect, useRef, useState } from "react";
import { GitCommitHorizontal, GitFork, TriangleAlert } from "lucide-react";
import type { Language } from "../i18n";
import {
  advanceMain,
  integrate,
  type GitHistory,
  type Side,
} from "./gitHistory";
import "./gitGraph.css";

const copy = {
  en: {
    title: "Git history",
    add: "Add commit and run checks",
    simulate: "Simulate conflict",
    conflictTitle: "Merge conflict",
    reason:
      "Both branches edited the same line. Choose the value to keep in feature/demo and rerun checks.",
    keep: "Keep",
    preview: "Preview",
    parents: "Parents",
    root: "Root commit",
    strategy: "Merge method",
    mergeText:
      "Merge links both branch tips. The original commits become part of main’s history.",
    squashText:
      "Squash copies the final changes into one commit. Only the previous main tip is its parent.",
    behind:
      "Update feature/demo before merging. Existing checks cover the previous main.",
    changes: {
      base: "Initial theme",
      theme: "Change accent color",
      tests: "Add theme tests",
      commit: "Refine the theme",
      fail: "Introduce a test failure",
      fix: "Fix the failing test",
      docs: "Update documentation",
      conflict: "Edit the same theme setting",
      update: "Merge main into feature/demo",
      resolve: "Resolve theme conflict",
      merge: "Merge feature/demo",
      squash: "Squash feature/demo",
    },
  },
  ru: {
    title: "История Git",
    add: "Добавить коммит и запустить проверки",
    simulate: "Создать конфликт",
    conflictTitle: "Конфликт слияния",
    reason:
      "В обеих ветках изменена одна строка. Выберите значение для feature/demo. После разрешения конфликта проверки запустятся заново.",
    keep: "Оставить",
    preview: "Предпросмотр",
    parents: "Родители",
    root: "Первый коммит",
    strategy: "Способ слияния",
    mergeText:
      "Merge связывает вершины обеих веток. Исходные коммиты входят в историю main.",
    squashText:
      "Squash переносит итоговые изменения в один коммит. У него один родитель — предыдущая вершина main.",
    behind:
      "Обновите feature/demo перед слиянием. Проверки относятся к предыдущей версии main.",
    changes: {
      base: "Исходная тема",
      theme: "Изменение цвета акцента",
      tests: "Тесты для темы",
      commit: "Доработка темы",
      fail: "Добавление ошибки в тест",
      fix: "Исправление теста",
      docs: "Обновление документации",
      conflict: "Правка того же параметра темы",
      update: "Слияние main в feature/demo",
      resolve: "Разрешение конфликта темы",
      merge: "Слияние feature/demo",
      squash: "Объединение изменений feature/demo",
    },
  },
};
type Props = {
  git: GitHistory;
  language: Language;
  disabled: boolean;
  change: (git: GitHistory) => void;
  commit: () => void;
  sync: (side: Side) => void;
};
const lane = (branch: Side) => (branch === "main" ? 30 : 94);
const x = (id: number) => 42 + id * 84;
const name = (side: Side) => (side === "main" ? "main" : "feature/demo");

export function GitGraph({
  git,
  language,
  disabled,
  change,
  commit,
  sync,
}: Props) {
  const c = copy[language];
  const preview = !git.merged && git.sync === "current";
  const { commits } = preview ? integrate(git) : git;
  const last = commits.length - 1;
  const [selected, select] = useState<number | null>(null);
  const active = selected ?? last;
  const current = commits[active];
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [last, git.merged]);
  return (
    <div className="git-view">
      <div className="pr-row">
        <h3>
          <GitFork />
          {c.title}
        </h3>
        {!git.merged && git.sync !== "conflict" && (
          <div className="pr-actions">
            <button disabled={disabled} onClick={commit}>
              <GitCommitHorizontal />
              {c.add}
            </button>
            {git.sync === "current" && (
              <button
                disabled={disabled}
                onClick={() => change(advanceMain(git, true))}
              >
                <TriangleAlert />
                {c.simulate}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="git-map">
        <div className="git-lanes">
          <code>main</code>
          <code>feature/demo</code>
        </div>
        <div ref={track} className="git-scroll">
          <div className="git-track" style={{ minWidth: commits.length * 40 }}>
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${commits.length * 84} 124`}
              preserveAspectRatio="none"
            >
              {commits.map((node, id) =>
                node.parents.map((parent) => {
                  const a = x(parent),
                    b = x(id),
                    y = lane(commits[parent].branch),
                    end = lane(node.branch);
                  return (
                    <path
                      key={id + "-" + parent}
                      vectorEffect="non-scaling-stroke"
                      d={`M${a} ${y} C${a + 42} ${y} ${b - 42} ${end} ${b} ${end}`}
                      stroke={
                        node.branch === "main" ? "var(--mint)" : "#92c4ff"
                      }
                      strokeDasharray={
                        preview && id === last ? "5 5" : undefined
                      }
                    />
                  );
                }),
              )}
            </svg>
            {commits.map((node, id) => (
              <button
                type="button"
                className={"git-node " + node.branch}
                style={{
                  left: ((id + 0.5) * 100) / commits.length + "%",
                  top: lane(node.branch),
                }}
                key={id}
                aria-pressed={active === id}
                aria-label={`C${id} · ${name(node.branch)} · ${preview && id === last ? c.preview + " · " : ""}${c.changes[node.change]}`}
                onClick={() => select(id === last ? null : id)}
              >
                <i />
                <code>C{id}</code>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="git-info" aria-live="polite">
        <strong>
          {preview && active === last && c.preview + " · "}C{active} ·{" "}
          {c.changes[current.change]}
        </strong>
        <span>
          {current.parents.length
            ? c.parents +
              " · " +
              current.parents.map((p) => "C" + p).join(" + ")
            : c.root}
        </span>
        <code>accent = "{current.accent}"</code>
      </div>
      {git.sync === "conflict" ? (
        <div className="git-conflict">
          <strong className="pr-wait">
            <TriangleAlert />
            {c.conflictTitle} · theme.ts
          </strong>
          <p>{c.reason}</p>
          <div className="pr-actions">
            {(["main", "feature"] as const).map((side) => (
              <button
                key={side}
                className="outlineBtn"
                disabled={disabled}
                onClick={() => sync(side)}
              >
                {c.keep} {name(side)}{" "}
                <code>accent = "{git.commits[git[side]].accent}"</code>
              </button>
            ))}
          </div>
        </div>
      ) : git.sync === "behind" ? (
        <p>{c.behind}</p>
      ) : (
        <div className="git-method">
          {!git.merged && (
            <div role="group" aria-label={c.strategy}>
              {(["merge", "squash"] as const).map((method) => (
                <button
                  key={method}
                  aria-pressed={git.strategy === method}
                  onClick={() => {
                    select(null);
                    change({ ...git, strategy: method });
                  }}
                >
                  {method === "merge" ? "Merge" : "Squash"}
                </button>
              ))}
            </div>
          )}
          <p>{git.strategy === "merge" ? c.mergeText : c.squashText}</p>
        </div>
      )}
    </div>
  );
}
