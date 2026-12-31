export type Language = "en" | "ru";

const en = {
  fixUnitFirst:
    "Fix the configured failure in Unit Tests before changing the scores.",
  fixE2eFirst:
    "Fix the configured failure in E2E Tests before changing the scores.",
  coverage: "Coverage",
  artifacts: "Artifacts",
  sample: "Simulated coverage · same values for all environments",
  adjustCoverage:
    "Adjust a score and run the pipeline. Missing any minimum blocks Build.",
  restoreScores: "Restore scores",
  lowCoverage:
    "Coverage below minimum. Adjust the scores in Coverage to unblock Build.",
  minimum: "Minimum",
  statements: "Statements",
  branches: "Branches",
  functions: "Functions",
  lines: "Lines",
  artifactHint: "Simulated files · each run starts with an empty archive",
  days: "days",
  awaitingBuild: "Build creates dist/ after the checks pass.",
  noBuild: "No build artifact was created.",
  noPages: "Pull requests do not create a Pages artifact.",
  saved: "Saved",
  pending: "Pending",
  received: "Received",
  published: "Published",

  dependencies: "Job dependencies",
  needs: "Needs",
  requiredBy: "Required by",
  advisory: "Advisory",
  blocked: "Blocked",
  cancelled: "Cancelled",
  cancelledRun: "Run stopped. Completed jobs kept their results.",
  unitBlocked: "Unit Tests failed. Build and its dependent jobs are blocked.",
  e2eBlocked:
    "E2E Tests failed. Deploy is blocked. The build remains available.",
  prSkipped: "Pull requests into main run checks only. Deploy was skipped.",
  lighthouse:
    "Lighthouse checks the same build as E2E for performance and accessibility. Deploy does not wait for this report.",
  environment: "Environment",
  failureSet: "Failure configured",
  lint: "In CI, actionlint checks the workflow files, ESLint checks code and React Hooks, and Prettier checks formatting. This job runs alongside TypeCheck and Unit Tests.",
  typecheck:
    "TypeScript checks types without emitting files. Build waits for this job and all other checks.",
  e2e: "Playwright opens the downloaded build in Chromium. Browser scenarios and axe-core accessibility checks must pass before Deploy. Try failing a browser test: Build stays green.",
  checkout:
    "Each check gets its own runner. It checks out the code and prepares Node.js 22 or 24.",
  install:
    "npm ci installs the exact versions listed in package-lock.json. If the lockfile and package.json disagree, installation fails.",
  unit: "Lint, TypeScript and Vitest run in parallel. Vitest runs on Ubuntu and Windows with Node.js 22 and 24. With fail-fast: false, other environments finish even if one fails.",
  build:
    "Vite builds dist once. Playwright and axe-core check that build before publication. In GitHub Actions, Lighthouse measures the same build in parallel with E2E. Its scores are advisory.",
  deploy:
    "The deploy job waits for E2E tests via needs. Only main can publish to Pages, and pull requests never deploy.",
  first: "Your first run",
  firstBody:
    "Run the pipeline and follow your code through all stages, from Checkout to Deploy.",
  firstHint:
    "Select main and click Run pipeline. Wait for all stages to finish.",
  branchTask: "Try another branch",
  branchBody:
    "Switch to feature/demo and run the pipeline. What happens to Deploy?",
  branchHint:
    "Click the branch name above the diagram. This run simulates a pull request into main.",
  breakTask: "Break a test",
  breakBody:
    "Open Unit Tests, introduce a failure, and run the pipeline. Which stages get blocked?",
  breakHint:
    "Select Fail a test in Unit Tests. If you enabled an E2E failure, fix it first.",
  fixTask: "Fix the build",
  fixBody: "Fix the failing test and deploy successfully from main.",
  fixHint:
    "Open Unit Tests, click Fix test, and switch back to main before running the pipeline.",
  readTask: "Explore the workflow",
  readBody:
    "Open pipeline.yml and use the deploy job’s condition to answer the question.",
  readHint:
    "Look for the if clause after needs: e2e. It checks the event and branch name.",
  deployQuestion: "E2E passed. Which run can publish to GitHub Pages?",
  pullRequest: "Pull request into main",
  manualMain: "Manual run on main",
  manualFeature: "Manual run on feature/demo",
  prFeedback:
    "The deploy condition excludes pull requests, even when they target main.",
  branchFeedback:
    "Manual runs also need to use the main branch. Check github.ref.",
  initialized: "Project react-app initialized",
  ready: "Pipeline ready.",
  start: "Click “Run pipeline” to begin.",
  title: "CI/CD Pipeline",
  subtitle: "Explore CI/CD hands-on in an interactive sandbox.",
  pipeline: "Pipeline",
  terminal: "Terminal",
  practice: "Practice",
  restart: "Start over",
  local: "Local simulation",
  empty: "Your last 20 runs in this browser will appear here.",
  back: "Back to history",
  ci: "CI — Continuous integration",
  ciBody:
    "For every pull request into main, GitHub checks types, runs tests, and builds the app on a separate machine called a runner.",
  cd: "CD — Continuous deployment",
  cdBody:
    "Once the checks pass on main, GitHub publishes the built app to Pages.",
  structure:
    "A YAML file defines the workflow. Each job contains a sequence of steps. Select a stage to learn more.",
  source:
    "This simulator runs locally. To try a real CI/CD workflow, download and unzip the project.",
  download: "Download source code (.zip)",
  create: "1. Create an empty repository on GitHub.",
  pages:
    "2. In Settings → Pages, choose GitHub Actions as the deployment source.",
  push: "3. Follow README.md to push the files to main. Open React CI/CD in the Actions tab.",
  repo: "Create repository",
  reset: "Reset run",
  branch: "Branch",
  skipped: "Skipped",
  copy: "Copy",
  clear: "Clear terminal",
  temporaryStorage:
    "Browser storage is unavailable. New changes will be lost when you reload this tab.",
  complete: "All exercises complete!",
  next: "Now try setting up GitHub Actions in your own repository.",
  close: "Close",
  stop: "Stop",
  run: "Run pipeline",
  hide: "Hide hint",
  hint: "Hint",
  fix: "Fix test",
  fail: "Fail a test",
  idle: "Idle",
  running: "Running",
  failed: "Failed",
  success: "Passed",
  stopped: "Stopped",
  simulator: "Simulator",
  history: "History",
  editor: "YAML editor",
  guide: "Guide",
  github: "Setup guide",
  viewRepo: "View repository",
  fork: "Fork repository",
  manual: "Copy the text manually",
  runLabel: "Run",
  seconds: "s",
  stopLog: "→ Stopped by user",
};

const ru: typeof en = {
  fixUnitFirst:
    "Сначала отключите ошибку в Unit Tests, чтобы изменить покрытие.",
  fixE2eFirst: "Сначала отключите ошибку в E2E Tests, чтобы изменить покрытие.",
  coverage: "Покрытие",
  artifacts: "Артефакты",
  sample: "Учебные значения · одинаковые для всех окружений",
  adjustCoverage:
    "Измените процент и запустите пайплайн. Сборка блокируется, если хотя бы один показатель ниже порога.",
  restoreScores: "Вернуть значения",
  lowCoverage:
    "Покрытие ниже порога. Измените значения в разделе «Покрытие», чтобы разблокировать сборку.",
  minimum: "Минимум",
  statements: "Инструкции",
  branches: "Ветви",
  functions: "Функции",
  lines: "Строки",
  artifactHint: "Симуляция файлов · у каждого запуска свой архив",
  days: "дн.",
  awaitingBuild: "После успешных проверок Build создаст dist/.",
  noBuild: "Артефакт сборки не создан.",
  noPages: "Для pull request артефакт Pages не создаётся.",
  saved: "Сохранён",
  pending: "Ожидание",
  received: "Получен",
  published: "Опубликован",

  dependencies: "Зависимости этапов",
  needs: "Зависит от",
  requiredBy: "Нужен для",
  advisory: "Для справки",
  blocked: "Заблокирован",
  cancelled: "Отменено",
  cancelledRun: "Запуск остановлен. Результаты завершённых этапов сохранены.",
  unitBlocked: "Ошибка в Unit Tests. Сборка и зависимые этапы заблокированы.",
  e2eBlocked: "Ошибка в E2E Tests. Деплой заблокирован, сборка доступна.",
  prSkipped:
    "Для pull request в main выполняются только проверки. Деплой пропущен.",
  lighthouse:
    "Lighthouse оценивает производительность и доступность той же сборки, которую проверяет E2E. Деплой не ждёт этот отчёт.",
  environment: "Окружение",
  failureSet: "Ошибка настроена",
  lint: "В CI actionlint проверяет файлы workflow, ESLint — код и React Hooks, а Prettier — форматирование. Это задание идёт параллельно с TypeCheck и Unit Tests.",
  typecheck:
    "TypeScript проверяет типы без генерации файлов. Сборка ждёт эту проверку и остальные задания.",
  e2e: "Playwright запускает скачанную сборку в Chromium. До публикации должны пройти браузерные сценарии и проверки доступности axe-core. Включите ошибку: сборка останется успешной, но Deploy не запустится.",
  checkout:
    "Каждая проверка получает отдельный runner. Он скачивает код и настраивает Node.js 22 или 24.",
  install:
    "Устанавливает точные версии зависимостей из package-lock.json. Если он расходится с package.json, установка завершится ошибкой.",
  unit: "Линтер, TypeScript и Vitest работают параллельно. Vitest запускается на Ubuntu и Windows с Node.js 22 и 24. При fail-fast: false ошибка в одном окружении не отменяет остальные проверки.",
  build:
    "Vite один раз собирает приложение в dist. Перед публикацией Playwright и axe-core проверяют эту сборку. В GitHub Actions параллельно с E2E её оценивает Lighthouse. Баллы не влияют на публикацию.",
  deploy:
    "Благодаря needs задание deploy ждёт успешного завершения E2E-тестов. Публикация на Pages разрешена для main, но не для pull request.",
  first: "Первый запуск",
  firstBody:
    "Запустите пайплайн и проследите, как код проходит все этапы от Checkout до Deploy.",
  firstHint:
    "Выберите main и нажмите зелёную кнопку запуска. Дождитесь завершения всех этапов.",
  branchTask: "Проверка ветки",
  branchBody:
    "Переключитесь на feature/demo и запустите проверку. Посмотрите, что произойдёт с Deploy.",
  branchHint:
    "Нажмите на название ветки над схемой. Этот запуск имитирует pull request в main.",
  breakTask: "Сломайте тест",
  breakBody:
    "Откройте этап Unit Tests, включите ошибку и запустите пайплайн. Какие этапы не выполнятся?",
  breakHint:
    "В Unit Tests выберите «Включить ошибку». Если включена ошибка E2E, сначала исправьте её.",
  fixTask: "Исправьте сборку",
  fixBody: "Отключите ошибку в Unit Tests и выполните успешный деплой из main.",
  fixHint:
    "Откройте Unit Tests, исправьте ошибку и вернитесь в main перед запуском.",
  readTask: "Изучите workflow",
  readBody:
    "Откройте pipeline.yml и ответьте на вопрос по условию запуска задания deploy.",
  readHint:
    "Ищите строку if после needs: e2e. Она проверяет событие и имя ветки.",
  deployQuestion:
    "E2E прошли. При каком запуске сайт опубликуется на GitHub Pages?",
  pullRequest: "Pull request в main",
  manualMain: "Ручной запуск из main",
  manualFeature: "Ручной запуск из feature/demo",
  prFeedback:
    "Условие deploy исключает все pull request, даже если целевая ветка — main.",
  branchFeedback:
    "Для ручного запуска тоже нужна ветка main. Проверьте github.ref.",
  initialized: "Проект react-app инициализирован",
  ready: "Пайплайн готов к запуску.",
  start: "Нажмите «Запустить пайплайн», чтобы начать.",
  title: "CI/CD-пайплайн",
  subtitle: "Изучайте CI/CD на практике в интерактивной песочнице",
  pipeline: "Пайплайн",
  terminal: "Терминал",
  practice: "Практика",
  restart: "Начать заново",
  local: "Локальная симуляция",
  empty: "Здесь появятся последние 20 запусков в этом браузере.",
  back: "К истории",
  ci: "CI — непрерывная интеграция",
  ciBody:
    "При каждом pull request в main GitHub автоматически проверяет типы, тесты и сборку на отдельной машине — runner.",
  cd: "CD — непрерывное развёртывание",
  cdBody:
    "После успешной проверки изменений в main GitHub публикует готовую сборку на Pages.",
  structure:
    "Файл YAML описывает процесс. Он состоит из заданий, а каждое задание — из последовательных шагов. Выберите этап, чтобы узнать больше.",
  source:
    "Тренажёр работает локально. Чтобы запустить настоящий CI/CD, скачайте исходники с workflow и распакуйте архив.",
  download: "Скачать исходники (.zip)",
  create: "1. Создайте пустой репозиторий на GitHub.",
  pages:
    "2. В Settings → Pages выберите GitHub Actions как источник публикации.",
  push: "3. Отправьте файлы в main по инструкции в README.md. На вкладке Actions откройте React CI/CD.",
  repo: "Создать репозиторий",
  reset: "Сбросить запуск",
  branch: "Ветка",
  skipped: "Пропущено",
  copy: "Копировать",
  clear: "Очистить терминал",
  temporaryStorage:
    "Хранилище браузера недоступно. После перезагрузки вкладки новые изменения пропадут.",
  complete: "Все задания выполнены!",
  next: "Теперь настройте GitHub Actions в своём репозитории.",
  close: "Закрыть",
  stop: "Остановить",
  run: "Запустить пайплайн",
  hide: "Скрыть подсказку",
  hint: "Подсказка",
  fix: "Исправить ошибку",
  fail: "Включить ошибку",
  idle: "Ожидание",
  running: "В процессе",
  failed: "Ошибка",
  success: "Успешно",
  stopped: "Остановлен",
  simulator: "Тренажёр",
  history: "История",
  editor: "Редактор YAML",
  guide: "Справочник",
  github: "Инструкция по настройке",
  viewRepo: "Открыть репозиторий",
  fork: "Создать форк",
  manual: "Скопируйте текст вручную",
  runLabel: "Запуск",
  seconds: "с",
  stopLog: "→ Остановлено пользователем",
};

export const messages = { en, ru };
