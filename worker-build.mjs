import fs from "node:fs";
const assets = [
  "/",
  "/wave.svg",
  "/mark.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/apple.png",
  "/manifest.webmanifest",
  ...fs.readdirSync("public/brands").map((f) => "/brands/" + f),
  ...fs
    .readdirSync(".next/static", { recursive: true })
    .filter((f) => /\.(css|js|woff2)$/.test(f))
    .map((f) => "/_next/static/" + f.replaceAll("\\", "/")),
];
fs.writeFileSync(
  "public/sw.js",
  fs
    .readFileSync("service-worker.js", "utf8")
    .replace("BUILD", fs.readFileSync(".next/BUILD_ID", "utf8").trim())
    .replace("ASSETS", JSON.stringify(assets)),
);
