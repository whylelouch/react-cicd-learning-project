export function canDeploy(branch: string, passed: boolean) {
  return branch === "main" && passed;
}

export function completesTask(
  progress: number,
  branch: string,
  result: string,
) {
  if (progress === 2) return result === "failed";
  if (result !== "success") return false;
  if (progress === 1) return branch !== "main";
  return (progress === 0 || progress === 3) && branch === "main";
}
