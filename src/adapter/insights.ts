import type { ChapterRating, ChapterRecord, RatingStatus, ReaderAgent, TextLocator } from "../core/index.ts";
import { isSafeId, locateAnchor, sha256Hex, splitParagraphs } from "../reader/index.ts";

type State = "todo" | "keep" | "done";
interface Voice {
  readerId: string;
  name: string;
  source: string;
  status: RatingStatus;
  stars: number;
  reason: string | null;
  comment: string;
  locator?: TextLocator;
}
interface Evidence {
  id: string;
  chapterId: string;
  title: string;
  number: number;
  revision: number;
  contextId: string | null;
  contentHash: string;
  paragraph: number | null;
  voices: Voice[];
}
export interface Decision extends Evidence {
  checks?: EffectCheck[];
  state: State;
  note: string;
  version: number;
  updatedAt: string;
}
export interface DecisionFile {
  schemaVersion: 1;
  bookId: string;
  items: Decision[];
}
export interface DecisionInput {
  bookId: string;
  id: string;
  version: number;
  state: State;
  note: string;
  stale: string;
}
const states = ["todo", "keep", "done"];
const results = ["resolved", "partial", "open", "unclear"] as const;
export interface EffectCheck {
  stamp: string;
  revision: number;
  contextId: string | null;
  result: typeof results[number];
  note: string;
  updatedAt: string;
}


export function validChecks(checks: EffectCheck[] | undefined) {
  return checks === undefined || (Array.isArray(checks) && checks.every(c => c &&
    typeof c.stamp === "string" && /^[a-f0-9]{64}$/.test(c.stamp) && results.includes(c.result) &&
    Number.isSafeInteger(c.revision) && c.revision > 0 && (c.contextId === null || typeof c.contextId === "string") &&
    typeof c.note === "string" && c.note.length <= 500 && typeof c.updatedAt === "string"));
}
export function validateDecisions(file: DecisionFile, bookId: string) {
  const seen = new Set<string>();
  if (file?.schemaVersion !== 1 || file.bookId !== bookId || !Array.isArray(file.items) ||
      file.items.some(item => {
        if (!item || !/^[a-f0-9]{64}$/.test(item.id) || seen.has(item.id) || !isSafeId(item.chapterId) ||
            !Number.isSafeInteger(item.version) || item.version < 1 || !Number.isSafeInteger(item.revision) || item.revision < 1 ||
            !states.includes(item.state) || typeof item.note !== "string" || typeof item.title !== "string" ||
            !validChecks(item.checks) || !Array.isArray(item.voices) || !item.voices.length ||
            item.voices.some(v => !v || !isSafeId(v.readerId) || typeof v.name !== "string" || typeof v.comment !== "string" ||
              (item.paragraph !== null && (typeof v.locator?.quote !== "string" || v.locator.paragraphIndex !== item.paragraph)))) return true;
        seen.add(item.id);
        return false;
      })) throw new Error("修改清单格式异常，请先核对备份，未覆盖原记录");
  return file.items;
}

export function ratingSource(r: ChapterRating) {
  if (r.model === "manual" && r.promptVersion === "manual") return "手评";
  return r.model === "fake-reader" ? "模拟" : "模型";
}

export function differences(before: ChapterRating, after: ChapterRating) {
  const notes: string[] = [];
  if (before.tasteVersion !== after.tasteVersion) notes.push("口味版本变化");
  if (ratingSource(before) !== ratingSource(after)) notes.push("评分来源变化");
  else if (before.model !== after.model) notes.push("模型变化");
  if (before.promptVersion !== after.promptVersion) notes.push("评审规则变化");
  if (before.target.kind === "manuscript" && before.target.chapterNumber > 1) {
    if (before.precedingContext === undefined || after.precedingContext === undefined) notes.push("旧记录缺少前文版本");
    else if (before.precedingContext !== after.precedingContext) notes.push("前文已改动");
  }
  if (ratingSource(before) === "模型" && ratingSource(after) === "模型") {
    if (!before.reviewConditions || !after.reviewConditions) notes.push("旧记录缺少模型输入条件");
    else if (before.reviewConditions !== after.reviewConditions && !notes.length) notes.push("人设、前文记忆或模型配置变化");
  }
  return notes;
}

export function feedback(rating?: ChapterRating) {
  if (!rating) return null;
  return {
    stars: rating.stars, status: rating.status, reason: rating.dropReasonCode ?? null,
    comment: rating.chapterComment, source: ratingSource(rating), model: rating.model,
    segments: rating.segmentComments.map(s => ({ quote: s.excerpt, comment: s.comment })),
  };
}

// 使用本章当前稿和前文都有效的记录，每章每人按时间只取一份。来源不同也不重复计人。
export function collectInsights(bookId: string, chapters: ChapterRecord[], readers: ReaderAgent[],
  ratings: ChapterRating[], items: Decision[], context: (n: number) => string | null) {
  const names = new Map(readers.map(r => [r.id, r.name]));
  const byChapter = new Map<string, Map<string, ChapterRating>>();
  const people = new Set<string>();
  for (const r of ratings) {
    if (r.target.kind !== "manuscript" || r.target.bookId !== bookId || !names.has(r.readerId)) continue;
    const key = r.target.chapterId;
    const map = byChapter.get(key) ?? new Map<string, ChapterRating>();
    if (!map.has(r.readerId)) map.set(r.readerId, r);
    byChapter.set(key, map);
    people.add(r.readerId);
  }
  const candidates = new Map<string, Evidence>();
  const dropped = new Set<string>();
  const previous = new Map<string, { number: number; status: RatingStatus }>();
  const reasons = new Map<string, number>();
  const rows = chapters.filter(c => c.contentOrigin !== "public-page").map(c => {
    const number = c.sequenceNumber;
    const chapter = { chapterId: c.chapterId, title: c.title, number, revision: c.revision,
      contextId: context(number), contentHash: c.contentHash };
    const paragraphVoices = new Map<number, Voice[]>();
    const votes: Voice[] = [];
    const counts = { follow: 0, watch: 0, drop: 0, first: 0, recovered: 0, cooling: 0 };
    const responses = [...(byChapter.get(c.chapterId)?.values() ?? [])].sort((a,b) => a.readerId.localeCompare(b.readerId)).map(r => {
      const voice: Voice = { readerId: r.readerId, name: names.get(r.readerId)!, source: ratingSource(r),
        status: r.status, stars: r.stars, comment: r.chapterComment, reason: r.dropReasonCode ?? null };
      votes.push(voice);
      for (const seg of r.segmentComments) {
        const i = seg.locator.paragraphIndex;
        const lines = paragraphVoices.get(i) ?? [];
        lines.push({ ...voice, comment: seg.comment, locator: seg.locator });
        paragraphVoices.set(i, lines);
      }
      const prior = previous.get(r.readerId);
      const from = prior?.number === number - 1 ? prior.status : null;
      previous.set(r.readerId, { number, status: r.status });
      const first = r.status === "drop" && !dropped.has(r.readerId);
      counts[r.status]++;
      if (first) {
        dropped.add(r.readerId);
        counts.first++;
        const reason = r.dropReasonCode ?? "other";
        reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
      }
      if (from === "drop" && r.status === "follow") counts.recovered++;
      if (from === "follow" && r.status === "watch") counts.cooling++;
      return { ...voice, first, from };
    });
    // 将决定绑定在这一组具体意见上。重新评分改变意见时不沿用作者之前的判断。
    const evidence = (paragraph: number | null, voices: Voice[]) => {
      const id = sha256Hex(JSON.stringify([bookId, chapter, paragraph, voices.map(({name, ...v}) => v)]));
      const entry = { ...chapter, id, paragraph, voices };
      candidates.set(id, entry);
      return entry;
    };
    const id = votes.length ? evidence(null, votes).id : null;
    const groups = [...paragraphVoices].map(([paragraph, voices]) => {
      const count = new Set(voices.map(v => v.readerId)).size;
      const stars = voices.map(v => v.stars);
      const spread = Math.max(...stars) - Math.min(...stars);
      const split = count > 1 && (new Set(voices.map(v => v.status)).size > 1 || spread >= 2);
      return { ...evidence(paragraph, voices), paragraph, count, split, spread };
    }).sort((a,b) => Number(b.split) - Number(a.split) || b.count - a.count || a.paragraph - b.paragraph);
    return { ...chapter, id, counts, responses, groups, missing: people.size - votes.length };
  });
  const current = new Map(rows.map(row => [row.chapterId, row]));
  const decisions = items.map(d => {
    const chapter = current.get(d.chapterId);
    const stale = !chapter || chapter.revision !== d.revision || chapter.contentHash !== d.contentHash ? "本章已改稿"
      : chapter.contextId !== d.contextId ? "前文已改稿" : !candidates.has(d.id) ? "反馈已更新" : "";
    return { ...d, stale };
  });
  return { candidates, decisions, rows, people: people.size, firstDrops: dropped.size, reasons: Array.from(reasons) };
}
type Desk = ReturnType<typeof collectInsights>;

export function decisionChange(desk: Desk, input: DecisionInput, now: string): Decision {
  const existing = desk.decisions.find(d => d.id === input.id);
  if (!states.includes(input.state) || typeof input.note !== "string" || input.note.length > 500)
    throw new Error("请选择清单状态，修改说明最多 500 字");
  if ((existing?.version ?? 0) !== input.version || (existing?.stale ?? "") !== input.stale)
    throw new Error("清单或稿件已变化，请刷新后核对");
  const entry = existing ?? desk.candidates.get(input.id);
  if (!entry) throw new Error("稿件或反馈已变化，请刷新后核对");
  const { stale: _stale, ...snapshot } = { stale: "", ...entry };
  return { ...snapshot, state: input.state, note: input.note.trim(), version: input.version + 1, updatedAt: now };
}

/** 仅定位在对应版本内已消歧的原句。段落偏移采用 LF 和 JS 字符串下标。 */
export function quoteRange(text: string, locator: TextLocator): [number, number] | null {
  const { paragraphIndex, start, end } = locateAnchor(text, locator);
  if (start === null || end === null) return null;
  let cursor = 0;
  for (const [i, paragraph] of splitParagraphs(text).entries()) {
    const offset = text.indexOf(paragraph, cursor);
    if (offset < 0) return null;
    if (i === paragraphIndex) return [offset + start, offset + end];
    cursor = offset + paragraph.length;
  }
  return null;
}

export async function evidenceText(entry: Evidence | undefined, index: number,
  read: (chapterId: string, revision: number) => Promise<{ content: string; contentHash: string }>) {
  if (!entry || !Number.isSafeInteger(index) || !entry.voices[index]) throw new Error("该条反馈已变化，请刷新");
  const original = await read(entry.chapterId, entry.revision);
  if (entry.contentHash !== original.contentHash) throw new Error("版本正文不一致，无法定位");
  const content = original.content.replace(/\r\n?/g, "\n");
  const locator = entry.voices[index]!.locator;
  const range = locator && quoteRange(content, locator);
  if (entry.paragraph !== null && !range) throw new Error("原句无法唯一定位，请核对该版正文");
  return { content, range: range ?? null };
}
