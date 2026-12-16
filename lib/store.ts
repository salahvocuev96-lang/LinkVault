import { createClient } from "@supabase/supabase-js";
import { get, update, set, keys, getMany, delMany } from "idb-keyval";
import { initial, merge, vault, type Vault } from "./model";
import { useEffect, useState, useRef, useCallback } from "react";

const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
const token = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloud = endpoint && token ? createClient(endpoint, token) : null;
export const localData = () => get<Vault>("local");
async function sync(uid: string, local: Vault) {
  if (!cloud) throw Error();
  for (let n = 0; n < 3; n++) {
    const { data, error } = await cloud
      .from("libraries")
      .select("content,revision")
      .eq("owner", uid)
      .maybeSingle();
    if (error) throw error;
    const combined = data ? merge(vault.parse(data.content), local) : local;
    const keys = sortedKeys(data?.content, combined);
    if (
      data &&
      JSON.stringify(data.content, keys) === JSON.stringify(combined, keys)
    )
      return combined;
    const res = await (
      data
        ? cloud
            .from("libraries")
            .update({ content: combined, revision: data.revision + 1 })
            .eq("owner", uid)
            .eq("revision", data.revision)
        : cloud.from("libraries").insert({ content: combined, owner: uid })
    ).select("revision");
    if (res.error && res.error.code !== "23505") throw res.error;
    if (res.data?.length) return combined;
  }
  throw Error();
}
function sortedKeys(...values: unknown[]) {
  const keys = new Set<string>();
  JSON.stringify(values, (k, v) => {
    keys.add(k);
    return v;
  });
  return [...keys].sort();
}
export function useLibrary() {
  const [account, setAccount] = useState<{ uid: string; email: string } | null>(
    cloud ? null : { uid: "local", email: "" },
  );
  const [recovery, setRecovery] = useState(false);
  const [status, setStatus] = useState("");
  const [loaded, setLoaded] = useState<{ uid: string; data: Vault } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const [online, setOnline] = useState(true);
  const uid = account?.uid;
  const owner = useRef<string>("");
  const current = useRef<Vault | null>(null);
  const persist = useRef<(v: Vault) => Promise<void>>(async () => {});
  useEffect(() => {
    const watch = () => setOnline(navigator.onLine);
    watch();
    window.addEventListener("online", watch);
    window.addEventListener("offline", watch);
    const auth = cloud?.auth.onAuthStateChange((event, session) => {
      setAccount({
        uid: session?.user.id || "local",
        email: session?.user.email || "",
      });
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => setStatus("Офлайн-режим недоступен"));
    return () => {
      auth?.data.subscription.unsubscribe();
      window.removeEventListener("online", watch);
      window.removeEventListener("offline", watch);
    };
  }, []);
  useEffect(() => {
    if (!uid) return;
    owner.current = uid;
    let stop = false,
      busy = false,
      dirty = false,
      timer: ReturnType<typeof setTimeout>,
      queue = Promise.resolve();
    const ch = new BroadcastChannel("vault-" + uid);
    const show = (v: Vault) => {
      if (!stop) {
        current.current = v;
        setLoaded({ uid, data: v });
      }
    };
    const journalPrefix = "pending:" + uid + ":";
    const store = (v: Vault, completed: IDBValidKey[] = []) => {
      queue = queue
        .then(async () => {
          let next = v;
          await update<Vault>(uid, (prev) => {
            next = prev ? merge(prev, v) : v;
            return next;
          });
          if (!stop) {
            show(merge(next, current.current || next));
            ch.postMessage(1);
          }
          if (completed.length) await delMany(completed);
        })
        .catch(() => {
          if (!stop)
            setStatus("Ошибка записи на устройство. Сделайте копию JSON.");
        });
      return queue;
    };
    const poll = async () => {
      if (stop || !current.current || uid === "local" || !navigator.onLine)
        return;
      if (busy) {
        dirty = true;
        return;
      }
      busy = true;
      try {
        const combined = await sync(uid, current.current);
        if (!stop) {
          if (JSON.stringify(combined) !== JSON.stringify(current.current))
            await store(combined);
          setStatus("Синхронизировано");
        }
      } catch {
        if (!stop) setStatus("Облако недоступно · данные на устройстве");
      } finally {
        busy = false;
        if (dirty && !stop) {
          dirty = false;
          void poll();
        }
      }
    };
    persist.current = async (v) => {
      if (stop) return;
      // Start a write-only transaction before reporting an optimistic change.
      // The subsequent read/merge/write can be interrupted by navigation.
      const ticket = journalPrefix + crypto.randomUUID();
      const pending = set(ticket, v).catch(() => undefined);
      current.current = v;
      await pending;
      if (!stop && current.current === v) show(v);
      await store(v, [ticket]);
      if (uid !== "local" && !stop) {
        setStatus("Ожидание синхронизации");
        clearTimeout(timer);
        timer = setTimeout(poll, 500);
      }
    };
    ch.onmessage = () =>
      get<Vault>(uid)
        .then((v) => {
          if (v) show(merge(v, current.current || v));
        })
        .catch(() => setStatus("Ошибка чтения библиотеки"));
    current.current = null;
    setStatus(uid === "local" ? "На этом устройстве" : "Синхронизация…");
    keys()
      .then(async (all) => {
        const tickets = all.filter(
          (k) => typeof k === "string" && k.startsWith(journalPrefix),
        );
        const [v, ...pending] = await getMany<Vault | undefined>([
          uid,
          ...tickets,
        ]);
        if (stop) return;
        let data = v
          ? vault.parse(v)
          : initial(uid === "local" && !pending.some(Boolean));
        for (const entry of pending)
          if (entry) data = merge(data, vault.parse(entry));
        show(data);
        if (!v || tickets.length) await store(data, tickets);
        void poll();
      })
      .catch(() => {
        if (!stop) setFailed(true);
      });
    const interval = setInterval(poll, 25000);
    window.addEventListener("online", poll);
    window.addEventListener("focus", poll);
    return () => {
      stop = true;
      owner.current = "";
      ch.close();
      clearInterval(interval);
      clearTimeout(timer);
      window.removeEventListener("online", poll);
      window.removeEventListener("focus", poll);
    };
  }, [uid]);
  const save = useCallback(
    (fn: (v: Vault) => Vault) => {
      if (!current.current || !uid || owner.current !== uid)
        return Promise.resolve();
      return persist.current(fn(current.current));
    },
    [uid],
  );
  return {
    data: loaded?.uid === uid ? loaded?.data : undefined,
    save,
    account,
    recovery,
    setRecovery,
    status: online ? status : "Офлайн · на устройстве",
    failed,
  };
}
export type Library = ReturnType<typeof useLibrary>;
