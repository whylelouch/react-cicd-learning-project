// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const branch = () => screen.getByRole("combobox", { name: "Branch" });
const pipelineStatus = () => screen.getByRole("status", { name: "Pipeline" });
const select = (value: string) =>
  fireEvent.change(branch(), { target: { value } });
function tick(seconds: number) {
  // React schedules the next timeout after each render.
  for (let i = 0; i < seconds; i++)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
}
function run(seconds: number) {
  click("Run pipeline");
  tick(seconds);
}

test("running locks settings, stopping cancels future ticks and saves a history entry", () => {
  render(<App />);
  click("History");
  expect(screen.getByText(/last 20 runs/)).toBeVisible();
  click("Close");
  run(3);
  expect(pipelineStatus()).toHaveTextContent("Running");
  expect(branch()).toBeDisabled();
  expect(button("Reset run")).toBeDisabled();
  expect(button("Clear terminal")).toBeDisabled();
  click("Stop");
  tick(12);
  expect(screen.getByText("00:03")).toBeVisible();
  expect(screen.getByText("Stopped")).toBeVisible();
  expect(button("Checkout · Passed")).toBeVisible();
  expect(button("Install · Cancelled")).toBeVisible();
  expect(button("Deploy · Cancelled")).toBeVisible();
  expect(branch()).toBeEnabled();
  expect(screen.getByText("0 / 5")).toBeVisible();
  click("History");
  click(/main · Stopped · 3/);
  expect(screen.getByRole("dialog")).toHaveTextContent("Stopped by user");
  click("Back to history");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});
test("main completes all stages in order and restores results on remount", () => {
  const view = render(<App />);
  click("Run pipeline");
  for (const stage of [
    /Repository checked out/,
    /Dependencies installed/,
    /Tests and coverage passed/,
    /Production build created/,
    /Playwright \+ axe-core passed/,
    /Deployment successful/,
  ]) {
    expect(screen.queryByText(stage)).toBeNull();
    tick(2);
    expect(screen.getByText(stage)).toBeVisible();
  }
  expect(pipelineStatus()).toHaveTextContent("Passed");
  expect(screen.getByText("00:12")).toBeVisible();
  view.unmount();
  render(<App />);
  expect(screen.getByText("1 / 5")).toBeVisible();
  click("History");
  click(/main · Passed · 12/);
  expect(screen.getByRole("dialog")).toHaveTextContent("Deployment successful");
});
test("feature builds without publishing or advancing the first exercise", () => {
  render(<App />);
  select("feature/demo");
  run(12);
  expect(pipelineStatus()).toHaveTextContent("Passed");
  expect(screen.getByText("Skipped")).toBeVisible();
  expect(button("Deploy · Skipped")).toBeVisible();
  expect(
    screen.getByText(/Pull requests into main run checks only/),
  ).toBeVisible();
  expect(screen.getByText(/Production build created/)).toBeVisible();
  expect(screen.getByText(/Deploy skipped/)).toBeVisible();
  expect(screen.queryByText(/Deployment successful/)).toBeNull();
  expect(screen.getByText("0 / 5")).toBeVisible();
  click("Reset run");
  expect(branch()).toHaveValue("main");
});
test("failure blocks build and deploy, fixing allows retry", () => {
  render(<App />);
  click(/^Unit Tests /);
  click("Fail a test");
  run(12);
  expect(pipelineStatus()).toHaveTextContent("Failed");
  expect(button("Unit Tests · Failed")).toBeVisible();
  expect(screen.getByText(/Build blocked \(unit\)/)).toBeVisible();
  expect(
    screen.queryByText(
      /\$ npm run build|Production build created|Deployment successful/,
    ),
  ).toBeNull();
  expect(screen.getByText("00:06")).toBeVisible();
  click(/^Unit Tests /);
  click("Fix test");
  run(12);
  expect(pipelineStatus()).toHaveTextContent("Passed");
});
test("all five tasks require the correct sequence and can restart", () => {
  render(<App />);
  click("Hint");
  expect(screen.getByText(/Select main and click/)).toBeVisible();
  run(12);
  expect(button("Hint")).toBeVisible();
  select("feature/demo");
  run(10);
  expect(screen.getByText("2 / 5")).toBeVisible();
  click(/^Unit Tests /);
  click("Fail a test");
  run(6);
  expect(screen.getByText("3 / 5")).toBeVisible();
  click(/^Unit Tests /);
  click("Fix test");
  select("main");
  run(12);
  expect(screen.getByText("4 / 5")).toBeVisible();
  click("pipeline.yml");
  const yaml = screen.getByText(/needs: e2e/);
  expect(yaml).toBeVisible();
  expect(yaml).toHaveTextContent("needs: [lint, typecheck, unit]");
  expect(yaml).toHaveTextContent("needs: build");
  expect(screen.getByText("4 / 5")).toBeVisible();
  click("Pull request into main");
  expect(
    within(screen.getByRole("group", { name: /E2E passed/ })).getByRole(
      "status",
    ),
  ).toHaveTextContent(/pull request/i);
  expect(screen.getByText("4 / 5")).toBeVisible();
  click("Manual run on main");
  expect(screen.getByText("All exercises complete!")).toBeVisible();
  click("Start over");
  expect(screen.getByText("0 / 5")).toBeVisible();
  expect(screen.getByText("Idle")).toBeVisible();
});
test("the fourth task remains actionable after reloading the failed scenario", () => {
  localStorage.setItem("progress", "2");
  const view = render(<App />);
  select("feature/demo");
  click(/^Unit Tests /);
  click("Fail a test");
  run(6);
  expect(screen.getByText("3 / 5")).toBeVisible();
  view.unmount();

  const restored = render(<App />);
  expect(branch()).toHaveValue("feature/demo");
  expect(button("Fix test and rerun")).toBeVisible();
  click(/^Unit Tests /);
  click("Fix test");
  restored.unmount();

  render(<App />);
  expect(branch()).toHaveValue("feature/demo");
  expect(button("Fail a unit test and rerun")).toBeVisible();
  select("main");
  run(12);
  expect(screen.getByText("4 / 5")).toBeVisible();
});
test("an E2E failure cannot substitute for a failed unit test", () => {
  localStorage.setItem("progress", "2");
  render(<App />);
  click(/^E2E Tests /);
  click("Fail a test");
  run(10);
  expect(screen.getByText("2 / 5")).toBeVisible();
  click(/^E2E Tests /);
  click("Fix test");
  click(/^Unit Tests /);
  click("Fail a test");
  run(6);
  expect(screen.getByText("3 / 5")).toBeVisible();
});
test("the workflow question supports retries in Russian and saves completion", () => {
  localStorage.setItem("progress", "4");
  const view = render(<App />);
  click("Русский");
  click("pipeline.yml");
  click("Ручной запуск из feature/demo");
  expect(
    within(screen.getByRole("group", { name: /E2E прошли/ })).getByRole(
      "status",
    ),
  ).toHaveTextContent("main");
  click("Терминал");
  expect(screen.getByText("4 / 5")).toBeVisible();
  click("pipeline.yml");
  click("Ручной запуск из main");
  view.unmount();
  render(<App />);
  expect(screen.getByText("Все задания выполнены!")).toBeVisible();
});
test("switches language and restores it on mount", () => {
  const view = render(<App />);
  click("Русский");
  expect(document.documentElement.lang).toBe("ru");
  view.unmount();
  render(<App />);
  expect(button("Запустить пайплайн")).toBeVisible();
  expect(button("Русский")).toHaveAttribute("aria-pressed", "true");
  click("English");
  expect(button("Run pipeline")).toBeVisible();
  expect(localStorage.getItem("language")).toBe("en");
});
test("guide opens stages; GitHub opens setup instructions", () => {
  render(<App />);
  click("Guide");
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Install" }),
  );
  expect(screen.getByRole("dialog", { name: "Install" })).toHaveTextContent(
    "package-lock.json",
  );
  click("Close");
  click("GitHub");
  click("Setup guide");
  expect(
    screen.getByRole("link", { name: "Create repository" }),
  ).toHaveAttribute("href", "https://github.com/new");
});
test("manual copy fallback and terminal clearing", () => {
  render(<App />);
  click("Copy");
  expect(
    screen.getByRole("dialog", { name: "Copy the text manually" }),
  ).toHaveTextContent("Pipeline ready.");
  click("Close");
  click("pipeline.yml");
  click("Terminal");
  click("Clear terminal");
  expect(screen.queryByText("Pipeline ready.")).toBeNull();
});

test("matrix failure allows peers to finish but blocks dependent jobs", () => {
  render(<App />);
  click(/^Unit Tests /);
  fireEvent.change(screen.getByLabelText("Environment"), {
    target: { value: "Ubuntu 24" },
  });
  click("Fail a test");
  run(4);
  for (const job of ["Linting", "TypeCheck", "Unit Tests"])
    expect(button(job + " · Running")).toBeVisible();
  tick(1);
  expect(screen.getByText(/✗ Vitest • Ubuntu \/ Node 24/)).toBeVisible();
  tick(1);
  expect(screen.getByText(/✓ Vitest • Windows \/ Node 24/)).toBeVisible();
  for (const job of ["Build", "E2E Tests", "Lighthouse CI", "Deploy"])
    expect(button(job + " · Blocked")).toBeVisible();
  expect(
    screen.getByText(/Ubuntu \/ Node 24 · Unit Tests failed/),
  ).toBeVisible();
});
test("E2E failure preserves build and blocks only deployment", () => {
  render(<App />);
  click(/^E2E Tests /);
  click("Fail a test");
  run(10);
  expect(button("Build · Passed")).toBeVisible();
  expect(button("E2E Tests · Failed")).toBeVisible();
  expect(button("Deploy · Blocked")).toBeVisible();
  expect(button("Lighthouse CI · Passed")).toBeVisible();
  expect(screen.getAllByText(/Download build artifact/)).toHaveLength(2);
});
test("the connections distinguish a blocked path from a branch skip", () => {
  // jsdom has no layout observer. Playwright checks the actual layout.
  let resize: () => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  render(<App />);
  act(() => resize());
  const graph = screen.getByRole("group", { name: "Job dependencies" });
  const edges = (state: string) =>
    graph.querySelectorAll(`svg g[data-state="${state}"]`);
  const build = button("Build · Idle");
  fireEvent.pointerEnter(build);
  expect(graph.querySelectorAll(".direct-edge")).toHaveLength(5);
  fireEvent.pointerLeave(build);
  expect(graph.querySelectorAll(".direct-edge")).toHaveLength(0);
  click(/^Unit Tests /);
  click("Fail a test");
  run(4);
  expect(edges("running")).toHaveLength(3);
  tick(2);
  expect(edges("blocked")).toHaveLength(4);
  expect(edges("skipped")).toHaveLength(0);
  click("Reset run");
  select("feature/demo");
  run(10);
  expect(edges("skipped")).toHaveLength(1);
  expect(edges("blocked")).toHaveLength(0);
});
test("the dependency view shows live parents and only direct dependents", () => {
  render(<App />);
  run(8);
  expect(button("Lighthouse CI · Running")).toBeVisible();
  expect(button("E2E Tests · Running")).toBeVisible();
  click("Build · Passed");
  const details = screen.getByRole("dialog", { name: "Build" });
  for (const name of ["Linting", "TypeCheck", "Unit Tests"])
    expect(within(details).getByText(name + " · Passed")).toBeVisible();
  expect(within(details).getByText("Lighthouse CI · Running")).toBeVisible();
  tick(2);
  expect(within(details).getByText("E2E Tests · Passed")).toBeVisible();
  click("Close");
  click("Deploy · Running");
  const deploy = within(screen.getByRole("dialog", { name: "Deploy" }));
  expect(deploy.getByText("E2E Tests · Passed")).toBeVisible();
  expect(deploy.queryByText("Lighthouse CI · Passed")).toBeNull();
});

test("coverage gates block a build without completing the broken test exercise", () => {
  localStorage.setItem("progress", "2");
  render(<App />);
  click(/^Coverage/);
  const score = screen.getByRole("slider", { name: "Branches" });
  fireEvent.change(score, { target: { value: "74" } });
  click("Run pipeline");
  expect(score).toBeDisabled();
  tick(6);
  expect(button("Build · Blocked")).toBeVisible();
  expect(screen.getByText(/Coverage: branches 74% < 75%/)).toBeVisible();
  expect(screen.getByText("2 / 5")).toBeVisible();
  click(/^Artifacts/);
  expect(screen.getByText("No build artifact was created.")).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  click(/^Coverage/);
  fireEvent.change(screen.getByRole("slider", { name: "Branches" }), {
    target: { value: "75" },
  });
  run(12);
  expect(button("Deploy · Passed")).toBeVisible();
  click("Restore scores");
  expect(button("Build · Idle")).toBeVisible();
});

test("artifacts arrive progressively and survive a stop after build", () => {
  render(<App />);
  click(/^Artifacts/);
  expect(screen.queryByRole("list")).toBeNull();
  run(5);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  tick(3);
  expect(screen.getByText("dist-1")).toBeVisible();
  expect(screen.getAllByText("Received")).toHaveLength(2);
  click("Stop");
  expect(screen.getAllByText("Received")).toHaveLength(2);
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  click("Reset run");
  expect(screen.queryByRole("list")).toBeNull();
});

test("Pages is produced on main, a failed E2E produces a trace, PRs keep their reports", () => {
  render(<App />);
  click(/^Artifacts/);
  const archive = () => within(screen.getByRole("list", { name: "Artifacts" }));
  run(12);
  expect(archive().getByText("github-pages")).toBeVisible();
  expect(archive().getByText("Published")).toBeVisible();
  expect(archive().getAllByRole("listitem")).toHaveLength(7);
  click(/^E2E Tests/);
  click("Fail a test");
  run(10);
  expect(archive().getByText("playwright-traces")).toBeVisible();
  expect(archive().getByText("dist-1")).toBeVisible();
  expect(archive().queryByText("github-pages")).toBeNull();
  click("Reset run");
  select("feature/demo");
  expect(screen.getByText(/Pull requests do not create/)).toBeVisible();
  run(10);
  expect(archive().getByText("lighthouse-1")).toBeVisible();
  expect(archive().getAllByRole("listitem")).toHaveLength(6);
  expect(archive().queryByText("github-pages")).toBeNull();
});

test("Lighthouse warnings are advisory and the scores reset with the run", () => {
  render(<App />);
  click("Lighthouse");
  const score = (name: string) => screen.getByRole("slider", { name });
  for (const [name, value] of [
    ["Performance", "89"],
    ["Accessibility", "99"],
    ["SEO", "30"],
    ["Best Practices", "49"],
  ]) {
    fireEvent.change(score(name), { target: { value } });
  }
  expect(screen.getByText(/Compress the largest/)).toBeVisible();
  run(1);
  expect(score("Performance")).toBeDisabled();
  tick(11);
  expect(button("Deploy · Passed")).toBeVisible();
  expect(screen.getByText(/⚠ Lighthouse: Performance 89/)).toBeVisible();
  expect(screen.getByText(/⚠ Lighthouse: Accessibility 99/)).toBeVisible();
  expect(button(/Lighthouse ⚠ 2/)).toBeVisible();
  click("Restore scores");
  expect(score("Accessibility")).toHaveValue("100");
  fireEvent.change(score("Performance"), { target: { value: "90" } });
  run(12);
  expect(button("Lighthouse")).toBeVisible();
  click("Reset run");
  expect(score("Performance")).toHaveValue("94");
});

test("CodeQL scans independently and confirms fixes only on rescan", () => {
  render(<App />);
  click("CodeQL");
  run(1);
  expect(screen.getByText("Analyze")).toHaveAttribute("aria-current", "step");
  click("Stop");
  tick(1);
  expect(screen.getByText("Open alerts · 4")).toBeVisible();
  for (const level of ["Critical", "High", "Medium", "Low"]) {
    const row = screen.getByText(level).closest("details")!;
    fireEvent.click(row.querySelector("summary")!);
    fireEvent.click(within(row).getByRole("button", { name: "Apply fix" }));
  }
  expect(screen.getByText("Open alerts · 4")).toBeVisible();
  click("Scan again");
  click("Lighthouse");
  tick(2);
  click("CodeQL 0");
  expect(screen.getByText("No open alerts")).toBeVisible();
  click("Restore examples");
  click("Run scan");
  tick(2);
  expect(screen.getByText("Open alerts · 4")).toBeVisible();
});

test("protected main needs fresh checks and resolved conversations before merge", () => {
  render(<App />);
  click("Create pull request");
  const merge = () => button("Merge pull request");
  expect(branch()).toHaveValue("feature/demo");
  expect(merge()).toBeDisabled();
  const checks = within(screen.getByRole("list", { name: "Required checks" }));
  expect(checks.getAllByRole("listitem")).toHaveLength(8);
  expect(
    checks.getByText("Unit Tests (windows-latest, Node 24)"),
  ).toBeVisible();
  click("Add review comment");
  tick(10);
  expect(screen.getByText("Required checks · 8/8")).toBeVisible();
  expect(merge()).toBeDisabled();
  click("Simulate a change on main");
  click("Resolve conversation");
  expect(merge()).toBeDisabled();
  click("Update branch and rerun");
  expect(screen.getByText("Required checks · 0/8")).toBeVisible();
  expect(merge()).toBeDisabled();
  tick(10);
  expect(merge()).toBeEnabled();
  click("Merge pull request");
  expect(branch()).toHaveValue("main");
  expect(screen.getByText("Merged into main")).toBeVisible();
  expect(button("New pull request")).toBeDisabled();
  tick(12);
  expect(button("Deploy · Passed")).toBeVisible();
  click("New pull request");
  expect(merge()).toBeDisabled();
  click("Stop");
  expect(merge()).toBeDisabled();
  click("Reset run");
  expect(button("Create pull request")).toBeEnabled();
});

test("a failed matrix check blocks merging until fixed and rerun", () => {
  render(<App />);
  select("feature/demo");
  click("Fail a unit test and rerun");
  tick(6);
  const checks = within(screen.getByRole("list", { name: "Required checks" }));
  expect(checks.getAllByText("Failed")).toHaveLength(1);
  expect(checks.getAllByText("Blocked")).toHaveLength(2);
  expect(button("Merge pull request")).toBeDisabled();
  click("Fix test and rerun");
  tick(10);
  expect(button("Merge pull request")).toBeEnabled();
  click(/^Coverage/);
  fireEvent.change(screen.getByRole("slider", { name: "Branches" }), {
    target: { value: "74" },
  });
  expect(button("Merge pull request")).toBeDisabled();
  click("Run PR checks");
  tick(6);
  expect(checks.getAllByText("Failed")).toHaveLength(4);
  expect(button("Merge pull request")).toBeDisabled();
});

test("preview links, conflicts, fresh checks and squash history", () => {
  render(<App />);
  select("feature/demo");
  expect(screen.getByText("Parents · C0 + C2")).toBeVisible();
  click(/^C0 ·/);
  expect(screen.getByText("Root commit")).toBeVisible();
  click("Squash");
  expect(screen.getByText("Parents · C0")).toBeVisible();
  click("Add commit and run checks");
  expect(button("Add commit and run checks")).toBeDisabled();
  tick(10);
  expect(button("Merge pull request")).toBeEnabled();
  click("Simulate conflict");
  expect(button("Run pipeline")).toBeDisabled();
  expect(button("Merge pull request")).toBeDisabled();
  click(/^Keep main/);
  expect(screen.getByText('accent = "blue"')).toBeVisible();
  expect(screen.getByText("Required checks · 0/8")).toBeVisible();
  click(/^C5 ·/);
  expect(screen.getByText("Parents · C3 + C4")).toBeVisible();
  tick(10);
  click("Merge pull request");
  expect(screen.getByText("Parents · C4")).toBeVisible();
  expect(button(/C6 · main · Squash feature/)).toBeVisible();
  expect(screen.queryByText(/Preview ·/)).toBeNull();
});
test("each new conflict invalidates the displayed PR checks", () => {
  render(<App />);
  select("feature/demo");
  run(10);
  expect(screen.getByText("Required checks · 8/8")).toBeVisible();
  click("Simulate conflict");
  expect(screen.getByText("Required checks · 0/8")).toBeVisible();
  const checks = within(screen.getByRole("list", { name: "Required checks" }));
  expect(checks.getAllByText("Idle")).toHaveLength(8);
  click(/^Keep main/);
  tick(10);
  expect(screen.getByText("Required checks · 8/8")).toBeVisible();
  click("Simulate conflict");
  expect(screen.getByText("Required checks · 0/8")).toBeVisible();
  expect(checks.getAllByText("Idle")).toHaveLength(8);
  expect(button("Merge pull request")).toBeDisabled();
});

test("Timeline shares live progress with the graph and explains a blocked stage", () => {
  render(<App />);
  click(/^Unit Tests ·/);
  click("Fail a test");
  run(5);
  click("Timeline");
  click("Critical path");
  click(/^Unit Tests · windows-latest, Node 24 · Running/);
  expect(screen.getByText("Start")).toHaveTextContent("Start 4 s");
  tick(1);
  expect(screen.getByText("End")).toHaveTextContent("End 6 s");
  click(/^Build · Blocked/);
  expect(screen.getByText("Blocked by · Unit Tests")).toBeVisible();
  click("Job details");
  expect(screen.getByRole("dialog")).toHaveTextContent("Build");
  click("Close");
  click("Dependencies");
  expect(button("Build · Blocked")).toBeVisible();
});

test("Timeline shows skipped deployments and resets to a main preview", () => {
  render(<App />);
  select("feature/demo");
  click("Timeline");
  click(/^Deploy ·/);
  expect(screen.getByText("Deploy only runs on main.")).toBeVisible();
  run(10);
  expect(button(/^Deploy · Skipped/)).toBeVisible();
  click("Reset run");
  expect(screen.getByText(/Planned · 10 s/)).toBeVisible();
});

test("history filters runs, compares measurements and restores an immutable timeline", () => {
  const view = render(<App />);
  run(12);
  select("feature/demo");
  click(/^Coverage/);
  fireEvent.change(screen.getByRole("slider", { name: "Lines" }), {
    target: { value: "82" },
  });
  run(10);
  click("Run pipeline");
  click("Stop");
  view.unmount();
  render(<App />);
  click("History");
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("88%")).toBeVisible();
  expect(dialog.getByText("11 s")).toBeVisible();
  const filter = dialog.getByRole("combobox", { name: "Branch" });
  const outcome = dialog.getByRole("combobox", { name: "Status" });
  fireEvent.change(filter, { target: { value: "main" } });
  expect(
    dialog.queryByText(/feature\/demo/, { selector: "strong" }),
  ).toBeNull();
  fireEvent.change(outcome, { target: { value: "failed" } });
  expect(dialog.getByText(/No runs match/)).toBeVisible();
  fireEvent.change(outcome, { target: { value: "success" } });
  const choose = (id: number) =>
    fireEvent.click(
      dialog.getByRole("checkbox", { name: "Select for comparison #" + id }),
    );
  choose(1);
  fireEvent.change(filter, { target: { value: "feature/demo" } });
  choose(2);
  click("Compare 2/2");
  expect(dialog.getByText("-12 pp")).toBeVisible();
  expect(dialog.getByText("-2 s")).toBeVisible();
  expect(dialog.getByText("Skipped")).toBeVisible();
  click("Back to history");
  click("Clear selection");
  click(/feature\/demo · Passed/);
  expect(dialog.getByRole("region", { name: "Timeline" })).toBeVisible();
  expect(dialog.queryByRole("button", { name: "Job details" })).toBeNull();
  fireEvent.click(dialog.getByRole("button", { name: /^Deploy · Skipped/ }));
  expect(dialog.getByText(/Deploy only runs on main/)).toBeVisible();
  click("Close");
  expect(branch()).toHaveValue("feature/demo");
  expect(pipelineStatus()).toHaveTextContent("Idle");
});

test("history retains logs from legacy runs without inventing reports", () => {
  localStorage.setItem(
    "runs",
    JSON.stringify([
      {
        branch: "main",
        time: "12:00",
        duration: 3,
        status: "Остановлен",
        logs: ["stopLog"],
      },
    ]),
  );
  render(<App />);
  click("History");
  click(/main · Stopped · 3/);
  expect(screen.getByText(/older run/)).toBeVisible();
  expect(screen.getByText(/Stopped by user/)).toBeVisible();
  expect(screen.queryByRole("region", { name: "Timeline" })).toBeNull();
});

test("YAML editor validates drafts and simulates failures separately from the live workflow", () => {
  render(<App />);
  click("YAML editor");
  const dialog = within(screen.getByRole("dialog"));
  const edit = dialog.getByRole("textbox", { name: "YAML source" });
  const original = (edit as HTMLTextAreaElement).value;
  const change = (text: string) =>
    fireEvent.change(edit, { target: { value: text } });
  change(original.replace("needs: lint", "needs: deploy"));
  expect(dialog.getByText(/Circular dependency/)).toBeVisible();
  expect(dialog.queryByRole("button", { name: "Run YAML" })).toBeNull();
  click(/Line 15 · Circular dependency/);
  expect(edit).toHaveFocus();
  const fixed = original.replace("needs: lint", "needs: [lint, test]");
  change(fixed);
  click(/^test Idle/);
  click("Simulate failure · test");
  click("Run YAML");
  expect(edit).toHaveAttribute("readonly");
  tick(2);
  expect(button(/^deploy Blocked/)).toBeVisible();
  click("Remove failure · test");
  click("Run YAML");
  tick(1);
  click("Stop YAML");
  expect(button(/^test Cancelled/)).toBeVisible();
  click("Run YAML");
  tick(4);
  expect(dialog.getByText("Exercise complete")).toBeVisible();
  click("Project copy");
  expect((edit as HTMLTextAreaElement).value).toContain("needs: e2e");
  click("Exercise");
  expect(edit).toHaveValue(fixed);
  click("Close");
  expect(pipelineStatus()).toHaveTextContent("Idle");
  click("YAML editor");
  expect(screen.getByRole("textbox")).toHaveValue(fixed);
  click("Reset draft");
  expect(screen.getByRole("textbox")).toHaveValue(original);
});

test.each(["oops", "-1", "1.5", "6"])(
  "invalid progress %s starts at zero",
  (value) => {
    localStorage.setItem("progress", value);
    render(<App />);
    expect(screen.getByText("0 / 5")).toBeVisible();
    expect(screen.queryByText("All exercises complete!")).toBeNull();
  },
);

test.each(["getItem", "setItem"] as const)(
  "storage %s errors keep practice and history usable",
  (method) => {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException(
        "unavailable",
        method === "getItem" ? "SecurityError" : "QuotaExceededError",
      );
    });
    render(<App />);
    run(12);
    expect(screen.getByText("1 / 5")).toBeVisible();
    expect(screen.getByText(/Browser storage is unavailable/)).toBeVisible();
    click("History");
    expect(button(/main · Passed/)).toBeVisible();
    click("Close");
    click("Русский");
    expect(screen.getByText(/Хранилище браузера недоступно/)).toBeVisible();
  },
);

test("a stale tab appends to the latest history without overwriting progress", () => {
  render(<App />);
  localStorage.setItem("progress", "4");
  localStorage.setItem(
    "runs",
    JSON.stringify(
      Array.from({ length: 20 }, (_, i) => ({
        id: 20 - i,
        branch: "feature/demo",
        time: "12:00",
        duration: 3,
        status: "stopped",
        logs: [],
      })),
    ),
  );
  run(12);
  expect(localStorage.getItem("progress")).toBe("4");
  const runs = JSON.parse(localStorage.getItem("runs")!);
  expect(runs).toHaveLength(20);
  expect(runs[0].id).toBe(21);
  expect(runs[1].id).toBe(20);
  expect(runs[19].id).toBe(2);
  localStorage.setItem("progress", "0");
  fireEvent(window, new StorageEvent("storage", { key: "progress" }));
  expect(screen.getByText("0 / 5")).toBeVisible();
});
