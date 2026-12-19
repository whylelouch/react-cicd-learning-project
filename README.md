# CI/CD Learning Project

Learn how a React change moves from checkout to deployment. This project pairs an interactive browser simulator with a real GitHub Actions workflow that tests, builds, and publishes the simulator itself.

**Run pipeline** starts a simulation only. It does not push code, contact GitHub, or publish your site. Real checks run on GitHub when you push to `main`, open or update a pull request targeting `main`, or start the workflow manually.

English is the default interface language. Use **EN / RU** in the header to switch between English and Russian. The browser stores your language preference, exercise progress, and the last 20 runs locally.

## Run locally

Use Git and Node.js 22.18 or later in the 22.x series. If you downloaded the ZIP, extract it and make sure the hidden `.github` directory is present. In the directory containing `package.json`, run:

```sh
npm ci
npx eslint . --max-warnings 0
npx prettier . --check
npx tsc --noEmit
npx vitest run --coverage
npm run build
npx playwright install --with-deps --only-shell chromium
npx playwright test
npm run dev
```

Open the local URL printed by Vite.

## Testing

- `npx vitest run` runs deployment and exercise rules, isolated GitHub menu tests, and React Testing Library integration tests in `src/`. Integration tests advance the simulator clock without real delays.
- `npx vitest run --coverage` includes all application TypeScript files, even unimported ones. Open `coverage/index.html` for the V8 report. The command fails below **80% statements, functions, or lines** or **75% branches**. Edit `vitest.config.ts` to raise these floors as coverage improves.
- Install Chromium once using the command above. After every app change, run `npm run build` before `npx playwright test`. Playwright starts a preview of `dist/` on port 4173. It checks pipeline outcomes, reload persistence and keyboard navigation. `npx playwright test -g axe` scans the simulator, open menu and Russian history dialog. Automated scans do not replace manual accessibility testing.
- In Actions, download `coverage` for the HTML report or `playwright-traces` after a browser failure. Inspect a trace with `npx playwright show-trace path/to/trace.zip`.

## Code quality

The `ci` job runs two read-only checks after `npm ci` and before type checking. Run the same commands locally from the repository root:

- `npx eslint . --max-warnings 0` checks JavaScript, TypeScript, and React Hooks. Even one warning fails the check. Use `npx eslint . --fix` for automatic fixes, then review any remaining diagnostics.
- `npx prettier . --check` checks formatting without editing files. Run `npx prettier . --write` to apply the project style, then review `git diff`.

To see the difference, add an unused variable to a component and run ESLint. Remove it, change the indentation of a JSX element, and run Prettier in check mode. Fix the formatting and rerun both checks. On GitHub, a failed check stops the job before the build and prevents deployment.

## Try the simulator

1. Run the pipeline on `main`. Follow the terminal output as each stage completes.
2. Select `feature/demo` and run it again. This simulates a pull request into `main`. Notice which stage is skipped.
3. Open **Test**, choose **Fail a test**, and run the pipeline. Which stages are blocked?
4. Choose **Fix test**, return to `main`, and run the pipeline again.
5. Open **pipeline.yml**. Find `needs: ci` and the `if` condition on the `deploy` job. Why are both necessary?

Select any stage for an explanation. Use **History** to compare runs and **Guide** to review CI/CD terminology.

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

### What the workflow does

The workflow lives in [`.github/workflows/pipeline.yml`](.github/workflows/pipeline.yml). The `ci` job checks out the code, sets up Node.js 22, installs locked dependencies with `npm ci`, runs ESLint and Prettier, checks TypeScript types, runs Vitest with coverage gates, packages the source code, builds the site with Vite, and runs Playwright and axe-core against that build. Failed checks block publication.

For a successful non-pull-request run on `main`, the workflow uploads `dist` as a Pages artifact. The `deploy` job waits for `ci` and publishes that artifact using GitHub's built-in permissions. You do not need a personal access token.

The **GitHub** menu lets you view or fork the repository, download the source code as a ZIP, or open the setup guide. CI generates it from the current commit. To make the download available locally after committing your changes, run:

```sh
mkdir -p public
git archive --format=zip -o public/ci-cd-learning-project.zip HEAD
```

**Never commit secrets.** The published archive includes all tracked files in the commit.

## Experiment with a failing pull request

1. Run `git switch -c feature/broken-test`.
2. In the first test in `src/pipeline.test.ts`, change the expected value from `true` to `false`. Run `npx vitest run` and compare the expected and received values.
3. Commit and push the change:

   ```sh
   git add src/pipeline.test.ts
   git commit -m "Practice failing CI"
   git push -u origin feature/broken-test
   ```

4. Open a pull request into `main`. Opening the pull request triggers CI; pushing to the feature branch alone does not. Inspect the failed step under **Checks**. What happened to the build and deployment?
5. Restore the original expectation, change the page title in `index.html`, then push the fix:

   ```sh
   git add src/pipeline.test.ts index.html
   git commit -m "Fix tests and update title"
   git push
   ```

6. Verify that CI passes and deployment is skipped. Merge the pull request, follow the new run on `main`, and check the updated title on your published site.

## Next steps

- Require the `ci` status check in your branch protection rules. A workflow alone does not prevent merging a failing pull request.
- Add a test for a `develop` branch and repeat the pull request exercise.
- Try **Actions → React CI/CD → Run workflow**. Only `main` can deploy.
- If deployment fails, check the Pages source, Actions permissions, and protection rules for the `github-pages` environment.
