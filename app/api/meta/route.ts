import { extract, limit, retrieve, webURL } from "../../../lib/server";
const cache = new Map<
  string,
  { value: ReturnType<typeof extract>; until: number }
>();
export async function POST(req: Request) {
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length") || 99999) > 8192
  )
    return new Response(null, { status: 400 });
  return limit("meta", async () => {
    const body = await req.json();
    const href = webURL(body.url).href;
    const hit = cache.get(href);
    if (!body.refresh && hit && hit.until > Date.now())
      return Response.json(hit.value);
    const { data, url, type } = await retrieve(href);
    const value = extract(data, url, type);
    if (cache.size >= 400) cache.delete(cache.keys().next().value!);
    cache.set(href, { value, until: Date.now() + 3600000 });
    return Response.json(value);
  });
}
