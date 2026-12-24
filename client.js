window.__ModuleLoader__.load({
  id: "dsh-novel-comment",
  factory(require) {
    const React = require("react");
    const h = React.createElement;

    /* remote contract mirrors lib/remote-contract.js */
    const scalar = (v) => ({ parse: (x) => { v(x); return x; }, safeParse: (x) => { try { v(x); return { success: true, data: x }; } catch (e) { return { success: false, error: e }; } } });
    const sid = scalar((v) => { if (typeof v !== "string" || !v) throw new Error("bad sessionId"); });
    const obj = scalar((v) => { if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad options"); });
    const res = scalar((v) => { if (!v || typeof v !== "object") throw new Error("bad result"); });
    const codec = (t, s) => ({ mode: "strict", typeSymbol: t, create: () => s });
    const param = (n, s) => ({ name: n, wire: n, source: "json", codec: codec(n, s) });
    const invoke = (m, ps) => ({ id: `dsh-novel-comment#readerPanel/${m}`, namespace: "readerPanel", service: "readerPanel", method: m, invocation: { kind: "direct" }, parameters: [param("sessionId", sid), ...ps], result: codec("ReaderResult", res) });
    const REMOTE = { package: "dsh-novel-comment", descriptors: [
      invoke("status", []), invoke("chapterView", [param("options", obj)]), invoke("createReader", [param("options", obj)]), invoke("importChapter", [param("options", obj)]),
      invoke("rateChapter", [param("options", obj)]), invoke("reviewChapter", [param("options", obj)]),
      invoke("revisionView", [param("options", obj)]), invoke("trialPlan", [param("options", obj)]), invoke("trialStep", [param("options", obj)]),
      invoke("insightView", [param("options", obj)]), invoke("saveDecision", [param("options", obj)]), invoke("decisionSource", [param("options", obj)]),
      invoke("effectView", [param("options", obj)]), invoke("saveEffect", [param("options", obj)]),
      invoke("report", [param("options", obj)]), invoke("discover", [param("options", obj)]),
      invoke("importUrl", [param("options", obj)]), invoke("tags", []), invoke("search", [param("options", obj)]),
      invoke("updateTaste", [param("options", obj)]), invoke("shelfAdd", [param("options", obj)]), invoke("comments", [param("options", obj)]),
    ] };

    const THEME_KEY = "dsh-novel-comment.theme";
    const THEMES = [
      { id: "paper", label: "纸白", bg: "#f5f6f4", card: "#ffffff", softer: "#e9f0ed", ink: "#192d2a", muted: "#546660", faint: "#74837d", line: "#dce4df", accent: "#126758", star: "#be790f", danger: "#a63933", ok: "#126758", warn: "#c58a3d", glow: "rgba(66,95,85,.06)", onAccent: "#ffffff" },
      { id: "cream", label: "米黄", bg: "#f8f1df", card: "#fffaf0", softer: "#f0e6cf", ink: "#3b3327", muted: "#665b4b", faint: "#837662", line: "#e4d7bb", accent: "#8a6134", star: "#c58a2e", danger: "#a75c52", ok: "#5c7d4f", warn: "#b5762f", glow: "rgba(138,97,52,.08)", onAccent: "#ffffff" },
      { id: "green", label: "护眼绿", bg: "#e9f1e4", card: "#f7fbf3", softer: "#dde9d6", ink: "#28372a", muted: "#566451", faint: "#73806b", line: "#cfdec6", accent: "#3f6b45", star: "#b8873a", danger: "#a05a52", ok: "#3f7a4c", warn: "#a9822f", glow: "rgba(63,107,69,.07)", onAccent: "#ffffff" },
      { id: "night", label: "夜间", bg: "#1f2327", card: "#272c31", softer: "#2f353b", ink: "#e8eae7", muted: "#a4aba3", faint: "#7d857e", line: "#3a4148", accent: "#7fb08a", star: "#d8b264", danger: "#d08a80", ok: "#88c79a", warn: "#d8a15a", glow: "rgba(127,176,138,.10)", onAccent: "#12201a" },
    ];
    const readTheme = () => {
      try {
        const saved = window.localStorage.getItem(THEME_KEY);
        return THEMES.some((t) => t.id === saved) ? saved : "paper";
      } catch { return "paper"; }
    };
    const palette = (id) => {
      const found = THEMES.find((t) => t.id === id) ?? THEMES[0];
      return { ...found, sans: '"Microsoft YaHei","PingFang SC",system-ui,sans-serif' };
    };
    const unwrap = (r) => {
      if (r?.ok === false) throw new Error(r.error?.message ?? r.message ?? "remote 调用失败");
      if (r?.ok === true && Object.hasOwn(r, "value")) return r.value;
      return r?.data ?? r;
    };
    const sessionRetryMs = [150, 300, 600, 1200, 2000, 3000, 4000, 5000];
    const SHADOW = "0 1px 3px rgba(28,51,45,.045)";
    const glyphs = {
      book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14M5 9l4 .5M5 12l4 .5M15 10l1.5 1.5L19 8",
      refresh: "M20 11a8 8 0 1 0-2 6M20 4v7h-7",
      add: "M5 12h14M12 5v14",
      user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
      arrow: "M4 12h16m-6-6 6 6-6 6",
      close: "m6 6 12 12M6 18 18 6",
      quote: "M4 9q0-4 5-5M4 9h6v7H4zM14 9q0-4 5-5M14 9h6v7h-6z",
      pen: "m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4",
      star: "m12 2.5 3 6.1 6.7 1-4.8 4.7 1.1 6.6-6-3.1-6 3.1 1.1-6.6-4.8-4.7 6.7-1Z",
      check: "m5 12 4 4L19 6",
    };
    const icon = (name, size = 16, fill = false) => h("svg", {
      "aria-hidden": true, viewBox: "0 0 24 24", width: size, height: size, fill: fill ? "currentColor" : "none",
      stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "none" },
    }, h("path", { d: glyphs[name] }));

    const css = `
      .nc-panel, .nc-panel * { box-sizing: border-box; min-width: 0 }
      .nc-panel button, .nc-panel input, .nc-panel textarea, .nc-panel select { line-height: 1.5; margin: 0 }
      .nc-panel button { display:inline-flex; align-items:center; justify-content:center; gap:5px; font:inherit }
      .nc-panel :is(input,select,textarea) { min-height:34px }
      .nc-panel :is(button,select,summary):not(:disabled) { cursor:pointer }
      .nc-panel :is(button,select):not(:disabled):hover { box-shadow:inset 0 0 0 1px var(--nc-accent) !important }
      .nc-panel button:active:not(:disabled) { filter:brightness(.93) }
      .nc-panel :is(button,input,textarea,select,summary):focus-visible, .nc-launch:focus-visible {
        outline:2px solid var(--nc-accent,currentColor); outline-offset:1px
      }
      .nc-panel :disabled { cursor: not-allowed !important; opacity:.58 }
      .nc-panel :is(input,textarea)::placeholder { color:var(--nc-muted); opacity:.85 }
      .nc-panel summary { color:var(--nc-muted); padding:5px 0; font-weight:500 }
      .nc-panel :is(button,summary,input,textarea,select) { scroll-margin-block:8px }
      .nc-panel .nc-short { display:none }
      .nc-panel .nc-brief-name { display:none }
      @container nc (max-width: 279px) {
        .nc-panel .nc-brief-name { display:inline }
        .nc-panel .nc-full-name { display:none }
      }
      @container nc (min-width: 488px) {
        .nc-panel .nc-context { display:grid; grid-template-columns: 1fr 1fr; column-gap:10px; align-items:start }
        .nc-panel .nc-context > :only-child { grid-column:span 2 }
      }
      .nc-panel .nc-tools { display:flex; align-items:center; gap:3px; margin-left:auto }
      .nc-panel .nc-fields { display:grid; grid-template-columns:1fr 1fr; gap:8px }
      .nc-panel .nc-row { display:flex; gap:6px; align-items:center; flex-wrap:wrap }
      .nc-panel .nc-fields label { font-size:12px; color:var(--nc-muted) }
      .nc-panel .nc-fields input { margin-top:4px }
      .nc-panel .nc-text { user-select:text; -webkit-user-select:text; cursor:text; white-space:pre-wrap; overflow-wrap:anywhere }
      .nc-panel .nc-text::selection { background:#bbe8dd; color:#162c29 }
      .nc-panel .nc-text mark { background:#f9d982; color:#33260e; border-radius:2px }
      @container nc (max-width: 379px) {
        .nc-panel .nc-long { display:none }
        .nc-panel .nc-short { display:inline }
        .nc-panel .nc-pad { padding:10px !important }
      }
      @container nc (max-width: 284px) {
        .nc-panel .nc-fields { grid-template-columns:1fr }
        .nc-panel .nc-hide-xs { display:none }
        .nc-panel .nc-tools { gap:0 }
      }
    `;
    // 标签目录随构建写入（源：src/reader/tags.ts）；remote.tags 可用时会刷新，不可用时界面仍显示完整标签。
    const EMBEDDED_TAGS = /* TAG_CATALOG_BEGIN */{"categories":[{"id":"world","label":"题材 / 世界观","tags":["都市","仙侠","玄幻","奇幻","科幻","末世","历史","武侠","悬疑","灵异","游戏","电竞","校园","职场","娱乐圈","年代","军事","体育","赛博","克苏鲁","灵气复苏"]},{"id":"plot","label":"剧情机制","tags":["系统流","穿越","重生","穿书","快穿","无限流","诸天万界","签到流","直播流","种田","经营","复仇","探案","升级","无敌流","扮猪吃虎","废柴逆袭","龙傲天","群像冒险","单元剧"]},{"id":"romance","label":"感情结构与角色","tags":["单女主","多女主","后宫","无 CP","双强","群像","师徒","青梅竹马","先婚后爱","追妻火葬场","破镜重圆","暗恋","甜宠","虐恋","宫斗","宅斗","豪门"]},{"id":"pace","label":"节奏与结构","tags":["快节奏","慢热","强钩子","日常向","主线推进","伏笔密集","短平快","长篇铺陈"]},{"id":"style","label":"语气与风格","tags":["爽文","轻松搞笑","温馨治愈","暗黑压抑","严肃","考据","对白密集","描写细腻","第一人称","多视角"]},{"id":"boundary","label":"内容边界（只作偏好，不作风评）","tags":["主角性别","感情线有无","暴力程度","悲剧结局","系统是否拟人","是否虐主","烂尾预警"]}],"aliases":{"末日":"末世","惊悚":"灵异","赛博朋克":"赛博","系统文":"系统流","面板流":"系统流","魂穿":"穿越","身穿":"穿越","轮回流":"无限流","副本流":"无限流","碾压流":"无敌流","藏拙":"扮猪吃虎","低调流":"扮猪吃虎","1v1":"单女主","宠文":"甜宠","女强":"双强","男强":"双强","爽":"爽文","搞笑":"轻松搞笑","治愈":"温馨治愈","黑暗":"暗黑压抑"}}/* TAG_CATALOG_END */;

    const makeStyles = (T) => ({
      root: { display: "flex", flexDirection: "column", container: "nc / inline-size", width: "100%", minHeight: 0, height: "100%", overflow: "hidden", background: T.bg, color: T.ink, fontFamily: T.sans, fontSize: 13, lineHeight: 1.55, overflowWrap: "anywhere", colorScheme: T.id === "night" ? "dark" : "light", "--nc-accent": T.accent, "--nc-muted": T.muted },
      head: { flex: "none", background: T.card, borderBottom: `1px solid ${T.line}`, padding: "8px 12px 0" },
      title: { fontWeight: 650, fontSize: 14, display: "flex", gap: 6, alignItems: "center", color: T.ink },
      sub: { color: T.muted, fontSize: 12, lineHeight: 1.65 },
      iconBtn: { border: "none", background: "transparent", color: T.muted, borderRadius: 7, padding: 5, fontSize: 12, fontFamily: T.sans, minHeight: 30, minWidth: 30 },
      tabs: { display: "flex", gap: 2, marginTop: 3 },
      tab: (on) => ({ flex: 1, border: 0, borderBottom: `2px solid ${on ? T.accent : "transparent"}`, background: "transparent", color: on ? T.accent : T.muted, padding: "7px 0", fontSize: 13, fontWeight: on ? 650 : 400, fontFamily: T.sans }),
      card: { background: T.card, border: `1px solid ${T.line}`, borderRadius: 12, padding: 13, marginBottom: 10, boxShadow: SHADOW },
      label: { color: T.muted, fontSize: 12, margin: "10px 0 5px" },
      input: { width: "100%", border: `1px solid ${T.line}`, borderRadius: 7, padding: "7px 8px", fontSize: 13, fontFamily: T.sans, background: T.card, color: T.ink },
      row: { display: "flex", gap: 6, alignItems: "center" },
      primary: { border: 0, background: T.accent, color: T.onAccent, borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 600, fontFamily: T.sans, minHeight: 35 },
      ghost: { border: `1px solid ${T.line}`, background: T.card, color: T.ink, borderRadius: 8, padding: "6px 10px", fontSize: 12.5, fontFamily: T.sans, minHeight: 33 },
      star: (on) => ({ border: 0, background: "transparent", color: on ? T.star : T.faint, borderRadius: 6, padding: 4, width: 32, height: 34 }),
      chip: { display: "inline-block", fontSize: 11.5, padding: "3px 8px", borderRadius: 6, background: T.softer, color: T.muted, marginRight: 4 },
      error: { color: T.danger, whiteSpace: "pre-wrap", marginBottom: 8 },
      empty: { color: T.muted, fontSize: 12.5, padding: "12px 0", lineHeight: 1.6 },
      avatar: (on) => ({ width: 28, height: 28, borderRadius: "50%", flex: "none", background: on ? T.accent : T.softer, color: on ? T.onAccent : T.muted, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600 }),
      readerBtn: (on) => ({ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", border: `1px solid ${on ? T.accent : T.line}`, background: on ? T.glow : T.card, borderRadius: 10, padding: "8px 10px", cursor: "pointer", fontFamily: T.sans, color: T.ink, marginBottom: 6 }),
    });

    /** 六类标签选择器：喜好/雷点两种模式，支持别名搜索与自定义标签 */
    function TagPicker({ S, T, catalog, liked, disliked, onLiked, onDisliked }) {
      const [mode, setMode] = React.useState("liked");
      const [query, setQuery] = React.useState("");
      const [custom, setCustom] = React.useState("");
      const categories = Array.isArray(catalog?.categories) ? catalog.categories : [];
      const aliases = catalog?.aliases ?? {};
      const selected = mode === "liked" ? liked : disliked;
      const setSelected = mode === "liked" ? onLiked : onDisliked;
      const q = query.trim().toLowerCase();
      const aliasNames = (tag) => Object.entries(aliases).filter(([, v]) => v === tag).map(([k]) => k);
      const toggle = (tag) => {
        if (selected.includes(tag)) return setSelected(selected.filter(t => t !== tag));
        if (selected.length >= 24) return;
        setSelected([...selected, tag]);
        if (mode === "liked") onDisliked(disliked.filter(t => t !== tag));
        else onLiked(liked.filter(t => t !== tag));
      };
      const addCustom = () => {
        const value = custom.trim();
        if (!value || selected.length >= 24) return;
        const canonical = Object.entries(aliases).find(([k]) => k.toLowerCase() === value.toLowerCase())?.[1];
        const next = canonical ?? value;
        if (!selected.includes(next)) toggle(next);
        setCustom("");
      };
      const chip = (tag) => {
        const on = selected.includes(tag);
        const alias = aliasNames(tag);
        return h("button", {
          key: tag, type: "button", "aria-pressed": on, disabled: !on && selected.length >= 24, onClick: () => toggle(tag),
          title: alias.length ? `别名：${alias.join(" / ")}` : tag,
          style: { ...S.chip, cursor: "pointer", minHeight: 28, marginBottom: 2, border: `1px solid ${on ? T.accent : "transparent"}`, background: on ? T.accent : T.softer, color: on ? T.onAccent : T.muted },
        }, tag);
      };
      const visible = categories
        .map((category) => ({ ...category, tags: category.tags.filter((tag) => !q || tag.toLowerCase().includes(q) || aliasNames(tag).some((alias) => alias.toLowerCase().includes(q))) }))
        .filter((category) => !q || category.tags.length > 0);
      return h("div", null,
        h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", marginBottom: 6 } },
          h("button", { type: "button", onClick: () => setMode("liked"), style: { ...S.ghost, padding: "3px 10px", background: mode === "liked" ? T.accent : T.card, color: mode === "liked" ? T.onAccent : T.ink, border: `1px solid ${mode === "liked" ? T.accent : T.line}` } }, `喜好 ${liked.length}`),
          h("button", { type: "button", onClick: () => setMode("disliked"), style: { ...S.ghost, padding: "3px 10px", background: mode === "disliked" ? T.danger : T.card, color: mode === "disliked" ? T.onAccent : T.ink, border: `1px solid ${mode === "disliked" ? T.danger : T.line}` } }, `雷点 ${disliked.length}`),
          h("input", { "aria-label": "搜标签或别名", style: { ...S.input, flex: "1 1 110px", padding: "5px 8px" }, value: query, onChange: (e) => setQuery(e.target.value), placeholder: "搜标签或别名" })),
        h("div", { style: { fontSize: 11, color: T.muted, marginBottom: 5 } }, selected.length >= 24 ? "已选满 24 个，取消后可继续添加" : mode === "liked" ? "点标签加入「喜好」；找书时按喜好匹配" : "点标签加入「雷点」；找书时硬排除"),
        h("div", { style: { maxHeight: 190, overflowY: "auto", border: `1px solid ${T.line}`, borderRadius: 10, padding: 8, background: T.card } },
          categories.length === 0
            ? h("div", { style: { ...S.empty, padding: 4 } }, "标签目录为空，点右上角刷新")
            : visible.map((category) => h("div", { key: category.id, style: { marginBottom: 6 } },
                h("div", { style: { fontSize: 11, color: T.muted, margin: "2px 0 4px" } }, category.label),
                h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } }, category.tags.map(chip)))),
          q && visible.length === 0 ? h("div", { style: { ...S.empty, padding: 4 } }, `没有匹配「${query}」的标签，可以自己加一个`) : null),
        h("div", { style: { display: "flex", gap: 4, marginTop: 6 } },
          h("input", { style: { ...S.input, flex: 1, padding: "5px 8px" }, value: custom, onChange: (e) => setCustom(e.target.value), placeholder: "自定义标签（回车添加）", onKeyDown: (e) => { if (e.key === "Enter" && !e.nativeEvent?.isComposing && e.keyCode !== 229) { e.preventDefault(); addCustom(); } } }),
          h("button", { type: "button", style: S.ghost, disabled: !custom.trim() || selected.length >= 24, onClick: addCustom }, "添加")),
        selected.length
          ? h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 } }, selected.map((tag) => h("button", { key: `sel-${tag}`, type: "button", onClick: () => toggle(tag), style: { ...S.chip, cursor: "pointer", background: T.glow, color: T.ink, border: `1px solid ${T.line}` } }, `${tag} ×`)))
          : null);
    }

    // 用两版中都唯一的未修改句子作锚点，无可靠锚点时合并相邻改动。
    function revisionChanges(before, after) {
      if (before === after) return [];
      const lines = text => text.match(/[^。！？\n]+[。！？]?|[。！？]|\n+/gu) ?? [];
      const positions = parts => {
        const map = new Map();
        parts.forEach((part, i) => { if (part.trim()) map.set(part, map.has(part) ? -1 : i); });
        return map;
      };
      const a = lines(before), b = lines(after);
      const oldIndex = positions(a), newIndex = positions(b);
      const changes = [];
      let startA = 0, startB = 0;
      const flush = (i, j) => {
        const left = a.slice(startA, i).join(""), right = b.slice(startB, j).join("");
        if (left !== right) changes.push(changedRegion(left, right));
        startA = i + 1; startB = j + 1;
      };
      a.forEach((part, i) => {
        const j = newIndex.get(part);
        if (i === oldIndex.get(part) && j >= startB) flush(i, j);
      });
      flush(a.length, b.length);
      return changes;
    }

    function changedRegion(before, after) {
      const a = Array.from(before), b = Array.from(after);
      let first = 0, last = 0;
      while (first < a.length && a[first] === b[first]) first++;
      while (last < Math.min(a.length, b.length) - first && a.at(-last - 1) === b.at(-last - 1)) last++;
      return [a, b].map(chars => {
        const end = chars.length - last;
        return {
          lead: (first > 42 ? "…" : "") + chars.slice(Math.max(0, first - 42), first).join(""),
          middle: chars.slice(first, end).join(""),
          tail: chars.slice(end, end + 42).join("") + (last > 42 ? "…" : ""),
        };
      });
    }

    function RevisionPane({ S, T, target, readerId, readers, remote, sessionId, decision, dropLabels, trial, configured, fixed }) {
      const [before, setBefore] = React.useState(target.revision - 1);
      const [who, setWho] = React.useState(readerId);
      const [source, setSource] = React.useState("");
      const [result, setResult] = React.useState(null);
      const [retry, setRetry] = React.useState(0);
      const key = JSON.stringify([target, who, before, source, retry]);
      React.useEffect(() => {
        if (fixed) return;
        let ignore = false;
        (async () => {
          try {
            const data = unwrap(await remote.revisionView(sessionId, { ...target, readerId: who, before, source }));
            if (!ignore) setResult({ key, data });
          } catch (error) {
            if (!ignore) setResult({ key, error: String(error.message || error) });
          }
        })();
        return () => { ignore = true; };
      }, [key, remote, sessionId, fixed]);
      const current = fixed ? { data: fixed } : result?.key === key ? result : null;
      const data = current?.data;
      const changes = React.useMemo(() => data ? revisionChanges(data.before.content, data.after.content) : [], [data]);
      const [position, setPosition] = React.useState(0);
      React.useEffect(() => { setPosition(0); }, [before]);
      const cursor = Math.max(0, Math.min(position, changes.length - 1));
      const side = (version, index) => {
        const rating = version.rating, change = changes[cursor]?.[index];
        const color = index ? T.accent : T.muted;
        return h("section", { key: index, style: { ...S.card, borderTop: `3px solid ${color}` } },
          h("div", { className: "nc-row" },
            h("strong", { style: { color } }, `${index ? "当前" : "改前"} · 第 ${version.revision} 版`),
            rating ? h("span", { style: { ...S.chip, marginLeft: "auto" } }, rating.source) : null),
          h("div", { style: { ...S.sub, marginTop: 4 } }, version.title || "旧版未记录标题"),
          rating ? h(React.Fragment, null,
            h("div", { className: "nc-row", style: { marginBlock: 7 } },
              icon("star", 15, true), h("strong", null, rating.stars + " 星"),
              h("span", { style: { color: rating.status === "drop" ? T.danger : T.accent } }, decision(rating.status)),
              rating.reason ? h("span", { style: S.sub }, dropLabels[rating.reason]) : null),
            h("div", { style: { lineHeight: 1.75 } }, rating.comment),
            rating.segments.map((seg, i) => h("div", { key: i, style: { padding: "6px 9px", marginTop: 8, background: T.glow, borderLeft: `2px solid ${color}` } },
              h("div", { style: S.sub }, "「" + seg.quote + "」"), seg.comment))) :
            h("div", { style: S.empty }, index ? "当前版暂无对应的有效评分。" : "这一版没有对应的历史评分。"),
          change ? h("div", { key: cursor }, h("div", { style: S.label }, `正文变动 · ${cursor + 1}/${changes.length}`),
            h("div", { className: "nc-text", style: { lineHeight: 1.8, maxHeight: 165, overflowY: "auto" } },
              change.lead, h("mark", { style: index ? { background: "#bfe9d8", color: "#173a2c" } : {} }, change.middle || "〔此处为空〕"), change.tail)) : null,
          h("details", { style: { marginTop: 8 } }, h("summary", null, "展开第 " + version.revision + " 版全文"),
            h("div", { className: "nc-text", style: { lineHeight: 1.9, maxHeight: 280, overflowY: "auto" } }, version.content)));
      };
      return h(React.Fragment, null,
        h("div", { style: S.card },
          fixed ? h("strong", null, fixed.name + " · 清单记录与当前稿") : h("div", { className: "nc-fields" },
            h("label", null, "对照读者", h("select", { style: S.input, value: who, "aria-label": "对照读者",
              onChange: e => { setWho(e.target.value); setSource(""); } },
              readers.map(r => h("option", { key: r.id, value: r.id }, r.name)))),
            h("label", null, "改前版本", h("select", { style: S.input, value: before, "aria-label": "改前版本",
              onChange: e => { setBefore(Number(e.target.value)); setSource(""); } },
              Array.from({ length: target.revision - 1 }, (_, i) => target.revision - 1 - i).map(n =>
                h("option", { key: n, value: n }, `第 ${n} 版`))))),
          data?.sources.length > 1 || source ? h("select", { style: { ...S.input, marginTop: 8 }, value: source, "aria-label": "评分来源",
            onChange: e => setSource(e.target.value) },
            h("option", { value: "" }, "自动匹配同一来源"),
            (data?.sources ?? [source]).map(s => h("option", { key: s, value: s }, "只看" + s))) : null,
          !current ? h("div", { role: "status", style: S.empty }, "正在核对两个版本…") :
          current.error ? h("div", { role: "alert", style: S.error }, current.error,
            h("button", { type: "button", style: S.ghost, onClick: () => setRetry(n => n + 1) }, "重试读取")) :
          h("div", { role: "status", style: { marginTop: 12 } },
            data.delta === null ? h("strong", null, "还不能比较星级") :
              h("div", { className: "nc-row" },
                h("strong", { style: { fontSize: 16, color: T.accent } }, data.delta ? `${data.delta > 0 ? "+" : ""}${data.delta} 星` : "星级持平"),
                h("span", null, decision(data.before.rating.status)), icon("arrow", 14), h("span", null, decision(data.after.rating.status))),
            h("div", { style: { ...S.sub, marginTop: 4, color: data.changes.length ? T.danger : T.muted } },
              data.changes.length ? data.changes.join("、") + "，分差不能只归因于改稿。" :
              data.delta === null ? "缺少一侧反馈，可先看正文变化。" : fixed ? "旧评取自这条清单，当前稿取这位读者最新有效反馈。" : "同一读者，两侧各取对应版本的最近一次评分。"),
            changes.length > 1 ? h("div", { className: "nc-row", style: { marginTop: 8, justifyContent: "space-between" } },
              h("button", { type: "button", style: S.ghost, disabled: cursor === 0, onClick: () => setPosition(cursor - 1) }, "上一处"),
              h("span", { style: S.sub }, `${cursor + 1} / ${changes.length} 处`),
              h("button", { type: "button", style: S.ghost, disabled: cursor + 1 >= changes.length, onClick: () => setPosition(cursor + 1) }, "下一处")) :
              h("div", { style: S.sub }, changes.length ? "高亮显示变动范围，相邻修改可能合并显示。" : "两版正文相同。"),
            !data.after.rating && configured && source !== "手评" ? h("button", { type: "button", style: { ...S.ghost, marginTop: 8 },
              onClick: () => trial(who) }, "预览当前版试读", icon("arrow", 14)) : null)),
        data ? h("div", { className: "nc-context" }, side(data.before, 0), side(data.after, 1)) : null,
        h("div", { style: S.sub }, "历史评分只供对照。查看不会调用模型，也不会恢复旧评或把它计入日报。"));
    }

    function TrialPane({ S, T, readers, target, initial, sessionId, remote, busy, run, load, top, clearReport, decision, compare, configured, inspect, returnEffect }) {
      const [ids, setIds] = React.useState(() => Array.isArray(initial) ? initial : [initial]);
      const [plan, setPlan] = React.useState(null);
      const [progress, setProgress] = React.useState([]);
      const [running, setRunning] = React.useState(false);
      const [stopping, setStopping] = React.useState(false);
      const [summary, setSummary] = React.useState("");
      const stop = React.useRef(false);
      const mounted = React.useRef(true);
      React.useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; stop.current = true; };
      }, []);
      const preview = selected => run(async () => {
        setPlan(null);
        setIds(selected);
        const next = unwrap(await remote.trialPlan(sessionId, { ...target, readerIds: selected }));
        if (!mounted.current) return;
        setPlan(next); setSummary(""); setProgress([]); top();
      });
      const execute = () => run(async () => {
        if (!plan?.count || !configured) return;
        stop.current = false;
        setRunning(true); setStopping(false); setPlan(null); top();
        let done = 0;
        const rows = plan.rows.map(row => ({ ...row, state: row.steps.length ? "等待" : row.note, done: 0 }));
        const update = () => { if (mounted.current) setProgress(rows.map(row => ({ ...row }))); };
        update();
        try {
          for (const row of rows) {
            for (const step of row.steps) {
              if (stop.current) break;
              row.state = `正在试读第 ${step.number} 章`;
              update();
              try {
                const result = unwrap(await remote.trialStep(sessionId, { ...target, readerId: row.id, stamp: step.stamp }));
                done++; row.done++;
                row.result = result;
                row.state = `已读到第 ${result.number} 章`;
              } catch (error) {
                row.failed = true;
                row.state = `第 ${step.number} 章未完成 · ${String(error.message || error)}`;
                break;
              } finally { update(); }
            }
          }
        } finally {
          if (mounted.current) {
            const failed = rows.filter(row => row.failed).length;
            const state = stop.current && done < plan.count ? "已暂停" : failed ? "部分未完成" : "本次试读已完成";
            setSummary(`${state} · ${done}/${plan.count} 次`);
            setRunning(false); setStopping(false); clearReport();
            await load();
          }
        }
      });
      const choices = readers.filter(r => r.status === "active");
      const range = row => {
        const last = row.steps.at(-1)?.number;
        if (!last) return row.note;
        const span = last === row.start ? `第 ${last} 章` : `第 ${row.start}–${last} 章`;
        return `${span} · ${row.steps.length} 次`;
      };
      const waiting = progress.some(row => row.done < row.steps.length);
      const change = selected => { setIds(selected); setPlan(null); setSummary(""); setProgress([]); };
      const full = { ...S.primary, width: "100%", marginTop: 10 };
      if (plan) return h("div", { style: S.card },
        h("div", { className: "nc-row" }, h("strong", { style: S.title }, "核对试读范围"),
          h("button", { type: "button", style: { ...S.iconBtn, marginLeft: "auto" }, disabled: busy, onClick: () => change(ids) }, "重新选择")),
        h("div", { style: { ...S.sub, marginBlock: 8 } }, `读到第 ${plan.goal} 章 · ${plan.model || "未配置模型，仅预览"}`),
        plan.rows.map(row => h("div", { key: row.id, style: { borderTop: `1px solid ${T.line}`, paddingBlock: 9 } },
          h("strong", null, row.name), h("div", { style: S.sub }, range(row)),
          row.steps.length && row.note ? h("div", { style: { ...S.sub, color: T.danger } }, row.note) : null)),
        plan.count ? h("div", { style: { borderRadius: 9, padding: 10, background: T.softer } },
          h("strong", null, `预计 ${plan.count} 次调用 · 正文合计 ${plan.words} 字`),
          h("div", { style: { ...S.sub, marginTop: 5 } }, `按人依次发送章节、读者人设和前文记忆。格式修复最多增加到 ${plan.maxCalls} 次，消耗模型配额，可能产生费用。`)) :
          h("div", { style: S.empty }, "没有需要或可以执行的章节，不会调用模型。"),
        plan.count && configured && plan.model ? h("button", { type: "button", disabled: busy, style: full, onClick: execute }, "确认开始试读") :
          !configured || !plan.model ? h("p", { style: S.sub }, "启用试读请配置 READER_LLM_BASE_URL 和 READER_LLM_MODEL 后重启 DSH。") : null);
      if (progress.length) return h("div", { style: S.card },
        h("div", { role: "status", style: S.title }, running ? "正在集中试读" : summary),
        running ? h("button", { type: "button", style: { ...S.ghost, marginBlock: 8 }, disabled: stopping,
          onClick: () => { stop.current = true; setStopping(true); } }, stopping ? "本章完成后暂停" : "暂停后续试读") : null,
        progress.map(row => h("div", { key: row.id, style: { marginTop: 9, borderTop: `1px solid ${T.line}`, paddingTop: 9 } },
          h("strong", null, row.name),
          h("div", { style: { ...S.sub, color: row.failed ? T.danger : T.muted } }, row.state === "等待" && !running ? "尚未开始" : row.state),
          row.result ? h("div", { style: { marginTop: 5 } },
            `第 ${row.result.number} 章 · ${row.result.stars} 星 · ${decision(row.result.status)}`,
            h("div", { style: S.sub }, row.result.comment)) : null,
          row.note && row.steps.length ? h("div", { style: S.sub }, row.note) : null,
          !running && row.failed ? h("button", { type: "button", disabled: busy, style: S.ghost, onClick: () => preview([row.id]) }, "单独重试 · " + row.name) : null,
          !running && !returnEffect && target.revision > 1 && row.result?.number === target.number ? h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => compare(row.id) }, "对照 · " + row.name) : null)),
        !running && waiting ? h("button", { type: "button", style: full, disabled: busy, onClick: () => preview(ids) }, "预览剩余试读") : null,
        !running && progress.some(row => row.result) ? h("button", { type: "button", style: full, disabled: busy,
          onClick: () => returnEffect ? returnEffect() : inspect("groups") }, returnEffect ? "查看复评结果" : "复盘试读反馈") : null,
        !running ? h("button", { type: "button", style: { ...S.ghost, marginTop: 8, width: "100%" }, disabled: busy, onClick: () => change(ids) }, "重新选择") : null,
        h("p", { style: S.sub }, "完成一章即保存。重新预览会跳过已成功的章节，失败的请求也可能消耗配额。"));
      return h("div", { style: S.card },
        h("div", { className: "nc-row" }, h("strong", null, `已选 ${ids.length} 位读者`),
          h("button", { type: "button", disabled: busy, style: { ...S.iconBtn, marginLeft: "auto" },
            onClick: () => change(ids.length === choices.length ? [] : choices.map(r => r.id)) },
            ids.length === choices.length ? "清空选择" : "全选可用读者")),
        h("p", { style: S.sub }, configured ? "每人从未读的第一章开始，最多读到当前章。预览不调用模型。" : "当前没有配置模型。可以选择读者，预览补读范围和预计调用次数。"),
        readers.map(r => {
          const checked = ids.includes(r.id);
          return h("button", { type: "button", key: r.id, disabled: busy || r.status !== "active", style: S.readerBtn(checked),
            "aria-pressed": checked, "aria-label": "选择" + r.name, onClick: () => change(checked ? ids.filter(id => id !== r.id) : [...ids, r.id]) },
            h("span", { style: S.avatar(checked) }, checked ? icon("check") : r.name.slice(0, 1)),
            h("span", { style: { flex: 1 } }, r.name),
            h("span", { style: S.sub }, r.status !== "active" ? "已停用" : checked ? "已选" : "选择"));
        }),
        h("button", { type: "button", style: full, disabled: busy || !ids.length, onClick: () => preview(ids) }, "预览试读范围", icon("arrow")));
    }

    const sections = [["groups", "争议段落", "段落"], ["loss", "读者流失", "流失"], ["list", "修改清单", "清单"], ["effects", "改稿效果", "效果"]];
    const labels = { todo: "待改", keep: "保留", done: "已处理" };
    function insightNav(S, T, active, onPick, disabled) {
      return h("nav", { "aria-label": "试读复盘", style: { ...S.row, gap: 2, padding: 3, borderRadius: 10,
        ...(active ? { position: "sticky", top: 0, zIndex: 1, boxShadow: "0 -14px " + T.bg + ", 0 4px 8px " + T.glow } : {}),
        border: "1px solid " + T.line, background: T.card, marginBottom: 10 } },
      sections.map(([key, name, short]) => h("button", { key, type: "button", disabled, "aria-label": name, title: name,
        "aria-pressed": active === key, onClick: () => onPick(key),
        style: { ...S.ghost, flex: 1, padding: "6px 1px", border: 0, fontWeight: 600,
          background: active === key ? T.softer : T.card, color: active && active !== key ? T.muted : T.accent } },
        h("span", { className: "nc-full-name" }, name), h("span", { className: "nc-brief-name" }, short))));
    }

    const verdicts = { resolved: "已解决", partial: "部分改善", open: "仍需修改", unclear: "证据不足" };

    function EffectPane(props) {
      const { S, T, track, sessionId, remote, decision, dropLabels, busy, run, top, setEditing, clearMessage,
        leave, explore, readers, scrollRef } = props;
      const { target, id } = track;
      const [who, setWho] = React.useState(track.who || "");
      const [screen, setScreen] = React.useState("main");
      const [draft, setDraft] = React.useState(null);
      const [result, setResult] = React.useState(null);
      const [retry, setRetry] = React.useState(0);
      const [quote, setQuote] = React.useState(null);
      const mark = React.useRef(null);
      const origin = React.useRef(null);
      const scroll = React.useRef(0);
      const resumeOffset = React.useRef(track.readerOffset);
      const key = JSON.stringify([sessionId, target, id, retry]);
      React.useEffect(() => {
        if (result?.key === key && result.data && resumeOffset.current != null && scrollRef.current) {
          scrollRef.current.scrollTop = resumeOffset.current;
          resumeOffset.current = null;
        }
      }, [result, key, scrollRef]);
      React.useEffect(() => {
        let cancelled = false;
        (async () => {
          try {
            const data = unwrap(await remote.effectView(sessionId, { ...target, id }));
            if (!cancelled) setResult({ key, data });
          } catch (e) {
            if (!cancelled) setResult({ key, error: String(e.message || e) });
          }
        })();
        return () => { cancelled = true; };
      }, [sessionId, remote, key]);
      React.useEffect(() => {
        const el = origin.current;
        if (el && mark.current) el.scrollTop += mark.current.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 3;
      }, [quote]);
      const btn = (name, onClick, style = S.ghost, extra = {}) =>
        h("button", { type: "button", onClick, style, disabled: busy, ...extra }, name);
      const action = { ...S.ghost, color: T.accent };
      const sub = { ...S.sub, marginTop: 6 };
      const go = dest => {
        if (dest !== "main") scroll.current = scrollRef.current?.scrollTop ?? 0;
        clearMessage(); setScreen(dest); top();
      };
      const back = () => {
        if (screen === "trial") setRetry(n => n + 1);
        setScreen("main"); setDraft(null); setEditing(false); setQuote(null);
        if (screen === "trial") top();
        else requestAnimationFrame(() => { if (scrollRef.current) scrollRef.current.scrollTop = scroll.current; });
      };
      const header = (title, onBack, label) => h("div", { className: "nc-row", style: { marginBottom: 9, justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 1, paddingBlock: 3, background: T.bg, boxShadow: "0 -14px " + T.bg } },
        h("strong", { style: S.title }, title), btn(label, onBack, action));
      const home = header("改稿效果", leave, track.backLabel);
      if (result?.key !== key) return h(React.Fragment, null, home, h("div", { role: "status", style: S.empty }, "正在核对原读者和两个版本…"));
      if (result.error) return h(React.Fragment, null, home, h("p", { role: "alert", style: S.error }, result.error),
        btn("重试读取", () => setRetry(n => n + 1)));
      const { rows, counts, item, old, current, check, history, paragraph } = result.data;
      const row = rows.find(r => r.id === who) ?? rows.find(r => r.before.status === "drop") ?? rows[0];
      const invite = rows.filter(r => r.active && !r.after);
      const all = rows.map(r => readers.find(reader => reader.id === r.id)).filter(Boolean);
      const context = "第 " + item.number + " 章 · " + item.title + " · " +
        (item.revision === current.revision ? "前文改稿，本章第 " + item.revision + " 版" : "第 " + item.revision + " 版 → 第 " + current.revision + " 版");
      const edit = () => {
        setDraft({ result: check?.result ?? "", note: check?.note ?? "" });
        setEditing(true); go("edit");
      };
      const save = () => run(async () => {
        const saved = unwrap(await remote.saveEffect(sessionId, { ...target, id, version: item.version, stamp: result.data.stamp, ...draft }));
        setResult({ key, data: { ...result.data, item: { ...item, version: saved.version }, check: saved.check } });
        back();
      }, "复核结论已保存，原清单状态不变");
      if (screen === "edit") return h("div", { style: S.card },
        h("strong", { style: S.title }, "记录复核结论"), h("p", { style: S.sub }, context),
        h("div", { style: { ...S.sub, marginBottom: 8 } }, item.note || item.voices[0].comment),
        h("select", { "aria-label": "复核结论", disabled: busy, style: S.input, value: draft.result,
          onChange: e => setDraft({ ...draft, result: e.target.value }) },
          h("option", { value: "", disabled: true }, "作者判断…"),
          Object.entries(verdicts).map(([key, name]) => h("option", { key, value: key }, name))),
        h("textarea", { "aria-label": "复核说明", maxLength: 500, value: draft.note, disabled: busy,
          style: { ...S.input, marginBlock: 9, minHeight: 105, resize: "vertical" }, placeholder: "哪处改动起效了？还需要验证什么？",
          onChange: e => setDraft({ ...draft, note: e.target.value }) }),
        h("div", { className: "nc-row" }, btn("保存结论", save, S.primary, { disabled: busy || !draft.result }),
          btn("取消复核", () => { clearMessage(); back(); })),
        h("div", { style: sub }, "已复评 " + counts.reviewed + "/" + counts.total + " 人。结论只对当前证据有效，离开前请保存。"));
      if (screen === "trial") return h(React.Fragment, null,
        header("原读者复评", back, "返回追踪"), h("p", { style: S.sub }, context),
        h(TrialPane, { ...props, initial: invite.map(r => r.id).slice(0, 8), readers: all, target, returnEffect: back }));
      if (screen === "compare") return h(React.Fragment, null,
        header("改稿对照", back, "返回追踪"),
        h(RevisionPane, { S, T, target, decision, dropLabels, readerId: row.id,
          fixed: { name: row.name, before: { ...old, rating: row.before }, after: { ...current, rating: row.after },
            changes: row.changes, delta: row.delta, sources: [] } }));
      if (screen === "quote" && quote) {
        const { range, manuscript, label, comment } = quote;
        return h("div", { style: S.card }, header(label + " · 第 " + manuscript.revision + " 版", back, "返回追踪"),
          h("div", { style: sub }, "第 " + item.number + " 章 · " + row.name),
          h("div", { ref: origin, className: "nc-text", tabIndex: 0, "aria-label": label + "正文",
            style: { maxHeight: 265, overflowY: "auto", fontSize: 14, lineHeight: 1.9, padding: 8, marginBlock: 8, background: T.glow } },
            manuscript.content.slice(0, range[0]), h("mark", { ref: mark }, manuscript.content.slice(...range)), manuscript.content.slice(range[1])),
          comment);
      }
      const description = r => {
        if (!r.after) return r.active ? "待复评" : "原读者不可用";
        if (item.paragraph === null) return r.sameReason ? "相同弃书原因" : "整章反馈";
        return r.again === null ? "原句已变或不唯一" : r.again ? "再评同段" : "未再评该段";
      };
      const line = (r, before) => {
        const data = before ? r.before : r.after;
        const label = before ? "改前" : "当前";
        const manuscript = before ? old : current;
        return h("div", { style: { marginTop: 9, paddingTop: 9, borderTop: "1px solid " + T.line } },
          h("div", { className: "nc-row" }, h("strong", null, label), h("span", { style: S.sub }, data ? data.source : "暂无有效反馈"),
            data ? h("span", { style: { ...S.chip, color: data.status === "drop" ? T.danger : T.accent } },
              data.stars + " 星 · " + decision(data.status)) : null,
            data?.reason ? h("span", { style: S.sub }, dropLabels[data.reason]) : null),
          data?.comment ? h("div", { style: { marginTop: 6 } }, data.comment) : null,
          data?.segments.map((seg, i) => h("div", { key: i, style: { marginTop: 7 } },
            btn("「" + seg.quote + "」", () => { setQuote({ label, manuscript, ...seg }); go("quote"); },
              { ...action, textAlign: "left", background: T.glow }, { "aria-label": "定位" + label + "原句 " + (i+1), disabled: busy || !seg.range }),
            !before && seg.paragraph === paragraph && seg.range ? h("span", { style: S.chip }, "同段") : null,
            h("div", { style: sub }, seg.comment))));
      };
      const score = n => n > 0 ? "+" + n + " 星" : n === 0 ? "星级持平" : n + " 星";
      const checked = c => h("div", { key: c.stamp, style: { marginBlock: 8 } },
        h("strong", { style: { color: T.accent } }, "第 " + c.revision + " 版 · " + verdicts[c.result]),
        h("div", { style: { ...S.sub, whiteSpace: "pre-wrap" } }, c.note));
      return h(React.Fragment, null, home,
        h("div", { style: S.card },
          h("div", { style: S.sub }, context),
          h("div", { style: { marginBlock: 7, fontWeight: 600, whiteSpace: "pre-wrap" } },
            item.note || (item.paragraph === null ? "整章反馈" : "「" + item.voices[0].locator.quote + "」")),
          h("div", { className: "nc-row" },
            h("strong", { style: { color: T.accent } }, "已复评 " + counts.reviewed + "/" + counts.total + " 人"),
            check ? h("span", { style: S.chip }, "作者 · " + verdicts[check.result]) : null),
          counts.reviewed ? h("div", { className: "nc-row", style: sub },
            h("span", null, "原弃书 " + counts.previousDrops + " 人"),
            h("strong", { style: { color: T.accent } }, "恢复追更 " + counts.recovered + " 人"),
            h("span", null, "仍弃书 " + counts.stillDropped + " 人"),
            h("strong", { style: { color: counts.newDrops ? T.danger : T.muted } }, "新弃书 " + counts.newDrops + " 人")) : null,
          h("div", { style: sub }, !counts.reviewed ? "暂无原读者的新稿反馈，先复评再判断效果。" :
            "意愿变化只统计同来源的 " + counts.paired + " 人。" +
            (item.paragraph === null ? "" : paragraph === null ? "旧引文无法唯一对应，请看两版意见。" :
            "新稿第 " + (paragraph + 1) + " 段有 " + counts.again + " 位原读者再评。")),
          invite.length ? btn("邀请原读者复评 · " + invite.length + " 人", () => go("trial"),
            { ...S.primary, width: "100%", marginTop: 8 }) : null,
          invite.length && !props.configured ? h("div", { style: sub }, "未配置模型，可先预览或返回作品手评。") : null),
        h("div", { style: S.card },
          h("div", { style: { ...S.title, marginBottom: 6 } }, "原读者反馈"),
          rows.map(r => btn(h(React.Fragment, null, h("span", { style: { textAlign: "left", flex: 1 } }, r.name,
            h("span", { style: { ...S.sub, display: "block" } }, decision(r.before.status) + " → " + (r.after ? decision(r.after.status) : "未评"))),
            h("span", { style: { ...S.sub, color: T.accent } }, description(r))), () => { setWho(r.id); clearMessage(); },
            S.readerBtn(row.id === r.id), { key: r.id, "aria-label": "追踪" + r.name, "aria-pressed": row.id === r.id })),
          h("div", { className: "nc-row", style: { marginTop: 10 } },
            h("strong", null, row.name), row.delta !== null ? h("strong", { style: { color: T.accent } }, score(row.delta)) : null,
            btn("对照两版", () => go("compare"), { ...action, marginLeft: "auto" })),
          row.changes.length ? h("div", { style: { ...sub, color: T.danger } }, row.changes.join("、") + "，不可单独归因于改稿。") : null,
          line(row, true), line(row, false),
          row.sameReason ? h("div", { style: sub }, "两次弃书原因相同，请核对具体意见。") : null,
          h("div", { style: sub }, "再评同段不代表仍在批评，未提及也不能证明已解决。"),
          h("div", { className: "nc-row", style: { marginTop: 10 } },
            btn("看新稿段评", () => explore("groups", row.id), action),
            btn("看流失轨迹", () => explore("loss", row.id), action))),
        h("div", { style: S.card },
          h("strong", { style: S.title }, "作者复核"),
          check ? checked(check) : h("p", { style: S.sub }, counts.reviewed ? "核对意见后记录这次改稿的效果。" : "至少一位原读者复评后可记录结论。"),
          btn(check ? "修改结论" : "记录结论", edit, S.primary, { disabled: busy || !counts.reviewed }),
          history.length ? h("details", { style: { marginTop: 7 } },
            h("summary", null, "历史结论 · " + history.length), h("div", { style: S.sub }, "稿件、说明或反馈已有变化。"), history.map(checked)) : null));
    }

    function InsightPane(props) {
      const { S, T, initialSection, target, remote, sessionId, decision, dropLabels, busy, run, top, scrollRef, setEditing, clearMessage } = props;
      const [tracking, setTracking] = React.useState(null);
      const [resume, setResume] = React.useState(null);
      const [scope, setScope] = React.useState("");
      const restore = React.useRef(null);
      const [section, setSection] = React.useState(initialSection);
      const [selected, setSelected] = React.useState(target);
      const [result, setResult] = React.useState(null);
      const [filter, setFilter] = React.useState("current");
      const [onlyShared, setOnlyShared] = React.useState(false);
      const [reader, setReader] = React.useState("");
      const [expanded, setExpanded] = React.useState("");
      const [opened, setOpened] = React.useState([]);
      const [detail, setDetail] = React.useState(null);
      const [draft, setDraft] = React.useState(null);
      const mark = React.useRef(null);
      const origin = React.useRef(null);
      const position = React.useRef(0);
      const bookId = target.bookId;
      React.useEffect(() => {
        let cancelled = false;
        (async () => {
          try {
            const data = unwrap(await remote.insightView(sessionId, { bookId, chapterId: selected.chapterId,
              revision: selected.revision, contextId: selected.contextId }));
            if (!cancelled) setResult({ selected, data });
          } catch (e) {
            if (!cancelled) setResult({ selected, error: e instanceof Error ? e.message : String(e) });
          }
        })();
        return () => { cancelled = true; };
      }, [sessionId, remote, selected, bookId]);
      React.useEffect(() => {
        if (result?.selected !== selected || !result.data || !restore.current || !scrollRef.current) return;
        const { offset, who, chapter } = restore.current;
        restore.current = null;
        if (offset != null) scrollRef.current.scrollTop = offset;
        if (who) {
          const exists = result.data.rows.some(c => c.responses.some(r => r.readerId === who));
          setReader(exists ? who : "");
          requestAnimationFrame(() => {
            const el = Array.from(scrollRef.current?.querySelectorAll("[data-loss]") || []).find(e => e.dataset.loss === chapter);
            el?.scrollIntoView({ block: "start" });
          });
        }
      }, [result, selected, scrollRef]);
      React.useEffect(() => {
        if (detail && mark.current && origin.current) {
          const pane = origin.current;
          pane.scrollTop += mark.current.getBoundingClientRect().top - pane.getBoundingClientRect().top - pane.clientHeight / 3;
        }
      }, [detail]);
      const btn = (name, onClick, style = S.ghost, props = {}) =>
        h("button", { type: "button", style, onClick, disabled: busy, ...props }, name);
      if (result?.selected !== selected) return h("div", { role: "status", style: S.empty }, "正在整理试读反馈…");
      if (result.error) return h("div", { role: "alert", style: S.card }, h("p", { style: S.error }, result.error),
        btn("重试", () => setSelected({ ...selected })));
      const { groups, decisions, rows, people, firstDrops, reasons } = result.data;
      const current = rows.find(c => c.chapterId === selected.chapterId);
      const chapters = new Map(rows.map(c => [c.chapterId, c]));
      const changed = decisions.filter(d => {
        const c = chapters.get(d.chapterId);
        return c && (c.revision !== d.revision || c.contextId !== d.contextId);
      });
      const startTracking = item => {
        const { chapterId, revision, contextId, number } = chapters.get(item.chapterId);
        setTracking({ target: { bookId, chapterId, revision, contextId, number }, id: item.id,
          section, selected, backLabel: section === "list" ? "返回清单" : "全部追踪", offset: scrollRef.current?.scrollTop || 0 });
        setResume(null); clearMessage(); top();
      };
      if (tracking) return h(EffectPane, { ...props, track: tracking, key: tracking.id,
        leave: () => {
          restore.current = { offset: tracking.offset };
          setSection(tracking.section); setSelected({ ...tracking.selected }); setTracking(null); clearMessage(); top();
        },
        explore: (dest, who) => {
          restore.current = dest === "loss" ? { who, chapter: tracking.target.chapterId } : null;
          setResume({ ...tracking, who, readerOffset: scrollRef.current?.scrollTop ?? 0 }); setTracking(null);
          setSelected({ ...tracking.target }); setSection(dest); setOnlyShared(false);
          setReader(""); setExpanded(tracking.target.chapterId); clearMessage(); top();
        } });
      const byId = new Map(decisions.map(d => [d.id, d]));
      const info = entry => "第 " + entry.number + " 章 · 第 " + entry.revision + " 版" +
        (entry.paragraph != null ? " · 第 " + (entry.paragraph + 1) + " 段" : " · 章评");
      const sub = { ...S.sub, marginBlock: 6 };
      const line = { borderTop: "1px solid " + T.line, marginTop: 9, paddingTop: 9 };
      const action = { ...S.ghost, color: T.accent };
      const location = () => { position.current = scrollRef.current?.scrollTop ?? 0; clearMessage(); };
      const back = () => {
        setDetail(null); setDraft(null); setEditing(false);
        requestAnimationFrame(() => { if (scrollRef.current) scrollRef.current.scrollTop = position.current; });
      };
      const locate = (item, index = 0) => run(async () => {
        location();
        const data = unwrap(await remote.decisionSource(sessionId, { bookId, id: item.id, index }));
        setDetail({ ...data, item: { ...item, stale: data.stale ?? item.stale }, index }); top();
      });
      const edit = item => {
        location();
        setDraft({ item, note: item.note, state: item.state });
        setEditing(true); top();
      };
      const save = (item, state, note = item.note || "") => run(async () => {
        const saved = unwrap(await remote.saveDecision(sessionId, { bookId, id: item.id, version: item.version ?? 0,
          stale: item.stale ?? "", state, note }));
        const items = byId.has(item.id) ? decisions.map(d => d.id === saved.id ? saved : d) : [saved, ...decisions];
        setResult({ selected, data: { ...result.data, decisions: items } });
        if (draft) back();
      }, "修改清单已保存 · " + labels[state]);
      const actions = entry => {
        const item = byId.get(entry.id);
        return h("div", { className: "nc-row", style: { marginTop: 10 } },
          item ? h("span", { style: { ...S.chip, color: T.accent } }, labels[item.state]) : null,
          item ? btn("编辑决定", () => edit(item), action) : btn("加入待改", () => save(entry, "todo"), S.primary),
          item?.stale ? null : !item ? btn("保留原文", () => save(entry, "keep")) :
            item.state === "todo" ? btn("标为已处理", () => save(item, "done")) : btn("重新待改", () => save(item, "todo")));
      };
      const voiceTitle = v => h("div", { className: "nc-row" }, h("strong", null, v.name),
        h("span", { style: S.sub }, v.source + " · " + v.stars + " 星"),
        h("span", { style: { ...S.chip, color: v.status === "drop" ? T.danger : T.accent } }, decision(v.status)));
      const voiceList = item => item.voices.map((v, i) => h("div", { key: i,
        style: item.voices[i-1]?.readerId === v.readerId ? { marginTop: 4 } : line },
        item.voices[i-1]?.readerId === v.readerId ? null : voiceTitle(v),
        v.locator ? btn("「" + v.locator.quote + "」", () => locate(item, i),
          { ...action, marginBlock: 5, background: T.glow, borderLeft: "3px solid " + T.accent, textAlign: "left" },
          { title: "定位这条段评的原句", "aria-label": "定位" + v.name + "的原句 " + (i+1) }) : null,
        h("div", { style: { lineHeight: 1.75 } }, v.comment),
        v.reason && item.voices[i+1]?.readerId !== v.readerId ? h("div", { style: S.sub }, "弃书原因 · " + dropLabels[v.reason]) : null));
      if (detail) {
        const { content, range, item, index } = detail;
        const voice = item.voices[index];
        return h("div", { style: S.card },
          h("div", { className: "nc-row" }, btn("返回反馈", () => { clearMessage(); back(); }, action),
            h("strong", null, item.title)),
          h("div", { style: sub }, info(item), item.stale ? " · 历史记录 · " + item.stale : ""),
          h("div", { ref: origin, className: "nc-text", tabIndex: 0, "aria-label": "对应版本原文",
            style: { maxHeight: 270, overflowY: "auto", fontSize: 14, lineHeight: 1.95, padding: 8,
              borderRadius: 8, background: T.glow, overscrollBehavior: "contain" } },
            range ? [content.slice(0, range[0]), h("mark", { key: "hit", ref: mark }, content.slice(...range)), content.slice(range[1])] : content),
          range ? h("div", { style: line }, voiceTitle(voice), h("div", { style: sub }, voice.comment)) :
            h("div", { style: S.sub }, "整章反馈没有指定原句。"),
          item.note ? h("p", { style: sub }, "修改说明 · " + item.note) : null);
      }
      if (draft) return h("div", { style: S.card },
        h("strong", { style: S.title }, "编辑决定"), h("div", { style: sub }, info(draft.item)),
        draft.item.stale ? h("div", { style: S.error }, draft.item.stale + "，只更新历史记录。") : null,
        h("select", { style: S.input, disabled: busy, "aria-label": "清单状态", value: draft.state,
          onChange: e => setDraft({ ...draft, state: e.target.value }) },
          Object.entries(labels).map(([k, name]) => h("option", { key: k, value: k }, name))),
        h("textarea", { "aria-label": "修改说明", value: draft.note, maxLength: 500, disabled: busy,
          onChange: e => setDraft({ ...draft, note: e.target.value }), placeholder: "打算怎么改，或为什么保留？",
          style: { ...S.input, marginBlock: 8, minHeight: 100, resize: "vertical" } }),
        h("div", { className: "nc-row" }, btn("保存决定", () => save(draft.item, draft.state, draft.note), S.primary),
          btn("取消编辑", () => { clearMessage(); back(); })),
        h("div", { style: sub }, "只记录决定，不改写正文。请保存或取消后再离开。"));
      const changeSection = name => { clearMessage(); setSection(name); top(); };
      const choose = row => {
        if (row.chapterId !== selected.chapterId) setSelected({ chapterId: row.chapterId, revision: row.revision, contextId: row.contextId });
        setOnlyShared(false); changeSection("groups");
      };
      const empty = message => h("div", { style: { ...S.card, color: T.muted } }, message);
      const shared = groups.filter(g => g.count > 1);
      const renderGroups = () => h(React.Fragment, null,
        h("div", { style: S.card },
          h("select", { "aria-label": "复盘章节", style: S.input, value: selected.chapterId, disabled: busy,
            onChange: e => choose(rows.find(c => c.chapterId === e.target.value)) },
            rows.map(c => h("option", { key: c.chapterId, value: c.chapterId }, "第 " + c.number + " 章 · " + c.title + " · " + c.groupCount + " 段"))),
          h("div", { style: sub }, "第 " + current.revision + " 版 · " + current.responses.length + " 人已评 · " + shared.length + " 段多人提及"),
            h("div", { style: S.sub }, "按空行分段。章评相差至少 2 星或追读意愿不同的段落排在前面。点引文看原句。"),
          shared.length ? btn(onlyShared ? "显示全部段落" : "只看多人提及", () => setOnlyShared(!onlyShared),
            { ...action, marginTop: 7 }, { "aria-pressed": onlyShared }) : null),
        !groups.length ? empty("本版还没有段评。可在作品页选句写段评，或让多位读者试读。") : null,
        (onlyShared ? shared : groups).map(g => h("article", { key: g.id, style: S.card },
          h("div", { className: "nc-row" }, h("strong", { style: S.title }, "第 " + (g.paragraph + 1) + " 段"),
            h("span", { style: S.sub }, g.count + " 人 · " + g.voices.length + " 条"),
            h("span", { style: { ...S.chip, color: g.split ? T.danger : T.accent } }, g.split ? "章评分歧" : g.count > 1 ? "共同关注" : "个人意见")),
          voiceList(g), actions(g))));
      const renderLoss = () => {
        const names = new Map(rows.flatMap(c => c.responses.map(v => [v.readerId, v.name])));
        const peak = rows.reduce((best, c) => c.counts.first > (best?.counts.first || 0) ? c : best, null);
        const colors = { follow: T.accent, watch: T.warn, drop: T.danger };
        return h(React.Fragment, null,
          h("div", { style: S.card },
            h("strong", { style: S.title }, "全书 " + people + " 人试读 · " + firstDrops + " 人曾弃书"),
            h("div", { style: sub }, "每人每章取最新有效反馈。首次弃书按章序只计一次，缺评不算弃书。仅反映试读意愿。"),
            peak ? btn("查看第 " + peak.number + " 章 · " + peak.counts.first + " 人首次弃书",
              () => { setReader(""); setExpanded(peak.chapterId); reveal(peak.chapterId); }, action) : null,
            reasons.length ? h("div", { style: sub }, "首次弃书 · " + reasons.map(([k,n]) => dropLabels[k] + " " + n + " 人").join(" / ")) : null,
            h("div", { className: "nc-row", style: S.sub },
              [...Object.entries(colors), ["missing", T.line]].map(([k, color]) =>
                h("span", { key: k, style: S.row }, h("span", { style: { width: 8, height: 8, borderRadius: "50%", background: color } }),
                  k === "missing" ? "缺评" : decision(k)))),
            h("select", { style: { ...S.input, marginTop: 6 }, "aria-label": "查看读者轨迹", value: reader, disabled: busy,
              onChange: e => { setReader(e.target.value); setExpanded(""); } },
              h("option", { value: "" }, "全部读者 · 按章查看"),
              [...names].map(([id, name]) => h("option", { key: id, value: id }, name + " · 追读轨迹")))),
          rows.map(c => {
            const visible = reader ? c.responses.filter(r => r.readerId === reader) : c.responses;
            const counts = c.counts;
            const open = expanded === c.chapterId;
            const caption = reader ? visible.length ? decision(visible[0].status) + (visible[0].first ? " · 首次弃书" : "") : "缺评"
              : visible.length ? "追更 " + counts.follow + "　观望 " + counts.watch + "　弃书 " + counts.drop + "　缺评 " + c.missing : "暂无有效反馈";
            return h("article", { key: c.chapterId, "data-loss": c.chapterId, style: S.card },
              h("button", { type: "button", "aria-label": "查看第 " + c.number + " 章反馈", "aria-expanded": open,
                onClick: () => setExpanded(open ? "" : c.chapterId), disabled: busy,
                style: { ...S.iconBtn, width: "100%", display: "block", textAlign: "left", padding: 2 } },
                h("span", { style: { ...S.row, justifyContent: "space-between" } },
                  h("strong", { style: { color: T.ink, fontSize: 13 } }, "第 " + c.number + " 章 · " + c.title),
                  h("span", { style: { color: T.accent, flex: "none" } }, open ? "收起" : "展开")),
                h("span", { style: { ...sub, display: "block" } }, caption),
                h("span", { "aria-hidden": true, style: { display: "flex", borderRadius: 4, overflow: "hidden", height: 6, background: T.line } },
                  Object.entries(colors).map(([state, color]) => h("span", { key: state, style: { background: color,
                    width: (reader ? Number(visible[0]?.status === state) : counts[state] / (people || 1)) * 100 + "%" } }))),
                !reader && (counts.first || counts.cooling || counts.recovered) ? h("span", { style: { ...sub, display: "block", marginBottom: 0 } },
                  [counts.first && counts.first + " 人首次弃书", counts.cooling && counts.cooling + " 人追更转观望",
                    counts.recovered && counts.recovered + " 人弃书转追更"].filter(Boolean).join(" · ")) : null),
              open ? h(React.Fragment, null,
                visible.map(v => h("div", { key: v.readerId, style: line }, voiceTitle(v),
                  h("div", { style: sub }, [v.first && "首次弃书", v.from && decision(v.from) + " → " + decision(v.status),
                    v.reason && dropLabels[v.reason]].filter(Boolean).join(" · ")), v.comment)),
                !visible.length ? h("div", { style: sub }, "这一章没有匹配的反馈。") : null,
                c.groupCount ? btn("查看本章段评", () => choose(c), { ...action, marginTop: 8 }) : null,
                visible.length ? h("div", { style: sub }, "清单会记录本章全部 " + c.responses.length + " 位读者的章评。") : null,
                visible.length ? actions(c) : null) : null);
          }));
      };
      const reveal = id => requestAnimationFrame(() => {
        const row = Array.from(scrollRef.current?.querySelectorAll("[data-loss]") || []).find(e => e.dataset.loss === id);
        row?.scrollIntoView({ block: "start" });
      });
      const renderList = () => {
        const active = decisions.filter(d => !d.stale);
        const matches = filter === "history" ? decisions.filter(d => d.stale) :
          active.filter(d => filter === "current" || d.state === filter);
        return h(React.Fragment, null,
          h("div", { style: S.card },
            h("div", { style: { ...S.title, marginBottom: 8 } }, "本书待改 " + active.filter(d => d.state === "todo").length + " 项"),
            changed.length ? btn("追踪改稿效果 · " + changed.length + " 项", () => changeSection("effects"),
              { ...action, width: "100%", marginBottom: 8 }) : null,
            h("select", { "aria-label": "筛选清单", style: S.input, disabled: busy, value: filter, onChange: e => setFilter(e.target.value) },
              h("option", { value: "current" }, "当前稿全部 · " + active.length),
              Object.entries(labels).map(([k, label]) => h("option", { key: k, value: k }, label + " · " + active.filter(d => d.state === k).length)),
              h("option", { value: "history" }, "历史记录 · " + (decisions.length - active.length))),
            h("div", { style: sub }, "改稿或反馈更新后，原有决定移入历史。随时可以回看对应版本。")),
          !matches.length ? empty(decisions.length ? "该筛选下暂无记录。" : "从段落或流失分析里点「加入待改」或「保留原文」，再写下修改说明。") : null,
          matches.map(item => h("article", { key: item.id, style: S.card },
            h("div", { style: S.title }, item.title),
            h("div", { style: sub }, info(item)),
            item.stale ? h("div", { style: S.error }, item.stale + " · 仅作历史参考") : null,
            item.note ? h("div", { style: { whiteSpace: "pre-wrap", marginBottom: 8 } }, item.note) : null,
            changed.includes(item) ? btn("追踪这项", () => startTracking(item), { ...S.primary, marginRight: 6, marginBottom: 4 }) : null,
            btn(item.paragraph === null ? "查看对应章节" : "定位原句", () => locate(item), action),
            item.paragraph !== null ? h("div", { style: sub }, "「" + item.voices[0].locator.quote + "」") : null,
            h("div", { style: { marginTop: 6 } },
              btn((opened.includes(item.id) ? "收起 " : "查看 ") + item.voices.length + " 条依据",
                () => setOpened(ids => ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id]),
                S.iconBtn, { "aria-expanded": opened.includes(item.id) }),
              opened.includes(item.id) ? voiceList(item) : null),
            actions(item))));
      };
      const renderEffects = () => h(React.Fragment, null,
        h("div", { style: S.card },
          h("strong", { style: S.title }, "可追踪 " + changed.length + " 项"),
          h("div", { style: sub }, "从清单保存的意见出发，核对原读者在新稿里的反应。仅本章或前文改稿后出现。"),
          changed.length ? h("select", { "aria-label": "追踪章节", style: S.input, value: scope,
            onChange: e => setScope(e.target.value), disabled: busy },
            h("option", { value: "" }, "全书 · 所有改稿"),
            rows.filter(c => changed.some(d => d.chapterId === c.chapterId)).map(c =>
              h("option", { key: c.chapterId, value:c.chapterId }, "第 " + c.number + " 章 · " + c.title))) :
            btn("前往修改清单", () => changeSection("list"), action)),
        changed.filter(d => !scope || d.chapterId === scope).map(d => {
          const c = chapters.get(d.chapterId);
          const ids = new Set(d.voices.map(v => v.readerId));
          const reviewed = c.responses.filter(v => ids.has(v.readerId)).length;
          return h("article", { key: d.id, style: S.card },
            h("strong", null, d.title + " · " + labels[d.state]),
            h("div", { style: sub }, info(d), d.revision === c.revision ? " · 前文改稿" : " → 第 " + c.revision + " 版"),
            d.note ? h("div", { style: { whiteSpace: "pre-wrap" } }, d.note) : null,
            h("div", { style: sub }, d.voices[0].locator ? "「" + d.voices[0].locator.quote + "」" : d.voices[0].comment),
            d.checks?.length ? h("div", { style: sub }, "上次复核 · 第 " + d.checks[0].revision + " 版 · " + verdicts[d.checks[0].result]) : null,
            h("div", { className: "nc-row" }, h("span", { style: S.sub }, "已复评 " + reviewed + "/" + ids.size + " 人"),
              btn("追踪这项", () => startTracking(d), { ...S.primary, marginLeft: "auto" })));
        }));
      return h(React.Fragment, null,
        resume ? btn("返回效果追踪", () => { setTracking(resume); setResume(null); clearMessage(); top(); },
          { ...action, marginBottom: 8, width: "100%" }) : null,
        insightNav(S, T, section, changeSection, busy),
        section === "groups" ? renderGroups() : section === "loss" ? renderLoss() : section === "effects" ? renderEffects() : renderList());
    }

    function ReaderPanel({ sessionId, remote }) {
      const [phase, setPhase] = React.useState("loading");
      const [data, setData] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [toast, setToast] = React.useState("");
      const [tab, setTab] = React.useState("book");
      const [workflow, setWorkflow] = React.useState(null);
      const [editing, setEditing] = React.useState(false);
      const [busy, setBusy] = React.useState(false);
      const [searching, setSearching] = React.useState(false);
      const [readerId, setReaderId] = React.useState("");
      const [bookId, setBookId] = React.useState("");
      const [chapterId, setChapterId] = React.useState("");
      const [stars, setStars] = React.useState(0);
      const [comment, setComment] = React.useState("");
      const [segQuote, setSegQuote] = React.useState("");
      const [segComment, setSegComment] = React.useState("");
      const [status, setStatus] = React.useState("follow");
      const [dropReason, setDropReason] = React.useState("slow_pacing");
      const [newName, setNewName] = React.useState("");
      const [newPersona, setNewPersona] = React.useState("");
      const [showCreate, setShowCreate] = React.useState(false);
      const [newLiked, setNewLiked] = React.useState([]);
      const [newDisliked, setNewDisliked] = React.useState([]);
      const [showImport, setShowImport] = React.useState(false);
      const [highlight, setHighlight] = React.useState(null);
      const [selection, setSelection] = React.useState("");
      const proseRef = React.useRef(null);
      const feedbackRef = React.useRef(null);
      const scrollRef = React.useRef(null);
      const lock = React.useRef(false);
      const [confirmImport, setConfirmImport] = React.useState(null);
      const createRef = React.useRef(null);
      React.useEffect(() => {
        if (showCreate) createRef.current?.scrollIntoView({ block: "nearest" });
      }, [showCreate]);
      const [imp, setImp] = React.useState({ bookId: "", bookTitle: "", chapterId: "c1", sequenceNumber: 1, chapterTitle: "第一章", content: "" });
      const [reportDate, setReportDate] = React.useState("");
      const [reportText, setReportText] = React.useState("");
      const [reportFile, setReportFile] = React.useState("");
      const [discovery, setDiscovery] = React.useState(null);
      const searchVersion = React.useRef(0);
      const [uil, setUil] = React.useState({ bookId: "", bookTitle: "", chapterId: "c1", sequenceNumber: 1, chapterTitle: "第一章", url: "" });
      const [themeId, setThemeId] = React.useState(readTheme);
      const [catalog, setCatalog] = React.useState(EMBEDDED_TAGS);
      const [findTags, setFindTags] = React.useState([]);
      const [findExclude, setFindExclude] = React.useState([]);
      const [tagEditor, setTagEditor] = React.useState("");
      const [editLiked, setEditLiked] = React.useState([]);
      const [editDisliked, setEditDisliked] = React.useState([]);
      const T = palette(themeId);
      const S = React.useMemo(() => makeStyles(T), [themeId]);
      const chooseTheme = React.useCallback((next) => {
        setThemeId(next);
        try { window.localStorage.setItem(THEME_KEY, next); } catch { /* 存储不可用时只影响记忆，不影响本次显示 */ }
      }, []);

      const run = React.useCallback(async (fn, okText) => {
        if (lock.current || phase !== "ready") return;
        lock.current = true;
        setBusy(true); setError(null); setToast("");
        try { const v = await fn(); if (okText) setToast(okText); return v; }
        catch (e) { setError(e instanceof Error ? e.message : String(e)); return null; }
        finally { lock.current = false; setBusy(false); setSearching(false); }
      }, [phase]);

      const pendingLoad = React.useRef(null);
      const load = React.useCallback(async () => {
        pendingLoad.current?.();
        let cancelled = false, timer;
        pendingLoad.current = () => { cancelled = true; clearTimeout(timer); };
        setPhase("loading");
        setToast("");
        setConfirmImport(null);
        setView(null);
        setError(null);
        const read = async (attempt) => {
          try {
            if (!remote || !sessionId) throw new Error("面板服务尚未挂载，请刷新。");
            const value = unwrap(await remote.status(sessionId));
            if (cancelled) return;
            if (value?.sessionPending) {
              if (attempt >= sessionRetryMs.length) throw new Error("会话尚未就绪，请刷新或重新打开会话。");
              timer = setTimeout(() => read(attempt + 1), sessionRetryMs[attempt]);
              return;
            }
            if (!Array.isArray(value?.readers) || !Array.isArray(value?.books)) throw new Error("读者档案响应格式不正确。");
            setData(value);
            setPhase("ready");
          } catch (e) {
            if (!cancelled) {
              setPhase("error");
              setError(`读取失败：${e instanceof Error ? e.message : String(e)}`);
            }
          }
        };
        await read(0);
      }, [remote, sessionId]);
      React.useEffect(() => {
        load();
        return () => pendingLoad.current?.();
      }, [load]);
      const ready = Boolean(data);
      React.useEffect(() => {
        if (!ready) return;
        let cancelled = false;
        (async () => {
          try {
            const value = unwrap(await remote.tags(sessionId));
            if (!cancelled && Array.isArray(value?.categories) && value.categories.length) setCatalog(value);
          } catch (e) {
            if (!cancelled) console.warn("[novel-reader] remote.tags 不可用，使用内置标签目录", e);
          }
        })();
        return () => { cancelled = true; };
      }, [ready, remote, sessionId]);
      const readers = Array.isArray(data?.readers) ? data.readers : [];
      const books = Array.isArray(data?.books) ? data.books : [];
      const quota = data?.quota ?? {};
      const [view, setView] = React.useState(null);
      const [viewError, setViewError] = React.useState("");
      const currentBook = books.find((b) => b.bookId === bookId) ?? books[0];
      const chapters = currentBook?.chapters ?? [];
      const effReader = readers.some((r) => r.id === readerId) ? readerId : readers[0]?.id || "";
      const effBook = currentBook?.bookId || "";
      const effChapter = chapters.some((c) => c.chapterId === chapterId) ? chapterId : chapters[0]?.chapterId || "";
      const selReader = readers.find((r) => r.id === effReader);
      const selBook = books.find((b) => b.bookId === effBook);
      const selChapter = chapters.find((c) => c.chapterId === effChapter);
      const tasteVersion = selReader?.tasteVersion;
      React.useEffect(() => {
        searchVersion.current++;
        setDiscovery(null);
        setFindTags([]); setFindExclude([]);
        setTagEditor("");
      }, [effReader, tasteVersion]);
      const findMeta = discovery?.readerId === effReader && discovery.tasteVersion === tasteVersion ? discovery : null;
      const found = findMeta?.books ?? null;
      const learned = findMeta?.learned ?? {};

      const revision = selChapter?.revision;
      const contextId = selChapter?.contextId ?? null;
      const viewKey = JSON.stringify([sessionId, effBook, effChapter, revision, contextId]);
      const activeView = phase === "ready" && view?.key === viewKey && view.data === data && !viewError ? view.result : null;
      const ratings = activeView?.ratings ?? (data?.recentRatings ?? []).filter((r) => r.bookId === effBook);
      const resetFeedback = React.useCallback(() => {
        setStars(0); setComment(""); setSegQuote(""); setSegComment("");
        setStatus("follow"); setDropReason("slow_pacing");
      }, []);
      React.useEffect(() => { resetFeedback(); }, [viewKey, effReader, resetFeedback]);
      React.useEffect(() => {
        let cancelled = false;
        setViewError("");
        setView(null); setHighlight(null); setSelection("");
        if (phase !== "ready" || !remote || !sessionId || !effBook || !effChapter || !revision || tab !== "book") return;
        (async () => {
          try {
            const result = unwrap(await remote.chapterView(sessionId, { bookId: effBook, chapterId: effChapter, revision }));
            if (!cancelled) setView({ key: viewKey, result, data });
          } catch (e) { if (!cancelled) setViewError(e instanceof Error ? e.message : String(e)); }
        })();
        return () => { cancelled = true; };
      }, [remote, sessionId, effBook, effChapter, revision, viewKey, data, tab, phase]);
      const top = () => { if (scrollRef.current) scrollRef.current.scrollTop = 0; };
      const go = id => {
        if (busy && workflow) return;
        setWorkflow(null);
        setTab(id); setToast("");
        if (phase === "ready") setError(null);
        top();
      };
      const chooseChapter = (book, chapter) => {
        setBookId(book); setChapterId(chapter); resetFeedback();
        setToast(""); setError(null); top();
      };
      const chooseReader = id => {
        if (effReader !== id) resetFeedback();
        setReaderId(id); setToast(""); setError(null);
      };
      const afterCreate = async r => {
        setShowCreate(false);
        setReaderId(r.reader.id);
        go("book");
        await load();
      };
      const create = () => run(async () => {
        if (!newName.trim() || !newPersona.trim()) throw new Error("填名字和一句话人设");
        const r = unwrap(await remote.createReader(sessionId, { name: newName.trim(), persona: newPersona.trim(), likedTags: newLiked, dislikedTags: newDisliked }));
        setNewName(""); setNewPersona(""); setNewLiked([]); setNewDisliked([]); await afterCreate(r); return r;
      }, "读者已创建");
      const template = (templateId) => run(async () => { const r = unwrap(await remote.createReader(sessionId, { templateId })); await afterCreate(r); return r; }, "读者已创建");
      const newImport = book => {
        const seq = (book?.chapters ?? []).reduce((max, c) => Math.max(max, c.sequenceNumber), 0) + 1;
        return { bookId: book?.bookId ?? "", bookTitle: book?.title ?? "", sequenceNumber: seq,
          chapterId: `c${seq}`, chapterTitle: `第${seq}章`, content: "" };
      };
      const startImport = () => {
        setToast(""); setError(null);
        if (!imp.content && (!imp.bookId || imp.bookId !== effBook) && (!imp.bookTitle || imp.bookId)) setImp(newImport(selBook?.accessLevel === "public" ? null : selBook));
        setConfirmImport(null); setShowImport(true); top();
      };
      const changeImport = fields => { setConfirmImport(null); setImp({ ...imp, ...fields }); };
      const existingBook = books.find(b => b.bookId === imp.bookId.trim());
      const existingChapter = existingBook?.chapters.find(c => c.chapterId === (imp.chapterId.trim() || "c" + Number(imp.sequenceNumber)));
      const doImport = () => run(async () => {
        const sequenceNumber = Number(imp.sequenceNumber);
        if (!imp.bookTitle.trim() || !imp.chapterTitle.trim() || !imp.content.trim()) throw new Error("请填写书名、章节标题和正文。");
        if (!Number.isSafeInteger(sequenceNumber) || sequenceNumber < 1) throw new Error("章节序号应为正整数。");
        if (existingBook && imp.bookTitle.trim() !== existingBook.title) throw new Error("这个作品编号已被《" + existingBook.title + "》占用，请核对书名和编号。");
        if (existingChapter && existingChapter.sequenceNumber !== sequenceNumber) throw new Error("章节编号已被占用，请核对序号。");
        if (existingChapter && confirmImport !== existingChapter.revision) {
          setConfirmImport(existingChapter.revision);
          return;
        }
        const book = imp.bookId.trim() || "book-" + crypto.randomUUID().slice(0, 12);
        const chapter = imp.chapterId.trim() || `c${sequenceNumber}`;
        const expectedRevision = existingChapter?.revision ?? 0;
        const r = unwrap(await remote.importChapter(sessionId, { ...imp, bookId: book, chapterId: chapter, sequenceNumber, expectedRevision }));
        setImp(newImport(null)); setShowImport(false);
        setReportText(""); setReportFile("");
        chooseChapter(book, chapter);
        await load();
        setToast(r.chapter?.changed === false ? "稿件内容相同，已保留原版本" : `已导入第 ${sequenceNumber} 章 · 第 ${r.chapter?.revision ?? 1} 版`);
      });
      const canRate = Boolean(selReader && selChapter && activeView && !activeView.excerptOnly);
      const nextNumber = activeView?.progress?.find(p => p.readerId === effReader)?.next;
      const outOfOrder = Boolean(nextNumber && nextNumber !== selChapter?.sequenceNumber);
      const nextChapter = chapters.find(c => c.sequenceNumber === nextNumber);
      const doRate = () => run(async () => {
        if (!canRate) throw new Error("请先选择读者并加载可评分的章节。");
        if (!stars) throw new Error("先点星级");
        if (!comment.trim()) throw new Error("写一句章评");
        if (!!segQuote.trim() !== !!segComment.trim()) throw new Error("请同时填写引用和段评");
        const r = unwrap(await remote.rateChapter(sessionId, { readerId: effReader, bookId: effBook, chapterId: effChapter, revision, contextId, stars, comment: comment.trim(), status, ...(status === "drop" ? { dropReasonCode: dropReason } : {}), ...(segQuote.trim() && segComment.trim() ? { segments: [{ quote: segQuote.trim(), comment: segComment.trim() }] } : {}) }));
        resetFeedback(); setReportText(""); setReportFile(""); top(); await load(); return r;
      }, "评分已记录");
      const doReview = () => run(async () => {
        if (!canRate || outOfOrder || !data?.modelConfigured) throw new Error("请核对当前读者、章节顺序和模型配置。");
        const r = unwrap(await remote.reviewChapter(sessionId, { readerId: effReader, bookId: effBook, chapterId: effChapter, revision, contextId }));
        setReportText(""); setReportFile(""); top(); await load(); return r;
      }, "读者评审完成");
      const doReport = (write = false) => run(async () => { const r = unwrap(await remote.report(sessionId, { date: reportDate || undefined, write })); setReportText(r.markdown ?? ""); setReportFile(r.file ?? ""); await load(); return r; }, write ? "日报已保存" : "");
      const doImportUrl = () => run(async () => {
        for (const k of ["bookId", "bookTitle", "chapterId", "chapterTitle", "url"]) if (!String(uil[k] || "").trim()) throw new Error(`填一下 ${k}`);
        const r = unwrap(await remote.importUrl(sessionId, { ...uil, sequenceNumber: Number(uil.sequenceNumber) }));
        setShowImport(false); go("book"); chooseChapter(r.bookId, r.chapterId); await load(); return r;
      }, "已从链接导入");
      const findBooks = (byTags) => run(async () => {
        if (!byTags && !effReader) throw new Error("先创建一个读者");
        if (byTags && !findTags.length && !findExclude.length) throw new Error("至少选一个标签（喜好或雷点）");
        setSearching(true);
        const version = ++searchVersion.current;
        const r = unwrap(byTags
          ? await remote.search(sessionId, { readerId: effReader || undefined, tags: findTags, excludeTags: findExclude, limit: 5 })
          : await remote.discover(sessionId, { readerId: effReader, limit: 3 }));
        if (version !== searchVersion.current) return;
        setDiscovery({ readerId: effReader, tasteVersion, books: Array.isArray(r.books) ? r.books : [],
          searchedTags: r.searchedTags ?? [], unknownTags: r.unknownTags ?? [], learned: {} });
        setToast(byTags ? "按标签找书完成" : "找书完成");
      });
      const doShelfAdd = (book) => run(async () => {
        const r = unwrap(await remote.shelfAdd(sessionId, { bookId: book.bookId, title: book.title ?? book.bookId, author: book.author, tags: book.tags ?? [], sourceId: book.sourceId, sourceSite: book.sourceSite }));
        await load(); return r;
      }, "已加入书架（只存书目，不存正文）");
      const doLearn = (book, chapterId) => run(async () => {
        const r = unwrap(await remote.comments(sessionId, { bookId: book.bookId, chapterId: chapterId || "c1" }));
        setDiscovery((prev) => prev && prev === findMeta
          ? { ...prev, learned: { ...prev.learned, [book.bookId]: r } } : prev);
        return r;
      }, "已读取评论区观察");
      const startTagEdit = (reader) => {
        setTagEditor(reader.id);
        setEditLiked(Array.isArray(reader.likedTags) ? reader.likedTags : []);
        setEditDisliked(Array.isArray(reader.dislikedTags) ? reader.dislikedTags : []);
      };
      const saveTagEdit = () => run(async () => {
        if (!tagEditor) throw new Error("先选读者");
        const r = unwrap(await remote.updateTaste(sessionId, { readerId: tagEditor, likedTags: editLiked, dislikedTags: editDisliked }));
        setTagEditor(""); await load(); return r;
      }, "口味标签已更新");

      const tabBtn = (id, label, short) => h("button", { key: id, type: "button", "aria-label": label, disabled: editing || (!!workflow && busy), "aria-pressed": id === tab, style: S.tab(tab === id), onClick: () => go(id) },
        short ? [h("span", { className: "nc-long", key: "long" }, label), h("span", { className: "nc-short", key: "short" }, short)] : label);
      const starsRow = h("div", { style: { ...S.row, gap: 0 } }, [1, 2, 3, 4, 5].map((n) => h("button", { key: n, type: "button", style: S.star(stars >= n), "aria-label": `${n} 星`, "aria-pressed": stars === n, disabled: busy, onClick: () => setStars(n), title: `${n} 星` }, icon("star", 21, stars >= n))));

      const profilePane = h(React.Fragment, null,
        readers.length === 0 ? null
          : h("div", { style: S.card }, h("div", { style: { ...S.label, marginTop: 0 } }, "读者档案（跨书共享）"),
              readers.map((r) => h("button", { key: r.id, type: "button", style: S.readerBtn(r.id === effReader), "aria-pressed": effReader === r.id, disabled: busy && !searching, onClick: () => chooseReader(r.id) },
                h("span", { style: S.avatar(r.id === effReader) }, String(r.name ?? "?").slice(0, 1)),
                h("span", { style: { flex: 1, minWidth: 0 } },
                  h("div", { style: { fontSize: 12.5, fontWeight: 600 } }, String(r.name ?? r.id)),
                  h("div", { style: { color: T.muted, fontSize: 11 } }, r.id === effReader ? "当前读者" : "切换读者")),
                r.id === effReader ? icon("check") : null))),
        selReader ? h("div", { style: { ...S.card, padding: "10px 12px" } },
          h("div", { style: { display: "flex", alignItems: "center", marginBottom: 4 } },
            h("div", { style: { ...S.label, margin: 0 } }, `${selReader.name} 的口味`),
            h("button", { type: "button", style: { ...S.iconBtn, marginLeft: "auto", padding: "2px 8px" }, onClick: () => startTagEdit(selReader) }, "改口味")),
          h("div", { style: { fontSize: 11.5, color: T.muted, marginBottom: 2 } }, `喜好 ${Array.isArray(selReader.likedTags) ? selReader.likedTags.length : 0} · 雷点 ${Array.isArray(selReader.dislikedTags) ? selReader.dislikedTags.length : 0}`),
          Array.isArray(selReader.likedTags) && selReader.likedTags.length ? h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 } }, selReader.likedTags.map((tag) => h("span", { key: `l-${tag}`, style: S.chip }, String(tag)))) : null,
          Array.isArray(selReader.dislikedTags) && selReader.dislikedTags.length ? h("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 } }, selReader.dislikedTags.map((tag) => h("span", { key: `d-${tag}`, style: { ...S.chip, color: T.danger } }, String(tag)))) : null) : null,
        tagEditor ? h("div", { style: S.card },
          h("div", { style: { ...S.label, marginTop: 0, display: "flex", alignItems: "center" } }, `编辑口味标签 · ${readers.find((r) => r.id === tagEditor)?.name ?? tagEditor}`, h("button", { type: "button", style: { ...S.iconBtn, marginLeft: "auto", padding: "2px 8px" }, onClick: () => setTagEditor("") }, "取消")),
          h(TagPicker, { S, T, catalog, liked: editLiked, disliked: editDisliked, onLiked: setEditLiked, onDisliked: setEditDisliked }),
          h("button", { type: "button", style: { ...S.primary, marginTop: 8, width: "100%" }, onClick: saveTagEdit, disabled: busy }, "保存口味标签")) : null,
        !showCreate && readers.length ? h("button", { type: "button", style: { ...S.primary, width: "100%" }, onClick: () => setShowCreate(true), disabled: busy || readers.length >= 8 },
          icon("add"), readers.length >= 8 ? "读者已满（8/8）" : "新建读者") : null,
        showCreate || !readers.length ? h("div", { style: S.card, ref: createRef },
          h("div", { style: S.row }, h("div", { style: S.title }, "新建读者"), h("span", { style: S.chip }, `${readers.length} / 8`),
            readers.length ? h("button", { type: "button", style: { ...S.iconBtn, marginLeft: "auto" }, onClick: () => setShowCreate(false) }, "收起") : null),
          h("p", { style: S.sub }, "选一种读法，立即创建并选中这位读者。"),
          [["binge", "追更型", "节奏、爽点和章末钩子"], ["emotion", "情绪型", "人物动机与情感变化"], ["plot", "剧情型", "逻辑、伏笔与设定"]].map(([id, name, desc]) =>
            h("button", { key: id, type: "button", style: { ...S.ghost, width: "100%", justifyContent: "start", marginBottom: 6, padding: "10px 8px" },
              onClick: () => template(id), "aria-label": name, disabled: busy || readers.length >= 8 },
              name, h("span", { style: { ...S.sub, flex: 1, textAlign: "left" } }, desc), icon("add", 15))),
          h("details", { style: { marginTop: 8 } }, h("summary", null, "自定义名字、人设与口味"),
          h("input", { style: S.input, value: newName, onChange: (e) => setNewName(e.target.value), placeholder: "名字：追更的阿追" }),
          h("div", { style: { height: 6 } }),
          h("input", { style: S.input, value: newPersona, onChange: (e) => setNewPersona(e.target.value), placeholder: "一句话人设：急性子，只看爽点" }),
          h("div", { style: { height: 8 } }),
          h(TagPicker, { S, T, catalog, liked: newLiked, disliked: newDisliked, onLiked: setNewLiked, onDisliked: setNewDisliked }),
          h("button", { type: "button", style: { ...S.primary, marginTop: 8, width: "100%" }, onClick: create, disabled: busy || readers.length >= 8 }, "创建读者"))) : null,
      );

      const importField = (label, key, placeholder, props = {}) => h("label", null, label,
        h("input", { style: S.input, value: imp[key], placeholder, ...props, onChange: event => {
          const value = event.target.value;
          const patch = { [key]: value };
          if (key === "sequenceNumber") {
            if (imp.chapterId === "c" + imp.sequenceNumber) patch.chapterId = "c" + value;
            if (imp.chapterTitle === "第" + imp.sequenceNumber + "章") patch.chapterTitle = "第" + value + "章";
          }
          changeImport(patch);
        } }));
      const importCard = h("div", { style: S.card },
        h("div", { style: { ...S.row, marginBottom: 10 } },
          h("div", { style: S.title }, icon("book"), "导入章节"),
          h("button", { type: "button", disabled: busy, style: { ...S.iconBtn, marginLeft: "auto" }, onClick: () => setShowImport(false) }, "收起")),
        h("fieldset", { disabled: busy, style: { border: 0, margin: 0, padding: 0 } },
          books.length ? h("select", { "aria-label": "导入到作品", style: { ...S.input, marginBottom: 8 }, value: existingBook?.bookId || "",
            onChange: event => {
              const target = books.find(b => b.bookId === event.target.value);
              changeImport({ ...newImport(target), content: imp.content });
            } }, h("option", { value: "" }, "新建作品"), books.filter(b => b.accessLevel !== "public").map(b =>
              h("option", { key: b.bookId, value: b.bookId }, b.title))) : null,
          h("div", { className: "nc-fields" },
            importField("书名", "bookTitle", "书名"),
            importField("序号", "sequenceNumber", "序号", { type: "number", min: 1 })),
          h("div", { style: { marginTop: 8 } }, importField("章节标题", "chapterTitle", "章节标题")),
          h("details", { style: { marginBlock: 6 } },
            h("summary", null, "作品与章节编号（可自动填写）"),
            h("div", { className: "nc-fields" }, importField("作品编号", "bookId", "bookId"), importField("章节编号", "chapterId", "chapterId")),
            h("div", { style: S.sub }, "使用小写字母、数字、短横线或下划线。")),
          h("textarea", { style: { ...S.input, minHeight: 130, resize: "vertical" }, value: imp.content, "aria-label": "章节正文",
            onChange: e => changeImport({ content: e.target.value }), placeholder: "粘贴本章正文…" }),
          existingChapter ? h("div", { role: "alert", style: S.error },
            `《${existingBook.title}》第 ${existingChapter.sequenceNumber} 章「${existingChapter.title}」已有第 ${existingChapter.revision} 版。改动会让本章及后续评审失效，需要按序重评。`) : null,
          h("button", { type: "button", style: { ...S.primary, marginTop: 6, width: "100%" }, onClick: doImport, disabled: busy },
            confirmImport ? "确认更新这一章" : existingChapter ? "核对更新" : "导入")));

      const responses = activeView?.responses ?? activeView?.comparison?.rows ?? [];
      const dropLabels = { slow_pacing: "节奏拖沓", character_break: "人设崩塌", logic_error: "逻辑问题", prose: "文笔劝退", formulaic: "套路化", genre_mismatch: "题材不合", other: "其他" };
      const decision = status => status === "drop" ? "弃书" : status === "watch" ? "观望" : "追更";
      const breakdown = ["follow", "watch", "drop"].flatMap(status => {
        const count = responses.filter(row => row.status === status).length;
        return count ? [`${count} 人${decision(status)}`] : [];
      });
      const showQuote = range => {
        setHighlight(range);
        requestAnimationFrame(() => proseRef.current?.querySelector("mark")?.scrollIntoView({ block: "center" }));
      };
      const capture = () => {
        const selected = window.getSelection();
        const local = selected && proseRef.current?.contains(selected.anchorNode) && proseRef.current.contains(selected.focusNode);
        setSelection(local ? selected.toString().trim() : "");
      };
      const quoteSelection = () => {
        if (selection.length > 200 || /\n[ \t]*\n/.test(selection)) {
          setToast(""); setError("请在同一个段落里选取不超过 200 字的原文。"); return;
        }
        setError(null); setSegQuote(selection); setSelection("");
        feedbackRef.current?.focus();
      };
      const reviewCard = h("div", { style: S.card },
        h("div", { style: { ...S.row, marginBottom: 8 } },
          h("span", { style: S.title }, icon("user"), "当前读者"),
          h("span", { style: { ...S.sub, marginLeft: "auto" } }, data?.modelConfigured ? "模型已配置" : "手动评分可用")),
        readers.length ? h("select", { "aria-label": "当前读者", style: S.input, value: effReader, disabled: busy, onChange: e => chooseReader(e.target.value) },
          readers.map(r => h("option", { key: r.id, value: r.id }, r.name))) :
          h("button", { type: "button", style: { ...(books.length ? S.primary : S.ghost), width: "100%" }, onClick: () => go("profile") }, icon("add"), "创建第一位读者"),
        data?.modelConfigured && selChapter && selReader ? h("button", {
          type: "button", style: { ...S.primary, marginTop: 8, width: "100%" }, disabled: busy || !canRate || outOfOrder,
          onClick: doReview, title: "将本章及这位读者的前文记忆发送给已配置的模型，会消耗配额",
        }, icon("book"), "真实模型评审本章") : null,
        data?.modelConfigured && canRate ? h("div", { style: { ...S.sub, marginTop: 6 } },
          outOfOrder ? `按阅读进度，下一章是第 ${nextNumber} 章。` : "会将本章和这位读者的前文记忆发给模型，消耗配额。",
          outOfOrder && nextChapter ? h("button", { type: "button", style: S.ghost, disabled: busy, onClick: () => chooseChapter(effBook, nextChapter.chapterId) }, "前往该章", icon("arrow", 14)) : null) : null,
        !data?.modelConfigured ? h("details", { style: { ...S.sub, marginTop: 4 } },
          h("summary", null, "模型未配置，如何开启试读？"),
          "设置 READER_LLM_BASE_URL 和 READER_LLM_MODEL，按需设置 READER_LLM_API_KEY 后重启 DSH。手评无需模型。") : null);

      const comparisonCard = activeView && !activeView.excerptOnly ? h("div", { style: S.card },
        h("div", { style: { ...S.row, justifyContent: "space-between" } },
          h("div", { style: S.title }, "读者分歧"),
          h("span", { style: S.chip }, responses.length > 1 ? `相差 ${activeView.comparison.spread} 星` : `${responses.length} 人已评`)),
        h("div", { style: { ...S.sub, marginTop: 6 } },
          responses.length < 2 ? "两位读者评完同一版，就能对照他们的反馈。" : breakdown.join(" · ") || "同一版本的读者反馈"),
        responses.map(row => h("div", { key: row.readerId, style: { borderTop: `1px solid ${T.line}`, marginTop: 10, paddingTop: 10 } },
          h("div", { className: "nc-row" },
            h("strong", null, row.readerName),
            row.source ? h("span", { style: S.sub }, row.source) : null,
            row.status ? h("span", { style: { ...S.chip, color: row.status === "drop" ? T.danger : T.accent } }, decision(row.status)) : null,
            h("strong", { style: { ...S.row, marginLeft: "auto", gap: 3 } }, icon("star", 14, true), String(row.stars))),
          row.dropReason ? h("div", { style: { ...S.sub, color: T.danger } }, "弃书原因 · " + dropLabels[row.dropReason]) : null,
          h("div", { style: { marginTop: 5, lineHeight: 1.7 } }, row.chapterComment),
          (row.segments ?? []).map((seg, i) => h("button", {
            key: i, type: "button", disabled: !seg.range, onClick: () => showQuote(seg.range),
            title: seg.range ? "定位到本章原文" : "未能唯一定位",
            style: { ...S.ghost, display: "block", width: "100%", textAlign: "left", marginTop: 7, background: T.glow, borderLeft: `3px solid ${T.accent}` },
          }, h("span", { style: { ...S.sub, display: "block", marginBottom: 4 } }, "「" + seg.quote + "」"),
          seg.comment, h("span", { style: { display: "block", color: T.accent, fontSize: 11.5 } }, seg.range ? "定位原文" : "未能唯一定位")))))) : null;

      const manuscript = activeView?.content ?? "";
      const textCard = activeView ? h("div", { style: S.card },
        h("div", { style: { ...S.row, marginBottom: 8 } },
          h("div", { style: S.title }, activeView.excerptOnly ? "公开页摘录" : "本章正文"),
          h("span", { style: { ...S.sub, marginLeft: "auto" } }, `${selChapter.wordCount ?? manuscript.length} 字 · 第 ${revision} 版`)),
        h("div", { key: viewKey, ref: proseRef, className: "nc-text", onMouseUp: capture, onKeyUp: capture,
          style: { maxHeight: 240, overflowY: "auto", fontSize: 14, lineHeight: 1.95 } },
          highlight ? [manuscript.slice(0, highlight[0]), h("mark", { key: "hit" }, manuscript.slice(...highlight)), manuscript.slice(highlight[1])] : manuscript),
        activeView.excerptOnly ? h("div", { style: S.sub }, "公开摘录仅供浏览，不参与评审。") :
          canRate ? h("div", { className: "nc-row", style: { marginTop: 8 } },
            selection ? h("button", { type: "button", style: S.ghost, disabled: busy, onClick: quoteSelection }, icon("quote", 14), "引用到段评") :
              h("span", { style: S.sub }, "选中一段原文可直接写段评"),
            highlight ? h("button", { type: "button", style: S.ghost, onClick: () => setHighlight(null) }, "取消高亮") : null) : null) : null;

      const manualCard = canRate ? h("fieldset", { disabled: busy, style: { ...S.card, marginInline: 0 } },
          h("div", { style: { ...S.title, marginBottom: 6 } }, icon("pen"), "手动评分"),
          h("div", { style: S.row }, h("div", { style: { color: T.muted, fontSize: 12, width: 40 } }, "星级"), starsRow),
          h("div", { style: S.label }, "段评（可选）"),
          h("textarea", { "aria-label": "引用原文", style: { ...S.input, marginBottom: 4, resize: "vertical" }, value: segQuote, onChange: (e) => setSegQuote(e.target.value), placeholder: "引用原文（15–40 字）" }),
          h("input", { ref: feedbackRef, "aria-label": "段评", style: S.input, value: segComment, onChange: (e) => setSegComment(e.target.value), placeholder: "这段好在哪 / 哪里出戏" }),
          h("div", { style: S.label }, "章评"),
          h("textarea", { style: { ...S.input, minHeight: 64, resize: "vertical" }, "aria-label": "章评", value: comment, onChange: (e) => setComment(e.target.value), placeholder: "为什么是这个星级？" }),
          h("div", { style: { ...S.row, marginTop: 8 } },
            h("select", { style: { ...S.input, flex: 1 }, "aria-label": "追读意愿", value: status, onChange: (e) => setStatus(e.target.value) },
              h("option", { value: "follow" }, "继续追"), h("option", { value: "watch" }, "先观望"), h("option", { value: "drop" }, "弃书")),
            h("button", { type: "button", style: S.primary, onClick: doRate, disabled: busy || !canRate }, "记录评分")),
          status === "drop" ? h("select", { style: { ...S.input, marginTop: 6 }, "aria-label": "弃书原因", value: dropReason, onChange: (e) => setDropReason(e.target.value) },
            h("option", { value: "slow_pacing" }, "原因：节奏拖沓"), h("option", { value: "character_break" }, "原因：人设崩塌"),
            h("option", { value: "logic_error" }, "原因：逻辑问题"), h("option", { value: "prose" }, "原因：文笔劝退"),
            h("option", { value: "formulaic" }, "原因：套路化"), h("option", { value: "genre_mismatch" }, "原因：题材不合"), h("option", { value: "other" }, "原因：其他")) : null,
      ) : null;

      const openFlow = (kind, id = effReader) => {
        if (busy || !selChapter) return;
        setWorkflow({ kind, readerId: id, key: viewKey });
        setError(null); setToast(""); top();
      };
      const trial = id => openFlow("trial", id);
      const compare = id => openFlow("compare", id);
      const inspect = section => openFlow(section);
      const analysis = sections.some(([id]) => id === workflow?.kind);
      const flowActive = workflow && workflow.key === viewKey && (analysis || selReader) && selChapter;
      const flowPane = flowActive ? h(React.Fragment, null,
        h("div", { style: { ...S.row, justifyContent: "space-between", marginBottom: 6 } },
          h("strong", { style: S.title }, analysis ? "试读复盘" : workflow.kind === "trial" ? "集中试读" : "改稿对照"),
          h("button", { type: "button", style: S.ghost, disabled: busy || editing, onClick: () => go("book") }, "返回作品")),
        h("div", { style: { ...S.sub, marginBottom: 10 } }, analysis ? "《" + selBook.title + "》" : `《${selBook.title}》第 ${selChapter.sequenceNumber} 章 · 第 ${revision} 版`),
        h(analysis ? InsightPane : workflow.kind === "trial" ? TrialPane : RevisionPane, {
          key: viewKey, S, T, readers, sessionId, remote, busy, run, load, top, trial, compare, decision, dropLabels,
          initialSection: workflow.kind, inspect, scrollRef, setEditing, clearMessage: () => { setToast(""); setError(null); },
          configured: data.modelConfigured, readerId: workflow.readerId, initial: workflow.readerId,
          target: { bookId: effBook, chapterId: effChapter, revision, contextId, number: selChapter.sequenceNumber },
          clearReport: () => { setReportText(""); setReportFile(""); },
        })) : null;
      const bookPane = flowPane ?? (showImport ? importCard : h(React.Fragment, null,
        h("div", { className: books.length ? "nc-context" : "" },
        !books.length ? h("div", { style: { ...S.card, padding: 18 } },
          h("div", { style: { color: T.accent } }, icon("book", 31)),
          h("div", { style: { fontSize: 18, fontWeight: 650, margin: "8px 0 5px" } }, "这一章，读者还想追吗？"),
          h("div", { style: { ...S.sub, marginBottom: 14 } }, "先导入一章正文，再让不同口味的读者试读。你可以对照章评，点开段评回到原句。"),
          h("button", { type: "button", style: { ...S.primary, width: "100%" }, onClick: startImport }, icon("add"), "导入章节"),
          h("div", { style: { ...S.sub, marginTop: 8 } }, "导入只保存在当前工作区，不调用模型。")) :
        h("div", { style: S.card },
          h("div", { style: { ...S.row, marginBottom: 6 } },
            h("span", { style: S.title }, icon("book"), "当前作品"),
            h("button", { type: "button", style: { ...S.iconBtn, marginLeft: "auto", color: T.accent }, disabled: busy, onClick: startImport }, icon("add", 15), "导入章节")),
          h("select", { style: { ...S.input, fontWeight: 600 }, "aria-label": "当前作品", disabled: busy, value: effBook, onChange: e => chooseChapter(e.target.value, "") },
            books.map(b => h("option", { key: b.bookId, value: b.bookId }, b.title || b.bookId))),
          chapters.length ? h("select", { style: { ...S.input, marginTop: 6 }, "aria-label": "当前章节", disabled: busy, value: effChapter, onChange: e => chooseChapter(effBook, e.target.value) },
            chapters.map(c => h("option", { key: c.chapterId, value: c.chapterId }, /^第.+章/.test(c.title) ? c.title : `第 ${c.sequenceNumber} 章 · ${c.title}`))) :
            h("div", { style: S.sub }, "这本书只有书目，暂无正文。")),
        !activeView?.excerptOnly ? reviewCard : null),
        canRate ? h("div", { style: { ...S.row, marginBottom: 10 } },
          h("button", { type: "button", style: { ...S.ghost, flex: 1, color: T.accent, minHeight: 38 }, disabled: busy,
            onClick: () => trial(), title: "选择多位读者，确认后按序试读" }, icon("user"), "集中试读"),
          h("button", { type: "button", style: { ...S.ghost, flex: 1, minHeight: 38 }, disabled: busy || revision < 2,
            title: revision < 2 ? "本章只有一版，更新同一章后可对照" : "查看同一读者改稿前后的反馈",
            onClick: () => compare() }, icon("book"), "改稿对照")) : null,
        activeView && !activeView.excerptOnly ? insightNav(S, T, "", inspect, busy) : null,
        viewError ? h("div", { role: "alert", style: S.error }, viewError) : null,
        selChapter && !activeView && !viewError && phase === "ready" ? h("div", { style: S.empty }, "正在读取本章…") : null,
        textCard,
        responses.length ? comparisonCard : null,
        manualCard,
        !responses.length ? comparisonCard : null,
        ratings.length ? h("details", { style: S.card }, h("summary", null, "本书最近评分"),
          ratings.slice(0, 5).map((r, i) => h("button", {
            key: i, type: "button", disabled: busy, style: { ...S.ghost, display: "block", textAlign: "left", width: "100%", marginTop: 6 },
            onClick: () => chooseChapter(effBook, r.chapterId),
          }, h("div", { style: S.sub }, [readers.find(x => x.id === r.readerId)?.name, chapters.find(c => c.chapterId === r.chapterId)?.title, r.stars + " 星"].filter(Boolean).join(" · ")), r.comment))) : null));

      const readBooks = Array.isArray(data?.readBooks)
        ? data.readBooks.filter((item) => !effReader || item.readerId === effReader)
        : [];
      const reportPane = h(React.Fragment, null,
        readBooks.length ? h("div", { style: S.card },
          h("div", { style: { ...S.label, marginTop: 0 } }, `${selReader?.name ?? "当前读者"} 的最近评分`),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } },
            readBooks.slice(0, 8).map((item) => h("button", {
              key: `${item.readerId}:${item.bookId}`, type: "button", title: "回到这次评分的章节", disabled: busy,
              onClick: () => {
                const target = books.find(b => b.bookId === item.bookId)?.chapters.find(c => c.sequenceNumber === item.chapterNumber);
                if (!target) { setError("章节不可用，请刷新后重试。"); return; }
                setShowImport(false); go("book"); chooseChapter(item.bookId, target.chapterId);
              },
              style: { display: "block", color: T.ink, textAlign: "left", border: `1px solid ${T.line}`, borderRadius: 10, padding: 8, background: T.softer, minWidth: 0 } },
              h("div", { style: { fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, String(item.title ?? item.bookId)),
              h("div", { style: { color: T.muted, fontSize: 11, marginTop: 2 } }, `${item.stars} ★ · ${item.status === "drop" ? "弃书" : item.status === "watch" ? "观望" : "追更"} · ${item.ratings} 次 · 第 ${item.chapterNumber ?? "?"} 章`),
              item.comment ? h("div", { style: { fontSize: 11.5, marginTop: 4, lineHeight: 1.5, overflowWrap: "anywhere", wordBreak: "break-word" } }, String(item.comment).slice(0, 60)) : null)))) : null,
        h("div", { style: S.card },
          h("div", { style: S.label }, "全体读者日报"),
          h("div", { className: "nc-row" },
            h("input", { style: { ...S.input, flex: "1 1 130px" }, "aria-label": "日报日期", type: "date", disabled: busy, value: reportDate, onChange: (e) => { setReportDate(e.target.value); setReportText(""); setReportFile(""); } }),
            h("button", { type: "button", style: S.primary, onClick: () => doReport(false), disabled: busy }, "生成"),
            h("button", { type: "button", style: S.ghost, onClick: () => doReport(true), disabled: busy }, "保存")),
          reportFile ? h("div", { style: { color: T.ok, fontSize: 11.5, marginTop: 6 } }, `已写入 ${reportFile}`) : null,
          reportText
            ? h("div", { style: { ...S.card, marginTop: 10 } }, String(reportText).split(/\r?\n/).map((line, i) => {
                if (line.startsWith("# ")) return h("div", { key: i, style: { fontWeight: 700, fontSize: 14, margin: "0 0 6px" } }, line.slice(2));
                if (line.startsWith("### ")) return h("div", { key: i, style: { fontWeight: 600, margin: "10px 0 4px", color: T.accent } }, line.slice(4));
                if (line.startsWith("- ")) return h("div", { key: i, style: { margin: "2px 0 2px 10px", color: T.muted } }, line.slice(2));
                if (!line.trim()) return null;
                return h("div", { key: i, style: { margin: "2px 0" } }, line);
              }))
            : h("div", { style: S.empty }, "点击生成，查看全体读者当天的有效评分。")));

      const findPane = h(React.Fragment, null,
        h("div", { style: S.card },
          h("div", { style: { fontSize: 13, fontWeight: 600, marginBottom: 6 } }, "按标签找书"),
          h("div", { style: { ...S.empty, padding: "0 0 8px" } }, data?.demoSource === false ? "尚未接入真实书源。设置 READER_SOURCE=fake 并重启 DSH 可体验示例书单。" : "示例书源 · 喜好优先，雷点排除。"),
          h(TagPicker, { S, T, catalog, liked: findTags, disliked: findExclude, onLiked: setFindTags, onDisliked: setFindExclude }),
          h("button", { type: "button", style: { ...S.primary, width: "100%", marginTop: 8 }, onClick: () => findBooks(true), disabled: busy || data?.demoSource === false }, "按标签找 5 本"),
          h("button", { type: "button", style: { ...S.ghost, width: "100%", marginTop: 6 }, onClick: () => findBooks(false), disabled: busy || !selReader || data?.demoSource === false }, `按「${selReader?.name ?? "当前读者"}」的口味找 3 本`)),
        findMeta ? h("div", { style: { fontSize: 11, color: T.muted, margin: "0 2px 8px" } },
          `搜索标签：${(findMeta.searchedTags ?? []).join("、") || "—"}${Array.isArray(findMeta.unknownTags) && findMeta.unknownTags.length ? ` · 未收录：${findMeta.unknownTags.join("、")}` : ""}`) : null,
        h("details", { style: S.card },
          h("summary", null, "从公开链接导入（需白名单）"),
          h("div", { style: { ...S.row, marginBottom: 6 } },
            h("input", { style: { ...S.input, flex: 1 }, value: uil.bookId, onChange: (e) => setUil({ ...uil, bookId: e.target.value }), placeholder: "bookId" }),
            h("input", { style: { ...S.input, flex: 1 }, value: uil.bookTitle, onChange: (e) => setUil({ ...uil, bookTitle: e.target.value }), placeholder: "书名" })),
          h("div", { style: { ...S.row, marginBottom: 6 } },
            h("input", { style: { ...S.input, flex: 1 }, value: uil.chapterId, onChange: (e) => setUil({ ...uil, chapterId: e.target.value }), placeholder: "chapterId" }),
            h("input", { style: { ...S.input, width: 64 }, type: "number", min: 1, value: uil.sequenceNumber, onChange: (e) => setUil({ ...uil, sequenceNumber: e.target.value }), placeholder: "序号" })),
          h("input", { style: S.input, value: uil.chapterTitle, onChange: (e) => setUil({ ...uil, chapterTitle: e.target.value }), placeholder: "章节标题" }),
          h("div", { style: { height: 6 } }),
          h("input", { style: S.input, value: uil.url, onChange: (e) => setUil({ ...uil, url: e.target.value }), placeholder: "https://… 章节页地址" }),
          h("button", { type: "button", style: { ...S.ghost, marginTop: 8, width: "100%" }, onClick: doImportUrl, disabled: busy }, "导入这一节"),
          h("div", { style: { color: T.muted, fontSize: 11, marginTop: 6 } }, "只保存 ≤300 字摘录；需在 READER_PAGE_HOSTS 里列域名，遇付费墙/验证码会停止。")),
        found === null ? null : found.length === 0 ? h("div", { style: S.empty }, "暂时没有符合当前口味的作品，继续阅读以丰富画像。")
          : found.map((item, i) => { const b = item.book ?? item; return h("div", { key: b.bookId ?? i, style: S.card },
              h("div", { style: { fontWeight: 600 } }, String(b.title ?? b.bookId ?? "未命名")),
              b.author ? h("div", { style: { color: T.muted, fontSize: 11.5, marginTop: 2 } }, String(b.author)) : null,
              Array.isArray(item.matchedTags) && item.matchedTags.length
                ? h("div", { style: { marginTop: 5 } }, item.matchedTags.map((tag, j) => h("span", { key: j, style: S.chip }, String(tag))))
                : null,
              item.reason || b.summary ? h("div", { style: { marginTop: 6, fontSize: 12 } }, String(item.reason ?? b.summary)) : null,
              h("div", { style: { display: "flex", gap: 6, marginTop: 8 } },
                h("button", { type: "button", style: S.ghost, onClick: () => doShelfAdd(b), disabled: busy }, "加入书架"),
                h("button", { type: "button", style: S.ghost, onClick: () => doLearn(b, b.chapterId ?? "c1"), disabled: busy }, "看评论区")),
              learned[b.bookId]
                ? h("div", { style: { marginTop: 8, padding: "6px 8px", background: T.softer, borderRadius: 8, fontSize: 11.5, color: T.muted, lineHeight: 1.55 } },
                    `关注点：${(learned[b.bookId].hints ?? []).join("；") || "暂时没有可用的评论区信号"}`)
                : null); }));

      const pane = phase === "error" ? h("div", { style: S.empty }, "请点右上角刷新，重新载入本会话。")
        : !ready ? h("div", { style: S.empty }, "正在加载会话和读者档案…")
        : tab === "profile" ? profilePane : tab === "book" ? bookPane : tab === "report" ? reportPane : findPane;

      const notice = error || (busy ? "处理中，请稍候…" : phase === "loading" && ready ? "正在刷新…" : toast);
      return h("div", { style: S.root, className: "nc-panel", "aria-label": "AI 读者" },
        h("style", null, css),
        h("div", { style: S.head },
          h("div", { style: S.row },
            h("div", { style: { ...S.title, color: T.accent, gap: 7 } }, icon("book", 19), "AI 读者"),
            h("div", { className: "nc-tools" },
              THEMES.map(theme => h("button", {
                key: theme.id, type: "button", title: `底色：${theme.label}`, "aria-label": `底色：${theme.label}`, "aria-pressed": themeId === theme.id,
                onClick: () => chooseTheme(theme.id), style: { ...S.iconBtn, minWidth: 24, width: 25, padding: 3 },
              }, h("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 17, height: 17,
                borderRadius: "50%", background: theme.bg, color: theme.ink, border: `1px solid ${themeId === theme.id ? T.accent : theme.faint}` } }, themeId === theme.id ? icon("check", 12) : null))),
              h("button", { type: "button", style: S.iconBtn, onClick: () => { setWorkflow(null); return load(); }, title: "刷新", "aria-label": "刷新", disabled: busy || editing }, icon("refresh"), h("span", { className: "nc-hide-xs" }, "刷新")))),
          h("nav", { style: S.tabs, "aria-label": "读者功能" },
            tabBtn("book", "当前作品", "作品"), tabBtn("profile", "阅读档案", "档案"), tabBtn("report", "日报"), tabBtn("find", "找书"))),
        notice ? h("div", { role: error ? "alert" : "status", style: { ...S.row, flex: "none", padding: "6px 12px", fontSize: 12.5,
          maxHeight: "30%", overflowY: "auto", color: error ? T.danger : T.accent, background: T.softer } },
          h("span", { style: { flex: 1 } }, notice),
          !busy && phase === "ready" ? h("button", { style: S.iconBtn, type: "button", "aria-label": "关闭提示", onClick: () => { setError(null); setToast(""); } }, icon("close", 14)) : null) : null,
        h("div", { ref: scrollRef, className: "nc-pad", style: { flex: 1, minHeight: 0, overflowY: "auto", padding: 14,
          scrollPaddingTop: analysis ? 52 : 0, overscrollBehavior: "contain" } },
          h("div", { inert: phase !== "ready" && ready ? true : undefined }, pane),
          ready && phase !== "error" ? h("div", { style: { ...S.sub, display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 8, padding: "5px 3px" } },
            h("span", null, `今日评审 ${quota.chapters ?? 0}/${quota.maxChapters ?? 0} 章`),
            h("span", null, `token ${quota.tokens ?? 0}/${quota.maxTokens ?? 0}`)) : null));
    }

    const TAB_ID = "dsh-novel-comment";
    const TAB_KIND = "novel-reader";
    function OpenButton({ open }) {
      const [failed, setFailed] = React.useState(false);
      const title = failed ? "打开失败，点击重试或在右栏添加 AI 读者" : "打开 AI 读者 · 试读与段评";
      return h("button", {
        type: "button", className: "nc-launch", "aria-label": "AI 读者", title,
        onClick: async () => {
          try { await open(); setFailed(false); }
          catch { setFailed(true); }
        },
        style: {
          WebkitAppRegion: "no-drag", display: "inline-flex", alignItems: "center", flex: "none", gap: 5, whiteSpace: "nowrap",
          border: "1px solid var(--dsw-alias-border-l1,#dce4df)", background: "var(--dsw-alias-bg-l1,#f4f8f6)",
          color: "var(--dsw-alias-label-primary,#165c50)", borderRadius: 8, padding: "4px 9px", cursor: "pointer",
          minHeight: 30, font: "inherit", fontSize: 12, fontWeight: 550,
        },
      }, icon("book", 16), failed ? "重试打开" : "AI 读者");
    }

    return {
      inject: ["slots", "remote"],
      async apply(ctx) {
        let remote = null;
        try {
          const dispose = await ctx.remote.$mount(REMOTE);
          remote = ctx.get("remote.readerPanel") ?? null;
          if (typeof dispose === "function") ctx.effect(() => () => { try { dispose(); } catch { /* gone */ } });
          if (!remote) console.error("[novel-reader] remote.readerPanel 未注册");
        } catch (e) { console.error("[novel-reader] remote mount 失败", e); }
        const seat = ctx.inject(["sidebarRightTabs", "sidebarRight"], (scoped) => {
          const tabs = scoped.get("sidebarRightTabs");
          const right = scoped.get("sidebarRight");
          if (!tabs || !right) return;
          scoped.effect(() => tabs.register({ id: TAB_ID, kind: TAB_KIND, priority: "extension", keepMounted: true, title: () => "AI 读者",
            guide: [{ id: TAB_ID, order: 20, title: () => "AI 读者", description: () => "试读章节、对照读者反馈与定位段评" }] }), "novel-reader: tab type");
          scoped.effect(() => scoped.slots.inject("sidebar.right.pane.tab", () => scoped.slots.register(
            { name: "sidebar.right.pane.tab", key: TAB_ID, inject: (sessionId) => ({ sessionId, remote }) },
            (props) => h(ReaderPanel, { ...props, key: props.sessionId }))), "novel-reader: tab body");
          scoped.effect(() => scoped.slots.inject("conversation.session.header.utilities", () => scoped.slots.register(
            { name: "conversation.session.header.utilities", id: "dsh-novel-comment-open", order: 36,
              inject: () => ({ open: () => right.openTab(TAB_KIND) }) }, OpenButton)), "novel-reader: header button");
        });
        ctx.effect(() => () => { try { seat?.(); } catch { /* gone */ } });
      },
    };
  },
});
