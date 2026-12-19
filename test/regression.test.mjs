import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ReaderService } from "../lib/reader-core.mjs";
import { apply } from "../index.js";

for (const key of Object.keys(process.env)) if (key.startsWith("READER_")) delete process.env[key];

async function temp(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "comment-regression-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function chapter(n, content = "合成正文" + n) {
  return { bookId: "b", chapterId: "c" + n, sequenceNumber: n, title: "章" + n, content };
}

function port(fn) {
  return {
    id: "sim", model: "sim",
    async generate(request) {
      const comment = await fn(request.messages[0].content);
      return {
        model: "sim", usage: { inputTokens: 120, outputTokens: 60, source: "provider" },
        text: comment === false ? "{}" : JSON.stringify({
          stars: 4, chapterComment: comment, status: "follow", segments: [], memory: { characters: [] },
        }),
      };
    },
  };
}

async function setup(t, options = {}) {
  const root = await temp(t);
  const s = await new ReaderService(root, options).init();
  const r = await s.createReaderFromTemplate("binge");
  await s.importBook({ bookId: "b", title: "书" });
  for (const n of [1, 2]) await s.importChapter(chapter(n));
  const review = (n, fn = () => "OK", requestId, readerId = r.id) =>
    s.reviewChapter({ readerId, bookId: "b", chapterId: "c" + n, requestId, port: port(fn) });
  return { s, r, review, root };
}

test("模拟重评只发送有效前文，旧评留作历史且退出当前比较", async (t) => {
  const { s, r, review } = await setup(t);
  await review(1, () => "OLD_ONE");
  await review(2, () => "FUTURE_TWO");
  await s.importChapter(chapter(1, "新稿"));
  const after = await s.getReviewMemory(r.id, "b");
  assert.equal(after.validThrough, 0);
  assert.deepEqual(after.entries, []);
  assert.equal((await s.getReadingMemory(r.id, "b")).readThrough, 0);
  assert.equal((await s.listRatings()).length, 2);
  assert.equal((await s.compareChapter({ bookId: "b", chapterId: "c2", revision: 1 })).rows.length, 0);
  await review(1, (system) => {
    assert.doesNotMatch(system, /OLD_ONE|FUTURE_TWO/);
    return "NEW_ONE";
  });
  await review(2, (system) => {
    assert.match(system, /NEW_ONE/);
    assert.doesNotMatch(system, /OLD_ONE|FUTURE_TWO/);
    return "NEW_TWO";
  });
  assert.equal((await s.currentRatings()).length, 2);
  await s.importChapter(chapter(2, "改第二章"));
  assert.deepEqual((await s.currentRatings()).map(x => x.chapterComment), ["NEW_ONE"]);
  assert.deepEqual((await s.getReviewMemory(r.id, "b")).entries.map(x => x.chapterNumber), [1]);
});

test("模拟未改稿回头评首章在模型调用前拒绝", async (t) => {
  const { s, r, review } = await setup(t);
  await review(1);
  await review(2);
  let calls = 0;
  await assert.rejects(review(1, () => { calls++; return "重复"; }), /只能评第 3 章/);
  assert.equal(calls, 0);
  assert.equal((await s.getReviewMemory(r.id, "b")).validThrough, 2);
});

test("模拟模型返回前改稿，旧评不提交，已调用的用量仍计入", async (t) => {
  const { s, r, review } = await setup(t);
  await assert.rejects(review(1, async () => {
    await s.importChapter(chapter(1, "替换稿"));
    return "STALE";
  }), /已变化/);
  assert.equal(await s.getReviewMemory(r.id, "b"), null);
  assert.equal((await s.listRatings()).length, 0);
  await assert.rejects(review(2), /不能直接评审/);
  assert.equal((await s.quota()).global.tokens, 180);
  assert.equal((await s.quota()).global.chapters, 0);
});

test("前文改稿再重评，进度相同也拒绝旧代次的评审", async (t) => {
  const { s, review } = await setup(t);
  await review(1);
  await assert.rejects(review(2, async () => {
    await s.importChapter(chapter(1, "新前文"));
    await review(1);
    return "OLD";
  }), /已变化/);
  assert.equal((await s.currentRatings()).length, 1);
});

test("模拟第二章原请求回放，跨读者、操作、章节和版本复用 ID 均拒绝", async (t) => {
  const { s, r, review } = await setup(t);
  const other = await s.createReaderFromTemplate("plot");
  let calls = 0;
  const fn = () => { calls++; return "A"; };
  await review(1, fn, "one");
  const two = await review(2, fn, "two");
  assert.equal((await review(2, fn, "two")).rating.id, two.rating.id);
  await assert.rejects(review(1, fn, "one", other.id), /requestId/);
  await assert.rejects(review(2, fn, "one"), /requestId/);
  await assert.rejects(s.readChapter({ readerId: r.id, bookId: "b", chapterId: "c1", requestId: "one" }), /requestId/);
  await s.importChapter(chapter(1, "改稿"));
  await assert.rejects(review(1, fn, "one"), /requestId/);
  assert.equal(calls, 2);
});

test("同工作区跨实例并发同 ID 只调用一次模型", async (t) => {
  const { s, r, root } = await setup(t);
  const other = await new ReaderService(root).init();
  let calls = 0;
  const input = { readerId: r.id, bookId: "b", chapterId: "c1", requestId: "same",
    port: port(async () => { calls++; await new Promise(resolve => setTimeout(resolve, 80)); return "OK"; }) };
  const [a, b] = await Promise.all([s.reviewChapter(input), other.reviewChapter(input)]);
  assert.equal(calls, 1);
  assert.equal(a.rating.id, b.rating.id);
  assert.equal((await s.quota()).global.tokens, 180);
});

test("模拟修复重试、失败用量逐次计入，回放不重复扣费", async (t) => {
  const { s, review } = await setup(t);
  let calls = 0;
  const fn = () => ++calls === 2 ? "成功" : false;
  const first = await review(1, fn, "repair");
  assert.equal(first.repaired, true);
  assert.equal(first.rating.usage.inputTokens, 240);
  assert.equal(first.usage.global.tokens, 360);
  assert.equal((await review(1, fn, "repair")).repaired, true);
  await assert.rejects(review(2, fn), /两次都不合规/);
  assert.equal(calls, 4);
  const quota = await s.quota();
  assert.equal(quota.global.tokens, 720);
  assert.equal(quota.global.chapters, 1);
});

test("首次模型返回耗尽配额，修复调用前检查剩余用量", async (t) => {
  const { s, review } = await setup(t, { readerQuota: { tokens: 180 } });
  let calls = 0;
  await assert.rejects(review(1, () => { calls++; return false; }), /上限/);
  assert.equal(calls, 1);
  assert.equal((await s.quota()).global.tokens, 180);
});

test("模拟公开页不能接管作者稿，保留原书名、正文、评审进度", async (t) => {
  const { s, review, r } = await setup(t, { allowedPageHosts: ["example.test"], allowPrivateHosts: true });
  await review(1);
  const page = { url: "https://example.test/1", bookId: "b", chapterId: "c1", sequenceNumber: 1,
    fetchImpl: async () => new Response("<title>另一部作品</title><p>模拟网页</p>", { headers: { "content-type": "text/html" } }) };
  await assert.rejects(s.importFromUrl(page), /冲突/);
  assert.equal((await s.getBook("b")).title, "书");
  assert.equal(await s.getChapterContent("b", "c1", 1), "合成正文1");
  assert.equal((await s.getReviewMemory(r.id, "b")).validThrough, 1);
  await s.importFromUrl({ ...page, bookId: "web" });
  await assert.rejects(s.importChapter({ ...chapter(1), bookId: "web" }, "书"), /公开/);
});

test("章节序号唯一，静默移动和重复插入被拒绝", async (t) => {
  const { s } = await setup(t);
  await assert.rejects(s.importChapter({ ...chapter(1), sequenceNumber: 3 }), /序号/);
  await assert.rejects(s.importChapter({ ...chapter(1), chapterId: "dup" }), /已被/);
  assert.deepEqual((await s.listChapters("b")).map(c => c.sequenceNumber), [1, 2]);
});

for (const shared of [false, true]) test("并发创建同名读者保留两人档案 " + (shared ? "跨工作区" : "同工作区"), async (t) => {
  const root = await temp(t);
  const options = { globalRoot: path.join(root, "shared") };
  const a = await new ReaderService(path.join(root, "a"), options).init();
  const b = shared ? await new ReaderService(path.join(root, "b"), options).init() : a;
  const results = await Promise.all([a, b].map((s, i) => s.createReader({ name: "Alex", persona: "person" + i })));
  assert.notEqual(results[0].id, results[1].id);
  assert.deepEqual((await a.listReaders()).map(r => r.persona).sort(), ["person0", "person1"]);
});

async function tools(t) {
  const dir = await temp(t);
  process.env.DSH_HOME = path.join(dir, "home");
  const host = {};
  apply({ effect: fn => fn(), tools: { register: tool => {
    host[tool.name] = args => tool.execute({ dir, ...args }, undefined, { cwd: dir });
  } } });
  return { dir, ...host };
}

test("工具导入失败不改写书名、不创建空书", async (t) => {
  const { reader_books } = await tools(t);
  const input = { action: "import", ...chapter(1), title: "原书名", chapterTitle: "第一章" };
  assert.ok((await reader_books(input)).revision);
  for (const bookId of ["b", "other"]) {
    const failed = await reader_books({ ...input, bookId, chapterId: "bad id", title: "别名" });
    assert.ok(failed.error);
  }
  assert.deepEqual((await reader_books({ action: "list" })).books.map(b => b.title), ["原书名"]);
});

test("手评可连续两章，无 AI 进度，虚构引用或段落号不匹配拒绝", async (t) => {
  const { dir, reader_books, reader_rate } = await tools(t);
  const { reader } = await reader_books({ action: "create", templateId: "binge" });
  const args = { readerId: reader.id, bookId: "b", stars: 4, status: "follow", chapterComment: "章评" };
  for (const n of [1, 2]) {
    await reader_books({ action: "import", ...chapter(n), chapterTitle: "章节" });
    assert.ok((await reader_rate({ ...args, chapterId: "c" + n })).ratingId);
  }
  for (const [quote, paragraphIndex] of [["虚构", 0], ["合成正文1", 999]]) {
    assert.ok((await reader_rate({ ...args, chapterId: "c1", segments: [{ quote, paragraphIndex, comment: "段评" }] })).error);
  }
  const s = new ReaderService(dir, { globalRoot: path.join(process.env.DSH_HOME, "dsh-novel-comment") });
  assert.equal((await s.listRatings()).length, 2);
  assert.equal(await s.getReviewMemory(reader.id, "b"), null);
});

test("模拟中断后重放导入日志，重启不重复换代", async (t) => {
  const { root, s, r, review } = await setup(t);
  await review(1);
  const book = await s.getBook("b");
  const chapter = await s.getChapter("b", "c1");
  const file = path.join(s.dataRoot, "journal", "import.json");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ book, chapter, invalidate: true }));
  const next = await new ReaderService(root).init();
  assert.equal((await next.getReviewMemory(r.id, "b")).validThrough, 0);
  await assert.rejects(readFile(file), { code: "ENOENT" });
  await next.init();
  assert.equal((await next.getReviewMemory(r.id, "b")).generation, 2);
});

test("旧版已混入重复章节的评审链从首章重新建立，不携带后文", async (t) => {
  const { s, r, review } = await setup(t);
  await review(1, () => "OLD_ONE");
  await review(2, () => "OLD_TWO");
  const prior = await s.getReviewMemory(r.id, "b");
  prior.entries.push({ chapterNumber: 1, memory: "BAD_REDO" });
  prior.validThrough = 1;
  await s.saveReviewMemory(prior);
  const next = await review(1, text => {
    assert.doesNotMatch(text, /OLD_ONE|OLD_TWO|BAD_REDO/);
    return "CLEAN";
  });
  assert.equal(next.reviewMemory.validThrough, 1);
  assert.equal(next.reviewMemory.generation, 2);
  assert.equal((await s.getReadingMemory(r.id, "b")).readThrough, 1);
  assert.equal((await s.getReviewMemory(r.id, "b")).entries.length, 1);
});

test("多工作区共享档案的读者上限不可并发突破", async (t) => {
  const root = await temp(t);
  const options = { globalRoot: path.join(root, "shared"), limits: { maxReaders: 1 } };
  const services = await Promise.all(["a", "b"].map(dir => new ReaderService(path.join(root, dir), options).init()));
  const results = await Promise.allSettled(services.map((s, i) => s.createReader({ name: "person" + i, persona: "p" })));
  assert.equal(results.filter(x => x.status === "fulfilled").length, 1);
  assert.equal((await services[0].listReaders()).length, 1);
});

test("模型未给用量，修复两次均记估算与未知次数", async (t) => {
  const { s, r } = await setup(t);
  let attempts = 0;
  const sim = port(() => ++attempts === 1 ? false : "修复成功");
  const provider = { ...sim, generate: async req => ({
    ...await sim.generate(req), usage: { inputTokens: null, outputTokens: null, source: "unknown" },
  }) };
  const next = await s.reviewChapter({ readerId: r.id, bookId: "b", chapterId: "c1", port: provider });
  assert.equal(next.usage.global.unknownTokens, 2);
  assert.ok(next.usage.global.tokens > 0);
  assert.equal(next.usage.global.chapters, 1);
});

test("书单可无损往返 JSON，包含默认动作与显式 list", async (t) => {
  const { reader_books } = await tools(t);
  await reader_books({ action: "create", templateId: "plot" });
  await reader_books({ action: "import", ...chapter(1), title: "书", chapterTitle: "章" });
  for (const args of [{}, { action: "list" }]) {
    const value = await reader_books(args);
    assert.deepEqual(value.books, [{ bookId: "b", title: "书" }]);
    assert.deepEqual(JSON.parse(JSON.stringify(value)), value);
  }
});

test("日报区分去重章数、最远章和最新评分，改稿后排除失效评分", async (t) => {
  let now = Date.parse("2026-12-20T01:00:00Z");
  const { s, r, review } = await setup(t, { clock: () => new Date(now++) });
  await review(1);
  await review(2);
  const other = await s.createReaderFromTemplate("plot");
  await review(1, () => "后来者", "other", other.id);
  const daily = await s.buildDailyReport();
  assert.match(daily, /1 本、共 2 章/);
  assert.match(daily, /最远评到第 2 章/);
  assert.match(daily, /最新评分来自第 1 章/);
  assert.match(daily, /后来者/);
  await s.importChapter(chapter(1, "新稿"));
  assert.match(await s.buildDailyReport(), /0 本、共 0 章/);
  assert.equal((await s.listRatings({ readerId: r.id })).length, 2);
});

test("手评跳章和重复评分只计一章，同名章节跨书分计，按本地日期统计", async t => {
  const { reader_books, reader_rate, reader_report } = await tools(t);
  const { reader } = await reader_books({ action: "create", templateId: "plot" });
  for (const bookId of ["a", "b"]) {
    await reader_books({ action: "import", ...chapter(9), bookId, title: bookId, chapterTitle: "九" });
    for (const stars of [3, 5]) {
      const rating = await reader_rate({ readerId: reader.id, bookId, chapterId: "c9", stars, status: "watch", chapterComment: "评价" });
      assert.ok(rating.ratingId);
    }
  }
  assert.match((await reader_report({write: false})).markdown, /2 本、共 2 章/);
  assert.match((await reader_report({date: "2000-01-01", write: false})).markdown, /0 本、共 0 章/);
});
