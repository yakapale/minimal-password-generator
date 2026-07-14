import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    {},
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the multilingual privacy policy", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="en">/i);
  assert.match(html, /<title>Minimal Password Generator — Privacy Policy<\/title>/i);
  assert.match(html, /Temporary History is off by default/i);
  assert.match(html, /value="zh-CN"/);
  assert.match(html, /value="zh-TW"/);
  assert.match(html, /value="pt-BR"/);
  assert.match(html, /href="mailto:support@newcoo\.org"/);
  assert.match(html, />support@newcoo\.org<\/a>/);
  assert.doesNotMatch(html, /codex-preview|loading skeleton|Draft|草案/i);
});

test("keeps the finished site free of starter-only features", async () => {
  const [page, packageJson, worker] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../worker/index.ts", import.meta.url), "utf8"),
  ]);

  assert.match(page, /zh-\(tw\|hk\|mo\|hant\)/);
  assert.match(page, /document\.documentElement\.lang = locale/);
  assert.doesNotMatch(packageJson, /site-creator|react-loading-skeleton|drizzle|tailwindcss/);
  assert.doesNotMatch(worker, /image-optimization|D1Database|IMAGES/);
});
