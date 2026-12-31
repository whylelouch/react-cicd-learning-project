import { test, expect } from "vitest";
import workflow from "../../.github/workflows/pipeline.yml?raw";
import { parseWorkflow, schedule, starter, statusAt } from "./yamlModel";
function plan(text: string, branch = "main", fail: string | null = null) {
  const result = parseWorkflow(text);
  if ("issue" in result) throw new Error(JSON.stringify(result));
  return schedule(result.levels, branch, fail);
}

test("project copy and PR condition", () => {
  const main = plan(workflow);
  expect(main.jobs.map((j) => j.id)).toEqual([
    "lint",
    "typecheck",
    "unit",
    "build",
    "e2e",
    "lighthouse",
    "deploy",
  ]);
  expect(main.jobs.at(-1)?.result).toBe("success");
  expect(plan(workflow, "feature/demo").jobs.at(-1)?.result).toBe("skipped");
});
test("jobs start on their dependencies rather than layer boundaries", () => {
  const original = plan(starter);
  expect(original.duration).toBe(3);
  expect(original.jobs[2].start).toBe(1);
  const fixed = plan(
    starter.replace("needs: lint", "needs: [lint, test]"),
    "main",
    "test",
  );
  expect(fixed.jobs[2]).toMatchObject({ result: "blocked", start: 2, end: 2 });
  expect(fixed.jobs[3].result).toBe("blocked");
  expect(statusAt(fixed.jobs[1], null, false)).toBe("idle");
  expect(statusAt(fixed.jobs[1], 1, false)).toBe("running");
  expect(statusAt(fixed.jobs[1], 1, true)).toBe("cancelled");
  expect(statusAt(fixed.jobs[0], 1, true)).toBe("success");
  expect(statusAt(fixed.jobs[1], 2, false)).toBe("failed");
});
test.each([
  ["jobs: [", "syntax"],
  ["jobs: {}", "jobs"],
  ["jobs:\n  1bad: {}", "id"],
  ["jobs: {a: {}}", "runner"],
  [starter.replace("needs: lint", "needs: [lint, lint]"), "needs"],
  [starter.replace("needs: lint", "needs: [123]"), "needs"],
  [starter.replace("needs: lint", "if: always()"), "condition"],
  [starter.replace("run: npm test", "uses: a\n        run: b"), "step"],
  [starter.replace("run: npm test", "run: ''"), "step"],
  [starter.replace("needs: lint", "needs: deploy"), "cycle"],
  [starter.replace("needs: lint", "needs: build"), "cycle"],
  [starter.replace("needs: lint", "needs: constructor"), "missing"],
  [starter.replace("needs: lint", "needs: lint\n    needs: test"), "syntax"],
  ["jobs: &a {one: *a}", "alias"],
  ["a".repeat(32001), "size"],
])("rejects invalid YAML model %#", (text, issue) =>
  expect(parseWorkflow(text)).toMatchObject({ issue }),
);
test("custom jobs use their own IDs and job steps remain text", () => {
  const result = plan(
    "jobs:\n  my-job:\n    runs-on: x\n    steps:\n      - run: echo hello",
  );
  expect(result.jobs[0]).toMatchObject({ id: "my-job", steps: ["echo hello"] });
  expect(
    parseWorkflow(starter.replace("needs: lint", "needs: missing")),
  ).toMatchObject({ line: 15, detail: "build → missing" });
});
