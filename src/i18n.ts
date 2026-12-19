export type Language = "en" | "ru";

const en = {
  checkout:
    "The runner uses actions/checkout to fetch the selected branch. Then setup-node prepares Node.js 22.",
  install:
    "npm ci installs the exact versions listed in package-lock.json. If the lockfile and package.json disagree, installation fails.",
  test: "Vitest checks the logic, components and coverage before Build. Try failing a test here. In CI, Playwright and axe-core also check the built app before deployment.",
  build:
    "Vite builds the production app in dist. On main, the workflow passes this folder to the next job as a GitHub Pages artifact.",
  deploy:
    "The deploy job uses needs to wait for ci to pass. Only main can publish to Pages, and pull requests never deploy.",
  first: "Your first run",
  firstBody:
    "Run the pipeline and follow your code through all five stages, from Checkout to Deploy.",
  firstHint:
    "Select main and click Run pipeline. Wait for all five stages to finish.",
  branchTask: "Try another branch",
  branchBody:
    "Switch to feature/demo and run the pipeline. What happens to Deploy?",
  branchHint:
    "Click the branch name above the diagram. This run simulates a pull request into main.",
  breakTask: "Break a test",
  breakBody:
    "Open Test, introduce a failure, and run the pipeline. Which stages get blocked?",
  breakHint:
    "Click the flask and select Fail a test. A failed check prevents deployment.",
  fixTask: "Fix the build",
  fixBody: "Fix the failing test and deploy successfully from main.",
  fixHint:
    "Open Test, click Fix test, and switch back to main before running the pipeline.",
  readTask: "Explore the workflow",
  readBody:
    "Open the pipeline.yml tab and find the condition that controls when the deploy job runs.",
  readHint:
    "Look for the if clause after needs: ci. It checks the event and branch name.",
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
  checkout:
    "Runner получает код выбранной ветки. В workflow за это отвечает actions/checkout. Затем setup-node подготавливает Node.js 22.",
  install:
    "Устанавливает точные версии зависимостей из package-lock.json. Если он расходится с package.json, установка завершится ошибкой.",
  test: "До сборки Vitest проверяет логику, компоненты и покрытие. Попробуйте включить ошибку тестов. В CI перед публикацией Playwright и axe-core также проверяют собранное приложение.",
  build:
    "Vite собирает оптимизированное приложение в dist. Для main эта папка передаётся следующему заданию как артефакт GitHub Pages.",
  deploy:
    "Отдельное задание deploy ждёт успеха ci благодаря needs. Публикация на Pages разрешена для main, но не для pull request.",
  first: "Первый запуск",
  firstBody:
    "Запустите пайплайн и проследите, как код проходит все этапы от Checkout до Deploy.",
  firstHint:
    "Выберите main и нажмите зелёную кнопку запуска. Дождитесь завершения всех пяти этапов.",
  branchTask: "Проверка ветки",
  branchBody:
    "Переключитесь на feature/demo и запустите проверку. Посмотрите, что произойдёт с Deploy.",
  branchHint:
    "Нажмите на название ветки над схемой. Этот запуск имитирует pull request в main.",
  breakTask: "Сломайте тест",
  breakBody:
    "Откройте этап Test, включите ошибку и запустите пайплайн. Какие этапы не выполнятся?",
  breakHint:
    "Нажмите на колбу и выберите «Включить ошибку». Ошибка в CI блокирует публикацию.",
  fixTask: "Исправьте сборку",
  fixBody: "Отключите ошибку в Test и выполните успешный деплой из main.",
  fixHint: "Откройте Test, исправьте ошибку и вернитесь в main перед запуском.",
  readTask: "Изучите workflow",
  readBody:
    "Откройте вкладку pipeline.yml и найдите условие запуска задания deploy.",
  readHint:
    "Ищите строку if после needs: ci. Она проверяет событие и имя ветки.",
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
