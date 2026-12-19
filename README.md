# DeployLab — CI/CD для React

Это два практикума в одном: тренажёр в браузере и настоящий процесс GitHub Actions для самого тренажёра. Кнопка запуска на сайте только имитирует процесс, а настоящие проверки запускаются событиями на GitHub. История и прогресс тренажёра сохраняются в браузере.

## 1. Локальная проверка

Установите Git и Node.js 22.12+ (ветка 22). Распакуйте ZIP и перейдите в папку с package.json. Убедитесь, что при распаковке сохранилась скрытая папка .github.

```sh
npm ci
npx tsc --noEmit
npx vitest run
npm run build
npm run dev
```

Откройте адрес Vite в браузере. Пройдите задания и изучите вкладку pipeline.yml. Ссылка на архив в меню GitHub рассчитана на опубликованный сайт: в CI архив создаётся из текущего коммита. Чтобы получить его локально после первого коммита, создайте каталог public и выполните `git archive --format=zip -o public/deploylab.zip HEAD`.

## 2. Первый деплой

Создайте пустой публичный репозиторий deploylab на GitHub без README. В Settings → Pages → Build and deployment → Source выберите GitHub Actions. Если настройка ещё недоступна, включите её после первого push и повторите запуск в Actions → Re-run all jobs. Замените YOUR_LOGIN в адресе ниже на своё имя пользователя GitHub.

```sh
git init -b main
git add .
git commit -m "Start DeployLab"
git remote add origin https://github.com/YOUR_LOGIN/deploylab.git
git push -u origin main
```

Откройте Actions → React CI/CD и выберите запуск. Сначала выполняется ci: checkout получает код, setup-node устанавливает Node.js, npm ci восстанавливает зависимости по lock-файлу, TypeScript проверяет типы, Vitest запускает тесты, Vite собирает dist. После этого upload-pages-artifact передаёт dist в GitHub Pages. Задание deploy получает права на публикацию и выдаёт ссылку на сайт. Токены вручную добавлять не нужно.

## 3. Эксперимент с красным CI

1. Выполните `git switch -c feature/broken-test`.
2. В src/pipeline.test.ts в первом тесте замените ожидаемое значение true на false. Запустите `npx vitest run`. Почему проверка упала?
3. Выполните `git add src/pipeline.test.ts`, затем `git commit -m "Practice failing CI"` и `git push -u origin feature/broken-test`.
4. Откройте pull request в main. Именно открытие PR, а не просто push в эту ветку, запускает workflow. В Checks найдите упавший шаг и сравните Expected и Received. Что стало со сборкой и публикацией?
5. Верните правильное ожидание, измените заголовок страницы в index.html, выполните `git add src/pipeline.test.ts index.html`, `git commit -m "Fix tests and update title"` и `git push`.
6. Дождитесь зелёного CI. Проверьте: deploy пропущен, так как это PR. Объедините PR и найдите новый запуск для main. Проверьте обновлённую вкладку сайта после деплоя.

## 4. Закрепление

- Найдите в .github/workflows/pipeline.yml триггеры on, зависимость needs и условия if. Почему одного needs недостаточно, чтобы исключить деплой из PR?
- Установите в правилах защиты main обязательную проверку ci, чтобы нельзя было случайно объединить PR с красными тестами. Сам по себе workflow не запрещает merge.
- Добавьте тест для ветки develop и повторите цикл. Для ручного запуска используйте Actions → React CI/CD → Run workflow. Публикация разрешена только из main.
- Если публикация не проходит, проверьте источник Pages, разрешения Actions и правила окружения github-pages. Не кладите секреты в репозиторий: сайт публикует ZIP со всеми отслеживаемыми файлами.
