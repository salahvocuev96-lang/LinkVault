import { useEffect, useState, useRef } from "react";
import { LoaderCircle, ChevronDown, Check } from "lucide-react";
import {
  clean,
  key,
  domain,
  colors,
  blank,
  lookup,
  suggest,
  tagsOf,
  type Site,
  type Vault,
  type Cat,
  type Meta,
  site,
} from "../lib/model";
import { Modal, symbols, Art } from "./ui";
export function CategoryForm({
  cats,
  edit,
  submit,
  remove,
  close,
}: {
  cats: Cat[];
  edit?: Cat;
  submit: (v: Cat) => void;
  remove: () => void;
  close: () => void;
}) {
  const [c, set] = useState<Cat>(
    () =>
      edit || {
        name: "",
        color: colors[0],
        icon: 13,
        rank: cats.length,
        ts: 0,
        id: crypto.randomUUID(),
      },
  );
  const duplicate = cats.some(
    (x) =>
      x.id !== c.id && x.name.toLowerCase() === c.name.trim().toLowerCase(),
  );
  return (
    <Modal
      title={edit ? "Изменить категорию" : "Новая категория"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!duplicate && c.name.trim())
            submit({ ...c, name: c.name.trim(), ts: Date.now() });
        }}
      >
        <label>
          Название
          <input
            data-focus
            required
            maxLength={100}
            value={c.name}
            onChange={(e) => set({ ...c, name: e.target.value })}
          />
        </label>
        {duplicate && <small>Такая категория уже есть</small>}
        <div className="palette">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              style={{ background: color }}
              onClick={() => set({ ...c, color })}
            >
              {c.color === color && <Check />}
            </button>
          ))}
          <input
            type="color"
            aria-label="Свой цвет"
            value={c.color}
            onChange={(e) => set({ ...c, color: e.target.value })}
          />
        </div>
        <div className="symbols">
          {symbols.map((I, icon) => (
            <button
              type="button"
              key={icon}
              title={"Значок " + (icon + 1)}
              style={{ color: c.color }}
              className={c.icon === icon ? "active" : ""}
              onClick={() => set({ ...c, icon })}
            >
              <I />
            </button>
          ))}
        </div>
        <footer>
          {edit && (
            <button type="button" className="danger" onClick={remove}>
              Удалить
            </button>
          )}
          <button disabled={duplicate || !c.name.trim()} className="primary">
            Сохранить
          </button>
        </footer>
      </form>
    </Modal>
  );
}
export function Categories({
  cats,
  value,
  set,
  all = false,
}: {
  cats: Cat[];
  value: string;
  set: (v: string) => void;
  all?: boolean;
}) {
  return (
    <select
      aria-label="Категория"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">{all ? "Все категории" : "Без категории"}</option>
      {cats.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
export function Editor({
  data,
  edit,
  start = "",
  category = "",
  save,
  bulk,
  close,
}: {
  data: Vault;
  edit?: Site;
  start?: string;
  category?: string;
  save: (s: Site) => void;
  bulk: (urls: string[], c: string) => Promise<void>;
  close: () => void;
}) {
  const [raw, setRaw] = useState(edit?.url || start);
  const [draft, setDraft] = useState<Site>(
    () => edit || { ...blank(""), cat: category },
  );
  const [tags, setTags] = useState(edit?.tags.join(", ") || "");
  const [busy, setBusy] = useState(false),
    [batch, setBatch] = useState(false),
    [error, setError] = useState("");
  const touched = useRef(new Set<string>(category ? ["cat"] : []));
  const fields = raw.trim().split(/\s+/),
    many = fields.length > 1,
    url = many ? "" : clean(raw);
  const duplicate =
    url && data.sites.find((s) => s.id !== edit?.id && key(s.url) === key(url));
  const patch = (obj: Partial<Site>) => {
    Object.keys(obj).forEach((k) => touched.current.add(k));
    setDraft((d) => ({ ...d, ...obj }));
  };
  useEffect(() => {
    if (edit || !url || duplicate) {
      setBusy(false);
      return;
    }
    let canceled = false;
    setBusy(true);
    function fill(meta: Meta) {
      const guesses = suggest([url, meta.title, meta.desc].join(" "));
      const next = {
        title: domain(url),
        desc: "",
        icon: new URL(url).origin + "/favicon.ico",
        cover: "",
        ...Object.fromEntries(Object.entries(meta).filter(([, v]) => v)),
        cat: data.cats.some((c) => c.id === guesses.cat) ? guesses.cat : "",
        tags: guesses.tags,
      };
      setDraft((d) => ({
        ...d,
        ...Object.fromEntries(
          Object.entries(next).filter(([k]) => !touched.current.has(k)),
        ),
      }));
      if (!touched.current.has("tags")) setTags(next.tags?.join(", ") || "");
    }
    fill({});
    const timer = setTimeout(async () => {
      const meta = await lookup(url);
      if (!canceled) {
        fill(meta);
        setBusy(false);
      }
    }, 280);
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [url, edit, duplicate, data.cats]);
  const valid = (!!url && !duplicate) || (many && !edit && fields.every(clean));
  function submit() {
    if (!valid || batch) return;
    if (many) {
      setBatch(true);
      void bulk(fields.map(clean), draft.cat).catch(() => {
        setError("Не удалось загрузить список");
        setBatch(false);
      });
      return;
    }
    const parsed = site.safeParse({
      ...draft,
      title: draft.title.trim() || domain(url),
      tags: tagsOf(tags),
      url,
      ts: Date.now(),
      starter: false,
    });
    if (!parsed.success) {
      setError(
        "Проверьте адреса иконки и обложки. Нужна полная ссылка http или https.",
      );
      return;
    }
    save(parsed.data);
  }
  return (
    <Modal
      close={() => {
        if (!batch) close();
      }}
      title={edit ? "Редактировать сайт" : "Добавить сайт"}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label>
          Ссылка
          <textarea
            data-focus
            placeholder="https:// или несколько ссылок"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={many ? 4 : 1}
          />
        </label>
        {duplicate && (
          <small role="alert">
            Уже есть в библиотеке · {duplicate.title}
            {duplicate.state === "trash"
              ? " (Корзина)"
              : duplicate.state === "archive"
                ? " (Архив)"
                : ""}
          </small>
        )}
        {raw.trim() && !valid && !duplicate && (
          <small>Укажите адрес сайта или вставьте ссылки через пробел.</small>
        )}
        {url && !duplicate && (
          <>
            <div className="line">
              <Art s={{ ...draft, url }} />
              <label>
                Название
                <input
                  maxLength={500}
                  value={draft.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {busy && <LoaderCircle className="spin" />}
            </div>
            {!busy && !draft.desc && !edit && (
              <small>Можно сохранить ссылку без описания.</small>
            )}
          </>
        )}
        <label>
          Категория
          <Categories
            cats={data.cats}
            value={draft.cat}
            set={(cat) => patch({ cat })}
          />
        </label>
        {!many && (
          <>
            <label>
              Теги
              <input
                placeholder="Через запятую"
                value={tags}
                onChange={(e) => {
                  touched.current.add("tags");
                  setTags(e.target.value);
                }}
              />
            </label>
            <details open={!!edit}>
              <summary>
                Описание, заметка и изображения <ChevronDown />
              </summary>
              <div className="stack">
                {(["desc", "note", "icon", "cover"] as const).map(
                  (field, i) => (
                    <label key={field}>
                      {
                        [
                          "Описание",
                          "Личная заметка",
                          "Иконка · URL",
                          "Обложка · URL",
                        ][i]
                      }
                      {i < 2 ? (
                        <textarea
                          rows={2}
                          maxLength={8000}
                          value={draft[field]}
                          onChange={(e) => patch({ [field]: e.target.value })}
                        />
                      ) : (
                        <input
                          value={draft[field]}
                          onChange={(e) => patch({ [field]: e.target.value })}
                        />
                      )}
                    </label>
                  ),
                )}
              </div>
            </details>
            <label className="line">
              <input
                type="checkbox"
                checked={draft.fav}
                onChange={(e) => patch({ fav: e.target.checked })}
              />
              В избранное
            </label>
          </>
        )}
        {error && <small role="alert">{error}</small>}
        <button className="primary" disabled={!valid || batch}>
          {batch
            ? "Добавляем…"
            : many
              ? "Добавить ссылки (" + fields.length + ")"
              : edit
                ? "Сохранить изменения"
                : "Сохранить"}
        </button>
      </form>
    </Modal>
  );
}
