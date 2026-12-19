import { expect, test } from "vitest";
import { canDeploy, completesTask } from "./pipeline";

test("publishes a passing main build", () =>
  expect(canDeploy("main", true)).toBe(true));
test("blocks failed builds", () =>
  expect(canDeploy("main", false)).toBe(false));
test("does not publish feature branches", () =>
  expect(canDeploy("feature/demo", true)).toBe(false));

test.each(["main-dev", "MAIN", "feature/main", ""])(
  "rejects non-main ref %s",
  (ref) => {
    expect(canDeploy(ref, true)).toBe(false);
  },
);

test.each([
  [0, "main", "success", true],
  [0, "feature/demo", "success", false],
  [1, "main", "success", false],
  [1, "feature/demo", "success", true],
  [2, "main", "stopped", false],
  [2, "main", "failed", true],
  [3, "feature/demo", "success", false],
  [3, "main", "failed", false],
  [3, "main", "success", true],
  [4, "main", "success", false],
  [5, "main", "success", false],
] as const)(
  "progress %i on %s (%s) advances: %s",
  (progress, branch, status, expected) => {
    expect(completesTask(progress, branch, status)).toBe(expected);
  },
);
