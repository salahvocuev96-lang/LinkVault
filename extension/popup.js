const $ = (q) => document.querySelector(q),
  statusText = $("p");
$("a").href = libraryOrigin;
let tab, library, change;
async function send() {
  const message = {
    type: "linkvault:add",
    url: tab.url,
    icon: tab.favIconUrl,
    title: tab.title?.slice(0, 500),
    id: crypto.randomUUID(),
    change,
    cat: $("select").value,
    note: $("textarea").value,
    fav: $("input").checked,
  };
  for (let i = 0; i < 32; i++) {
    let data;
    try {
      data = await chrome.tabs.sendMessage(library.id, message);
    } catch {}
    if (!data || data.waiting) {
      await new Promise((r) => setTimeout(r, 250));
      continue;
    }
    if (data.duplicate) {
      statusText.textContent = "Уже есть в библиотеке";
      return;
    }
    if (!data.success) break;
    if (!change) {
      for (const c of data.cats) $("select").add(new Option(c.name, c.id));
      $("select").value = data.cat;
      $("form").hidden = false;
    }
    statusText.textContent = change
      ? "✓ Изменения сохранены"
      : "✓ Сайт добавлен";
    change = data.siteId;
    return;
  }
  throw Error();
}
async function run() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (
    !tab?.url ||
    !/^https?:\/\//.test(tab.url) ||
    new URL(tab.url).origin === libraryOrigin
  ) {
    statusText.textContent = "Откройте веб-сайт для сохранения";
    return;
  }
  $("#title").textContent = tab.title;
  library = (
    await chrome.tabs.query({
      url:
        new URL(libraryOrigin).protocol +
        "//" +
        new URL(libraryOrigin).hostname +
        "/*",
    })
  ).find((t) => t.url === libraryOrigin + "/");
  if (!library)
    library = await chrome.tabs.create({
      url: libraryOrigin + "/",
      active: false,
    });
  await send();
}
const failed = () =>
  (statusText.textContent =
    "Не удалось подтвердить запись. Откройте или обновите LinkVault и проверьте ссылку.");
$("form").onsubmit = (e) => {
  e.preventDefault();
  send().catch(failed);
};
run().catch(failed);
