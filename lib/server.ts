import http from "node:http";
import https from "node:https";
import { lookup } from "node:dns/promises";
import ip from "ipaddr.js";
import { Parser } from "htmlparser2";

export function allowed(address: string) {
  if (!ip.IPv4.isValid(address)) return false;
  const a = ip.IPv4.parse(address);
  return (
    a.range() === "unicast" &&
    address !== "168.63.129.16" &&
    !a.match(ip.IPv4.parse("192.0.0.0"), 24)
  );
}
export function webURL(raw: string, base?: URL) {
  const u = new URL(raw, base);
  if (
    !/^https?:$/.test(u.protocol) ||
    u.username ||
    u.password ||
    u.port ||
    !u.hostname.includes(".") ||
    u.href.length > 4096 ||
    /(^|\.)(localhost|local|internal|home|lan|arpa)\.?$/i.test(u.hostname) ||
    (ip.isValid(u.hostname) && !allowed(u.hostname))
  )
    throw Error("URL");
  return u;
}
export async function retrieve(raw: string, media = false) {
  const signal = AbortSignal.timeout(6500);
  let url = webURL(raw);
  for (let hop = 0; hop <= 3; hop++) {
    const addresses = await Promise.race([
      lookup(url.hostname, { all: true, family: 4 }),
      new Promise<never>((_, reject) =>
        signal.addEventListener("abort", () => reject(Error("timeout")), {
          once: true,
        }),
      ),
    ]);
    if (!addresses.length || addresses.some((a) => !allowed(a.address)))
      throw Error("address");
    const address = addresses[0].address;
    const res = await new Promise<http.IncomingMessage>((resolve, reject) => {
      const transport = url.protocol === "https:" ? https : http;
      transport
        .get(
          url,
          {
            agent: false,
            signal,
            family: 4,
            lookup: (_h, _o, cb) => cb(null, address, 4),
            maxHeaderSize: 32768,
            headers: {
              "User-Agent":
                "Mozilla/5.0 (compatible; LinkVault/1.0; +Bookmark preview)",
              Accept: media ? "image/*" : "text/html,application/xhtml+xml",
              "Accept-Encoding": "identity",
            },
          },
          resolve,
        )
        .on("error", reject);
    });
    const status = res.statusCode || 0,
      type = res.headers["content-type"] || "";
    if (status >= 300 && status < 400 && res.headers.location) {
      res.destroy();
      url = webURL(res.headers.location, url);
      continue;
    }
    if (
      status !== 200 ||
      !(
        media
          ? /^image\/(png|avif|gif|webp|jpeg|x-icon|vnd.microsoft.icon|svg\+xml)\b/i
          : /^(text\/html|application\/xhtml\+xml)\b/i
      ).test(type)
    ) {
      res.destroy();
      throw Error("type");
    }
    let size = 0;
    const chunks: Buffer[] = [];
    const max = media ? 4 * 1024 * 1024 : 768 * 1024;
    for await (const part of res) {
      size += part.length;
      if (size > max) {
        if (media) throw Error("size");
        break;
      }
      chunks.push(part);
    }
    return { url, data: Buffer.concat(chunks), type };
  }
  throw Error("redirect");
}
export function extract(data: Buffer, url: URL, type = "") {
  const charset = /charset\s*=\s*["']?([\w-]+)/i.exec(
    type + " " + data.subarray(0, 2048).toString("ascii"),
  )?.[1];
  let html: string;
  try {
    html = new TextDecoder(charset || "utf-8").decode(data);
  } catch {
    html = data.toString("utf8");
  }
  const fields = new Map<string, string>();
  const links: string[] = [];
  let title = "",
    readingTitle = false,
    inBody = false;
  const parser = new Parser({
    onopentag(name, attr) {
      if (name === "body") inBody = true;
      if (inBody) return;
      if (name === "title" && !title) readingTitle = true;
      const property = (attr.property || attr.name || "").toLowerCase();
      if (name === "meta" && attr.content && property && !fields.has(property))
        fields.set(property, attr.content.trim());
      if (name === "link" && attr.href && /\bicon\b/i.test(attr.rel || "")) {
        if (attr.rel === "apple-touch-icon") links.unshift(attr.href);
        else links.push(attr.href);
      }
    },
    ontext(text) {
      if (readingTitle && title.length < 1000) title += text;
    },
    onclosetag(name) {
      if (name === "title") readingTitle = false;
    },
  });
  parser.end(html);
  const meta = (k: string) => fields.get(k) || "";
  const compact = (s: string) => s.replace(/\s+/g, " ").trim();
  const safe = (s?: string) => {
    try {
      return s ? webURL(s, url).href : "";
    } catch {
      return "";
    }
  };
  return {
    title: compact(
      meta("og:title") ||
        meta("twitter:title") ||
        title ||
        meta("og:site_name"),
    ).slice(0, 240),
    desc: compact(
      meta("og:description") ||
        meta("description") ||
        meta("twitter:description"),
    ).slice(0, 1000),
    icon: links.map(safe).find(Boolean) || safe("/favicon.ico"),
    cover: safe(
      meta("og:image:secure_url") ||
        meta("og:image") ||
        meta("twitter:image") ||
        meta("twitter:image:src"),
    ),
  };
}
// Shared process ceiling also bounds damage when a proxy supplies no trustworthy client IP.
const budgets = new Map<string, { start: number; n: number; active: number }>();
export async function limit(kind: string, fn: () => Promise<Response>) {
  let b = budgets.get(kind);
  if (!b) {
    b = { start: Date.now(), n: 0, active: 0 };
    budgets.set(kind, b);
  }
  if (Date.now() - b.start > 60000) {
    b.n = 0;
    b.start = Date.now();
  }
  if (
    ++b.n > (kind === "meta" ? 90 : 320) ||
    b.active >= (kind === "meta" ? 10 : 32)
  )
    return new Response(null, { status: 429 });
  b.active++;
  try {
    return await fn();
  } catch {
    return new Response(null, { status: 422 });
  } finally {
    b.active--;
  }
}
