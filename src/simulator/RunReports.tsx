import { CodeQLPanel, type useCodeQL } from "./CodeQLPanel";
import { LighthousePanel } from "./LighthousePanel";
import { warnings, type Scores } from "./lighthouse";

import { useState } from "react";
import {
  Archive,
  Gauge,
  ShieldCheck,
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  FileArchive,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { messages, type Language } from "../i18n";
import { matrix } from "./workflow";
import { environmentStatus, type Simulation, type Failure } from "./engine";
import {
  belowThreshold,
  metrics,
  sampleCoverage,
  thresholds,
  type Coverage,
} from "./coverage";
import "./reports.css";

type Props = {
  scan: ReturnType<typeof useCodeQL>;
  run: Simulation;
  failure: Failure | null;
  language: Language;
  changeScores: (scores: Scores) => void;
  changeCoverage: (values: Coverage) => void;
};

function CoveragePanel({ run, language, changeCoverage, failure }: Props) {
  const t = messages[language];
  const locked = run.status === "running" || !!failure;
  return (
    <>
      <div className="report-heading">
        <strong>{t.sample}</strong>
        <button
          disabled={
            locked ||
            metrics.every((key) => run.coverage[key] === sampleCoverage[key])
          }
          onClick={() => changeCoverage(sampleCoverage)}
        >
          <RotateCcw size={14} />
          {t.restoreScores}
        </button>
      </div>
      <div className="scores">
        {metrics.map((key) => {
          const value = run.coverage[key];
          const minimum = thresholds[key];
          const pass = value >= minimum;
          const Status = pass ? Check : TriangleAlert;
          return (
            <div key={key} className={pass ? "score" : "score low"}>
              <div className="score-title">
                {t[key]}{" "}
                <strong>
                  <Status size={14} />
                  {value}%
                </strong>
              </div>
              <div className="score-track">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={value}
                  aria-label={t[key]}
                  aria-valuetext={`${value}%, ${t.minimum} ${minimum}%`}
                  disabled={locked}
                  style={{
                    background: `linear-gradient(to right,var(--score) ${value}%, #373e4c ${value}%)`,
                  }}
                  onChange={(event) =>
                    changeCoverage({
                      ...run.coverage,
                      [key]: event.target.valueAsNumber,
                    })
                  }
                />
                <i style={{ left: minimum + "%" }} />
              </div>
              <span>
                {t.minimum} {minimum}%
              </span>
            </div>
          );
        })}
      </div>
      <p>
        {failure
          ? failure.job === "unit"
            ? t.fixUnitFirst
            : t.fixE2eFirst
          : t.adjustCoverage}
      </p>
    </>
  );
}

function artifacts(run: Simulation) {
  const { states, failure } = run;
  const files: { name: string; source: string; days?: number }[] = [];
  for (const env of matrix) {
    if (!["success", "failed"].includes(environmentStatus(run, env))) continue;
    if (failure?.job === "unit" && failure.environment === env.name) continue;
    const [os, node] = env.name.split(" ");
    files.push({
      name: `coverage-${os.toLowerCase()}-latest-node-${node}`,
      source: "Unit Tests",
      days: 14,
    });
  }
  if (states.build.status === "success")
    files.push({ name: "dist-1", source: "Build", days: 7 });
  if (states.lighthouse.status === "success")
    files.push({ name: "lighthouse-1", source: "Lighthouse CI", days: 7 });
  if (states.e2e.status === "failed")
    files.push({ name: "playwright-traces", source: "E2E Tests", days: 7 });
  if (states.e2e.status === "success" && run.branch === "main")
    files.push({ name: "github-pages", source: "E2E Tests" });
  return files;
}

function ArtifactPanel({
  run,
  language,
  files,
}: {
  run: Simulation;
  language: Language;
  files: ReturnType<typeof artifacts>;
}) {
  const t = messages[language];
  const { build, e2e, lighthouse, deploy } = run.states;
  const built = build.status === "success";
  const pages = files.some((file) => file.name === "github-pages");
  return (
    <>
      <strong>{t.artifactHint}</strong>
      <div className="artifact-flow">
        {(
          [
            ["Build", "dist/", "E2E Tests", built, e2e],
            ["Build", "dist/", "Lighthouse CI", built, lighthouse],
            ["E2E Tests", "github-pages", "Deploy", pages, deploy],
          ] as const
        ).map(([source, file, target, ready, job]) => {
          const transferred = ready && job.status !== "idle";
          return (
            <div key={target} className={transferred ? "available" : ""}>
              <span>{source}</span>
              <ArrowRight size={15} />
              <code>{file}</code>
              <ArrowRight size={15} />
              <span>{target}</span>
              <small>
                {transferred
                  ? t.received
                  : job.status === "idle"
                    ? t.pending
                    : t[job.status]}
              </small>
            </div>
          );
        })}
      </div>
      {!built && (
        <p>
          {["blocked", "cancelled"].includes(build.status)
            ? t.noBuild
            : t.awaitingBuild}
        </p>
      )}
      {run.branch !== "main" && <p>{t.noPages}</p>}
      {files.length > 0 && (
        <ul className="artifact-list" aria-label={t.artifacts}>
          {files.map((f) => (
            <li key={f.name}>
              <FileArchive size={15} />
              <code>{f.name}</code>
              <span>{f.source}</span>
              <span>
                {f.days
                  ? f.days + " " + t.days
                  : deploy.status === "success"
                    ? t.published
                    : t.saved}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const panels = {
  coverage: ChartNoAxesColumn,
  artifacts: Archive,
  Lighthouse: Gauge,
  CodeQL: ShieldCheck,
};
export function RunReports(props: Props) {
  const { language, run } = props;
  const t = messages[language];
  const [panel, setPanel] = useState<keyof typeof panels | null>(null);
  const files = artifacts(run);
  const missed = belowThreshold(run.coverage);
  const measured =
    run.states.unit.status === "success" ||
    (run.states.unit.status === "failed" && run.failure?.job !== "unit");
  const warningCount = warnings(run.scores).length;
  const badges = {
    CodeQL: props.scan.phase === "Results" && (
      <span>{props.scan.open.length}</span>
    ),
    Lighthouse: run.states.lighthouse.status === "success" &&
      warningCount > 0 && <span className="caution">⚠ {warningCount}</span>,
    artifacts: <span>{files.length}</span>,
    coverage: (measured || missed.length > 0) && (
      <span className={missed.length ? "low" : ""}>
        {metrics.length - missed.length}/{metrics.length}
      </span>
    ),
  };
  return (
    <div className="run-reports">
      <div className="report-switch">
        {(Object.keys(panels) as (keyof typeof panels)[]).map((key) => {
          const Icon = panels[key];
          return (
            <button
              key={key}
              aria-expanded={panel === key}
              aria-controls="run-details"
              onClick={() => setPanel(panel === key ? null : key)}
            >
              <Icon size={17} />
              {key === "Lighthouse" || key === "CodeQL" ? key : t[key]}{" "}
              {badges[key]}
              <ChevronDown size={14} />
            </button>
          );
        })}
      </div>
      <div id="run-details" hidden={!panel}>
        {panel === "CodeQL" && (
          <CodeQLPanel scan={props.scan} language={language} />
        )}
        {panel === "Lighthouse" && <LighthousePanel {...props} />}
        {panel === "coverage" && <CoveragePanel {...props} />}
        {panel === "artifacts" && (
          <ArtifactPanel run={run} language={language} files={files} />
        )}
      </div>
    </div>
  );
}
