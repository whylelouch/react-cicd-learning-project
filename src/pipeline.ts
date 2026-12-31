export function canDeploy(branch: string, passed: boolean) {
  return branch === "main" && passed;
}

export function completesTask(
  progress: number,
  branch: string,
  result: "success" | "failed" | "stopped",
  failedJob?: "unit" | "e2e",
) {
  if (progress === 2) return result === "failed" && failedJob === "unit";
  if (result !== "success") return false;
  if (progress === 1) return branch === "feature/demo";
  return (progress === 0 || progress === 3) && branch === "main";
}
