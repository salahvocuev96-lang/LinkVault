import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first();
const dialog = (p: Page) => p.locator("dialog[open]");
const ready = async (p: Page) => {
  await p.goto("/");
  await expect(p.locator(".app article")).toHaveCount(18);
};
const search = (p: Page) => p.getByLabel("Поиск по библиотеке");
const menu = async (p: Page, name: string) =>
  button(p, "Действия · " + name).click();
test("Ссылка, дубликат, редактирование, избранное, корзина и восстановление", async ({
  page: p,
}) => {
  await ready(p);
  await button(p, "Добавить сайт").click();
  const url = dialog(p).getByLabel("Ссылка");
  await url.fill("https://github.com/?utm_source=new");
  await expect(dialog(p)).toContainText("Уже есть");
  await url.fill("https://example.org/test-lv");
  await dialog(p).getByLabel("Название").fill("Личная ссылка");
  await button(p, "Сохранить").click();
  await expect(p.locator("article")).toHaveCount(19);
  await menu(p, "Личная ссылка");
  await button(p, "Редактировать").click();
  await p.getByLabel("Личная заметка").fill("стрекоза");
  await dialog(p).getByLabel("Теги").fill("отпуск, море");
  await dialog(p).getByLabel("В избранное").check();
  await button(p, "Сохранить изменения").click();
  await p.reload();
  await search(p).fill("Стрекоза");
  await expect(p.locator("article")).toHaveCount(1);
  await p.locator('aside [title="Избранное"]').click();
  await expect(p.locator("article")).toHaveCount(4);
  await menu(p, "Личная ссылка");
  await button(p, "Удалить").click();
  await p.locator('aside [title="Корзина"]').click();
  await menu(p, "Личная ссылка");
  await button(p, "Восстановить").click();
  await p.locator('aside [title="Все сайты"]').click();
  await expect(p.locator("article")).toHaveCount(19);
});
test("Категории, режимы, сортировка, поиск с клавиатуры", async ({
  page: p,
}) => {
  await ready(p);
  await p.getByTitle("Новая категория").click();
  await p.getByLabel("Название").fill("Книги");
  await button(p, "Сохранить").click();
  await menu(p, "Figma");
  await button(p, "Переместить в категорию").click();
  await dialog(p).locator("select").selectOption({ label: "Книги" });
  await dialog(p)
    .getByRole("button", { name: "Переместить", exact: true })
    .click();
  await p.locator('aside [title="Книги"]').click();
  await expect(p.locator("article")).toHaveCount(1);
  await p.getByTitle("Список").click();
  await p.reload();
  await expect(p.locator(".mode2")).toBeVisible();
  await p.getByTitle("Компактно").click();
  await expect(p.locator(".mode1")).toBeVisible();
  await p.getByTitle("Карточки").click();
  await p.getByLabel("Сортировка").selectOption("2");
  await expect(p.locator("h3").first()).toContainText("Coursera");
  await p.keyboard.press("Control+k");
  await dialog(p).locator("input").fill("perplxity");
  await expect(p.locator(".focused")).toContainText("Perplexity");
  await p.keyboard.press("ArrowDown");
  const opened = p.waitForEvent("popup");
  await p.keyboard.press("Enter");
  const next = await opened;
  await next.close();
  await p.locator('aside [title="Недавно открытые"]').click();
  await expect(p.locator("article")).toHaveCount(1);
});
test("Групповые операции, архив и подтверждение удаления", async ({
  page: p,
}) => {
  await ready(p);
  await p.getByTitle("Выбрать сайты").click();
  await p.locator(".cardLink").first().click();
  await p.locator(".cardLink").nth(1).click();
  await p.locator(".bulk [title=Архивировать]").click();
  await p.locator('aside [title="Архив"]').click();
  await expect(p.locator("article")).toHaveCount(2);
  await menu(p, "Notion");
  await button(p, "Удалить").click();
  await p.locator('aside [title="Корзина"]').click();
  await menu(p, "Notion");
  await button(p, "Удалить навсегда").click();
  await button(p, "Подтвердить").click();
  await p.reload();
  await expect(p.locator("article")).toHaveCount(16);
  await p.locator('aside [title="Корзина"]').click();
  await expect(p.locator("article")).toHaveCount(0);
  await p.reload();
  await expect(p.locator('aside [title="Все сайты"]')).toContainText("16");
});
test("HTML и JSON, дубликаты и вложенные папки", async ({ page: p }) => {
  await ready(p);
  await p.getByTitle("Настройки").click();
  const file = p.locator("input[type=file]");
  await file.setInputFiles({
    name: "a.html",
    mimeType: "text/html",
    buffer: Buffer.from(
      '<DL><p><DT><H3>Родитель</H3><DL><p><DT><H3>Папка</H3><DL><p><DT><A HREF="https://sample.org/a">Alpha</A></DL></DL><DT><A HREF="https://github.com/">GH</A></DL>',
    ),
  });
  await expect(p.locator("article")).toHaveCount(19);
  await file.setInputFiles({
    name: "a.json",
    mimeType: "application/json",
    buffer: Buffer.from('["https://sample.org/b","https://sample.org/a"]'),
  });
  await expect(p.locator("article")).toHaveCount(20);
  for (const name of ["Экспорт HTML", "Копия JSON"]) {
    const promise = p.waitForEvent("download");
    await button(p, name).click();
    const download = await promise;
    const text = (await import("node:fs")).readFileSync(
      await download.path(),
      "utf8",
    );
    expect(text).toContain(
      name.endsWith("JSON") ? "Родитель / Папка" : "<H3>Папка</H3>",
    );
  }
});
test("Разрешения и мобильное меню", async ({ page: p }) => {
  await ready(p);
  for (const [width, height] of [
    [2560, 1440],
    [1920, 1080],
    [1672, 941],
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [768, 1024],
    [430, 932],
    [390, 844],
    [375, 812],
  ]) {
    await p.setViewportSize({ width, height });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
    await expect(p.locator(".dock")).toBeVisible({ visible: width < 981 });
  }
  await button(p, "Добавить").click();
  await dialog(p)
    .getByLabel("Ссылка")
    .fill("https://alpha.invalid https://beta.invalid");
  await dialog(p).locator("button.primary").click();
  await expect(p.locator("article")).toHaveCount(20);
  await button(p, "Коллекции").click();
  await dialog(p).getByTitle("Избранное").click();
  await expect(p.locator("article")).toHaveCount(3);
  await button(p, "Поиск").click();
  await expect(dialog(p)).toBeVisible();
});
test("Офлайн-запуск после установки Service Worker", async ({
  page: p,
  context,
}) => {
  await ready(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload({ waitUntil: "domcontentloaded" });
  await expect(p.locator(".app article")).toHaveCount(18);
  await search(p).fill("Perplexity");
  await expect(p.locator("h3").first()).toContainText("Perplexity");
});
test("Ограничения API", async ({ request }) => {
  for (const url of [
    "http://127.0.0.1",
    "https://169.254.169.254",
    "https://[::1]",
  ])
    expect((await request.post("/api/meta", { data: { url } })).status()).toBe(
      422,
    );
});

test("Закрепление, ручное перемещение и оформление", async ({ page: p }) => {
  await ready(p);
  await menu(p, "Figma");
  await button(p, "Закрепить").click();
  await expect(p.locator("h3").first()).toHaveText("Figma");
  await menu(p, "Figma");
  await button(p, "Открепить").click();
  await p.getByLabel("Сортировка").selectOption("5");
  const handle = p.locator("main .grip").first();
  const dest = p.locator("article").nth(1);
  const from = (await handle.boundingBox())!,
    to = (await dest.boundingBox())!;
  await p.mouse.move(from.x + 8, from.y + 12);
  await p.mouse.down();
  await p.mouse.move(from.x + 28, from.y + 12, { steps: 4 });
  await p.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
  await p.mouse.up();
  await expect(p.locator("h3").first()).toHaveText("Perplexity");
  await p.reload();
  await expect(p.locator("h3").first()).toHaveText("Perplexity");
  await p.getByTitle("Настройки").click();
  await dialog(p).getByLabel("Оформление").selectOption("1");
  await p.reload();
  await expect(p.locator(".app.theme1")).toBeVisible();
  await expect(p.locator("h3").first()).toHaveText("Perplexity");
});
test("Связь нескольких вкладок и быстрый ввод через Web Share Target", async ({
  page: p,
  context,
}) => {
  await ready(p);
  const other = await context.newPage();
  await other.goto("/?url=https%3A%2F%2Fshare.invalid");
  await expect(dialog(other).getByLabel("Ссылка")).toHaveValue(
    "https://share.invalid",
  );
  await button(other, "Сохранить").click();
  await expect(p.locator("article")).toHaveCount(19);
});
test("Локальный аккаунт, фильтры, резервная копия", async ({ page: p }) => {
  await ready(p);
  await button(p, "Аккаунт").click();
  await expect(dialog(p)).toContainText("Локальная библиотека");
  await p.keyboard.press("Escape");
  await p.getByLabel("Теги", { exact: true }).selectOption("поиск");
  await expect(p.locator("article")).toHaveCount(2);
  await button(p, "Сбросить").click();
  await p.getByTitle("Настройки").click();
  const pending = p.waitForEvent("download");
  await button(p, "Копия JSON").click();
  const backup = await (await pending).path();
  await button(p, "Убрать стартовую подборку").click();
  await button(p, "Подтвердить").click();
  await expect(p.locator("article")).toHaveCount(0);
  await p.getByTitle("Настройки").click();
  const choosing = p.waitForEvent("filechooser");
  await button(p, "Восстановить из копии JSON").click();
  await (await choosing).setFiles(backup);
  await button(p, "Подтвердить").click();
  await p.reload();
  await expect(p.locator("article")).toHaveCount(18);
});
