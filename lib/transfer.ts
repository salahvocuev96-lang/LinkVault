import {
  blank,
  category,
  clean,
  colors,
  key,
  site,
  tagsOf,
  vault,
  type Vault,
  type Cat,
  type Site,
} from "./model";
export function download(data: Vault, html = false) {
  const escape = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const row = (s: Site) =>
    '<DT><A HREF="' +
    escape(s.url) +
    '" ADD_DATE="' +
    Math.floor(s.added / 1000) +
    '" TAGS="' +
    escape(s.tags.join(",")) +
    '">' +
    escape(s.title) +
    "</A>\n";
  const active = data.sites.filter((s) => s.state === "live");
  function folder(prefix: string): string {
    const names = new Set(
      data.cats
        .filter((c) => c.name.startsWith(prefix) && c.name !== prefix)
        .map((c) => c.name.slice(prefix.length).split(" / ")[0])
        .filter(Boolean),
    );
    return [...names]
      .map((name) => {
        const path = prefix + name,
          c = data.cats.find((c) => c.name === path);
        return (
          "<DT><H3>" +
          escape(name) +
          "</H3>\n<DL><p>\n" +
          active
            .filter((s) => s.cat === c?.id)
            .map(row)
            .join("") +
          folder(path + " / ") +
          "</DL><p>\n"
        );
      })
      .join("");
  }
  const text = html
    ? '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>LinkVault</TITLE>\n<H1>LinkVault</H1>\n<DL><p>\n' +
      active
        .filter((s) => !s.cat)
        .map(row)
        .join("") +
      folder("") +
      "</DL><p>"
    : JSON.stringify(data, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: html ? "text/html" : "application/json" }),
  );
  a.download =
    "LinkVault-" +
    new Date().toISOString().slice(0, 10) +
    (html ? ".html" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function imported(text: string, base: Vault) {
  const incoming: Site[] = [],
    cats = [...base.cats],
    now = Date.now(),
    seen = new Set(base.sites.map((s) => key(s.url)));
  let skipped = 0;
  function find(name: string, c?: Cat) {
    if (!name) return "";
    name = name.slice(0, 200).trim();
    const existing = cats.find(
      (x) => x.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) return existing.id;
    const value = {
      color: colors[cats.length % 10],
      icon: 13,
      ...c,
      id: crypto.randomUUID(),
      name,
      rank: cats.length,
      ts: now,
    };
    cats.push(value);
    return value.id;
  }
  function add(raw: unknown, folder = "", extra: Partial<Site> = {}) {
    const obj = typeof raw === "string" ? { url: raw } : raw;
    if (
      !obj ||
      typeof obj !== "object" ||
      !("url" in obj) ||
      typeof obj.url !== "string"
    ) {
      skipped++;
      return;
    }
    const url = clean(obj.url);
    if (!url || seen.has(key(url))) {
      skipped++;
      return;
    }
    const value = site.safeParse({
      ...blank(url),
      icon: new URL(url).origin + "/favicon.ico",
      ...obj,
      ...extra,
      url,
      cat: find(folder),
      id: crypto.randomUUID(),
      starter: false,
      ts: now,
    });
    if (!value.success) {
      skipped++;
      return;
    }
    incoming.push(value.data);
    seen.add(key(url));
  }
  if (text.trimStart().startsWith("<")) {
    const t = document.createElement("template");
    t.innerHTML = text;
    const folders: string[] = [];
    let last = "";
    for (const node of t.content.querySelectorAll("h3,a,dl")) {
      if (node.tagName === "H3") {
        last = node.textContent.trim();
        continue;
      }
      const depth = Math.max(0, depthOf(node) - 1);
      folders.length = Math.min(depth, folders.length);
      if (node.tagName === "DL") {
        if (last) folders.push(last);
        last = "";
        continue;
      }
      const title = node.textContent.trim(),
        date = Number(node.getAttribute("add_date")) * 1000;
      add(node.getAttribute("href"), folders.join(" / "), {
        ...(title ? { title } : {}),
        added: date > 0 ? date : now,
        tags: tagsOf(node.getAttribute("tags") || ""),
      });
    }
  } else {
    const data = JSON.parse(text),
      items = Array.isArray(data) ? data : data.sites || data.bookmarks;
    if (!Array.isArray(items)) throw Error();
    const names = new Map();
    for (const c of category.array().parse(data.cats || [])) {
      names.set(c.id, c.name);
      find(c.name, c);
    }
    for (const item of items)
      add(
        item,
        names.get(item?.cat) ||
          (typeof item?.category === "string" ? item.category : ""),
      );
  }
  return { incoming, cats, skipped };
}
function depthOf(node: Element) {
  let depth = 0;
  for (let p = node.parentElement; p; p = p.parentElement)
    if (p.tagName === "DL") depth++;
  return depth;
}
export function restore(text: string, base: Vault) {
  const v = vault.parse(JSON.parse(text));
  if (
    new Set([...v.sites, ...v.cats].map((s) => s.id)).size !==
      v.sites.length + v.cats.length ||
    new Set(v.sites.map((s) => key(s.url))).size !== v.sites.length
  )
    throw Error("Повторяющиеся записи");
  const ts = Date.now(),
    deleted = { ...base.deleted };
  for (const s of [...base.sites, ...base.cats]) deleted[s.id] = ts;
  return {
    ...v,
    deleted,
    sites: v.sites.map((s) => ({ ...s, ts: ts + 1 })),
    cats: v.cats.map((s) => ({ ...s, ts: ts + 1 })),
    prefs: { ...v.prefs, ts },
    history: { ...v.history, ts },
  };
}
