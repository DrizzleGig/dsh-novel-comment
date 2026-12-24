import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ReaderService } from "../../src/adapter/service.ts";
import { compareRevisions, planTrials, runTrialStep } from "../../src/adapter/trials.ts";
import type { ReviewModelRequest } from "../../src/reader/index.ts";

async function setup(t: TestContext, limits = {}) {
  const root = await mkdtemp(path.join(tmpdir(), "trial-"));
  t.after(() => rm(root, {recursive: true, force: true}));
  const calls: ReviewModelRequest[] = [];
  const behavior = { fail: false, change: async () => {} };
  const port = { id: "offline", model: "test", async generate(req: ReviewModelRequest) {
    calls.push(req);
    await behavior.change();
    if (behavior.fail) throw Error("测试中断");
    const after = req.messages[1]!.content.includes("新灯");
    const text = JSON.stringify({ stars: after ? 5 : 2, chapterComment: after ? "终于明白了" : "旧评专用标记",
      status: after ? "follow" : "watch", segments: [{quote: after ? "新灯" : "旧灯", comment: "灯", prefix:"",suffix:"",paragraphIndex:0}],
      memory: {characters:[],expectations:[],unreadQuestions:[]} });
    return {text, model: port.model, usage:{inputTokens:14,outputTokens:6,source:"provider" as const}};
  }};
  const reopen = () => new ReaderService(root, {reviewPort:port, readerQuota:limits}).init();
  const service = await reopen();
  const a = (await service.createReaderFromTemplate("binge")).id;
  const b = (await service.createReaderFromTemplate("plot")).id;
  const put = async (n: number, content: string) => service.importChapter({bookId:"fog",chapterId:"ch"+n, sequenceNumber:n,
    title:"雾港"+n,content},"雾港");
  await put(1,"旧灯一号"); await put(2,"旧灯二号");
  const goal = async (n: number) => ({bookId:"fog",chapterId:"ch"+n,revision:(await service.getChapter("fog","ch"+n))!.revision,
    contextId:(await service.getBook("fog"))?.contexts?.filter(c=>c.from<=n).at(-1)?.id ?? null});
  const plan = async (n = 2, ids = [a,b]) => planTrials(service, {...await goal(n),readerIds:ids},port.model);
  const step = async (row: Awaited<ReturnType<typeof plan>>["rows"][number], i=0, n=2, svc=service) =>
    runTrialStep(svc, {...await goal(n),readerId:row.id,stamp:row.steps[i]!.stamp},port.model);
  return {service, a, b, put, goal, plan, step, reopen, calls, behavior, port};
}

test("集中试读：预览零调用，逐人补读，失败不回滚成功项，重开只补剩余",async t=>{
  const {plan,step,behavior,calls,reopen,a,b,service}=await setup(t);
  const p=await plan();
  assert.equal(p.count,4); assert.equal(p.maxCalls,8); assert.equal(calls.length,0);
  await assert.rejects(step(p.rows[0]!,1),/重新预览/);
  await step(p.rows[0]!); await step(p.rows[0]!,1);
  behavior.fail=true;
  await assert.rejects(step(p.rows[1]!),/测试中断/);
  behavior.fail=false;
  const next=await plan();
  assert.equal(next.count,2); assert.equal(next.rows[0]!.steps.length,0);
  await step(next.rows[1]!,0,2,await reopen());
  assert.deepEqual((await plan()).rows.map(r=>r.start),[3,2]);
  await step(next.rows[1]!,1);
  assert.equal((await plan()).count,0);
  await assert.rejects(step(p.rows[0]!),/重新预览/);
  assert.equal(calls.length,5);
  assert.equal((await service.quota()).global.chapters,4);
  assert.equal((await service.currentRatings({readerId:a})).length,2);
  assert.equal((await service.currentRatings({readerId:b})).length,2);
  assert.ok(!calls[0]!.messages[1]!.content.includes("二号"));
  assert.ok(!calls[3]!.messages[0]!.content.includes("旧评专用标记"));
});

test("集中试读：并发双击，同一工作区两实例只有一次模型请求",async t=>{
  const {plan,step,calls,reopen,service}=await setup(t);
  const row=(await plan()).rows[0]!, second=await reopen();
  const other=(await plan(1)).rows[0]!;
  await Promise.allSettled([step(row),step(other,0,1,second)]);
  assert.equal(calls.length,1);assert.equal((await service.quota()).global.chapters,1);
});

test("集中试读：超额截断并显示原因，拒绝空选、重复读者、缺章",async t=>{
  const {a,plan,put,calls}=await setup(t,{chapters:1});
  const p=await plan();
  assert.equal(p.count,2);assert.match(p.rows[0]!.note,/配额/);
  await assert.rejects(plan(2,[a,a]),/不同/);await assert.rejects(plan(2,[]),/选择/);
  await put(4,"旧灯四号");
  assert.equal(calls.length,0);
  const other=await setup(t);await other.put(4,"旧灯四号");
  const missing=await other.plan(4);
  assert.match(missing.rows[0]!.note,/第 3 章/);assert.equal(missing.rows[0]!.steps.length,2);
});

test("集中试读：口味或目标变化拒绝旧预览，补读中目标改稿不提交",async t=>{
  const {a,service,put,behavior,plan,step,calls}=await setup(t);
  const p=await plan();
  await service.updateReaderTags(a,["悬疑"],[]);
  await assert.rejects(step(p.rows[0]!),/重新预览/);
  await put(2,"新灯二号");
  await assert.rejects(step(p.rows[1]!),/重新预览/);
  assert.equal(calls.length,0);
  behavior.change=async()=>{await put(2,"新灯改动");};
  await assert.rejects(step((await plan()).rows[1]!),/试读目标/);
  assert.equal((await service.currentRatings()).length,0);
  assert.equal((await service.quota()).global.tokens,20);
});

test("改稿对照：同一读者两版正文、段评、状态与分差，旧评不回流提示词和日报",async t=>{
  const {service,plan,step,goal,put,a,b,calls,reopen}=await setup(t);
  const p=await plan(1);await step(p.rows[0]!,0,1);
  await put(1,"新灯一号");
  const query={...await goal(1),readerId:a,before:1};
  const pending=await compareRevisions(service,query);
  assert.equal(pending.delta,null);assert.equal(pending.after.rating,null);
  assert.equal(pending.before.rating!.stars,2);
  assert.equal((await service.currentRatings()).length,0);
  await step((await plan(1)).rows[0]!,0,1);
  const view=await compareRevisions(await reopen(),query);
  assert.equal(view.delta,3);assert.deepEqual(view.changes,[]);
  assert.equal(view.before.rating!.status,"watch");assert.equal(view.after.rating!.status,"follow");
  assert.equal(view.before.rating!.segments[0]!.quote,"旧灯");assert.equal(view.after.rating!.segments[0]!.quote,"新灯");
  assert.equal(view.before.content,"旧灯一号");assert.equal(view.after.content,"新灯一号");
  assert.doesNotMatch(JSON.stringify(calls[1]),/旧灯|旧评专用标记/);
  assert.doesNotMatch(await service.buildDailyReport(),/旧评专用标记/);
  assert.equal((await compareRevisions(service,{...query,readerId:b})).before.rating,null);
  await assert.rejects(compareRevisions(service,{...query,before:2}),/早于/);
  await put(1,"第三版");
  await assert.rejects(compareRevisions(service,query),/改稿/);
  assert.equal(calls.length,2);
});

test("改稿对照：改前文不复用旧版之后的失效评分，改变条件明确标记",async t=>{
  const {service,plan,step,goal,put,a}=await setup(t);
  const row=(await plan()).rows[0]!;
  await step(row);await step(row,1);
  await put(2,"新灯二号");
  await service.updateReaderTags(a,["悬疑"],[]);
  await step((await plan()).rows[0]!);
  const compare=async()=>compareRevisions(service,{...await goal(2),readerId:a,before:1});
  assert.match((await compare()).changes.join(),/口味/);
  await put(1,"新灯一号");
  assert.equal((await compare()).after.rating,null);
  const later=(await plan()).rows[0]!;
  await step(later);await step(later,1);
  assert.match((await compare()).changes.join(),/前文/);
});

test("无模型可预览但不能执行，配置改变后不能沿用预览", async t=>{
  const {goal,service,a,calls}=await setup(t);
  const target=await goal(1);
  const p=await planTrials(service,{...target,readerIds:[a]},"");
  assert.equal(p.count,1);
  const job={...target,readerId:a,stamp:p.rows[0]!.steps[0]!.stamp};
  await assert.rejects(runTrialStep(service,job,""),/配置/);
  await assert.rejects(runTrialStep(service,job,"test"),/预览/);
  assert.equal(calls.length,0);
});
