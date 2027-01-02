export const matrix = [
  { name: "Ubuntu 22", duration: 1 },
  { name: "Ubuntu 24", duration: 1 },
  { name: "Windows 22", duration: 2 },
  { name: "Windows 24", duration: 2 },
];

export function matrixEnvironmentName(env: (typeof matrix)[number]) {
  const [os, node] = env.name.split(" ");
  return `${os.toLowerCase()}-latest, Node ${node}`;
}

export type JobId =
  | "checkout"
  | "install"
  | "lint"
  | "typecheck"
  | "unit"
  | "build"
  | "e2e"
  | "lighthouse"
  | "deploy";

export type Job = {
  id: JobId;
  name: string;
  needs: JobId[];
  duration: number;
  mainOnly?: boolean;
  command: string;
  result: string;
};

// Preparation is shown once for teaching. Each real runner does its own setup.
export const jobs: Job[] = [
  {
    id: "checkout",
    name: "Checkout",
    needs: [],
    duration: 2,
    command: "actions/checkout",
    result: "Repository checked out",
  },
  {
    id: "install",
    name: "Install",
    needs: ["checkout"],
    duration: 2,
    command: "npm ci",
    result: "Dependencies installed",
  },
  {
    id: "lint",
    name: "Linting",
    needs: ["install"],
    duration: 1,
    command: "actionlint && npm run lint && npm run format:check",
    result: "actionlint + ESLint + Prettier passed",
  },
  {
    id: "typecheck",
    name: "TypeCheck",
    needs: ["install"],
    duration: 2,
    command: "npm run typecheck",
    result: "TypeScript passed",
  },
  {
    id: "unit",
    name: "Unit Tests",
    needs: ["install"],
    duration: Math.max(...matrix.map((env) => env.duration)),
    command: "npm run test:coverage",
    result: "Tests and coverage passed",
  },
  {
    id: "build",
    name: "Build",
    needs: ["lint", "typecheck", "unit"],
    duration: 2,
    command: "npm run build -- --base=./",
    result: "Production build created in dist/",
  },
  {
    id: "e2e",
    name: "E2E Tests",
    needs: ["build"],
    duration: 2,
    command: "npm run test:e2e",
    result: "Playwright + axe-core passed",
  },
  {
    id: "lighthouse",
    name: "Lighthouse CI",
    needs: ["build"],
    duration: 2,
    command: "npm run lighthouse",
    result: "Lighthouse reports ready",
  },
  {
    id: "deploy",
    name: "Deploy",
    needs: ["e2e"],
    mainOnly: true,
    duration: 2,
    command: "GitHub Pages",
    result: "Deployment successful (simulation)",
  },
];

export class DependencyCycle extends Error {
  constructor(readonly path: string[]) {
    super("Circular job dependencies: " + path.join(" → "));
  }
}

// Layers arrange the graph. They are not synchronization barriers for the runner.
export function dependencyLevels<
  T extends { id: string; needs: string[]; duration: number },
>(definitions: T[]) {
  if (!definitions.length) throw new Error("Empty workflow");
  const remaining = new Set<string>(definitions.map((job) => job.id));
  if (remaining.size !== definitions.length)
    throw new Error("Duplicate job ID");
  for (const job of definitions) {
    if (!Number.isInteger(job.duration) || job.duration <= 0)
      throw new Error(`Invalid duration for ${job.id}`);
    if (job.needs.some((id) => !remaining.has(id)))
      throw new Error(`Unknown dependency of ${job.id}`);
  }
  const levels: T[][] = [];
  while (remaining.size) {
    const ready = definitions.filter(
      (job) =>
        remaining.has(job.id) && job.needs.every((id) => !remaining.has(id)),
    );
    if (!ready.length) {
      const path: string[] = [];
      let id = [...remaining][0];
      while (!path.includes(id)) {
        path.push(id);
        id = definitions
          .find((job) => job.id === id)!
          .needs.find((n) => remaining.has(n))!;
      }
      throw new DependencyCycle([...path.slice(path.indexOf(id)), id]);
    }
    levels.push(ready);
    for (const job of ready) remaining.delete(job.id);
  }
  return levels;
}
