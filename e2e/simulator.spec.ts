import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(button(page, "Run pipeline")).toBeVisible();
});

test("main deploys; history, practice and language survive reload", async ({
  page,
}) => {
  await button(page, "Run pipeline").click();
  await expect(page.getByRole("combobox")).toBeDisabled();
  await expect(page.getByText(/Deployment successful/)).toBeVisible({
    timeout: 18000,
  });
  await expect(button(page, "E2E Tests · Passed")).toBeVisible();
  await button(page, "Русский").click();
  await page.reload();
  await expect(button(page, "Запустить пайплайн")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByText("1 / 5")).toBeVisible();
  await button(page, "История").click();
  await button(page, /· main ·/).click();
  await expect(page.getByRole("dialog")).toContainText("Deployment successful");
  await page.keyboard.press("Escape");
  await button(page, "English").click();
  await expect(button(page, "Run pipeline")).toBeVisible();
});
test("the fourth exercise can be completed after reloading the failed run", async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem("progress", "2"));
  await page.reload();
  await page
    .getByRole("combobox", { name: "Branch" })
    .selectOption("feature/demo");
  await button(page, /^Unit Tests /).click();
  await button(page, "Fail a test").click();
  await button(page, "Run pipeline").click();
  await expect(page.getByText("3 / 5")).toBeVisible({ timeout: 12000 });
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Branch" })).toHaveValue(
    "feature/demo",
  );
  await button(page, /^Unit Tests /).click();
  await button(page, "Fix test").click();
  await page.reload();
  await page.getByRole("combobox", { name: "Branch" }).selectOption("main");
  await button(page, "Run pipeline").click();
  await expect(page.getByText("4 / 5")).toBeVisible({ timeout: 18000 });
});
test("stop and retry on feature without deploy", async ({ page }) => {
  await page.getByRole("combobox").selectOption("feature/demo");
  await button(page, "Run pipeline").click();
  await button(page, "Stop").click();
  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
  await button(page, "Run pipeline").click();
  await expect(page.getByText("Skipped", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText(/Deployment successful/)).toHaveCount(0);
  await button(page, "History").click();
  await expect(button(page, /feature\/demo · Passed/)).toBeVisible();
  await expect(button(page, /feature\/demo · Stopped/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 740 });
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").first().press("Space");
  await dialog.getByRole("checkbox").last().press("Space");
  await audit(page);
  await button(page, "Compare 2/2").press("Enter");
  await expect(dialog.getByRole("table")).toHaveCount(2);
  await audit(page);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await button(page, "Back to history").click();
  await button(page, /feature\/demo · Passed/).click();
  await expect(dialog.getByRole("region", { name: "Timeline" })).toBeVisible();
  await audit(page);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});
test("failed test prevents build", async ({ page }) => {
  await button(page, /^Unit Tests /).click();
  await button(page, "Fail a test").click();
  await button(page, "Run pipeline").click();
  await expect(page.getByText(/Build blocked \(unit\)/)).toBeVisible({
    timeout: 12000,
  });
  await expect(button(page, "Lighthouse CI · Blocked")).toBeVisible();
  await expect(button(page, "Deploy · Blocked")).toBeVisible();
  await expect(page.getByText(/Production build created/)).toHaveCount(0);
});

test("the graph reflows on a phone and exposes direct job dependencies", async ({
  page,
}) => {
  const graph = page.getByRole("group", { name: "Job dependencies" });
  const build = button(page, "Build · Idle");
  const e2e = button(page, "E2E Tests · Idle");
  const lighthouse = button(page, "Lighthouse CI · Idle");
  const deploy = button(page, "Deploy · Idle");
  await expect(graph.locator("svg.graph-edges g")).toHaveCount(10);
  await build.focus();
  await expect(graph.locator(".direct-edge")).toHaveCount(5);
  await deploy.focus();
  await expect(graph.locator(".direct-edge")).toHaveCount(1);
  await page.keyboard.press("Enter");
  const details = page.getByRole("dialog", { name: "Deploy" });
  await expect(details.getByText("E2E Tests · Idle")).toBeVisible();
  await expect(details.getByText(/Lighthouse/)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(graph).toHaveCSS("flex-direction", "column");
  const buildBox = await build.boundingBox();
  const e2eBox = await e2e.boundingBox();
  const reportBox = await lighthouse.boundingBox();
  expect(e2eBox!.y).toBeGreaterThan(buildBox!.y + buildBox!.height);
  expect(reportBox!.x).toBeGreaterThan(e2eBox!.x + e2eBox!.width);
  expect(reportBox!.x + reportBox!.width).toBeLessThanOrEqual(320);
  await button(page, "Русский").click();
  await page.getByRole("combobox").selectOption("feature/demo");
  await expect(button(page, "Build · Ожидание")).toBeVisible();
  await expect(page.getByRole("status", { name: "Пайплайн" })).toBeInViewport();
  await audit(page);
});
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.flatMap((v) =>
      v.nodes.map((n) => [v.id, n.target, n.failureSummary]),
    ),
  ).toEqual([]);
}
test("axe: simulator, keyboard navigation and GitHub menu", async ({
  page,
}) => {
  await audit(page);
  const trigger = button(page, "GitHub");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "View repository" }),
  ).toBeFocused();
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
test("axe: Russian history dialog", async ({ page }) => {
  await button(page, "Русский").click();
  await button(page, "История").click();
  await expect(page.getByRole("dialog", { name: "История" })).toBeVisible();
  await audit(page);
});

test("axe: read the workflow and answer the last question by keyboard", async ({
  page,
}) => {
  await page.evaluate(() => localStorage.setItem("progress", "4"));
  await page.reload();
  await button(page, "pipeline.yml").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab"); // Copy
  await page.keyboard.press("Tab");
  const workflow = page.getByRole("region", { name: "pipeline.yml" });
  await expect(workflow).toBeFocused();
  await page.keyboard.press("End");
  await expect
    .poll(() => workflow.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("group", { name: /E2E passed/ }).getByRole("status"),
  ).toContainText("pull requests");
  await audit(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("All exercises complete!")).toBeVisible();
});

test("axe: adjust simulated coverage by keyboard and inspect artifacts on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await button(page, "Русский").click();
  await button(page, /^Покрытие/).click();
  const branches = page.getByRole("slider", { name: "Ветви" });
  await branches.press("Home");
  await expect(branches).toHaveValue("0");
  await audit(page);
  await button(page, "Вернуть значения").click();
  await expect(branches).toHaveValue("81");
  await button(page, /^Артефакты/).click();
  await expect(page.getByText(/После успешных проверок Build/)).toBeVisible();
  await audit(page);
});

test("mobile Lighthouse and CodeQL support keyboard input and rescans", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await button(page, "Русский").click();
  await button(page, "Lighthouse").click();
  await page.getByRole("slider", { name: "Performance" }).press("Home");
  await expect(page.getByText(/Сожмите самое/)).toBeVisible();
  await audit(page);
  await button(page, "CodeQL").click();
  await button(page, "Запустить анализ").click();
  const issue = page.locator("summary").filter({ hasText: "Critical" });
  await issue.press("Enter");
  await button(page, "Исправить").click();
  await audit(page);
  await button(page, "Проверить снова").click();
  await expect(page.getByText("Открытые предупреждения · 3")).toBeVisible();
  await expect(issue).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("protected PR on a phone supports keyboard review and merge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await button(page, "Русский").click();
  await button(page, "Создать pull request").click();
  await button(page, "Добавить комментарий").press("Enter");
  const merge = button(page, "Объединить pull request");
  await expect(page.getByText("Обязательные проверки · 8/8")).toBeVisible({
    timeout: 15000,
  });
  await expect(merge).toBeDisabled();
  await audit(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await button(page, "Закрыть обсуждение").press("Enter");
  await expect(merge).toBeEnabled();
  await merge.press("Enter");
  await expect(page.getByText("Слито в main")).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveValue("main");
});

test("mobile Git graph connects commits and resolves a conflict by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole("combobox").selectOption("feature/demo");
  const edges = page.locator(".git-track path");
  await expect(edges).toHaveCount(4);
  expect((await edges.first().boundingBox())!.width).toBeGreaterThan(30);
  await button(page, "Squash").press("Enter");
  await expect(edges).toHaveCount(3);
  await button(page, "Simulate conflict").press("Enter");
  await audit(page);
  await button(page, /^Keep feature/).press("Enter");
  await expect(page.getByText('accent = "mint"')).toBeVisible();
  await expect(button(page, "Merge pull request")).toBeDisabled();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("Timeline on mobile supports keyboard inspection and stopped jobs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await button(page, "Русский").click();
  await button(page, "Таймлайн").press("Enter");
  await button(page, "Критический путь").press("Enter");
  const windows = button(page, /^Unit Tests · windows-latest, Node 22/);
  await windows.press("Enter");
  await expect(page.getByText("По плану · 4 с – 6 с")).toBeVisible();
  await audit(page);
  await button(page, "Запустить пайплайн").click();
  await button(page, "Остановить").click();
  await expect(page.getByText("Не запускалось")).toBeVisible();
  await expect(windows).toHaveAccessibleName(/Отменено/);
  await audit(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("YAML editor on mobile validates, rebuilds the graph and exports the draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await button(page, "Русский").click();
  await button(page, "Редактор YAML").press("Enter");
  const editor = page.getByRole("textbox", { name: "Исходный код YAML" });
  const original = await editor.inputValue();
  const draft = original.replace("needs: lint", "needs: [lint, test]");
  await editor.fill(original.replace("needs: lint", "needs: unknown"));
  await expect(page.getByText(/Неизвестная зависимость/)).toBeVisible();
  await editor.fill(draft);
  await expect(page.locator(".yc-graph path")).toHaveCount(3);
  await audit(page);
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  const download = page.waitForEvent("download");
  await button(page, "Скачать YAML").click();
  const artifact = await download;
  expect(artifact.suggestedFilename()).toBe("pipeline.yml");
  const stream = await artifact.createReadStream();
  let content = "";
  for await (const part of stream) content += part;
  expect(content).toBe(draft);
  await button(page, "Запустить YAML").click();
  await expect(
    page.getByText("Задание выполнено", { exact: true }),
  ).toBeVisible({ timeout: 8000 });
});

test("two tabs keep both runs when stopped together", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("combobox").selectOption("feature/demo");
  const tabs = [page, other];
  await Promise.all(tabs.map((tab) => button(tab, "Run pipeline").click()));
  await Promise.all(tabs.map((tab) => button(tab, "Stop").click()));
  for (const tab of tabs) {
    await button(tab, "History").click();
    await expect(button(tab, /· main · Stopped/)).toBeVisible();
    await expect(button(tab, /· feature\/demo · Stopped/)).toBeVisible();
  }
  await page.reload();
  await button(page, "History").click();
  await expect(page.getByRole("dialog").getByRole("checkbox")).toHaveCount(2);
});

test("storage access denied at startup keeps the simulator usable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Unavailable", "SecurityError");
      },
    });
  });
  await page.reload();
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  await button(page, "Run pipeline").click();
  await button(page, "Stop").click();
  await button(page, "History").click();
  await expect(button(page, /· main · Stopped/)).toBeVisible();
});
