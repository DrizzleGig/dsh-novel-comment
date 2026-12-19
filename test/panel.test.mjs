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
  let factory, Panel;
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
    inject: (_, fn) => fn({ effect, get: () => ({register(){}}),
      slots: { inject: (_, f) => f(), register: (x, component) => {
        if (x.name === "sidebar.right.pane.tab") Panel = component;
      } } }),
  });
  return instance;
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
  assert.ok((await service.status(id)).recentRatings.some(r => r.segments[0]?.quote === "第二段唯一引用"));
  const waiting = new Remote({ typert: {register(){}}, agents: {get: () => null} });
  assert.deepEqual(await waiting.status(id), { sessionPending: true });
  await assert.rejects(waiting.rateChapter(id, rate), /尚未加载/);
});

const status = { readers: [{ id: "r1", name: "甲" }, { id: "r2", name: "乙" }], books: [],
  quota: { tokens: 123, maxTokens: 1000 }, modelConfigured: true };
const visible = ui => ui.flatMap(x => x.children.filter(s => typeof s === "string")).join("\n");
const button = (ui, name) => ui.find(x => x.tag === "button" && x.children.includes(name));
const firstLoad = async render => { render(); await settle(); return render(); };

test("面板读取 DSH value、旧 data 与直接结果，拒绝畸形响应并显示业务错误", async () => {
  for (const response of [{ok:true, value:status}, {ok:true, data:status}, status]) {
    const { render } = await mount({ status: async () => response, tags: async () => ({}) });
    const ui = visible(await firstLoad(render));
    assert.match(ui, /token 123\/1000/);
    assert.match(ui, /真实模型评审本章/);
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
