import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, webURL, extract } from "../lib/server";
import {
  initial,
  clean,
  key,
  merge,
  indexOfSites,
  vault,
  suggest,
} from "../lib/model";
test("Нормализация адресов и дубликатов", () => {
  assert.equal(
    key(clean("EXAMPLE.com/page/?utm_source=abc&b=2&a=1#h")),
    key(clean("http://www.example.com/page?a=1&b=2")),
  );
  for (const s of [
    "javascript:alert(1)",
    "file:///test",
    "http://name:secret@example.com",
    "data:text/html,test",
    "test",
    "https://foo.org:33",
  ])
    assert.equal(clean(s), "");
});
test("Ограничения исходящих запросов", () => {
  for (const a of [
    "127.0.0.1",
    "10.1.2.3",
    "172.31.0.4",
    "192.168.10.1",
    "0.0.0.0",
    "169.254.169.254",
    "100.64.1.2",
    "224.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
    "168.63.129.16",
  ])
    assert.equal(allowed(a), false, a);
  for (const s of [
    "http://127.1",
    "http://0x7f000001",
    "http://localhost",
    "https://[::1]",
    "//192.168.1.1",
    "file:///x",
    "https://example.org:8443",
  ])
    assert.throws(() => webURL(s, new URL("https://example.com")));
  assert.equal(allowed("1.1.1.1"), true);
});
test("Open Graph и относительная иконка", () => {
  assert.deepEqual(
    extract(
      Buffer.from(
        '<title>X</title><link rel="icon" href="/a.png"><meta property="og:title" content="Y &amp; Z"><meta name="description" content="Test"><meta property="og:image" content="javascript:bad">',
      ),
      new URL("https://example.org"),
    ),
    {
      title: "Y & Z",
      desc: "Test",
      icon: "https://example.org/a.png",
      cover: "",
    },
  );
});
test("Слияние независимых правок и удалений", () => {
  const a = initial(),
    b = structuredClone(a);
  a.sites[0].note = "x";
  a.sites[0].ts += 100;
  b.sites[1].fav = false;
  b.sites[1].ts += 200;
  b.deleted[b.sites[2].id] = Date.now() + 1000;
  const c = vault.parse(merge(a, b));
  assert.equal(c.sites.length, 17);
  assert.equal(c.sites[0].note, "x");
  assert.equal(c.sites[1].fav, false);
});
test("Опечатка, заметка и предложение категории", () => {
  const v = initial();
  v.sites[0].note = "фиолетовый";
  const f = indexOfSites(v.sites, v.cats);
  assert.equal(f.search("фИоЛеТоВыЙ")[0].item.title, "Notion");
  assert.equal(f.search("Perplxity")[0].item.title, "Perplexity");
  assert.equal(suggest("github.com").cat, "cat1");
});
