import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ReaderService, contextId } from "../../src/adapter/service.ts";
import { quoteRange, type DecisionInput } from "../../src/adapter/insights.ts";
import type { RatingStatus } from "../../src/core/index.ts";

async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(tmpdir(), "insight-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const open = () => new ReaderService(root).init();
  const app = await open();
  const a = (await app.createReaderFromTemplate("binge")).id;
  const b = (await app.createReaderFromTemplate("plot")).id;
  const bookId = "port";
  const put = (n: number, content = "汽笛。\r\n\r\n海风里  出现了暗门。\r\n\r\n汽笛。", book = bookId) =>
    app.importChapter({ bookId: book, chapterId: "c" + n, sequenceNumber: n, title: "港口" + n, content }, "灯塔");
  for (let n = 1; n <= 4; n++) await put(n);
  const target = async (n: number) => ({ bookId, chapterId: "c" + n, revision: (await app.getChapter(bookId, "c" + n))!.revision,
    contextId: contextId(await app.getBook(bookId), n) ?? null });
  const view = async (n = 1) => app.insightView(await target(n));
  let seq = 0;
  const rate = async (readerId: string, n: number, status: RatingStatus, quotes: [number, string][] = [],
    stars = 3, model = "manual") => {
    const { chapterId, revision } = await target(n);
    const chapter = (await app.getChapter(bookId, chapterId))!;
    return app.saveRating({ readerId, model, promptVersion: model, tasteVersion: (await app.getTaste(readerId))!.version,
      target: { kind: "manuscript", bookId, chapterId, chapterNumber: n, revision, contentHash: chapter.contentHash },
      status, stars, chapterComment: "本章意见" + ++seq, dropReasonCode: status === "drop" ? "logic_error" : undefined,
      now: new Date(1700000000000 + seq).toISOString(),
      segmentComments: quotes.map(([paragraphIndex, quote]) => ({ locator: { paragraphIndex, quote, prefix: "", suffix: "" },
        excerpt: quote, comment: "段评" + seq })) });
  };
  const item = (id: string): DecisionInput => ({ bookId, id, version: 0, stale: "", note: "留条线索", state: "todo" });
  const file = path.join(app.dataRoot, "books", bookId, "decisions.json");
  return { app, open, a, b, bookId, put, rate, target, view, item, file };
}

test("争议段落按段号聚合，同人多条只计一次，重复原句使用各自的段落", async t => {
  const { app, a, b, bookId, view, rate } = await fixture(t);
  await rate(a, 1, "watch", [[0,"汽笛"],[1,"出现"],[1,"暗门"]], 4);
  await rate(b, 1, "drop", [[1,"海风里 出现"],[2,"汽笛"]], 3);
  const { groups } = await view();
  assert.deepEqual(groups.map(g => [g.paragraph, g.count, g.voices.length, g.split]), [
    [1,2,3,true], [0,1,1,false], [2,1,1,false],
  ]);
  const index = groups[0]!.voices.findIndex(v => v.readerId === b);
  const original = await app.decisionSource({ bookId, id: groups[0]!.id, index });
  assert.equal(original.content.slice(...original.range!), "海风里  出现");
  const last = await app.decisionSource({ bookId, id: groups[2]!.id, index: 0 });
  assert.equal(last.range![0], last.content.lastIndexOf("汽笛"));
  assert.equal(quoteRange("门和门", {paragraphIndex:0, quote:"门", prefix:"", suffix:""}), null);
  assert.equal((await app.quota()).global.chapters, 0);
});

test("同章多人共同关注和明显星差分开，手评覆盖同人早先模型反馈", async t => {
  const {a,b,rate,view} = await fixture(t);
  await rate(a,1,"drop",[[1,"暗门"]],1,"test-model");
  await rate(b,1,"follow",[[1,"出现"]],3);
  await rate(a,1,"follow",[[1,"暗门"]],4);
  const data = await view();
  assert.equal(data.firstDrops,0);
  assert.equal(data.groups[0]!.split,false);
  assert.deepEqual(data.groups[0]!.voices.map(v=>v.source),["手评","手评"]);
  await rate(a,1,"follow",[[1,"暗门"]],5);
  assert.equal((await view()).groups[0]!.split,true);
});

test("全书首弃按章序去重，未评不算弃书，状态变化只算相邻两章", async t => {
  const {a,b,rate,view} = await fixture(t);
  await rate(a,3,"drop"); await rate(a,1,"follow"); await rate(a,2,"drop"); await rate(a,4,"follow");
  await rate(b,1,"follow"); await rate(b,2,"watch"); await rate(b,4,"drop");
  const data = await view();
  assert.equal(data.people,2);assert.equal(data.firstDrops,2);
  assert.deepEqual(data.reasons,[["logic_error",2]]);
  assert.deepEqual(data.rows.map(c => [c.counts.first, c.counts.cooling, c.counts.recovered, c.missing]),
    [[0,0,0,0],[1,1,0,0],[0,0,0,1],[1,0,1,0]]);
  assert.equal(data.rows[3]!.responses.find(r=>r.readerId===b)!.from, null);
  assert.equal(data.rows[2]!.responses[0]!.first,false);
});

test("清单跨章重开，整章条目不伪造原句，支持保留、已处理和重开", async t => {
  const {app,open,a,b,bookId,item,rate,view,target} = await fixture(t);
  await rate(a,1,"follow",[[1,"暗门"]]);await rate(b,2,"drop");
  const data=await view();
  const initial=await app.saveDecision(item(data.groups[0]!.id));
  const other=await app.saveDecision({...item(data.rows[1]!.id!),state:"keep"});
  const second=await open();
  const next=await second.insightView(await target(2));
  assert.deepEqual(next.decisions.map(d => [d.number,d.state,d.stale]),[[2,"keep",""],[1,"todo",""]]);
  assert.equal((await second.decisionSource({bookId,id:other.id,index:0})).range,null);
  const done=await second.saveDecision({...initial,bookId,state:"done",note:"已埋伏笔"});
  const reopened=await app.saveDecision({...done,bookId,state:"todo"});
  assert.equal(reopened.version,3);assert.equal(reopened.note,"已埋伏笔");
  assert.equal((await view()).decisions.length,2);
});

test("前文或本章改动均使决定归入历史，回看对应版本而非新稿", async t => {
  const {app,a,put,rate,view,bookId,target,item} = await fixture(t);
  await rate(a,1,"follow",[[1,"暗门"]]);await rate(a,2,"watch",[[1,"出现"]]);
  const before=await target(2);
  const one=await app.saveDecision(item((await view()).groups[0]!.id));
  const two=await app.saveDecision(item((await view(2)).groups[0]!.id));
  await put(1,"全新内容。");
  await assert.rejects(app.insightView(before),/变化/);
  const data=await view();
  assert.equal(data.people,0);assert.equal(data.groups.length,0);
  assert.deepEqual(data.decisions.map(d=>d.stale),["前文已改稿","本章已改稿"]);
  await assert.rejects(app.saveDecision({...two,bookId,state:"done"}),/变化/);
  const source=await app.decisionSource({bookId,id:one.id,index:0});
  assert.equal(source.stale,"本章已改稿");
  assert.equal(source.content.slice(...source.range!),"暗门");
  assert.doesNotMatch(source.content,/全新/);
});

test("同版本重评新意见不继承旧决定，旧页、跨书与伪造条目写入被拒", async t => {
  const {app,bookId,put,rate,a,view,item} = await fixture(t);
  await rate(a,1,"drop",[[1,"暗门"]]);
  const original=await view();
  const saved=await app.saveDecision(item(original.groups[0]!.id));
  await put(1,undefined,"other");
  await assert.rejects(app.saveDecision({...item(saved.id),bookId:"other"}),/变化/);
  await assert.rejects(app.decisionSource({bookId:"other",id:saved.id,index:0}),/变化/);
  await assert.rejects(app.saveDecision({...item(saved.id),bookId:".."}),/非法/);
  await assert.rejects(app.saveDecision({...item("forged")}),/变化/);
  await rate(a,1,"follow",[[1,"出现"]]);
  await assert.rejects(app.saveDecision(item(original.rows[0]!.id!)),/变化/);
  const updated=await view();
  assert.equal(updated.decisions[0]!.stale,"反馈已更新");
  assert.notEqual(updated.groups[0]!.id,saved.id);
  assert.equal(updated.firstDrops,0);
});

test("两面板并发同一条决定只接受一次，过期说明和超长输入不能覆盖", async t => {
  const {app,open,rate,a,view,item,file} = await fixture(t);
  await rate(a,1,"watch",[[1,"暗门"]]);
  const entry=item((await view()).groups[0]!.id);
  const second=await open();
  const results=await Promise.allSettled([app.saveDecision(entry),second.saveDecision(entry)]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  const saved=JSON.parse(await readFile(file,"utf8")).items;
  assert.equal(saved.length,1);assert.equal(saved[0].version,1);
  await assert.rejects(second.saveDecision({...entry,note:"过期"}),/变化/);
  await assert.rejects(second.saveDecision({...entry,version:1,note:"写".repeat(501)}),/500/);
  assert.equal((await view()).decisions[0]!.note,"留条线索");
});

test("损坏的清单或版本文件不能静默重建或猜测高亮", async t => {
  const {app,rate,a,view,item,file,bookId} = await fixture(t);
  await rate(a,1,"watch",[[1,"暗门"]]);
  const entry=item((await view()).groups[0]!.id);
  await app.saveDecision(entry);
  await writeFile(path.join(app.dataRoot,"books",bookId,"content","c1.r1.json"),"{}");
  await assert.rejects(app.decisionSource({bookId,id:entry.id,index:0}),/正文缺失/);
  for(const invalid of ["null","false","{","{}"]) {
    await writeFile(file,invalid);
    await assert.rejects(app.saveDecision(entry),/清单|损坏/);
    assert.equal(await readFile(file,"utf8"),invalid);
  }
});

// 复用同一套合成稿。第一版第 2 段是「海风里  出现了暗门。」。
async function tracked(t: TestContext, n = 1) {
  const f = await fixture(t);
  await f.rate(f.a, n, "drop", [[1, "暗门"], [1, "出现"]], 2);
  await f.rate(f.b, n, "follow", [[1, "暗门"]], 5);
  const before = await f.view(n);
  const task = await f.app.saveDecision(f.item(before.groups[0]!.id));
  const whole = await f.app.saveDecision(f.item(before.rows[n - 1]!.id!));
  const query = async (id = task.id) => ({ ...await f.target(n), id });
  const effect = async (id = task.id) => f.app.effectView(await query(id));
  const check = async () => {
    const { stamp, item } = await effect();
    return { ...await query(), stamp, version: item.version, result: "partial" as const, note: "门出现得合理了" };
  };
  return { ...f, task, whole, query, effect, check };
}

test("改稿效果按原读者去重，段落移动后定位，回追和新弃书不可相抵", async t => {
  const { a, b, app, put, rate, effect, whole } = await tracked(t);
  await put(1, "大雨。\n\n雨停了。\n\n墙后出现了暗门。");
  await rate(a, 1, "follow", [[2, "墙后"]], 5);
  await rate(b, 1, "drop", [[1, "雨停"]], 2);
  const outsider = (await app.createReader({name:"新客",persona:"旁观者"})).id;
  await rate(outsider, 1, "drop", [[2,"暗门"]], 1);
  const v = await effect();
  assert.equal(v.paragraph, 2);
  assert.deepEqual(v.counts, {total:2, reviewed:2, paired:2, previousDrops:1, recovered:1, stillDropped:0, newDrops:1, again:1});
  const row = v.rows.find(r => r.id === a)!;
  assert.equal(row.delta, 3);
  assert.equal(row.before.segments.length, 2);
  assert.equal(v.current.content.slice(...row.after!.segments[0]!.range!), "墙后");
  assert.equal(v.rows.find(r => r.id === b)!.again, false);
  const chapter = await effect(whole.id);
  assert.ok(chapter.rows.every(r => r.again === null && !r.before.segments.length));
  assert.equal(chapter.counts.recovered, 1);
  assert.equal((await app.quota()).global.chapters, 0);
});

test("同版补评、改写消失、引文重复、旧段拆开均不猜测对应位置", async t => {
  const { a, rate, effect, put } = await tracked(t);
  await rate(a, 1, "follow", [[1,"暗门"]], 4);
  await assert.rejects(effect(), /改稿/);
  for (const text of ["消失的门", "两道暗门和暗门", "暗门。\n\n出现。"]) {
    await put(1, text);
    await rate(a, 1, "drop", [[0, text.slice(0,2)]], 1);
    const v = await effect();
    assert.equal(v.paragraph, null);
    const r = v.rows.find(r => r.id === a)!;
    assert.equal(r.again, null);
    assert.equal(r.before.stars, 2);
    assert.equal(r.sameReason, true);
    assert.equal(v.counts.stillDropped, 1);
    assert.equal(v.rows.find(r => r.id !== a)!.after, null);
  }
});

test("手评切换模型不算恢复追更，不借用其他人的反馈", async t => {
  const { a, b, rate, put, effect } = await tracked(t);
  await put(1, "新暗门。");
  await rate(a, 1, "follow", [[0,"暗门"]], 5, "test-model");
  const v = await effect();
  assert.equal(v.counts.recovered, 0);
  assert.equal(v.counts.reviewed, 1);
  assert.equal(v.counts.paired, 0);
  const row = v.rows.find(r => r.id === a)!;
  assert.ok(row.changes.includes("评分来源变化"));
  assert.equal(row.delta, null);
  assert.equal(v.rows.find(r => r.id === b)!.again, null);
});

test("只改前文时也能追踪，旧上下文不计入新反馈，缺评不能保存结论", async t => {
  const { a, app, rate, put, effect, check } = await tracked(t, 2);
  await put(1, "变了的前文");
  const first = await effect();
  assert.equal(first.counts.reviewed, 0);
  assert.equal(first.old.revision, first.current.revision);
  const invalid = await check();
  await assert.rejects(app.saveEffect(invalid), /至少/);
  await rate(a, 2, "watch", [[1,"暗门"]]);
  const v = await effect();
  assert.equal(v.counts.again, 1);
  assert.equal(v.counts.recovered, 0);
  assert.ok(v.rows.find(r=>r.id===a)!.changes.includes("前文已改动"));
  await assert.rejects(app.saveEffect(invalid), /更新/);
  await app.saveEffect(await check());
  assert.equal((await effect()).check!.result, "partial");
});

test("改稿结论随反馈变化进历史，重开保留，清单状态及稿件不变", async t => {
  const { a, b, app, rate, put, query, check, effect, open, task } = await tracked(t);
  await put(1, "石壁的暗门。");
  await rate(a, 1, "follow", [[0,"暗门"]], 5);
  await app.saveEffect(await check());
  const second = await open();
  const previous = await second.effectView(await query());
  assert.equal(previous.check?.note, "门出现得合理了");
  assert.equal(previous.item.state, task.state);
  assert.equal(previous.item.note, task.note);
  await rate(b, 1, "drop", [[0,"石壁"]], 1);
  assert.equal((await effect()).check, null);
  await second.saveEffect({...await check(), note:"节奏仍需改善", result:"open"});
  const now = await effect();
  assert.equal(now.check?.note, "节奏仍需改善");
  assert.equal(now.history[0]!.note, "门出现得合理了");
  assert.equal(now.current.content, "石壁的暗门。");
  await put(1, "又改了。");
  const later = await effect();
  assert.equal(later.check, null);
  assert.equal(later.history.length, 2);
  assert.equal(later.counts.reviewed, 0);
});

test("两面板并发、旧版提交、非法结论和跨书请求均受保护", async t => {
  const { a, app, rate, put, check, effect, open, file } = await tracked(t);
  await put(1, "门。");
  await rate(a, 1, "follow");
  const input = await check();
  const second = await open();
  await assert.rejects(app.saveEffect({...input, result:"invalid" as never}), /结论/);
  await assert.rejects(app.saveEffect({...input, note:"字".repeat(501)}), /500/);
  await assert.rejects(app.effectView({...input,chapterId:"c2"}),/清单/);
  await put(1,"门。","other");
  await assert.rejects(app.saveEffect({...input,bookId:"other"}),/清单/);
  const attempts = await Promise.allSettled([app.saveEffect(input),second.saveEffect(input)]);
  assert.equal(attempts.filter(x => x.status==="fulfilled").length, 1);
  assert.equal((await effect()).item.checks!.length, 1);
  const next = await check();
  await put(1, "第三稿。");
  const snapshot = await readFile(file,"utf8");
  await assert.rejects(second.saveEffect(next),/已改稿/);
  assert.equal(await readFile(file,"utf8"),snapshot);
});

test("写入前复核说明和最新证据，损坏的历史结论禁止覆盖", async t => {
  const { a, app, put, rate, check, view, file, task, effect, bookId } = await tracked(t);
  await put(1, "门。");
  await rate(a,1,"watch");
  const old = await check();
  const item = (await view()).decisions.find(d=>d.id===task.id)!;
  await app.saveDecision({...item,bookId,note:"改了修改目标"});
  await assert.rejects(app.saveEffect(old),/已更新/);
  await app.saveEffect(await check());
  const disk = JSON.parse(await readFile(file,"utf8"));
  disk.items.find((d: typeof task) => d.id===task.id).checks[0].result="invalid";
  const invalid=JSON.stringify(disk);
  await writeFile(file,invalid);
  await assert.rejects(effect(),/清单格式/);
  await assert.rejects(app.saveEffect(old),/清单格式/);
  assert.equal(await readFile(file,"utf8"),invalid);
});
