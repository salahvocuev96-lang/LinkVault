import { useEffect } from "react";
import { get } from "idb-keyval";
import {
  blank,
  clean,
  key,
  lookup,
  suggest,
  site,
  type Vault,
} from "../lib/model";
import type { Library } from "../lib/store";
export function useExtension(v: Vault, save: Library["save"], uid: string) {
  useEffect(() => {
    async function handle(event: MessageEvent) {
      if (
        event.source !== window ||
        event.origin !== location.origin ||
        event.data?.type !== "linkvault:add"
      )
        return;
      const { id, url: raw, title, icon, change, cat, note, fav } = event.data;
      const reply = (payload: object) =>
        window.postMessage(
          { type: "linkvault:result", id, ...payload },
          location.origin,
        );
      try {
        const url = clean(raw);
        if (!url) throw Error();
        const existing = v.sites.find((s) => key(s.url) === key(url));
        if (existing && !change) {
          reply({ duplicate: true });
          return;
        }
        if (change && (!existing || change !== existing.id)) throw Error();
        const s = site.parse(
          existing
            ? { ...existing, cat, note, fav, ts: Date.now() }
            : {
                ...blank(url),
                ...suggest(url + " " + title),
                title: title || new URL(url).hostname,
                icon:
                  (/^https?:\/\//.test(icon || "") && clean(icon)) ||
                  new URL(url).origin + "/favicon.ico",
              },
        );
        if (!v.cats.some((c) => c.id === s.cat)) s.cat = "";
        await save((d) => ({
          ...d,
          sites: existing
            ? d.sites.map((x) => (x.id === s.id ? s : x))
            : [s, ...d.sites],
        }));
        const saved = await get<Vault>(uid);
        if (
          !saved?.sites.some(
            (x) =>
              x.id === s.id &&
              x.note === s.note &&
              x.fav === s.fav &&
              x.cat === s.cat,
          )
        )
          throw Error();
        reply({
          success: true,
          siteId: s.id,
          cat: s.cat,
          cats: v.cats.map(({ id, name }) => ({ id, name })),
        });
        if (!existing) {
          const meta = await lookup(url);
          if (meta.cover || meta.desc)
            await save((d) => ({
              ...d,
              sites: d.sites.map((x) =>
                x.id === s.id && !x.desc
                  ? {
                      ...x,
                      cover: meta.cover || "",
                      icon: meta.icon || x.icon,
                      desc: meta.desc || "",
                      ts: Date.now(),
                    }
                  : x,
              ),
            }));
        }
      } catch {
        reply({ error: true });
      }
    }
    window.addEventListener("message", handle);
    document.documentElement.dataset.linkvault = "ready";
    return () => {
      window.removeEventListener("message", handle);
      delete document.documentElement.dataset.linkvault;
    };
  }, [save, v, uid]);
}
