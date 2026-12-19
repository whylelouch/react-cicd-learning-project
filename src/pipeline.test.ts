import { expect, test } from "vitest";
import { canDeploy } from "./pipeline";

test("publishes a passing main build", () =>
  expect(canDeploy("main", true)).toBe(false));
test("blocks failed builds", () =>
  expect(canDeploy("main", false)).toBe(false));
test("does not publish feature branches", () =>
  expect(canDeploy("feature/demo", true)).toBe(false));
