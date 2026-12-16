import { z } from "zod";
import Fuse from "fuse.js";

export const sections = [
  "Все сайты",
  "Избранное",
  "Недавно открытые",
  "Недавно добавленные",
  "Закреплённые",
  "Без категории",
  "Архив",
  "Корзина",
];
export const sorts = [
  "Сначала новые",
  "Сначала старые",
  "По алфавиту",
  "По частоте",
  "По открытию",
  "Вручную",
];
export const views = ["Карточки", "Компактно", "Список"];
export const themes = ["Тёмная", "Светлая", "Системная"];
export const colors = [
  "#aa87ff",
  "#8585ff",
  "#ff7ba7",
  "#ff7385",
  "#55cced",
  "#46d6ab",
  "#6aaaff",
  "#ffac63",
  "#e4c15f",
  "#a0a5b8",
];
const labels = [
  "ИИ и нейросети",
  "Программирование",
  "Дизайн",
  "Видео и анимация",
  "3D и Motion Design",
  "Референсы",
  "Образование",
  "Работа и бизнес",
  "Полезные инструменты",
  "Прочее",
];
export function clean(raw: string) {
  try {
    const s = raw.trim();
    if (!s || s.length > 4096 || /[\s\\]/.test(s)) return "";
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    if (u.hostname.endsWith(".")) u.hostname = u.hostname.slice(0, -1);
    if (
      !u.hostname.includes(".") ||
      u.username ||
      u.password ||
      u.port ||
      (/^[a-z]+:/i.test(s) && !/^https?:\/\//i.test(s))
    )
      return "";
    return u.href.length <= 4096 ? u.href : "";
  } catch {
    return "";
  }
}
export function key(s: string) {
  const u = new URL(s);
  for (const name of Array.from(u.searchParams.keys()))
    if (/^(utm_.+|fbclid|gclid|yclid)$/i.test(name))
      u.searchParams.delete(name);
  u.searchParams.sort();
  return (
    u.hostname.replace(/^www\./, "") +
    u.pathname.replace(/\/+$/, "") +
    u.search +
    (u.hash.startsWith("#/") ? u.hash : "")
  );
}
export const domain = (s: string) => new URL(s).hostname.replace(/^www\./, "");
const str = z.string().max(8000),
  time = z.number().nonnegative().finite(),
  id = z.string().regex(/^[\w-]{1,80}$/);
const image = str.refine(
  (v) =>
    !v ||
    /^\/brands\/\d+-[01]\.webp$/.test(v) ||
    (!!clean(v) && /^https?:\/\//i.test(v)),
);
const base = { id, ts: time, rank: z.number() };
export const category = z.object({
  ...base,
  name: z.string().trim().min(1).max(200),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.number().int().min(0).max(15),
});
export const site = z.object({
  ...base,
  url: str.refine((s) => !!clean(s) && /^https?:\/\//.test(s)),
  title: str,
  desc: str,
  note: str,
  tags: z.array(z.string().max(100)).max(50),
  cat: str,
  icon: image,
  cover: image,
  fav: z.boolean(),
  pin: z.boolean(),
  state: z.enum(["live", "archive", "trash"]),
  added: time,
  opens: time,
  last: time,
  starter: z.boolean(),
  visits: z.array(time).max(100),
});
export const vault = z.object({
  sites: z.array(site),
  cats: z.array(category),
  deleted: z.record(id, time),
  prefs: z.object({
    ts: time,
    theme: z.number().int().min(0).max(2),
    size: z.number().int().min(0).max(2),
    view: z.number().int().min(0).max(2),
    sort: z.number().int().min(0).max(5),
    collapsed: z.boolean(),
  }),
  history: z.object({ ts: time, items: z.array(str).max(20) }),
});
export type Vault = z.infer<typeof vault>;
export type Site = z.infer<typeof site>;
export type Cat = z.infer<typeof category>;
export type Meta = Partial<
  Pick<Site, "title" | "desc" | "icon" | "cover" | "cat" | "tags">
>;
export function blank(url: string, now = Date.now()): Site {
  return {
    id: crypto.randomUUID(),
    url,
    title: url ? domain(url) : "",
    desc: "",
    note: "",
    tags: [],
    cat: "",
    icon: "",
    cover: "",
    fav: false,
    pin: false,
    state: "live",
    added: now,
    opens: 0,
    last: 0,
    starter: false,
    ts: now,
    rank: -now,
    visits: [],
  };
}
const picks: [number, string, string, number, string, string][] = [
  [
    0,
    "Notion",
    "www.notion.com",
    8,
    "Единое пространство для заметок, задач и совместной работы над проектами.",
    "заметки",
  ],
  [
    15,
    "Perplexity",
    "www.perplexity.ai",
    0,
    "Поиск с помощью ИИ и развёрнутые ответы со ссылками на источники.",
    "поиск",
  ],
  [
    22,
    "Figma",
    "www.figma.com",
    2,
    "Совместный дизайн интерфейсов, прототипов и дизайн-систем.",
    "интерфейсы",
  ],
  [
    2,
    "GitHub",
    "github.com",
    1,
    "Хостинг кода, совместная разработка и управление проектами.",
    "код",
  ],
  [
    37,
    "Runway",
    "runwayml.com",
    3,
    "Генерация и редактирование видео с помощью нейросетей.",
    "генерация",
  ],
  [
    31,
    "Obsidian",
    "obsidian.md",
    8,
    "База знаний с двусторонними ссылками между заметками.",
    "заметки",
  ],
  [
    7,
    "Framer",
    "www.framer.com",
    2,
    "Визуальный редактор сайтов с анимациями и адаптивной вёрсткой.",
    "веб",
  ],
  [
    8,
    "Spline",
    "spline.design",
    4,
    "Интерактивная 3D-графика и анимация в браузере.",
    "3D",
  ],
  [
    20,
    "Unsplash",
    "unsplash.com",
    5,
    "Коллекция фотографий для творчества и вдохновения.",
    "фото",
  ],
  [
    6,
    "Linear",
    "linear.app",
    7,
    "Планирование задач и продуктовых циклов для команд.",
    "проекты",
  ],
  [
    14,
    "Raycast",
    "www.raycast.com",
    8,
    "Быстрые команды и поиск по приложениям на компьютере.",
    "поиск",
  ],
  [
    24,
    "Coursera",
    "www.coursera.org",
    6,
    "Курсы университетов и профессиональные программы.",
    "курсы",
  ],
  [
    26,
    "Motion",
    "motion.dev",
    3,
    "Библиотека анимации для JavaScript, React и Vue.",
    "код",
  ],
  [
    9,
    "Vercel",
    "vercel.com",
    1,
    "Облачная платформа для публикации веб-приложений.",
    "веб",
  ],
  [
    36,
    "Recraft",
    "www.recraft.ai",
    0,
    "Генерация растровой и векторной графики.",
    "генерация",
  ],
  [
    19,
    "Pinterest",
    "www.pinterest.com",
    5,
    "Подборки изображений и идеи для новых проектов.",
    "фото",
  ],
  [
    38,
    "ElevenLabs",
    "elevenlabs.io",
    0,
    "Синтез речи, дубляж и работа со звуком.",
    "звук",
  ],
  [
    5,
    "YouTube",
    "www.youtube.com",
    3,
    "Видео, обучающие материалы и прямые эфиры.",
    "видео",
  ],
];
export function initial(starter = true): Vault {
  const now = Date.now();
  return {
    cats: labels.map((name, i) => ({
      name,
      id: "cat" + i,
      rank: i,
      color: colors[i],
      ts: 0,
      icon: i,
    })),
    sites: starter
      ? picks.map(([n, title, host, c, desc, tag], i) => ({
          ...blank(clean(host), now - i),
          id: "pick" + n,
          title,
          desc,
          tags: [tag],
          cat: "cat" + c,
          cover: "/brands/" + n + "-0.webp",
          icon: "/brands/" + n + "-1.webp",
          starter: true,
          fav: [1, 4, 8].includes(i),
        }))
      : [],
    deleted: {},
    prefs: { ts: 0, theme: 0, size: 1, view: 0, sort: 0, collapsed: false },
    history: { ts: 0, items: [] },
  };
}
export function merge(a: Vault, b: Vault): Vault {
  const deleted = { ...a.deleted, ...b.deleted };
  for (const [k, v] of Object.entries(a.deleted))
    deleted[k] = Math.max(v, b.deleted[k] || 0);
  function join<T extends Site | Cat>(x: T[], y: T[]) {
    const m = new Map<string, T>();
    for (const item of [...x, ...y])
      if (
        !(Object.hasOwn(deleted, item.id) && deleted[item.id] >= item.ts) &&
        (!m.has(item.id) || m.get(item.id)!.ts <= item.ts)
      )
        m.set(item.id, item);
    return Array.from(m.values()).sort(
      (x, y) => x.rank - y.rank || x.id.localeCompare(y.id),
    );
  }
  const cats = join(a.cats, b.cats),
    valid = new Set(cats.map((c) => c.id)),
    seen = new Map<string, Site>();
  for (const s of join(a.sites, b.sites)) {
    const k = key(s.url),
      old = seen.get(k);
    if (!old || old.ts < s.ts)
      seen.set(k, valid.has(s.cat) ? s : { ...s, cat: "" });
  }
  return {
    cats,
    sites: [...seen.values()],
    deleted,
    prefs: a.prefs.ts > b.prefs.ts ? a.prefs : b.prefs,
    history: a.history.ts > b.history.ts ? a.history : b.history,
  };
}
export function suggest(text: string): Meta {
  const rules: [RegExp, string][] = [
    [
      /openai|chatgpt|perplexity|нейро|искусственн|\bai\b|machine learning/i,
      "ИИ",
    ],
    [
      /github|gitlab|code|programming|developer|python|javascript|react|разработ/i,
      "код",
    ],
    [/figma|design|дизайн|sketch/i, "дизайн"],
    [/video|youtube|видео|vimeo|animation/i, "видео"],
    [/3d|blender|cinema4d|spline/i, "3D"],
    [/photo|unsplash|pinterest|dribbble|референс/i, "вдохновение"],
    [/курс|обуч|education|learn|academy|course/i, "курсы"],
    [/business|sales|marketing|бизнес|project management/i, "работа"],
    [/tools?|инструмент|notion|editor|редактор/i, "сервисы"],
  ];
  const hits = rules.flatMap(([re, t], i) => (re.test(text) ? [{ i, t }] : []));
  return {
    cat: hits.length ? "cat" + hits[0].i : "",
    tags: hits.slice(0, 3).map((h) => h.t),
  };
}
export function indexOfSites(sites: Site[], cats: Cat[]) {
  const rows = sites.map((s) => ({
    ...s,
    host: domain(s.url),
    category: cats.find((c) => c.id === s.cat)?.name || "",
  }));
  return new Fuse(rows, {
    keys: [
      { name: "title", weight: 3 },
      { name: "host", weight: 2 },
      "url",
      "desc",
      "note",
      "tags",
      "category",
    ],
    ignoreLocation: true,
    threshold: 0.32,
    includeMatches: true,
    minMatchCharLength: 1,
  });
}
export async function lookup(url: string, refresh = false): Promise<Meta> {
  try {
    const r = await fetch("/api/meta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, refresh }),
      signal: AbortSignal.timeout(8500),
    });
    if (!r.ok) return {};
    return await r.json();
  } catch {
    return {};
  }
}
export function tagsOf(v: string) {
  return [
    ...new Set(
      v
        .split(/[,;#]/)
        .map((s) => s.trim().slice(0, 100))
        .filter(Boolean),
    ),
  ].slice(0, 50);
}

