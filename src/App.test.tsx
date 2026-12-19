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
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const branch = () => screen.getByRole("combobox", { name: "Branch" });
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
  expect(screen.getByText("Running")).toBeVisible();
  expect(branch()).toBeDisabled();
  expect(button("Reset run")).toBeDisabled();
  expect(button("Clear terminal")).toBeDisabled();
  click("Stop");
  tick(12);
  expect(screen.getByText("00:03")).toBeVisible();
  expect(screen.getByText("Stopped")).toBeVisible();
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
  expect(screen.getByText("Passed")).toBeVisible();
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
  expect(screen.getByText("Passed")).toBeVisible();
  expect(screen.getByText("Skipped")).toBeVisible();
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
  expect(screen.getByText("Failed")).toBeVisible();
  expect(screen.getByText(/Build, E2E and Deploy blocked/)).toBeVisible();
  expect(
    screen.queryByText(
      /\$ npm run build|Production build created|Deployment successful/,
    ),
  ).toBeNull();
  expect(screen.getByText("00:06")).toBeVisible();
  click(/^Unit Tests /);
  click("Fix test");
  run(12);
  expect(screen.getByText("Passed")).toBeVisible();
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
  expect(screen.getByText("All exercises complete!")).toBeVisible();
  click("Start over");
  expect(screen.getByText("0 / 5")).toBeVisible();
  expect(screen.getByText("Idle")).toBeVisible();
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

test("matrix failure allows peers to finish but skips dependent jobs", () => {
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
  for (const job of ["Build", "E2E Tests", "Deploy"])
    expect(button(job + " · Skipped")).toBeVisible();
});
test("E2E failure preserves build and blocks only deployment", () => {
  render(<App />);
  click(/^E2E Tests /);
  click("Fail a test");
  run(10);
  expect(button("Build · Passed")).toBeVisible();
  expect(button("E2E Tests · Failed")).toBeVisible();
  expect(button("Deploy · Skipped")).toBeVisible();
  expect(screen.getByText(/Download build artifact/)).toBeVisible();
});
