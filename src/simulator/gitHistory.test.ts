import { expect, test } from "vitest";
import {
  newHistory,
  addCommit,
  advanceMain,
  syncBranch,
  integrate,
} from "./gitHistory";

test("merge and squash keep the same files with different ancestry", () => {
  const initial = newHistory();
  const behind = advanceMain(initial);
  expect(integrate(behind)).toBe(behind);
  const synced = syncBranch(behind);
  expect(synced.commits[synced.feature].parents).toEqual([2, 3]);
  const merge = integrate(synced);
  const squash = integrate({ ...synced, strategy: "squash" });
  expect(merge.commits[merge.main].parents).toEqual([3, 4]);
  expect(squash.commits[squash.main].parents).toEqual([3]);
  expect(merge.commits[merge.main].accent).toEqual(
    squash.commits[squash.main].accent,
  );
  expect(initial.commits).toHaveLength(3);
  expect(addCommit(merge, "commit")).toBe(merge);
});

test("repeated conflicts always have two differing edits and require a resolution", () => {
  let git = newHistory();
  for (const choice of ["feature", "main", "main", "feature"] as const) {
    const base = git.commits[git.main].accent;
    const conflict = advanceMain(git, true);
    const main = conflict.commits[conflict.main].accent;
    const feature = conflict.commits[conflict.feature].accent;
    expect(new Set([base, main, feature]).size).toBe(3);
    expect(syncBranch(conflict)).toBe(conflict);
    expect(integrate(conflict)).toBe(conflict);
    git = syncBranch(conflict, choice);
    expect(git.commits[git.feature].accent).toBe(
      choice === "main" ? main : feature,
    );
  }
});
