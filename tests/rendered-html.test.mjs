import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);
const previewRoot = new URL("../app/_sites-preview/", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Korean lesson-lens shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ko">/i);
  assert.match(html, /<title>수업 렌즈 — 교육과정 형식 변환기<\/title>/i);
  assert.match(html, /저장된 수업을 불러오고 있어요/);
  assert.match(html, /aria-busy="true"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("replaces the disposable starter with the curriculum converter", async () => {
  const [app, copy, convert, page, layout, packageJson] = await Promise.all([
    readFile(
      new URL("../app/_components/LessonConverterApp.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/_components/copy.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/_components/convert.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(app, /예시 불러오기/);
  assert.match(app, /비교 보기/);
  assert.match(app, /window\.print\(\)/);
  assert.match(app, /storeInput\(lesson\)/);
  assert.match(copy, /공식 문서·인증·승인이 아니며/);
  assert.match(convert, /code:\s*null/);
  assert.doesNotMatch(convert, /CCSS\.ELA-LITERACY|NGSS\.[A-Z0-9]/);
  assert.match(page, /<LessonConverterApp \/>/);
  assert.match(layout, /title:\s*"수업 렌즈 — 교육과정 형식 변환기"/);
  assert.match(layout, /<html lang="ko">/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.doesNotMatch(page, /codex-preview|_sites-preview/);

  await assert.rejects(access(previewRoot));
  await assert.rejects(access(new URL("public/_sites-preview", templateRoot)));
});
