import { limit, retrieve } from "../../../lib/server";
import sharp from "sharp";
export async function GET(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403 });
  return limit("image", async () => {
    const params = new URL(req.url).searchParams;
    const { data, type } = await retrieve(params.get("url") || "", true);
    const headers = {
      "Cache-Control": "private, max-age=86400",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    };
    if (type.includes("icon") && data.readUInt32LE(0) === 65536)
      return new Response(new Uint8Array(data), {
        headers: { ...headers, "Content-Type": "image/x-icon" },
      });
    const size = params.has("icon") ? 112 : 1024;
    const out = await sharp(data, { limitInputPixels: 16000000 })
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .timeout({ seconds: 3 })
      .webp()
      .toBuffer();
    return new Response(new Uint8Array(out), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  });
}
