"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  LayoutGrid,
  Heart,
  History,
  Clock3,
  Pin,
  FolderOpen,
  Archive,
  Trash2,
  Settings,
  PanelLeft,
  Plus,
  ChevronDown,
  Search,
  X,
  List,
  Grid3x3,
  SlidersHorizontal,
  CheckSquare,
  ArrowUpDown,
  Ellipsis,
  Copy,
  Pencil,
  RefreshCw,
  Undo2,
  ArrowUpRight,
  House,
  LibraryBig,
  HardDrive,
  Cloud,
  FolderInput,
  Inbox,
  CornerDownLeft,
  CalendarDays,
  Tags,
} from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import {
  domain,
  key,
  sections,
  sorts,
  views,
  indexOfSites,
  lookup,
  blank,
  suggest,
  clean,
  type Vault,
  type Site,
  type Cat,
} from "../lib/model";
import { useLibrary, type Library } from "../lib/store";
import { Art, Card, Icon, Mark, Modal, Reorder, Sortable } from "./ui";
import { Categories, CategoryForm, Editor } from "./forms";
import { Settings as Preferences } from "./settings";
import { useExtension } from "./bridge";

const nav = [
  LayoutGrid,
  Heart,
  History,
  Clock3,
  Pin,
  FolderOpen,
  Archive,
  Trash2,
];
const viewIcons = [LayoutGrid, Grid3x3, List];
const dates = ["За всё время", "За день", "За неделю", "За месяц", "За год"];
const matches = (s: Site, i: number) =>
  i === 6
    ? s.state === "archive"
    : i === 7
      ? s.state === "trash"
      : s.state === "live" &&
        [
          true,
          s.fav,
          !!s.last,
          Date.now() - s.added < 604800000,
          s.pin,
          !s.cat,
        ][i];
const compare = [
  (a: Site, b: Site) => b.added - a.added,
  (a: Site, b: Site) => a.added - b.added,
  (a: Site, b: Site) => a.title.localeCompare(b.title, "ru"),
  (a: Site, b: Site) => b.opens - a.opens,
  (a: Site, b: Site) => b.last - a.last,
  (a: Site, b: Site) => a.rank - b.rank,
];
export default function Home() {
  const lib = useLibrary();
  if (lib.failed)
    return (
      <div className="empty">
        Не удалось открыть хранилище. Проверьте доступ к IndexedDB и обновите
        страницу.
      </div>
    );
  if (!lib.data || !lib.account)
    return (
      <main className="splash">
        <img src="/mark.svg" width="46" alt="LinkVault" />
        <div className="grid">
          {Array.from({ length: 6 }, (_, i) => (
            <article key={i} />
          ))}
        </div>
      </main>
    );
  return <Dashboard key={lib.account.uid} lib={lib} v={lib.data} />;
}
function count(n: number, forms: string[]) {
  return (
    n +
    " " +
    forms[
      n % 100 > 10 && n % 100 < 15
        ? 2
        : n % 10 === 1
          ? 0
          : n % 10 >= 2 && n % 10 <= 4
            ? 1
            : 2
    ]
  );
}
function Dashboard({ lib, v }: { lib: Library; v: Vault }) {
  const { save, status, account } = lib,
    { sites, cats, prefs: p } = v;
  const [section, sectionTo] = useState(0),
    [cat, categoryTo] = useState(""),
    [tag, setTag] = useState(""),
    [date, setDate] = useState(0);
  const [q, query] = useState(""),
    [quick, setQuick] = useState(""),
    [cursor, highlight] = useState(0);
  const [modal, show] = useState(""),
    [active, focusSite] = useState(""),
    [editing, editCat] = useState(""),
    [shared, share] = useState("");
  const [selecting, select] = useState(false),
    [selected, choose] = useState<string[]>([]),
    [dest, moveTo] = useState("");
  const [toast, message] = useState(""),
    [question, ask] = useState<{ msg: string; fn: () => void }>(),
    [limit, expand] = useState(60);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const notify = (s: string) => {
    clearTimeout(timer.current);
    message(s);
    timer.current = setTimeout(() => message(""), 3400);
  };
  const close = () => {
    show("");
    share("");
    ask(undefined);
  };
  const confirm = (msg: string, fn: () => void) => {
    ask({ msg, fn });
    show("confirm");
  };
  const pref = (part: Partial<Vault["prefs"]>) =>
    void save((d) => ({
      ...d,
      prefs: { ...d.prefs, ...part, ts: Date.now() },
    }));
  const cur = sites.find((s) => s.id === active),
    ec = cats.find((c) => c.id === editing),
    cc = cats.find((c) => c.id === cat);
  const tags = useMemo(
    () => Array.from(new Set(sites.flatMap((s) => s.tags))).sort(),
    [sites],
  );
  const live = useMemo(() => sites.filter((s) => s.state === "live"), [sites]);
  const index = useMemo(() => indexOfSites(sites, cats), [sites, cats]);
  const sort = section === 2 ? 4 : section === 3 ? 0 : p.sort;
  const list = useMemo(() => {
    const term = q.trim();
    const source = term ? index.search(term).map((r) => r.item) : sites;
    return source
      .filter(
        (s) =>
          matches(s, section) &&
          (!cat || s.cat === cat) &&
          (!tag || s.tags.includes(tag)) &&
          (!date || Date.now() - s.added < [0, 1, 7, 30, 365][date] * 86400000),
      )
      .sort(
        (a, b) =>
          Number(b.pin) - Number(a.pin) ||
          (term && sort === 0 ? 0 : compare[sort](a, b)),
      );
  }, [q, sites, index, cat, tag, date, section, sort]);
  const results = useMemo(
    () =>
      (quick.trim()
        ? index
            .search(quick.trim())
            .map((x) => x.item)
            .filter((s) => s.state !== "trash")
        : [...live].sort(compare[4])
      ).slice(0, 8),
    [index, quick, live],
  );
  const reset = () => {
    choose([]);
    select(false);
  };
  function navigate(i = 0, c = "") {
    sectionTo(i);
    categoryTo(c);
    query("");
    setTag("");
    setDate(0);
    reset();
    close();
    window.scrollTo(0, 0);
  }
  function spotlight() {
    setQuick(q);
    highlight(0);
    show("search");
  }
  function add() {
    share("");
    show("add");
  }
  function setSites(ids: string[], part: Partial<Site>, msg = "") {
    const set = new Set(ids);
    void save((d) => ({
      ...d,
      sites: d.sites.map((s) =>
        set.has(s.id) ? { ...s, ...part, ts: Date.now() } : s,
      ),
    }));
    if (msg) notify(msg);
  }
  function action(ids: string[], part: Partial<Site>, msg: string) {
    setSites(ids, part, msg);
    reset();
    close();
  }
  function discard(ids: string[], permanent = false) {
    if (!permanent) {
      action(ids, { state: "trash" }, "Перемещено в корзину");
      return;
    }
    confirm(
      "Удалить навсегда (" + ids.length + ")? Это действие нельзя отменить.",
      () => {
        void save((d) => ({
          ...d,
          sites: d.sites.filter((s) => !ids.includes(s.id)),
          deleted: {
            ...d.deleted,
            ...Object.fromEntries(ids.map((id) => [id, Date.now()])),
          },
        }));
        reset();
        notify("Удалено навсегда");
      },
    );
  }
  function record(text: string) {
    const t = text.trim();
    if (t)
      void save((d) => ({
        ...d,
        history: {
          ts: Date.now(),
          items: [t, ...d.history.items.filter((x) => x !== t)].slice(0, 12),
        },
      }));
  }
  function open(s: Site, term = q) {
    window.open(s.url, "_blank", "noopener,noreferrer");
    record(term);
    const now = Date.now();
    setSites([s.id], {
      last: now,
      visits: [now, ...s.visits].slice(0, 100),
      opens: s.opens + 1,
    });
    close();
  }
  async function refresh(s: Site) {
    close();
    notify("Загружаем данные…");
    const m = await lookup(s.url, true);
    if (!Object.values(m).some(Boolean)) {
      notify("Сайт не передал данные. Ссылка сохранена.");
      return;
    }
    setSites(
      [s.id],
      Object.fromEntries(Object.entries(m).filter(([, v]) => v)),
      "Данные обновлены",
    );
  }
  function storeSite(s: Site) {
    const existing = sites.some((x) => x.id === s.id);
    void save((d) => ({
      ...d,
      sites: existing
        ? d.sites.map((x) => (x.id === s.id ? s : x))
        : [s, ...d.sites],
    }));
    if (!existing) navigate();
    else close();
    notify(existing ? "Изменения сохранены" : "Сайт добавлен");
    if (!existing && !s.desc && !s.cover)
      void lookup(s.url).then((m) => {
        if (m.title || m.desc) {
          const suggested = suggest([s.url, m.title, m.desc].join(" "));
          void save((d) => ({
            ...d,
            sites: d.sites.map((x) =>
              x.id === s.id && x.ts === s.ts
                ? {
                    ...x,
                    ...Object.fromEntries(
                      Object.entries(m).filter(
                        ([field, v]) =>
                          v &&
                          (field !== "title" || s.title === domain(s.url)) &&
                          (field !== "icon" || s.icon.endsWith("/favicon.ico")),
                      ),
                    ),
                    cat: x.cat || suggested.cat || "",
                    tags: x.tags.length ? x.tags : suggested.tags || [],
                    ts: Date.now(),
                  }
                : x,
            ),
          }));
        }
      });
  }
  async function bulk(urls: string[], category: string) {
    const seen = new Set(sites.map((s) => key(s.url)));
    const entries = urls.flatMap((url, i) => {
      const k = key(url);
      if (seen.has(k)) return [];
      seen.add(k);
      const guess = suggest(url);
      return [
        {
          ...blank(url, Date.now() - i),
          ...guess,
          cat: category || guess.cat || "",
          icon: new URL(url).origin + "/favicon.ico",
        },
      ];
    });
    await save((d) => ({ ...d, sites: [...entries, ...d.sites] }));
    navigate();
    notify(
      "Добавлено: " +
        entries.length +
        " · Дубликатов: " +
        (urls.length - entries.length),
    );
    let i = 0;
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (i < entries.length) {
          const s = entries[i++],
            m = await lookup(s.url);
          if (!m.title && !m.desc) continue;
          const g = suggest([s.url, m.title, m.desc].join(" "));
          await save((d) => ({
            ...d,
            sites: d.sites.map((x) =>
              x.id === s.id && x.ts === s.ts
                ? {
                    ...x,
                    ...Object.fromEntries(
                      Object.entries(m).filter(([, v]) => v),
                    ),
                    ...g,
                    cat: category || g.cat || "",
                    ts: Date.now(),
                  }
                : x,
            ),
          }));
        }
      }),
    );
  }
  function reorder(items: (Cat | Site)[], a: string, b: string, isCat = false) {
    const x = items.findIndex((i) => i.id === a),
      y = items.findIndex((i) => i.id === b);
    if (x < 0 || y < 0) return;
    if (!isCat && (items[x] as Site).pin !== (items[y] as Site).pin) {
      notify("Закреплённые сайты остаются в начале");
      return;
    }
    const ordered = arrayMove(items, x, y),
      positions = items.map((s) => s.rank).sort((a, b) => a - b),
      renumber = isCat || new Set(positions).size !== positions.length,
      ranks = new Map(
        ordered.map((s, i) => [s.id, renumber ? i : positions[i]]),
      );
    const rank = <T extends Site | Cat>(s: T) =>
      ranks.has(s.id) ? { ...s, rank: ranks.get(s.id)!, ts: Date.now() } : s;
    void save((d) =>
      isCat
        ? { ...d, cats: d.cats.map(rank).sort((a, b) => a.rank - b.rank) }
        : { ...d, sites: d.sites.map(rank) },
    );
  }
  useExtension(v, save, account!.uid);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const raw =
      params.get("url") || params.get("text")?.match(/https?:\/\/\S+/)?.[0];
    if (raw && clean(raw)) {
      share(raw);
      show("add");
      history.replaceState(null, "", "/");
    }
  }, []);
  useEffect(() => {
    if (lib.recovery) show("account");
  }, [lib.recovery]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.code === "KeyK") {
          e.preventDefault();
          spotlight();
        }
        if (e.key === "Enter" && !modal) {
          e.preventDefault();
          add();
        }
      }
      if (e.key === "Escape" && !modal) {
        if (selecting) reset();
        else query("");
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });
  useEffect(() => {
    document
      .querySelector(".quick .focused")
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  const categoryEditor = (id = "") => {
    editCat(id);
    show("category");
  };
  const categoryRows = (manage = false) => (
    <Reorder items={cats} move={(a, b) => reorder(cats, a, b, true)}>
      {cats.map((c) => (
        <Sortable key={c.id} id={c.id}>
          <div className={"navitem " + (cat === c.id ? "active" : "")}>
            <button
              title={c.name}
              onContextMenu={(e) => {
                e.preventDefault();
                categoryEditor(c.id);
              }}
              onClick={() =>
                manage ? categoryEditor(c.id) : navigate(0, c.id)
              }
            >
              <Icon cat={c} />
              <span>{c.name}</span>
              <small>{live.filter((s) => s.cat === c.id).length}</small>
            </button>
            <button
              aria-label={"Изменить " + c.name}
              className="editCat"
              onClick={() => categoryEditor(c.id)}
            >
              {manage ? <Pencil /> : <Ellipsis />}
            </button>
          </div>
        </Sortable>
      ))}
    </Reorder>
  );
  const navRows = (
    <>
      {sections.map((t, i) => {
        const I = nav[i];
        return (
          <div
            key={i}
            className={"navitem " + (!cat && section === i ? "active" : "")}
          >
            <button title={t} onClick={() => navigate(i)}>
              <I />
              <span>{t}</span>
              <small>{sites.filter((s) => matches(s, i)).length}</small>
            </button>
          </div>
        );
      })}
      <div className="caption">
        Категории
        <button
          title="Новая категория"
          className="ico"
          onClick={() => categoryEditor()}
        >
          <Plus />
        </button>
      </div>
      {categoryRows()}
    </>
  );
  const move = (ids: string[]) => {
    moveTo(
      ids.length === 1 ? sites.find((s) => s.id === ids[0])?.cat || "" : "",
    );
    choose(ids);
    show("move");
  };
  const chooseSort = (i: number) => {
    pref({ sort: i });
    if (section === 2 || section === 3) sectionTo(0);
  };
  const picker = (
    label: string,
    options: string[],
    value: number,
    fn: (v: number) => void,
  ) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => fn(Number(e.target.value))}
    >
      {options.map((opt, i) => (
        <option key={i} value={i}>
          {opt}
        </option>
      ))}
    </select>
  );
  const tagPicker = (
    <select
      aria-label="Теги"
      value={tag}
      onChange={(e) => {
        setTag(e.target.value);
        reset();
      }}
    >
      <option value="">Все теги</option>
      {tags.map((t) => (
        <option key={t}>{t}</option>
      ))}
    </select>
  );
  const categories = (
    <Categories
      cats={cats}
      value={cat}
      set={(x) => {
        categoryTo(x);
        if (section > 5) sectionTo(0);
        reset();
      }}
      all
    />
  );
  const sorting = picker("Сортировка", sorts, sort, chooseSort);
  const dropdown = (
    text: string,
    element: ReactNode,
    icon?: ReactNode,
    on = false,
  ) => (
    <div className={"drop " + (on ? "on" : "")}>
      {icon}
      <span>{text}</span>
      <ChevronDown />
      {element}
    </div>
  );
  const a = selected;
  const heading = cc?.name || (section ? sections[section] : "Моя библиотека");
  return (
    <div
      className={
        "app theme" +
        p.theme +
        (p.collapsed ? " collapsed" : "") +
        " size" +
        p.size
      }
    >
      <aside>
        <div className="brand">
          <img src="/mark.svg" alt="" width="38" />
          <strong>LinkVault</strong>
          <button
            className="ico"
            title={p.collapsed ? "Развернуть меню" : "Свернуть меню"}
            onClick={() => pref({ collapsed: !p.collapsed })}
          >
            <PanelLeft />
          </button>
        </div>
        <nav>{navRows}</nav>
        <button className="storage" onClick={() => show("account")}>
          {account?.email ? <Cloud /> : <HardDrive />}
          <span>
            {account?.email || "Локально"}
            <small>
              {count(live.length, ["сайт", "сайта", "сайтов"])} ·{" "}
              {count(cats.length, ["категория", "категории", "категорий"])}
            </small>
          </span>
        </button>
      </aside>
      <main>
        <header className="top">
          <div>
            <div className="mobileBrand">
              <img src="/mark.svg" width="28" alt="" /> LinkVault
            </div>
            <h1>{heading}</h1>
            <p>
              {section === 3
                ? "Сайты, добавленные за последние 7 дней"
                : section === 2
                  ? "История открытий в вашей библиотеке"
                  : "Сайты, инструменты и вдохновение в одном месте"}
            </p>
          </div>
          <div className="profile">
            <button
              title="Настройки"
              className="ico"
              onClick={() => show("settings")}
            >
              <Settings />
            </button>
            <i />
            <button
              className="avatar"
              aria-label="Аккаунт"
              onClick={() => show("account")}
            >
              <span />
              <ChevronDown />
            </button>
          </div>
        </header>
        {!["На этом устройстве", "Синхронизировано"].includes(status) && (
          <small className="status">{status}</small>
        )}
        <div className="searchRow">
          <div className="search">
            <Search />
            <input
              placeholder="Найти сайт, категорию или тег…"
              aria-label="Поиск по библиотеке"
              value={q}
              maxLength={300}
              onChange={(e) => {
                query(e.target.value);
                reset();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && list[0] && !e.ctrlKey && !e.metaKey)
                  open(list[0]);
              }}
            />
            {q ? (
              <button
                title="Очистить"
                className="ico"
                onClick={() => query("")}
              >
                <X />
              </button>
            ) : (
              <button className="shortcut" onClick={spotlight}>
                {typeof navigator !== "undefined" &&
                /Mac/.test(navigator.platform)
                  ? "⌘"
                  : "Ctrl"}{" "}
                K
              </button>
            )}
          </div>
          <button className="primary add" onClick={add}>
            <Plus />
            Добавить сайт
          </button>
        </div>
        <div className="tools">
          <div className="filters">
            <button
              className={"favoriteFilter " + (section === 1 ? "on" : "")}
              onClick={() => {
                sectionTo(section === 1 ? 0 : 1);
                reset();
              }}
            >
              <Heart />
              Избранное
            </button>
            {dropdown(cc?.name || "Категория", categories, undefined, !!cat)}
            {dropdown(tag ? "#" + tag : "Теги", tagPicker, undefined, !!tag)}
            {dropdown(sorts[sort], sorting, <ArrowUpDown />)}
            <button
              title="Фильтры"
              className={"ico " + (date || tag || cat ? "on" : "")}
              onClick={() => show("filters")}
            >
              <SlidersHorizontal />
            </button>
          </div>
          <div className="view">
            {viewIcons.map((I, i) => (
              <button
                key={i}
                title={views[i]}
                className={"ico " + (p.view === i ? "active" : "")}
                onClick={() => pref({ view: i })}
              >
                <I />
              </button>
            ))}
          </div>
          <button
            className={"ico selectBtn " + (selecting ? "active" : "")}
            title="Выбрать сайты"
            onClick={() => (selecting ? reset() : select(true))}
          >
            <CheckSquare />
          </button>
        </div>
        {selecting && (
          <div className="bulk">
            <button
              onClick={() =>
                choose(a.length === list.length ? [] : list.map((s) => s.id))
              }
            >
              {a.length === list.length ? "Снять выбор" : "Выбрать все"} ·{" "}
              {a.length}
            </button>
            {section !== 7 && (
              <button
                title="Переместить"
                disabled={!a.length}
                onClick={() => move(a)}
              >
                <FolderInput />
              </button>
            )}
            <button
              title={section > 5 ? "Восстановить" : "Архивировать"}
              disabled={!a.length}
              onClick={() =>
                action(
                  a,
                  { state: section > 5 ? "live" : "archive" },
                  section > 5 ? "Восстановлено" : "В архиве",
                )
              }
            >
              {section > 5 ? <Undo2 /> : <Archive />}
            </button>
            <button
              title="Удалить"
              disabled={!a.length}
              onClick={() => discard(a, section === 7)}
            >
              <Trash2 />
            </button>
            <button title="Отмена" onClick={reset}>
              <X />
            </button>
          </div>
        )}
        {(!!date || !!tag || !!cat || !!q) && (
          <div className="criteria">
            <span>Найдено: {list.length}</span>
            {!!date && dates[date]}
            <button onClick={() => navigate(section)}>
              Сбросить <X />
            </button>
          </div>
        )}
        {list.length ? (
          <>
            <div className={"grid mode" + p.view}>
              {(() => {
                const cards = list.slice(0, limit).map((s) => {
                  const card = (
                    <Card
                      key={s.id}
                      s={s}
                      cat={cats.find((c) => c.id === s.cat)}
                      q={q.trim()}
                      selecting={selecting}
                      selected={a.includes(s.id)}
                      open={() =>
                        selecting
                          ? choose(
                              a.includes(s.id)
                                ? a.filter((id) => id !== s.id)
                                : [...a, s.id],
                            )
                          : open(s)
                      }
                      menu={() => {
                        focusSite(s.id);
                        show("menu");
                      }}
                      favorite={() => setSites([s.id], { fav: !s.fav })}
                    />
                  );
                  return sort === 5 ? (
                    <Sortable manual id={s.id} key={s.id}>
                      {card}
                    </Sortable>
                  ) : (
                    card
                  );
                });
                return sort === 5 ? (
                  <Reorder
                    items={list.slice(0, limit)}
                    move={(a, b) => reorder(list, a, b)}
                  >
                    {cards}
                  </Reorder>
                ) : (
                  cards
                );
              })()}
            </div>
            {list.length > limit && (
              <button className="more" onClick={() => expand(limit + 60)}>
                Показать ещё
              </button>
            )}
          </>
        ) : (
          <div className="empty">
            <Inbox />
            <h2>
              {q || cat || tag || date
                ? "Ничего не найдено"
                : "Здесь пока пусто"}
            </h2>
            <p>
              {
                [
                  "Добавьте первую ссылку в библиотеку",
                  "Нажмите на сердце рядом с названием сайта",
                  "Открытые сайты появятся здесь",
                  "Здесь будут новые ссылки",
                  "Закрепите сайт в меню карточки",
                  "Все ссылки распределены по категориям",
                  "Здесь будут архивные сайты",
                  "Удалённые сайты можно восстановить",
                ][section]
              }
            </p>
            <button
              onClick={() =>
                q || cat || tag || date || section ? navigate() : add()
              }
            >
              {q || cat || tag || date || section
                ? "Все сайты"
                : "Добавить сайт"}
            </button>
          </div>
        )}
      </main>
      <div className="dock">
        {[House, Search, Plus, Heart, LibraryBig].map((I, i) => (
          <button
            key={i}
            className={
              i === 2
                ? "central"
                : (!section && !cat && i === 0) ||
                    (section === 1 && i === 3) ||
                    (i === 4 && (cat || section > 1))
                  ? "chosen"
                  : ""
            }
            onClick={() =>
              [
                () => navigate(),
                spotlight,
                add,
                () => navigate(1),
                () => show("collections"),
              ][i]()
            }
          >
            <I />
            {["Главная", "Поиск", "Добавить", "Избранное", "Коллекции"][i]}
          </button>
        ))}
      </div>
      {modal === "collections" && (
        <Modal title="Коллекции" close={close}>
          <nav>{navRows}</nav>
        </Modal>
      )}
      {modal === "manage" && (
        <Modal title="Категории" close={close}>
          <nav className="manage">{categoryRows(true)}</nav>
          <button className="primary" onClick={() => categoryEditor()}>
            <Plus />
            Новая категория
          </button>
        </Modal>
      )}
      {modal === "filters" && (
        <Modal title="Фильтры" close={close}>
          <div className="stack">
            <label>Категория{categories}</label>
            <label>
              <span>
                <Tags /> Теги
              </span>
              {tagPicker}
            </label>
            <label>
              <span>
                <CalendarDays /> Дата добавления
              </span>
              {picker("Дата", dates, date, (i) => {
                setDate(i);
                reset();
              })}
            </label>
            <label>Сортировка{sorting}</label>
            <label className="line">
              <input
                type="checkbox"
                checked={section === 1}
                onChange={(e) => {
                  sectionTo(e.target.checked ? 1 : 0);
                  reset();
                }}
              />
              Только избранное
            </label>
            <footer>
              <button onClick={() => navigate()}>Сбросить</button>
              <button className="primary" onClick={close}>
                Показать · {list.length}
              </button>
            </footer>
          </div>
        </Modal>
      )}
      {modal === "category" && (
        <CategoryForm
          cats={cats}
          edit={ec}
          close={close}
          submit={(c) => {
            void save((d) => ({
              ...d,
              cats: ec
                ? d.cats.map((x) => (x.id === c.id ? c : x))
                : [...d.cats, c],
            }));
            close();
            notify("Категория сохранена");
          }}
          remove={() =>
            confirm(
              "Удалить категорию? Сайты сохранятся без категории.",
              () => {
                const ts = Date.now();
                void save((d) => ({
                  ...d,
                  cats: d.cats.filter((x) => x.id !== editing),
                  deleted: { ...d.deleted, [editing]: ts },
                  sites: d.sites.map((s) =>
                    s.cat === editing ? { ...s, cat: "", ts } : s,
                  ),
                }));
                if (cat === editing) navigate();
                notify("Категория удалена");
              },
            )
          }
        />
      )}
      {(modal === "add" || modal === "edit") && (
        <Editor
          data={v}
          edit={modal === "edit" ? cur : undefined}
          category={modal === "add" ? cat : ""}
          start={shared}
          close={close}
          save={storeSite}
          bulk={bulk}
        />
      )}
      {modal === "move" && (
        <Modal title="Переместить в категорию" close={close}>
          <Categories cats={cats} value={dest} set={moveTo} />
          <footer>
            <button
              className="primary"
              onClick={() => action(a, { cat: dest }, "Категория изменена")}
            >
              Переместить
            </button>
          </footer>
        </Modal>
      )}
      {modal === "menu" && cur && (
        <Modal title={cur.title} close={close} klass="menu">
          <div className="options">
            <button onClick={() => open(cur)}>
              <ArrowUpRight />
              Открыть сайт
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(cur.url);
                  notify("Ссылка скопирована");
                  close();
                } catch {
                  show("copy");
                }
              }}
            >
              <Copy />
              Копировать ссылку
            </button>
            {cur.state !== "trash" && (
              <>
                <button onClick={() => show("edit")}>
                  <Pencil />
                  Редактировать
                </button>
                <button
                  onClick={() =>
                    action([active], { fav: !cur.fav }, "Избранное обновлено")
                  }
                >
                  <Heart />
                  {cur.fav ? "Убрать из избранного" : "В избранное"}
                </button>
                <button
                  onClick={() =>
                    action(
                      [active],
                      { pin: !cur.pin },
                      cur.pin ? "Откреплено" : "Закреплено",
                    )
                  }
                >
                  <Pin />
                  {cur.pin ? "Открепить" : "Закрепить"}
                </button>
                <button onClick={() => move([active])}>
                  <FolderInput />
                  Переместить в категорию
                </button>
                <button onClick={() => refresh(cur)}>
                  <RefreshCw />
                  Обновить метаданные
                </button>
              </>
            )}
            {cur.state === "live" ? (
              <button
                onClick={() =>
                  action([active], { state: "archive" }, "В архиве")
                }
              >
                <Archive />
                Архивировать
              </button>
            ) : (
              <button
                onClick={() =>
                  action([active], { state: "live" }, "Сайт восстановлен")
                }
              >
                <Undo2 />
                Восстановить
              </button>
            )}
            <button
              className="danger"
              onClick={() => discard([active], cur.state === "trash")}
            >
              <Trash2 />
              {cur.state === "trash" ? "Удалить навсегда" : "Удалить"}
            </button>
          </div>
        </Modal>
      )}
      {modal === "copy" && (
        <Modal title="Ссылка" close={close}>
          <input
            data-focus
            readOnly
            onFocus={(e) => e.target.select()}
            value={cur?.url}
          />
        </Modal>
      )}
      {modal === "confirm" && question && (
        <Modal title="Подтверждение" close={close}>
          <p>{question.msg}</p>
          <footer>
            <button onClick={close}>Отмена</button>
            <button
              className="primary"
              onClick={() => {
                close();
                question.fn();
              }}
            >
              Подтвердить
            </button>
          </footer>
        </Modal>
      )}
      {(modal === "settings" || modal === "account") && (
        <Preferences
          lib={lib}
          v={v}
          close={close}
          account={modal === "account"}
          confirm={confirm}
          pref={pref}
          go={show}
          notify={notify}
        />
      )}
      {modal === "search" && (
        <Modal title="Быстрый поиск" close={close} klass="spotlight">
          <div className="search">
            <Search />
            <input
              data-focus
              placeholder="Найти в библиотеке"
              value={quick}
              maxLength={300}
              onChange={(e) => {
                setQuick(e.target.value);
                highlight(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[cursor])
                  open(results[cursor], quick);
                if (
                  results.length &&
                  ["ArrowDown", "ArrowUp"].includes(e.key)
                ) {
                  e.preventDefault();
                  highlight(
                    (cursor +
                      (e.key === "ArrowDown" ? 1 : -1) +
                      results.length) %
                      results.length,
                  );
                }
              }}
            />
            {quick && (
              <button
                title="Очистить"
                onClick={() => {
                  setQuick("");
                  highlight(0);
                }}
              >
                <X />
              </button>
            )}
          </div>
          {!quick && !!v.history.items.length && (
            <div className="recent">
              {v.history.items.slice(0, 5).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setQuick(t);
                    highlight(0);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <h4>
            {quick
              ? "Результаты"
              : results[0]?.last
                ? "Недавние и быстрый доступ"
                : "Быстрый доступ"}
          </h4>
          <div className="quick">
            {results.map((s, i) => (
              <button
                key={s.id}
                className={cursor === i ? "focused" : ""}
                onClick={() => open(s, quick)}
              >
                <Art s={s} />
                <div>
                  <Mark value={s.title} q={quick} />
                  <small>
                    <Mark
                      value={
                        [
                          domain(s.url),
                          ...s.tags,
                          cats.find((c) => c.id === s.cat)?.name || "",
                          s.note,
                          s.desc,
                          s.url,
                        ].find((val) =>
                          val.toLowerCase().includes(quick.toLowerCase()),
                        ) || domain(s.url)
                      }
                      q={quick}
                    />
                  </small>
                </div>
                {i === cursor && <CornerDownLeft />}
              </button>
            ))}
            {!results.length && <p>Ничего не найдено</p>}
          </div>
        </Modal>
      )}
      {toast && <Notice text={toast} />}
    </div>
  );
}

function Notice({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (t?.showPopover && !t.matches(":popover-open")) t.showPopover();
  }, [text]);
  return (
    <div ref={ref} popover="manual" className="toast" role="status">
      {text}
    </div>
  );
}
