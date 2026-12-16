import { useState, useRef } from "react";
import { cloud, localData, type Library } from "../lib/store";
import { themes, views, type Vault } from "../lib/model";
import { download, imported, restore } from "../lib/transfer";
import { Modal } from "./ui";
import { ChevronRight, HardDrive, Cloud, Download, Upload } from "lucide-react";
export function Account({
  lib,
  migrate,
}: {
  lib: Library;
  migrate: (v: Vault) => void;
}) {
  const [mode, change] = useState(lib.recovery ? 3 : 0),
    [msg, set] = useState(""),
    [busy, wait] = useState(false);
  const titles = [
    "Войти",
    "Зарегистрироваться",
    "Выслать письмо",
    "Изменить пароль",
  ];
  const active = !!lib.account?.email;
  return (
    <div className="stack">
      <div className="line info">
        {active ? <Cloud /> : <HardDrive />}
        <div>
          {lib.account?.email || "Локальная библиотека"}
          <small>{lib.status}</small>
        </div>
      </div>
      {!cloud ? (
        <p>
          Данные хранятся в этом браузере. Чтобы перенести их на другое
          устройство, сохраните копию JSON. Для входа и синхронизации подключите
          Supabase по инструкции в README.
        </p>
      ) : active && mode !== 3 ? (
        <>
          <button
            onClick={async () => {
              try {
                const local = await localData();
                if (local) migrate(local);
                else set("Нет локальной коллекции");
              } catch {
                set("Ошибка чтения");
              }
            }}
          >
            Перенести локальные сайты в аккаунт
          </button>
          <button onClick={() => change(3)}>Изменить пароль</button>
          <button
            className="danger"
            onClick={async () => {
              try {
                const r = await cloud!.auth.signOut({ scope: "local" });
                if (r.error) throw r.error;
                change(0);
              } catch {
                set("Не удалось выйти");
              }
            }}
          >
            Выйти из аккаунта
          </button>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!cloud) return;
            const f = new FormData(e.currentTarget),
              email = String(f.get("email")),
              password = String(f.get("password"));
            wait(true);
            try {
              const redirectTo = location.origin;
              const { error } = await (mode === 0
                ? cloud.auth.signInWithPassword({ email, password })
                : mode === 1
                  ? cloud.auth.signUp({
                      email,
                      password,
                      options: { emailRedirectTo: redirectTo },
                    })
                  : mode === 2
                    ? cloud.auth.resetPasswordForEmail(email, { redirectTo })
                    : cloud.auth.updateUser({ password }));
              if (error) throw error;
              set(
                [
                  "Вход выполнен",
                  "Проверьте почту для подтверждения регистрации",
                  "Проверьте почту для восстановления пароля",
                  "Пароль изменён",
                ][mode],
              );
              change(0);
              lib.setRecovery(false);
            } catch {
              set(
                "Не удалось выполнить запрос. Проверьте данные, почту и подключение.",
              );
            } finally {
              wait(false);
            }
          }}
        >
          {mode !== 3 && (
            <label>
              Почта
              <input type="email" name="email" autoComplete="email" required />
            </label>
          )}
          {mode !== 2 && (
            <label>
              {mode === 3 ? "Новый пароль" : "Пароль"}
              <input
                type="password"
                name="password"
                autoComplete={mode === 0 ? "current-password" : "new-password"}
                minLength={8}
                required
              />
            </label>
          )}
          <button disabled={busy} className="primary">
            {titles[mode]}
          </button>
          <div className="line">
            {mode === 0 ? (
              <>
                <button type="button" onClick={() => change(1)}>
                  Регистрация
                </button>
                <button type="button" onClick={() => change(2)}>
                  Забыли пароль?
                </button>
              </>
            ) : (
              <button type="button" onClick={() => change(0)}>
                Назад
              </button>
            )}
          </div>
        </form>
      )}
      {msg && <small>{msg}</small>}
    </div>
  );
}
export function Settings({
  lib,
  v,
  close,
  go,
  pref,
  notify,
  account,
  confirm,
}: {
  lib: Library;
  v: Vault;
  close: () => void;
  go: (k: string) => void;
  pref: (p: Partial<Vault["prefs"]>) => void;
  notify: (s: string) => void;
  account: boolean;
  confirm: (msg: string, fn: () => void) => void;
}) {
  const file = useRef<HTMLInputElement>(null),
    backup = useRef(false);
  function mergeText(text: string) {
    const { incoming, cats, skipped } = imported(text, v);
    if (!incoming.length && cats.length === v.cats.length) {
      notify("Новых сайтов нет. Пропущено: " + skipped);
      return;
    }
    void lib.save((d) => ({ ...d, sites: [...incoming, ...d.sites], cats }));
    notify("Добавлено: " + incoming.length + " · Пропущено: " + skipped);
  }
  const controls = [
    ["theme", "Оформление", themes],
    ["view", "Вид коллекции", views],
    ["size", "Карточки", ["Мелкие", "Средние", "Крупные"]],
  ] as const;
  return (
    <Modal
      title={account ? "Аккаунт" : "Настройки"}
      close={close}
      klass="settings"
    >
      {account ? (
        <Account
          lib={lib}
          migrate={(local) =>
            confirm(
              "Добавить сайты с этого устройства в аккаунт без дубликатов?",
              () => mergeText(JSON.stringify(local)),
            )
          }
        />
      ) : (
        <div className="stack">
          <button className="row" onClick={() => go("account")}>
            {lib.account?.email || "Аккаунт и синхронизация"}
            <ChevronRight />
          </button>
          <h4>Внешний вид</h4>
          {controls.map(([k, label, options]) => (
            <label key={k} className="row">
              {label}
              <select
                aria-label={label}
                value={v.prefs[k]}
                onChange={(e) => pref({ [k]: Number(e.target.value) })}
              >
                {options.map((t, i) => (
                  <option key={t} value={i}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button className="row" onClick={() => go("manage")}>
            Управление категориями
            <ChevronRight />
          </button>
          <h4>Библиотека</h4>
          <input
            hidden
            ref={file}
            type="file"
            accept=".htm,.html,.json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > 16 * 1024 * 1024) {
                notify("Файл больше 16 МБ");
                return;
              }
              try {
                const text = await f.text();
                if (backup.current) {
                  const restored = restore(text, v);
                  confirm(
                    "Заменить библиотеку, настройки и историю данными из копии?",
                    () => {
                      void lib.save(() => restored);
                      notify("Копия восстановлена");
                    },
                  );
                } else mergeText(text);
              } catch {
                notify("Не удалось прочитать файл. Проверьте формат.");
              }
            }}
          />
          <button
            onClick={() => {
              backup.current = false;
              file.current?.click();
            }}
          >
            <Upload />
            Импорт закладок HTML или JSON
          </button>
          <div className="line">
            <button onClick={() => download(v, true)}>
              <Download />
              Экспорт HTML
            </button>
            <button onClick={() => download(v)}>
              <Download />
              Копия JSON
            </button>
          </div>
          <button
            onClick={() => {
              backup.current = true;
              file.current?.click();
            }}
          >
            Восстановить из копии JSON
          </button>
          <button
            onClick={() =>
              confirm("Удалить поисковые запросы и историю открытий?", () => {
                const ts = Date.now();
                void lib.save((d) => ({
                  ...d,
                  history: { ts, items: [] },
                  sites: d.sites.map((s) => ({
                    ...s,
                    last: 0,
                    opens: 0,
                    visits: [],
                    ts,
                  })),
                }));
                notify("История очищена");
              })
            }
          >
            Очистить историю
          </button>
          {v.sites.some((s) => s.starter) && (
            <button
              className="danger"
              onClick={() =>
                confirm("Переместить стартовую подборку в корзину?", () => {
                  void lib.save((d) => ({
                    ...d,
                    sites: d.sites.map((s) =>
                      s.starter
                        ? {
                            ...s,
                            state: "trash",
                            starter: false,
                            ts: Date.now(),
                          }
                        : s,
                    ),
                  }));
                  notify("Подборка в корзине");
                })
              }
            >
              Убрать стартовую подборку
            </button>
          )}
          <small>
            Ctrl / ⌘ K — поиск · Ctrl / ⌘ Enter — добавить · Esc — закрыть
          </small>
        </div>
      )}
    </Modal>
  );
}
