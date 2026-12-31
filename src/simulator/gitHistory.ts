export type Strategy = "merge" | "squash";
export type Side = "main" | "feature";
type Change =
  | "base"
  | "theme"
  | "tests"
  | "commit"
  | "fail"
  | "fix"
  | "docs"
  | "conflict"
  | "update"
  | "resolve"
  | Strategy;
type Commit = {
  branch: Side;
  change: Change;
  parents: number[];
  accent: string;
};

// IDs are indexes in this exercise's append-only history.
export type GitHistory = {
  commits: Commit[];
  main: number;
  feature: number;
  sync: "current" | "behind" | "conflict";
  strategy: Strategy;
  merged: boolean;
};

export function newHistory(): GitHistory {
  return {
    commits: [
      { branch: "main", change: "base", parents: [], accent: "gray" },
      { branch: "feature", change: "theme", parents: [0], accent: "mint" },
      { branch: "feature", change: "tests", parents: [1], accent: "mint" },
    ],
    main: 0,
    feature: 2,
    sync: "current",
    strategy: "merge",
    merged: false,
  };
}

function append(git: GitHistory, commit: Commit): GitHistory {
  return {
    ...git,
    commits: [...git.commits, commit],
    [commit.branch]: git.commits.length,
  };
}

export function addCommit(
  git: GitHistory,
  change: "commit" | "fix" | "fail",
): GitHistory {
  if (git.merged || git.sync === "conflict") return git;
  return append(git, {
    branch: "feature",
    change,
    parents: [git.feature],
    accent: git.commits[git.feature].accent,
  });
}

export function advanceMain(git: GitHistory, conflict = false): GitHistory {
  if (git.merged || git.sync !== "current") return git;
  const base = git.commits[git.main].accent;
  // A conflict needs two different edits since the last synchronization.
  if (conflict && base === git.commits[git.feature].accent) {
    git = append(git, {
      branch: "feature",
      change: "theme",
      parents: [git.feature],
      accent: base === "mint" ? "blue" : "mint",
    });
  }
  const accent = ["blue", "mint", "violet"].find(
    (value) => value !== base && value !== git.commits[git.feature].accent,
  )!;
  return append(
    { ...git, sync: conflict ? "conflict" : "behind" },
    {
      branch: "main",
      change: conflict ? "conflict" : "docs",
      parents: [git.main],
      accent: conflict ? accent : git.commits[git.main].accent,
    },
  );
}

export function syncBranch(git: GitHistory, choice?: Side): GitHistory {
  if (
    git.merged ||
    git.sync === "current" ||
    (git.sync === "conflict" && !choice)
  )
    return git;
  return append(
    { ...git, sync: "current" },
    {
      branch: "feature",
      change: git.sync === "conflict" ? "resolve" : "update",
      parents: [git.feature, git.main],
      accent: git.commits[choice === "main" ? git.main : git.feature].accent,
    },
  );
}

export function integrate(git: GitHistory): GitHistory {
  if (git.merged || git.sync !== "current") return git;
  return append(
    { ...git, merged: true },
    {
      branch: "main",
      change: git.strategy,
      parents: git.strategy === "merge" ? [git.main, git.feature] : [git.main],
      accent: git.commits[git.feature].accent,
    },
  );
}
