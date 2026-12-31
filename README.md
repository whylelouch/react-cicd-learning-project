# CI/CD Learning Project

Learn how a React change moves from checkout to deployment. This project pairs an interactive browser simulator with a real GitHub Actions workflow that tests, builds, and publishes the simulator itself.

**Run pipeline** starts a simulation only. It does not push code, contact GitHub, or publish your site. Real checks run on GitHub when you push to `main`, open or update a pull request targeting `main`, or start the workflow manually.

English is the default interface language. Use **EN / RU** in the header to switch between English and Russian. The browser stores your language preference, exercise progress, and the last 20 runs locally. Open tabs share these updates. If browser storage is blocked or full, the simulator shows a warning and keeps new changes in the current tab until you reload or close it.

## Run locally

Use Git and Node.js 22.24.0, pinned in [`.nvmrc`](.nvmrc). If you downloaded the ZIP, extract it with the hidden `.github` directory and `.lighthouserc.json` intact. The simulator reads the workflow and Lighthouse targets from these files.

From the directory containing `package.json`, run the following commands. Skip the first two if you already use this version of Node.js without nvm.

```sh
nvm install
nvm use
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Try the simulator

1. Run the pipeline on `main`. Follow the terminal through **Deploy**.
2. Select `feature/demo` and run again. This simulates a pull request into `main`. Which stage is skipped?
3. Open **Unit Tests**, pick an environment, choose **Fail a test**, and run the pipeline. Watch the other environments finish. Which jobs are blocked?
4. Open **Unit Tests**, choose **Fix test**, switch back to `main`, and complete a successful run.
5. Open **pipeline.yml**. Find `needs: e2e` and the `if` condition under `deploy`. Answer the question in **Practice**. If your choice is incorrect, read the feedback and try again.

For a separate experiment, trigger a failure in **E2E Tests**. The build stays green and deployment is blocked. This failure does not count toward exercise 3. Fix it before configuring a unit test failure.

Use **History** to compare runs and **Guide** to review CI/CD terminology. **Start over** resets the exercises and run settings while keeping your history.

### Try a pull request against protected main

Select **Create pull request** below the graph to start checks on `feature/demo`. Selecting the feature branch manually also opens the panel, with checks waiting for a run. These rules are simulated locally. The exercise never changes your GitHub repository.

1. Watch Linting, TypeCheck, four Unit Tests environments, Build and E2E Tests. Deploy is skipped on the PR. Lighthouse and CodeQL are advisory.
2. Select **Fail a unit test and rerun**. Find the failed environment and the two blocked jobs. **Fix test and rerun** starts fresh checks.
3. Add a review comment. Even with eight passing checks, you must resolve the conversation. The exercise requires no approvals.
4. Simulate a change on `main`. Update the branch to rerun checks against the new base.
5. Select **Merge pull request**. The simulator starts a separate run on `main` that can deploy. Use **History** to compare the two runs.

Switching back to `main` manually leaves the exercise without merging. **Reset run** also clears the practice PR.

### Explore Git history

Open a simulated pull request to see the commit graph. Select a commit to inspect its parents and the value of `accent` in the sample `theme.ts` file. The identifiers C0, C1 and so on belong to this exercise. Dashed lines preview the result before you merge.

- **Merge** creates a commit with two parents. **Squash** creates one commit on `main` with the same final content and only the previous `main` commit as its parent. Switch between them to compare the edges.
- **Add commit and run checks** advances `feature/demo` and starts a fresh run. Retrying the same checks leaves the graph unchanged.
- **Simulate conflict** edits the same line on both branches. Pick the version you want to keep. The simulator records the resolution on `feature/demo` and runs the checks again. Resolve any review comments before merging.
- **Merge pull request** applies the selected strategy. The final graph stays visible while `main` runs. A new PR starts a fresh exercise.

### Explore run history

**History** keeps the last 20 finished or stopped runs in this browser. Filter by branch and outcome to update the duration chart and statistics. The pass rate and average duration exclude stopped runs. Average line coverage includes only runs with a measurement.

Select a bar or a run to inspect its log, recorded Timeline, measured coverage and Lighthouse scores. Older records retain their logs and basic results. Select two checkboxes, even across filters, then choose **Compare** to view changes from the earlier run to the later one. Coverage differences use percentage points. A dash means no result was recorded.

### Read the dependency graph

Follow the arrows from a prerequisite to the job that needs it. Hover over a stage or focus it with Tab to highlight its direct connections. Open the stage to inspect the live status of its prerequisites and dependents.

- **Build** waits for **Linting**, **TypeCheck** and all four **Unit Tests** environments. A failed environment lets its peers finish and blocks downstream work.
- **E2E Tests** and **Lighthouse CI** run in parallel after **Build**. Only E2E gates **Deploy**. On a successful pull request, deployment is **Skipped** by the branch condition. An upstream failure marks its dependents **Blocked**. Stopping a run marks unfinished jobs **Cancelled**.

The simulator uses a local [workflow model](src/simulator/workflow.ts). It groups repeated checkout and install steps for teaching and uses simulated durations in seconds. The [engine](src/simulator/engine.ts) and [graph](src/simulator/PipelineGraph.tsx) share the same `needs` relationships. The YAML tab displays the real workflow for comparison. When changing job dependencies, update the model alongside the YAML.

### Edit and simulate YAML

Open **YAML editor** beside **Timeline**. The exercise and the project copy have separate drafts. Closing the editor stops the local run and keeps your edits until you reload. Download a draft as `pipeline.yml` to keep it. The original workflow, practice progress and run history stay unchanged.

1. Run the exercise. Build starts before Test finishes. Change `needs: lint` to `needs: [lint, test]` on Build and watch the new edge appear. Run again to finish the exercise.
2. Select Test, simulate a failure and run again. Build and Deploy should be blocked. Remove the failure to retry.
3. Set Build to `needs: deploy` to create a cycle. Select the diagnostic to jump to the line. Reset the exercise or repair the dependency.
4. Open **Project copy** to inspect the repository workflow on the currently selected branch. The read-only **pipeline.yml** tab still shows the original file.

The editor models up to 24 jobs in 32,000 characters. Each job needs a string `runs-on` and a list of steps with either `run` or `uses`. Dependencies accept a single ID or a list of IDs. Each step takes one simulated second. The simulator recognizes the project's main-only deployment condition and the simple `github.ref == 'refs/heads/main'` check. Other job conditions and YAML aliases are rejected.

Validation covers the learning model. The editor never executes commands, actions or expressions. Matrix jobs appear once. Triggers, step conditions, runner setup and service permissions have no effect on this simulation. Review downloaded files before using them in GitHub Actions.

### Read the timeline

Switch between **Dependencies** and **Timeline** during a run. The vertical line tracks the simulated clock. Dark bars show scheduled work and the filled portion shows elapsed time. Select a row to inspect timing or the reason a job never ran. **Job details** opens the same controls as the dependency graph.

- On `main`, compare 21 seconds of sequential work with 12 seconds of parallel execution. Each matrix runner contributes separately. The preview assumes a successful run. On completion or interruption, totals use only the work actually performed.
- Toggle **Critical path** to highlight every chain that determines the finish time. TypeCheck and the two Windows runners tie. Lighthouse runs alongside E2E and does not delay deployment. On a pull request, deployment is skipped and both E2E and Lighthouse finish at 10 seconds.
- Stop at 5 seconds to compare completed Ubuntu runners, interrupted Windows runners and the unstarted Build job. These times belong to the simulator.

### Explore coverage and artifacts

Open **Coverage** below the graph. The sliders set simulated percentages for all four environments. The markers use the [same thresholds as Vitest](src/simulator/coverage.ts). Set **Branches** to 74% and run the pipeline. The reports are available, but the coverage check blocks Build. Try 75% to pass the threshold. This experiment is separate from the broken unit test exercise. Fix any configured test failure before editing the scores.

Open **Artifacts** to follow the current run. Each completed environment with a report contributes a coverage archive. E2E and Lighthouse receive the same `dist/` build. Compare a successful run on `main` (Pages package), a pull request (no Pages package) and an E2E failure (Playwright traces). The simulator models the first attempt of each run. Real files are available in GitHub Actions.

Open **Lighthouse** and set Performance to 89 or Accessibility to 99. Run the pipeline on `main` and look for warnings in the terminal. Deployment still succeeds if E2E passes. The five performance metrics are illustrative values linked to the slider. Use the real Lighthouse reports for measurements.

Open **CodeQL** and select **Run scan**, or start the pipeline to launch both workflows. Expand an alert, compare the code, apply a fix and scan again to confirm it. The examples and severity levels are simulated. Fixes affect only this browser session. **Restore examples** starts the exercise over.

## Local checks

| Command                 | What it checks                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run lint`          | ESLint, including React Hooks. Warnings fail the check.                                              |
| `npm run format:check`  | Prettier formatting without editing files.                                                           |
| `npm run typecheck`     | TypeScript with `--noEmit`.                                                                          |
| `npm test`              | One Vitest run covering pipeline rules, components and simulator interactions.                       |
| `npm run test:coverage` | Vitest with V8 coverage and minimum thresholds.                                                      |
| `npm run check`         | Lint, formatting, types and tests with coverage, in sequence on your current OS and Node.js version. |
| `npm run build`         | Vite production build in `dist/`.                                                                    |
| `npm run test:e2e`      | Playwright and axe-core against the existing build.                                                  |
| `npm run lighthouse`    | Three Lighthouse runs against the existing build using Chrome or Chromium.                           |

Run `npm test -- src/pipeline.test.ts` to focus on the exercise and deployment rules. Open `coverage/index.html` after a coverage run. [Vitest](vitest.config.ts) requires at least **80%** for statements, functions and lines, and **75%** for branches.

### Check the production build

Install Chromium once with `npx playwright install --with-deps --only-shell chromium`. To run all local checks, including the browser tests, use the following sequence after each change.

```sh
npm run check
npm run build -- --base=./
npm run test:e2e
```

Playwright starts a preview of `dist/` on port 4173. It checks pipeline outcomes, saved progress, keyboard navigation and accessibility. Run `npm run test:e2e -- -g axe` for the accessibility scenarios alone. Use `npm run preview` to inspect the build manually.

Run `npm run lighthouse` after building to measure performance and accessibility. The script uses npx to fetch the pinned Lighthouse CI CLI on first use. If Chrome is installed in a nonstandard location, set `CHROME_PATH` to its executable. Open the HTML reports in `.lighthouseci/`. The [initial targets](.lighthouserc.json) are 90 for performance and 100 for accessibility. Low scores produce warnings while we collect a baseline.

## How GitHub Actions runs the project

[React CI/CD](.github/workflows/pipeline.yml) runs on pushes to `main`, pull requests targeting `main` and manual runs (`workflow_dispatch`). Jobs that need project dependencies call the [setup action](.github/actions/setup/action.yml) to select Node.js, cache npm downloads and run `npm ci`. The default is Node.js 22.

1. **Linting**, **TypeCheck** and **Unit Tests** run in parallel. Linting checks workflow files with actionlint before running ESLint and Prettier. The unit test matrix covers Ubuntu and Windows with Node.js 22 and 24. With `fail-fast: false`, one failure lets the other matrix jobs finish.
2. **Build** waits for all checks with `needs: [lint, typecheck, unit]`. It packages the source ZIP, builds the site once and uploads `dist/` as `dist-<run_attempt>`.
3. **E2E Tests** and **Lighthouse CI** download the same build by ID and run in parallel. E2E runs Playwright and axe-core. When these pass on `main` outside a pull request, E2E uploads the tested files as a Pages artifact. Lighthouse reports are available in `lighthouse-<run_attempt>` for seven days.
4. **Deploy** waits for E2E and publishes the Pages artifact. Only pushes to `main` and manual runs on `main` can deploy. The job uses GitHub's built-in permissions.

Open the workflow run's **Summary** to compare coverage across environments. Each matrix job publishes a table when Vitest produces a coverage summary. Download `coverage-<os>-node-<version>` for the full HTML report, for example `coverage-ubuntu-latest-node-22`. After a browser failure, download `playwright-traces` if available and run `npx playwright show-trace path/to/trace.zip`.

### Workflow checks and dependency updates

- To reproduce the workflow lint step locally with Docker, run `docker run --rm -v "$PWD:/repo:ro" -w /repo rhysd/actionlint:1.7.12 -color` from the repository root in a POSIX shell. With actionlint installed, run `actionlint .github/workflows/*.yml`.
- [Dependabot](.github/dependabot.yml) checks npm dependencies, workflow actions and the local setup action weekly. It groups minor and patch updates per ecosystem and leaves major upgrades separate. Review each PR and its CI results before merging.
- The [CodeQL workflow](.github/workflows/codeql.yml) analyzes JavaScript/TypeScript and GitHub Actions on PRs into `main`, pushes to `main`, manual runs and Tuesdays at 05:23 UTC. This uses GitHub's advanced setup. If default setup is already enabled in your repository, choose one setup before enabling this workflow. Review findings under **Security → Code scanning**.
- CodeQL and Lighthouse run independently of the deployment decision. Deploy still waits for E2E.

## Publish your own copy

1. Create an empty public GitHub repository named `ci-cd-learning-project`. Do not initialize it with a README.
2. Under **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source. If Pages is not available yet, do this after your first push, then rerun the workflow.
3. From the extracted project directory, run the following commands. Replace `YOUR_LOGIN` with your GitHub username. If you cloned the repository instead of downloading the ZIP, point your existing `origin` at your own repository before pushing.

```sh
git init -b main
git add .
git commit -m "Start CI/CD Learning Project"
git remote add origin https://github.com/YOUR_LOGIN/ci-cd-learning-project.git
git push -u origin main
```

4. Open **Actions → React CI/CD** and select the latest run. After deployment, the `deploy` job shows your site URL.

### Source download

The **GitHub** menu lets you view or fork the repository, download the source code as a ZIP, or open the setup guide. The Build job generates the ZIP from the current commit. To include it in a local build, run these commands before building. The archive reflects `HEAD` and excludes uncommitted changes.

```sh
mkdir -p public
git archive --format=zip -o public/ci-cd-learning-project.zip HEAD
```

**Never commit secrets.** The published archive includes all tracked files in the commit.

## Experiment with a failing pull request

1. Run `git switch -c feature/broken-test`.
2. In the first test in `src/pipeline.test.ts`, change the expected value from `true` to `false`. Run `npm test -- src/pipeline.test.ts` and compare the expected and received values.
3. Commit and push the change:

   ```sh
   git add src/pipeline.test.ts
   git commit -m "Practice failing CI"
   git push -u origin feature/broken-test
   ```

4. Open a pull request into `main`. Opening the pull request triggers CI. A push to a feature branch without an open pull request does not trigger this workflow. Inspect the failed step under **Checks**. What happened to the build and deployment?
5. Restore the original expectation, change the page title in `index.html`, then push the fix:

   ```sh
   git add src/pipeline.test.ts index.html
   git commit -m "Fix tests and update title"
   git push
   ```

6. Verify that CI passes and deployment is skipped. Merge the pull request, follow the new run on `main`, and check the updated title on your published site.

## Next steps

- To protect `main`, require a pull request and select the eight checks from a recent successful run in **Settings → Rules → Rulesets**. Select **Linting**, **TypeCheck**, all four **Unit Tests** combinations, **Build** and **E2E Tests**. Leave **Deploy** out because pull requests skip it.
- If a check stays at **Expected**, compare its name with the actual job name, including leading spaces and punctuation. Check the expected source (GitHub Actions). With strict checks enabled, update the PR branch when `main` changes.
- Compare the four matrix reports after a failing test. Which jobs still finished?
- Try **Actions → React CI/CD → Run workflow**. Only `main` can deploy.
- If deployment fails, check the Pages source, Actions permissions, and protection rules for the `github-pages` environment.
