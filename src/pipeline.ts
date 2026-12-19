export function canDeploy(branch: string, passed: boolean) {
  return branch === "main" && passed;
}
