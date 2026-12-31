import { useState } from "react";
import {
  GitPullRequest,
  GitMerge,
  ShieldCheck,
  CheckCircle2,
  CircleDashed,
  CircleX,
  LockKeyhole,
  MessageSquare,
  GitBranch,
} from "lucide-react";
import { messages, type Language } from "../i18n";
import { environmentStatus, type Simulation, type Failure } from "./engine";
import { matrix, jobs } from "./workflow";
import { belowThreshold } from "./coverage";
import "./pullRequest.css";

const copy = {
  en: {
    title: "Pull request",
    protection: "Branch protection",
    intro:
      "Try merging feature/demo into protected main. Everything happens in this simulator.",
    create: "Create pull request",
    merged: "Merged into main",
    again: "New pull request",
    post: "Follow the new main run in the graph to see the deployment.",
    checks: "Required checks",
    ready: "Ready to merge",
    blocked: "Merge blocked",
    merge: "Merge pull request",
    rules:
      "All required checks must pass. Lighthouse and CodeQL are advisory. No approvals required.",
    current: "Branch up to date",
    behind: "Branch behind main",
    advance: "Simulate a change on main",
    update: "Update branch and rerun",
    clear: "No unresolved conversations",
    thread: "Unresolved conversation",
    comment: "Reviewer · Does this change pass on Windows too?",
    resolve: "Resolve conversation",
    discuss: "Add review comment",
    breakTest: "Fail a unit test and rerun",
    fix: "Fix test and rerun",
    retry: "Run PR checks",
    low: "Raise the failing scores in Coverage, then run the checks again.",
    waiting: "Waiting for checks",
    retryHint: "Run the checks for the current version.",
    failHint: "Fix the failing check and rerun before merging.",
  },
  ru: {
    title: "Pull request",
    protection: "Защита ветки",
    intro:
      "Попробуйте влить feature/demo в защищённую main. Все действия выполняются в симуляторе.",
    create: "Создать pull request",
    merged: "Слито в main",
    again: "Новый pull request",
    post: "Следите за новым запуском main на графе. После успешных проверок начнётся деплой.",
    checks: "Обязательные проверки",
    ready: "Можно объединить",
    blocked: "Слияние заблокировано",
    merge: "Объединить pull request",
    rules:
      "Нужно пройти все обязательные проверки. Lighthouse и CodeQL не блокируют слияние. Одобрения не требуются.",
    current: "Ветка актуальна",
    behind: "Ветка отстаёт от main",
    advance: "Имитировать изменение в main",
    update: "Обновить ветку и запустить проверки",
    clear: "Все обсуждения закрыты",
    thread: "Открытое обсуждение",
    comment: "Ревьюер · На Windows эти изменения тоже проходят проверки?",
    resolve: "Закрыть обсуждение",
    discuss: "Добавить комментарий",
    breakTest: "Сломать тест и перезапустить",
    fix: "Исправить тест и перезапустить",
    retry: "Запустить проверки PR",
    low: "Поднимите низкие показатели в разделе «Покрытие» и повторите проверки.",
    waiting: "Проверки выполняются",
    retryHint: "Запустите проверки для текущей версии.",
    failHint: "Исправьте ошибку и повторите проверки перед слиянием.",
  },
};

function requiredChecks(run: Simulation) {
  return jobs.flatMap((job) => {
    if (job.id === "unit")
      return matrix.map((env) => {
        const [os, node] = env.name.split(" ");
        return {
          name: `Unit Tests (${os.toLowerCase()}-latest, Node ${node})`,
          status: environmentStatus(run, env),
        };
      });
    if (!["lint", "typecheck", "build", "e2e"].includes(job.id)) return [];
    return [{ name: job.name, status: run.states[job.id].status }];
  });
}

type Props = {
  run: Simulation;
  language: Language;
  failure: Failure | null;
  merged: boolean;
  startPR: (failure: Failure | null) => void;
  merge: () => void;
};

export function PullRequest(props: Props) {
  const { language, run, merged, startPR, failure } = props;
  const c = copy[language];
  return (
    <section className="pr-lab" aria-label={c.protection}>
      {run.branch === "main" ? (
        <div className="pr-row">
          <div>
            <h2>
              {merged ? <GitMerge /> : <GitPullRequest />}
              {merged ? c.merged : c.title + " · " + c.protection}
            </h2>
            <p>{merged ? c.post : c.intro}</p>
          </div>
          <button
            className="outlineBtn"
            disabled={run.status === "running"}
            onClick={() => startPR(failure)}
          >
            {merged ? c.again : c.create}
          </button>
        </div>
      ) : (
        <OpenRequest {...props} />
      )}
    </section>
  );
}

function OpenRequest({ run, language, failure, startPR, merge }: Props) {
  const [behind, setBehind] = useState(false);
  const [thread, setThread] = useState(false);
  const c = copy[language],
    t = messages[language];
  const checks = requiredChecks(run);
  const passed = checks.filter((check) => check.status === "success").length;
  const running = run.status === "running";
  const ready =
    run.status === "success" && passed === checks.length && !behind && !thread;
  const low = belowThreshold(run.coverage).length > 0;
  const hint = running
    ? c.waiting
    : low
      ? c.low
      : run.status === "failed"
        ? c.failHint
        : run.status !== "success"
          ? c.retryHint
          : null;
  return (
    <>
      <div className="pr-row">
        <h2>
          <GitPullRequest />
          {c.title} <code>feature/demo → main</code>
        </h2>
        <strong role="status" className={ready ? "pr-pass" : "pr-wait"}>
          {ready ? <ShieldCheck /> : <LockKeyhole />}
          {ready ? c.ready : c.blocked}
        </strong>
      </div>
      <div className="pr-columns">
        <div>
          <h3>
            {c.checks} · {passed}/{checks.length}
          </h3>
          <ul aria-label={c.checks}>
            {checks.map(({ name, status }) => {
              const success = status === "success",
                failed = status === "failed" || status === "blocked";
              const Icon = success
                ? CheckCircle2
                : failed
                  ? CircleX
                  : CircleDashed;
              return (
                <li key={name}>
                  <code>{name}</code>
                  <span
                    className={success ? "pr-pass" : failed ? "pr-fail" : ""}
                  >
                    <Icon />
                    {t[status]}
                  </span>
                </li>
              );
            })}
          </ul>
          {hint && <p>{hint}</p>}
          <div className="pr-actions">
            {!running && run.status !== "success" && (
              <button className="outlineBtn" onClick={() => startPR(failure)}>
                {c.retry}
              </button>
            )}
            {!running && !low && (
              <button
                className="outlineBtn"
                onClick={() =>
                  startPR(
                    failure
                      ? null
                      : { job: "unit", environment: matrix[0].name },
                  )
                }
              >
                {failure ? c.fix : c.breakTest}
              </button>
            )}
          </div>
        </div>
        <div>
          <h3>
            <ShieldCheck />
            {c.protection} · main
          </h3>
          <p>{c.rules}</p>
          <div className="pr-rule">
            <strong className={behind ? "pr-wait" : "pr-pass"}>
              <GitBranch />
              {behind ? c.behind : c.current}
            </strong>
            <button
              disabled={running}
              onClick={() => {
                if (behind) startPR(failure);
                setBehind(!behind);
              }}
            >
              {behind ? c.update : c.advance}
            </button>
          </div>
          <div className="pr-rule">
            <strong className={thread ? "pr-wait" : "pr-pass"}>
              <MessageSquare />
              {thread ? c.thread : c.clear}
            </strong>
            {thread && <p>{c.comment}</p>}
            <button onClick={() => setThread(!thread)}>
              {thread ? c.resolve : c.discuss}
            </button>
          </div>
          <button
            className="primary"
            disabled={!ready}
            onClick={() => {
              if (ready) merge();
            }}
          >
            <GitMerge />
            {c.merge}
          </button>
        </div>
      </div>
    </>
  );
}
