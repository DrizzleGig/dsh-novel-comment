import type { ChapterRating, ReaderAgent, TextLocator } from "../core/index.ts";
import { locateAnchor, sha256Hex, splitParagraphs } from "../reader/index.ts";
import { type Decision, quoteRange, ratingSource } from "./insights.ts";
import { differences, feedback, validChecks, type EffectCheck } from "./insights.ts";

export interface EffectQuery {
  bookId: string;
  id: string;
  chapterId: string;
  revision: number;
  contextId: string | null;
}

export type CheckInput = EffectQuery & Pick<EffectCheck, "stamp" | "result" | "note"> & { version: number };

type Manuscript = { content: string; contentHash: string; title: string | null; revision: number };
type Voice = Decision["voices"][number];
const normalized = (s: string) => s.normalize("NFC").replace(/[ \t\u3000]+/g, " ");
function uniqueParagraph(paragraphs: string[], quote: string) {
  const needle = normalized(quote);
  if (!needle.trim()) return null;
  let found: number | null = null;
  for (let i = 0; i < paragraphs.length; i++) {
    const text = paragraphs[i]!;
    const at = text.indexOf(needle);
    if (at < 0) continue;
    if (found !== null || text.indexOf(needle, at + 1) >= 0) return null;
    found = i;
  }
  return found;
}

// 改稿后不能按段号硬配。仅使用两版都唯一且指向同一新段落的旧引文。
function alignParagraph(item: Decision, old: Manuscript, current: Manuscript) {
  if (item.paragraph === null) return null;
  const before = splitParagraphs(old.content).map(normalized);
  const after = splitParagraphs(current.content).map(normalized);
  const hits = new Set<number>();
  for (const { locator } of item.voices) {
    if (!locator || locateAnchor(old.content, locator).start === null) throw new Error("原稿引文无法定位");
    if (old.contentHash === current.contentHash) return item.paragraph;
    if (uniqueParagraph(before, locator.quote) !== item.paragraph) continue;
    const index = uniqueParagraph(after, locator.quote);
    if (index !== null) hits.add(index);
  }
  return hits.size === 1 ? [...hits][0]! : null;
}

function matchesBaseline(r: ChapterRating, voices: Voice[]) {
  const first = voices[0]!;
  if (r.status !== first.status || r.stars !== first.stars || (r.dropReasonCode ?? null) !== first.reason ||
      ratingSource(r) !== first.source) return false;
  if (!first.locator) return r.chapterComment === first.comment;
  const comments = r.segmentComments.filter(s => s.locator.paragraphIndex === first.locator!.paragraphIndex);
  return comments.length === voices.length && voices.every((v,i) =>
    comments[i]!.comment === v.comment && comments[i]!.locator.quote === v.locator!.quote &&
    comments[i]!.locator.prefix === v.locator!.prefix && comments[i]!.locator.suffix === v.locator!.suffix);
}

function evidence(content: string, comment: string, locator?: TextLocator) {
  return { comment, quote: locator?.quote ?? "", range: locator ? quoteRange(content, locator) : null };
}

export function trackEffect(query: EffectQuery, item: Decision, old: Manuscript, current: Manuscript,
  history: ChapterRating[], readers: ReaderAgent[]) {
  if (old.contentHash !== item.contentHash || item.chapterId !== query.chapterId || item.revision > current.revision ||
      (item.revision === current.revision && item.contextId === query.contextId))
    throw new Error("需要本章或前文的改稿，重新评分不能代替改稿");
  const paragraph = alignParagraph(item, old, current);
  const ids = [...new Set(item.voices.map(v => v.readerId))];
  const rows = ids.map(id => {
    const voices = item.voices.filter(v => v.readerId === id);
    const baseline = voices[0]!;
    const reader = readers.find(r => r.id === id);
    const find = (version: Manuscript, context: string | null) => history.filter(r =>
      r.readerId === id && r.target.kind === "manuscript" && r.target.bookId === query.bookId &&
      r.target.chapterId === query.chapterId && r.target.chapterNumber === item.number &&
      r.target.revision === version.revision && r.target.contentHash === version.contentHash &&
      (r.contextId ?? null) === context);
    // 较晚的同版重评也不能替换清单里冻结的意见。旧评分不唯一时不推断其输入条件。
    const matches = find(old, item.contextId).filter(r => matchesBaseline(r, voices));
    const prior = matches.length === 1 ? matches[0] : undefined;
    const latest = find(current, query.contextId)[0];
    const changes = prior && latest ? differences(prior, latest) : [];
    if (!prior) changes.push("旧评条件无法唯一核对");
    const sameSource = !!latest && ratingSource(latest) === baseline.source;
    if (latest && !sameSource && !changes.includes("评分来源变化")) changes.push("评分来源变化");
    if (item.revision === current.revision && !changes.includes("前文已改动")) changes.push("前文已改动");
    const before = { stars: baseline.stars, status: baseline.status, source: baseline.source,
      reason: baseline.reason, comment: prior?.chapterComment ?? (item.paragraph === null ? baseline.comment : ""),
      segments: voices.filter(v => v.locator).map(v => evidence(old.content, v.comment, v.locator)) };
    const after = latest ? { ...feedback(latest)!, segments: latest.segmentComments.map(s => ({
      ...evidence(current.content, s.comment, s.locator), paragraph: s.locator.paragraphIndex,
    })) } : null;
    const again = !after || paragraph === null ? null :
      after.segments.some(seg => seg.paragraph === paragraph && seg.range !== null);
    return {
      id, name: reader?.name ?? baseline.name, active: reader?.status === "active",
      before, after, changes, sameSource, delta: after && sameSource ? after.stars - before.stars : null,
      again, sameReason: !!before.reason && after?.reason === before.reason,
      ratingId: latest?.id ?? null,
    };
  });
  const paired = rows.filter(r => r.sameSource);
  const dropped = rows.filter(r => r.before.status === "drop");
  const counts = {
    total: rows.length, reviewed: rows.filter(r => r.after).length,
    paired: paired.length, previousDrops: dropped.length,
    recovered: dropped.filter(r => r.sameSource && r.after?.status === "follow").length,
    stillDropped: dropped.filter(r => r.sameSource && r.after?.status === "drop").length,
    newDrops: paired.filter(r => r.before.status !== "drop" && r.after?.status === "drop").length,
    again: rows.filter(r => r.again).length,
  };
  const stamp = sha256Hex(JSON.stringify([query.bookId, item.id, item.note, current.revision, current.contentHash,
    query.contextId, rows.map(({ name, active, ...signals }) => signals)]));
  const checks = item.checks ?? [];
  return { stamp, counts, paragraph, rows, old, current, item, check: checks.find(c => c.stamp === stamp) ?? null,
    history: checks.filter(c => c.stamp !== stamp) };
}

export function recordEffect(view: ReturnType<typeof trackEffect>, input: CheckInput, now: string): Decision {
  const { item, stamp } = view;
  if (input.version !== item.version || input.stamp !== stamp)
    throw new Error("清单、评审或稿件已更新，请保留说明并刷新后复核");
  if (!view.counts.reviewed) throw new Error("至少需要一位原读者复评");
  const check: EffectCheck = { stamp, revision: view.current.revision, contextId: input.contextId,
    result: input.result, note: input.note, updatedAt: now };
  if (!validChecks([check])) throw new Error("请选定复核结论，说明最多 500 字");
  check.note = check.note.trim();
  return { ...item, version: item.version + 1, updatedAt: now, checks: [check, ...view.history] };
}
