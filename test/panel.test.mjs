// 离线组件模拟。实际客户端、remote 和文件存储，模拟 DSH 与 React hooks。
import { test } from "node:test";
import assert from "node:assert/strict";
import * as module from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

function renderer(Panel, props) {
  const states = [], effects = [], pending = [];
  let ptr = 0, effectIndex = 0;
  const React = {
    Fragment: "fragment",
    createElement: (tag, props, ...children) => ({ tag, props: props ?? {}, children: children.flat(Infinity) }),
    useState(value) {
      const i = ptr++;
      if (!(i in states)) states[i] = typeof value === "function" ? value() : value;
      return [states[i], x => { states[i] = typeof x === "function" ? x(states[i]) : x; }];
    },
    useRef(value) {
      const i = ptr++;
      return states[i] ??= { current: value };
    },
    useCallback(f, deps) {
      const i = ptr++;
      if (!states[i] || deps.some((v, j) => v !== states[i].deps[j])) states[i] = { deps, f };
      return states[i].f;
    },
    useMemo: f => f(),
    useEffect(fn, deps) {
      const i = effectIndex++;
      if (!effects[i] || deps.some((v, j) => v !== effects[i].deps[j])) {
        pending.push(() => { effects[i]?.cleanup?.(); effects[i] = { deps, cleanup: fn() }; });
      }
    },
  };
  function render() {
    ptr = effectIndex = 0;
    const tree = Panel(props);
    const all = [];
    function visit(x) {
      if (!x || typeof x !== "object") return;
      all.push(x);
      // 各个独立流程用全新挂载，沿用父面板的离线 hooks。
      if (typeof x.tag === "function" && ["RevisionPane", "TrialPane", "InsightPane", "EffectPane"].includes(x.tag.name)) visit(x.tag(x.props));
      x.children.forEach(visit);
    }
    visit(tree);
    for (const f of pending.splice(0)) f();
    return all;
  }
  return { React, render, unmount: () => effects.forEach(effect => effect.cleanup?.()) };
}

let mountIndex = 0;
const settle = () => new Promise(resolve => setImmediate(resolve));
async function mount(remote) {
  let factory, Panel, header, registration;
  const opened = [];
  globalThis.window = {
    __ModuleLoader__: {load: x => { factory = x.factory; }}, localStorage: {getItem: () => null},
    addEventListener(){}, removeEventListener(){}, innerWidth: 900,
  };
  await import("../client.js?test=" + ++mountIndex);
  const instance = renderer(p => {
    const element = Panel(p);
    return element.tag(element.props);
  }, {sessionId: "session", remote});
  const effect = fn => fn();
  await factory(() => instance.React).apply({
    remote: { $mount: async () => {} }, get: () => remote, effect,
    inject: (_, fn) => fn({ effect, get: () => ({ register(options) { registration = options; }, openTab(kind) { opened.push(kind); } }),
      slots: { inject: (_, f) => f(), register: (x, component) => {
        if (x.name === "sidebar.right.pane.tab") Panel = component;
        if (x.name === "conversation.session.header.utilities") header = () => component(x.inject("session"));
      } } }),
  });
  return { ...instance, header, opened, registration };
}

test("面板模拟：切书清理反馈，正文、比较与最近评分仅属于所选作品", {
  skip: !module.registerHooks && "需要支持 registerHooks 的 Node"
}, async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "reader-panel-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of Object.keys(process.env)) if (name.startsWith("READER_")) delete process.env[name];
  process.env.DSH_HOME = path.join(dir, "home");
  const stubs = {
    "@deepseek-ai/dsh-session": "export const SessionId=x=>x",
    "@deepseek-ai/dsh-typert-protocol": "export const Remote=()=>fn=>fn; export class TypertRemoteService{constructor(ctx){this.ctx=ctx}}",
  };
  const hooks = module.registerHooks({ resolve(id, ctx, next) {
    if (Object.hasOwn(stubs, id)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs[id]) };
    return next(id, ctx);
  } });
  t.after(() => hooks.deregister());
  const Remote = (await import("../lib/remote.js")).default;
  const service = new Remote({ typert: {register(){}}, agents: {get: x => x}, workingDirectory: {ensure: () => dir} });
  const id = "session";
  const { reader } = await service.createReader(id, { name: "甲", persona: "追更读者" });
  const quote = "只有甲书出现过这一句。";
  for (const bookId of ["a", "b"]) {
    await service.importChapter(id, {bookId, bookTitle: "书" + bookId, chapterId: "c1", sequenceNumber: 1,
      chapterTitle: "第一章", content: bookId === "a" ? quote : "乙书正文"});
  }
  const rate = { readerId: reader.id, bookId: "b", chapterId: "c1", stars: 3, comment: "B_ONLY" };
  await service.rateChapter(id, rate);
  const ready = await service.status(id);
  const details = {};
  for (const bookId of ["a", "b"]) {
    details[bookId] = await service.chapterView(id, { bookId, chapterId: "c1", revision: 1 });
  }
  const remote = {
    status: async () => ready, tags: async () => ({}),
    chapterView: async (_, options) => ({ ok: true, value: details[options.bookId] }),
    rateChapter: service.rateChapter.bind(service),
  };
  const { render } = await mount(remote);
  render(); await settle(); render(); await settle();
  const ui = render();
  const texts = ui.flatMap(x => x.children.filter(c => typeof c === "string"));
  assert.ok(texts.includes(quote));
  assert.ok(texts.includes("读者分歧"));
  assert.ok(!texts.includes("B_ONLY"));
  const change = (el, value) => el.props.onChange({ target: { value } });
  change(ui.find(x => x.props.placeholder?.startsWith("引用原文")), quote);
  change(ui.find(x => x.props.placeholder?.startsWith("这段好在哪")), "旧书段评");
  change(render().find(x => x.tag === "select" && x.props.value === "a"), "b");
  render(); await settle();
  const switched = render();
  assert.equal(switched.find(x => x.props.placeholder?.startsWith("引用原文")).props.value, "");
  assert.equal(switched.find(x => x.props.placeholder?.startsWith("这段好在哪")).props.value, "");
  assert.ok(!switched.some(x => x.children.includes(quote)));
  switched.find(x => x.props.title === "4 星").props.onClick();
  change(switched.find(x => x.props.placeholder === "为什么是这个星级？"), "新书章评");
  await render().find(x => x.children.includes("记录评分")).props.onClick();
  const saved = (await service.status(id)).recentRatings.find(x => x.comment === "新书章评");
  assert.equal(saved.bookId, "b");
  assert.deepEqual(saved.segments, []);
  await service.importChapter(id, {bookId: "b", bookTitle: "书b", chapterId: "c1",
    sequenceNumber: 1, chapterTitle: "新第一章", content: "开头\n\n第二段唯一引用"});
  await assert.rejects(service.rateChapter(id, { ...rate, revision: 1 }), /刷新/);
  await assert.rejects(service.rateChapter(id, { ...rate, segments: [{quote, comment: "旧书段评"}] }), /定位/);
  await service.rateChapter(id, { ...rate, segments: [{quote: "第二段唯一引用", comment: "正确定位"}] });
  const result = await service.chapterView(id, {bookId: "b", chapterId: "c1", revision: 2});
  assert.equal(result.responses.length, 1);
  assert.equal(result.responses[0].readerId, reader.id);
  assert.equal(result.responses[0].source, "手评");
  assert.deepEqual(result.responses[0].segments[0].range, [4, 11]);
  assert.equal(result.responses[0].status, "follow");
  await assert.rejects(service.importChapter(id, { bookId: "b", bookTitle: "书b", chapterId: "c1",
    sequenceNumber: 1, chapterTitle: "过期", content: "不得覆盖", expectedRevision: 1 }), /刷新/);
  assert.equal((await service.chapterView(id, { bookId: "b", chapterId: "c1", revision: 2 })).content, "开头\n\n第二段唯一引用");
  assert.ok((await service.status(id)).recentRatings.some(r => r.segments[0]?.quote === "第二段唯一引用"));
  const waiting = new Remote({ typert: {register(){}}, agents: {get: () => null} });
  assert.deepEqual(await waiting.status(id), { sessionPending: true });
  await assert.rejects(waiting.rateChapter(id, rate), /尚未加载/);
});

const status = { readers: [{ id: "r1", name: "甲" }, { id: "r2", name: "乙" }], books: [],
  quota: { tokens: 123, maxTokens: 1000 }, modelConfigured: true };
const visible = ui => ui.flatMap(x => x.children.filter(s => typeof s === "string")).join("\n");
const button = (ui, name) => ui.find(x => x.tag === "button" && (x.props["aria-label"] === name || x.children.includes(name)));
const firstLoad = async render => { render(); await settle(); return render(); };

test("面板读取 DSH value、旧 data 与直接结果，拒绝畸形响应并显示业务错误", async () => {
  for (const response of [{ok:true, value:status}, {ok:true, data:status}, status]) {
    const { render } = await mount({ status: async () => response, tags: async () => ({}) });
    const ui = visible(await firstLoad(render));
    assert.match(ui, /token 123\/1000/);
    assert.match(ui, /模型已配置/);
    assert.doesNotMatch(ui, /真实模型评审本章/);
  }
  for (const response of [{ok:false, error:{message:"业务错误"}}, {ok:true, value:null, data:status}]) {
    const { render } = await mount({ status: async () => response });
    const ui = visible(await firstLoad(render));
    assert.match(ui, response.ok ? /响应格式/ : /业务错误/);
    assert.doesNotMatch(ui, /token|没有书稿/);
  }
});

test("会话恢复后自动读取档案，等待期间不请求标签、不显示空配额", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0, tags = 0;
  const { render } = await mount({
    status: async () => ({ok:true, value: ++calls < 3 ? {sessionPending:true} : status}),
    tags: async () => { tags++; return {}; }
  });
  assert.match(visible(await firstLoad(render)), /正在加载会话/);
  assert.equal(tags, 0);
  for (const ms of [150, 300]) { t.mock.timers.tick(ms); await settle(); }
  assert.match(visible(render()), /token 123\/1000/);
  assert.equal(tags, 1);
  assert.equal(calls, 3);
});

test("恢复等待有上限，手动刷新或卸载会取消旧的重试", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  const { render, unmount } = await mount({ status: async () => { calls++; return {sessionPending:true}; } });
  await firstLoad(render);
  for (let i = 0; i < 12; i++) { t.mock.timers.tick(6000); await settle(); }
  assert.match(visible(render()), /未就绪/);
  assert.equal(calls, 9);
  await button(render(), "刷新").props.onClick();
  await button(render(), "刷新").props.onClick();
  t.mock.timers.tick(150); await settle();
  assert.equal(calls, 12);
  unmount();
  t.mock.timers.tick(6000); await settle();
  assert.equal(calls, 12);
});

test("切换读者后清空搜索标签、旧书、评论提示，迟到的结果不回填", async () => {
  const hit = {books:[{bookId:"b", title:"旧推荐"}], searchedTags:["旧口味"]};
  let resolve;
  const remote = {status: async () => status, tags: async () => ({}), discover: async () => hit,
    comments: async () => ({hints:["旧提示"]})};
  const {render} = await mount(remote);
  await firstLoad(render);
  const click = label => button(render(), label).props.onClick();
  const switchTo = letter => {
    click("阅读档案");
    render().find(x => x.tag === "button" && x.children[0]?.children?.includes(letter)).props.onClick();
    click("找书");
  };
  click("找书");
  await click("按「甲」的口味找 3 本");
  await click("看评论区");
  assert.match(visible(render()), /旧口味[\s\S]*旧推荐[\s\S]*旧提示/);
  remote.discover = () => new Promise(r => { resolve = r; });
  const pending = click("按「甲」的口味找 3 本");
  switchTo("乙");
  assert.doesNotMatch(visible(render()), /旧推荐|旧口味|旧提示/);
  resolve(hit);
  await pending;
  switchTo("甲");
  assert.doesNotMatch(visible(render()), /旧推荐|旧口味|旧提示/);
});

test("会话标题启动按钮与右栏注册使用同一 kind，支持重复打开", async () => {
  const { header, opened, registration } = await mount({});
  const btn = header();
  assert.equal(btn.tag, "button");
  assert.equal(btn.props.type, "button");
  assert.equal(btn.props["aria-label"], "AI 读者");
  await btn.props.onClick();
  await btn.props.onClick();
  assert.deepEqual(opened, [registration.kind, registration.kind]);
});

const book = { bookId: "mist", title: "雾港", chapters: [
  {chapterId: "c1", title: "回声", sequenceNumber: 1, revision: 1}
] };
const content = { content: "潮汐", comparison: {rows: [], notes: []}, ratings: [] };
const select = (ui, label) => ui.find(x => x.tag === "select" && x.props["aria-label"] === label);
const change = (el, value) => el.props.onChange({target: {value}});

test("新建自动选中、连击只写一次，导入第二章后落在新章", async () => {
  let calls = 0, release, imported;
  const data = {...status, books:[book]};
  const {render} = await mount({status: async () => data, tags: async () => ({}), chapterView: async () => content,
    createReader: async () => {
      calls++;
      await new Promise(r => { release = r; });
      const reader = { id: "r3", name: "新读者" };
      data.readers = [...status.readers, reader];
      return {reader};
    },
    importChapter: async (_, opts) => {
      imported = opts;
      data.books = [{...book,chapters:[...book.chapters,{chapterId:"c2",sequenceNumber:2,title:"潮汐",revision:1}]}];
      return {bookId:"mist", chapter:{revision:1}};
    }
  });
  await firstLoad(render);
  const click = name => button(render(),name).props.onClick();
  click("阅读档案");
  click("新建读者");
  const action = button(render(), "剧情型").props.onClick;
  const first = action();
  const second = action();
  assert.equal(calls,1);
  release();
  await Promise.all([first,second]);
  assert.equal(select(render(),"当前读者").props.value, "r3");
  click("导入章节");
  change(render().find(x=>x.props.placeholder==="粘贴本章正文…"),"潮汐");
  await click("导入");
  assert.equal(imported.bookId,"mist");
  assert.equal(imported.chapterId,"c2");
  assert.equal(imported.expectedRevision,0);
  assert.equal(select(render(),"当前章节").props.value,"c2");
});

test("正文加载中或失败、刷新失败、只有公开摘录时不可评审", async () => {
  let finish;
  let failStatus = false, result = new Promise(resolve => { finish = resolve; });
  const {render} = await mount({ status:async () => {
    if (failStatus) throw Error("连接中断");
    return {...status,books:[book]};
  }, tags: async () => ({}), chapterView: async () => {if(!result)throw Error("章节已变化");return result;} });
  const disabled = () => {
    for (const label of ["记录评分", "真实模型评审本章"]) {
      const el = button(render(), label);
      assert.ok(!el || el.props.disabled, label);
    }
  };
  await firstLoad(render);
  disabled();
  finish(content);
  await settle();
  assert.equal(button(render(), "真实模型评审本章").props.disabled, false);
  for (const next of [null,{...content,excerptOnly:true},content]) {
    result = next;
    await button(render(),"刷新").props.onClick();
    render(); await settle();
    if(next!==content)disabled();
  }
  failStatus = true;
  await button(render(),"刷新").props.onClick();
  disabled();
  assert.match(visible(render()),/连接中断/);
});

test("按读者切换评审进度，点前往该章只切章，不触发模型", async () => {
  const second = {chapterId: "c2", title: "来信", sequenceNumber: 2, revision: 1};
  const data = {...status, books: [{...book,chapters:[...book.chapters, second]}]};
  const progress = [{readerId:"r1",next:2},{readerId:"r2",next:1}];
  let calls = 0;
  const {render} = await mount({status:async () => data,tags:async () => ({}),
    chapterView:async () => ({...content,progress}),reviewChapter:async () => {calls++;}});
  await firstLoad(render);
  await settle();
  const review = () => button(render(), "真实模型评审本章");
  assert.equal(review().props.disabled, true);
  button(render(),"前往该章").props.onClick();
  render(); await settle();
  assert.equal(select(render(),"当前章节").props.value,"c2");
  assert.equal(review().props.disabled, false);
  change(select(render(),"当前读者"), "r2");
  assert.equal(review().props.disabled, true);
  assert.equal(calls,0);
});

test("更新已存在的章节需核对版本，改动表单后重新确认", async () => {
  let writes = 0, expected;
  const {render} = await mount({status:async () => ({...status,books:[book]}), tags:async () => ({}),
    chapterView:async () => content, importChapter:async (_, opts) => {
      writes++; expected = opts.expectedRevision;
      throw new Error("章节版本已变化，请刷新后核对再导入");
    }});
  await firstLoad(render);
  const click = name => button(render(),name).props.onClick();
  const input = name => render().find(x => x.props.placeholder === name);
  click("导入章节");
  change(input("序号"), "1");
  change(input("粘贴本章正文…"), "第一稿");
  await click("核对更新");
  assert.equal(writes, 0);
  change(input("粘贴本章正文…"), "第二稿");
  assert.ok(!button(render(),"确认更新这一章"));
  await click("核对更新");
  await click("确认更新这一章");
  assert.equal(writes, 1);
  assert.equal(expected, 1);
  assert.match(visible(render()), /章节版本已变化/);
  assert.equal(input("粘贴本章正文…").props.value, "第二稿");
});

test("侧栏集中试读：预览不执行，确认时连击与暂停只送出当前项", async () => {
  const readers = status.readers.map(r => ({...r, status:"active"}));
  let finish, calls = 0;
  const {render} = await mount({
    status: async () => ({...status, readers, books: [book]}), tags: async () => ({}), chapterView: async () => content,
    trialPlan: async (_, opts) => {
      assert.deepEqual(opts.readerIds, ["r1","r2"]);
      return {model:"test",goal:1,words:24,count:2,maxCalls:4,rows:readers.map(r => ({
        ...r, start:1, steps:[{number:1,stamp:r.id}]
      }))};
    },
    trialStep: async () => { calls++; return new Promise(resolve => { finish = resolve; }); },
  });
  await firstLoad(render);await settle();
  const click = name => button(render(),name).props.onClick();
  click("集中试读");click("全选可用读者");await click("预览试读范围");
  assert.equal(calls,0);
  const start = button(render(),"确认开始试读").props.onClick;
  const running = start(); await start();
  assert.equal(button(render(),"返回作品").props.disabled,true);
  click("暂停后续试读");
  finish({number:1,stars:4,status:"follow",comment:"想继续"});
  await running;
  assert.equal(calls,1);
  assert.match(visible(render()), /已暂停 · 1\/2/);
  assert.ok(button(render(),"预览剩余试读"));
});

test("改稿对照：两处改动独立翻看，迟到的旧读者结果不能覆盖当前读者", async () => {
  const revised={...book,chapters:[{...book.chapters[0],revision:2}]};
  let late;
  const make = text => ({content:text, title:"回声",rating:null});
  const {render}=await mount({status:async()=>({...status,books:[revised]}),tags:async()=>({}),chapterView:async()=>content,
    revisionView:async(_,opts)=>opts.readerId==="r1"?new Promise(resolve=>{late=resolve;}):{
      before:{...make("春天。原样保留。月光。"),revision:1},after:{...make("秋天。原样保留。星光。"),revision:2},
      delta:null,sources:[],changes:[]
    }});
  await firstLoad(render);await settle();
  button(render(),"改稿对照").props.onClick();
  change(select(render(),"对照读者"),"r2");render();await settle();
  assert.deepEqual(render().filter(el=>el.tag==="mark").map(el=>el.children[0]),["春","秋"]);
  button(render(),"下一处").props.onClick();
  late({before:make("迟到"),after:make("别的版本"),delta:null,changes:[],sources:[]});await settle();
  assert.deepEqual(render().filter(el=>el.tag==="mark").map(el=>el.children[0]),["月","星"]);
  assert.ok(button(render(),"下一处").props.disabled);
  assert.doesNotMatch(visible(render()),/迟到|别的版本/);
});

const reviewRow = {chapterId:"c1", number:1, title:"回声", revision:1, contextId:null, responses:[], groupCount:1};
const voice = {readerId:"r1",name:"甲",stars:4,status:"follow",source:"手评",comment:"期待",locator:{quote:"潮汐"}};
const group = {id:"g", paragraph:0, voices:[voice], count:1};
const desk = {people:1, firstDrops:0, reasons:[], rows:[reviewRow], decisions:[], groups:[group]};
async function openInsights(remote, name = "争议段落") {
  const {render} = await mount({status:async()=>({...status,books:[book]}), tags:async()=>({}),
    chapterView:async()=>content, insightView:async()=>desk, ...remote});
  await firstLoad(render); await settle();
  button(render(),name).props.onClick(); render(); await settle();
  return render;
}

test("复盘侧栏：双击只写一条，保存冲突保留说明，未提交时不能刷新或跳页", async () => {
  let calls = 0, release;
  const render = await openInsights({saveDecision:async(_,opts)=>{
    calls++;
    if (opts.version) throw Error("另一面板已保存");
    return new Promise(resolve=>{ release=()=>resolve({...group,...opts,version:1}); });
  }});
  const save = button(render(),"加入待改").props.onClick;
  const pending = save(); await save();
  assert.equal(calls,1);
  assert.equal(button(render(),"修改清单").props.disabled,true);
  release();await pending;
  button(render(),"编辑决定").props.onClick();
  const note=()=>render().find(e=>e.props["aria-label"]==="修改说明");
  change(note(),"补上伏笔");
  for(const key of ["返回作品","刷新","日报"])assert.ok(button(render(),key).props.disabled);
  await button(render(),"保存决定").props.onClick();
  assert.match(visible(render()),/另一面板已保存/);
  assert.equal(note().props.value,"补上伏笔");
});

test("复盘侧栏：从清单点原句再返回，保留已展开的依据和历史筛选", async t => {
  const frame=globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame=fn=>fn();
  t.after(()=>{if(frame)globalThis.requestAnimationFrame=frame;else delete globalThis.requestAnimationFrame;});
  const item={...reviewRow,...group,version:1,state:"keep",stale:"前文已改稿",note:"旧记录"};
  const render=await openInsights({insightView:async()=>({...desk,decisions:[item]}),
    decisionSource:async(_,opts)=>{assert.equal(opts.id,"g");assert.equal(opts.index,0);return {content:"等潮汐",range:[1,3]};}
  },"修改清单");
  change(select(render(),"筛选清单"),"history");
  button(render(),"查看 1 条依据").props.onClick();
  await button(render(),"定位甲的原句 1").props.onClick();
  assert.equal(render().find(x=>x.tag==="mark").children[0],"潮汐");
  button(render(),"返回反馈").props.onClick();
  assert.equal(select(render(),"筛选清单").props.value,"history");
  assert.equal(button(render(),"收起 1 条依据").props["aria-expanded"],true);
  assert.ok(button(render(),"定位甲的原句 1"));
});

test("复盘侧栏：切章等待期间不再展示或提交旧段落，失败后可重试", async () => {
  let attempts=0, reject;
  const next={...reviewRow,chapterId:"c2",number:2};
  const render=await openInsights({insightView:async(_,opts)=>{
    if(opts.chapterId==="c2" && ++attempts===1)return new Promise((_,fail)=>{reject=fail;});
    return {...desk,rows:[reviewRow,next],groups:opts.chapterId==="c1"?[group]:[]};
  }});
  change(select(render(),"复盘章节"),"c2");
  assert.equal(button(render(),"加入待改"),undefined);
  reject(Error("读取暂时失败"));await settle();
  button(render(),"重试").props.onClick();render();await settle();
  assert.equal(select(render(),"复盘章节").props.value,"c2");
  assert.match(visible(render()),/没有段评/);
  assert.equal(button(render(),"加入待改"),undefined);
});

const effectItem = { ...reviewRow, ...group, note:"说明", state:"todo", id:"saved", version:1, stale:"本章已改稿" };
const effectDesk = { ...desk, decisions:[effectItem], rows:[{ ...reviewRow, revision:2 }] };
const effectRow = { id:"r1", name:"甲", active:true, before:{ ...voice, segments:[] }, after:null, changes:[], delta:null };
const effectData = {
  rows:[effectRow], counts:{reviewed:0,total:1,paired:0}, item:effectItem, old:{revision:1}, current:{revision:2},
  stamp:"snapshot", paragraph:null, check:null, history:[],
};
test("改稿效果侧栏：入口传入清单和当前目标，缺评只能先邀请，查看不调用模型", async () => {
  let calls=0, payload;
  const render=await openInsights({insightView:async()=>effectDesk, effectView:async(_,query)=>{
    payload=query; return effectData;
  },trialStep:async()=>{calls++;}},"改稿效果");
  button(render(),"追踪这项").props.onClick();render();await settle();
  assert.equal(payload.bookId,"mist");assert.equal(payload.id,"saved");
  assert.equal(payload.chapterId,"c1");assert.equal(payload.revision,2);
  assert.ok(button(render(),"记录结论").props.disabled);
  assert.ok(button(render(),"邀请原读者复评 · 1 人"));
  assert.match(visible(render()),/暂无原读者的新稿反馈/);
  assert.equal(calls,0);
});

test("改稿效果侧栏：结论连点只交一次，冲突保留复核说明", async () => {
  let calls=0, reject;
  const render=await openInsights({insightView:async()=>effectDesk,effectView:async()=>({
    ...effectData, rows:[{...effectRow, after:effectRow.before, delta:0}],counts:{total:1,reviewed:1,paired:1},
  }),saveEffect:async(_,data)=>{
    calls++;assert.equal(data.stamp,"snapshot");assert.equal(data.version,1);
    return new Promise((_,fail)=>{reject=fail;});
  }},"改稿效果");
  button(render(),"追踪这项").props.onClick();render();await settle();
  button(render(),"记录结论").props.onClick();
  assert.equal(button(render(),"保存结论").props.disabled,true);
  const draft=()=>render().find(node=>node.props["aria-label"]==="复核说明");
  change(select(render(),"复核结论"),"partial");change(draft(),"留住读者了");
  assert.ok(button(render(),"刷新").props.disabled);
  const send=button(render(),"保存结论").props.onClick;
  const task=send(); await send();assert.equal(calls,1);
  reject(Error("其他窗口已更新"));await task;
  assert.equal(draft().props.value,"留住读者了");
  assert.match(visible(render()),/其他窗口已更新/);
});
