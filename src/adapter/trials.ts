import type { BookRecord, ChapterRating } from "../core/index.ts";
import { addUsage, checkQuota, emptyUsage, sha256Hex } from "../reader/index.ts";
import { contextId, type ReaderService } from "./service.ts";
import { ratingSource as sourceOf, differences, feedback } from "./insights.ts";

interface Target {
  bookId: string;
  chapterId: string;
  revision: number;
  contextId: string | null;
}

function contextAt(book: BookRecord, number: number) {
  return contextId(book, number) ?? null;
}

async function validateTarget(service: ReaderService, target: Target) {
  const book = await service.getBook(target.bookId);
  const chapter = await service.getChapter(target.bookId, target.chapterId);
  if (!book || !chapter || chapter.contentOrigin === "public-page") throw new Error("只能选择已导入的作者稿");
  if (chapter.revision !== target.revision || contextAt(book, chapter.sequenceNumber) !== target.contextId)
    throw new Error("本章或前文已改稿，请刷新后重新选择");
  return { book, chapter };
}

/** 仅供侧栏只读查看。旧版可以来自历史记录，新版始终取有效评分。 */
export async function compareRevisions(service: ReaderService, target: Target & {
  readerId: string; before: number; source?: string;
}) {
  await validateTarget(service, target);
  if (!Number.isSafeInteger(target.before) || target.before < 1 || target.before >= target.revision)
    throw new Error("请选取早于当前稿的版本");
  const reader = await service.getReader(target.readerId);
  if (!reader || reader.status === "deleted") throw new Error("读者不存在");
  const { bookId, chapterId, readerId } = target;
  const query = { bookId, chapterId, readerId };
  const [old, current, history, valid] = await Promise.all([
    service.manuscriptVersion(bookId, chapterId, target.before),
    service.manuscriptVersion(bookId, chapterId, target.revision),
    service.listRatings(query), service.currentRatings(query),
  ]);
  const forVersion = (rows: ChapterRating[], version: typeof old) => rows.filter(r =>
    r.target.kind === "manuscript" && r.target.revision === version.revision && r.target.contentHash === version.contentHash);
  const a = forVersion(history, old), b = forVersion(valid, current);
  const sources = [...new Set([...a, ...b].map(sourceOf))];
  const source = target.source || "";
  if (source && !sources.includes(source as ReturnType<typeof sourceOf>)) throw new Error("此版本没有所选来源的反馈");
  // 优先匹配两版都有的同一来源。用户仍能明确查看手评或模型评分。
  const matching = source || ["模型", "手评", "模拟"].find(s =>
    a.some(r => sourceOf(r) === s) && b.some(r => sourceOf(r) === s));
  const choose = (rows: ChapterRating[]) => matching ? rows.find(r => sourceOf(r) === matching) : rows[0];
  const left = choose(a), right = choose(b);
  await validateTarget(service, target);
  return {
    sources, readerName: reader.name,
    before: { revision: old.revision, title: old.title, content: old.content, rating: feedback(left) },
    after: { revision: current.revision, title: current.title, content: current.content, rating: feedback(right) },
    changes: left && right ? differences(left, right) : [],
    delta: left && right ? right.stars - left.stars : null,
  };
}

interface TrialStep {
  chapterId: string;
  number: number;
  revision: number;
  contextId: string | null;
  stamp: string;
}
interface TrialRow {
  id: string;
  name: string;
  readerRevision: number;
  start: number;
  steps: TrialStep[];
  note: string;
}

/** 只做预览。按选中顺序分配今日余量，不跨章、不读取正文、不调用模型。 */
export async function planTrials(service: ReaderService, target: Target & { readerIds: string[] }, model: string) {
  const { book, chapter: goal } = await validateTarget(service, target);
  const ids = target.readerIds;
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length || ids.length > 8)
    throw new Error("请选择 1 至 8 位不同的读者");
  const readers = await service.listReaders();
  const byNumber = new Map((await service.listChapters(book.bookId)).map(c => [c.sequenceNumber, c]));
  const quota = await service.quota();
  let global = quota.global;
  const rows: TrialRow[] = [];
  let count = 0;
  for (const id of ids) {
    const reader = readers.find(r => r.id === id);
    if (!reader) throw new Error("读者已变化，请刷新");
    const memory = await service.getReviewMemory(id, book.bookId);
    const start = (memory?.validThrough ?? 0) + 1;
    const row: TrialRow = { id, name: reader.name, readerRevision: reader.revision, start, steps: [], note: "" };
    rows.push(row);
    if (reader.status !== "active") { row.note = "读者已停用"; continue; }
    if (start > goal.sequenceNumber) { row.note = "已读到本章，跳过"; continue; }
    let usage = quota.readers[id] ?? emptyUsage();
    for (let n = start; n <= goal.sequenceNumber; n++) {
      const chapter = byNumber.get(n);
      if (!chapter || chapter.contentOrigin === "public-page") {
        row.note = `第 ${n} 章缺少完整作者稿`;
        break;
      }
      const delta = { chapters: 1, words: chapter.wordCount, tokens: Math.ceil(chapter.wordCount * 2) };
      const shared = checkQuota(quota.limits.global, global, delta);
      const personal = checkQuota(quota.limits.reader, usage, delta);
      if (!shared.ok || !personal.ok) {
        row.note = `第 ${n} 章起${shared.ok ? "个人" : "全局"}配额不足`;
        break;
      }
      const contextId = contextAt(book, n);
      // 只绑定这一项及其目标，完成前一章不会使已确认的后续项失效。
      const stamp = sha256Hex(JSON.stringify([
        service.dataRoot, quota.date, model, book.bookId, goal.chapterId, goal.revision, target.contextId,
        id, reader.revision, reader.tasteVersion, memory?.generation ?? 1, n, chapter.chapterId, chapter.revision, contextId,
      ]));
      row.steps.push({ chapterId: chapter.chapterId, number: n, revision: chapter.revision, contextId, stamp });
      global = addUsage(global, delta);
      usage = addUsage(usage, delta);
      count++;
    }
  }
  return { rows, count, maxCalls: count * 2, words: global.words - quota.global.words, model, goal: goal.sequenceNumber };
}

/** 每次只执行复核过的一章。进度/回执由已有评审事务维护，重新预览即可续读。 */
export async function runTrialStep(service: ReaderService, target: Target & { readerId: string; stamp: string }, model: string) {
  if (!model) throw new Error("请先配置评审模型");
  const plan = await planTrials(service, { ...target, readerIds: [target.readerId] }, model);
  const row = plan.rows[0]!;
  const step = row.steps[0];
  if (!step || !step.stamp || step.stamp !== target.stamp)
    throw new Error("稿件、进度、配额或读者已变化，请重新预览" + (row.note ? " · " + row.note : ""));
  const result = await service.reviewChapter({
    bookId: target.bookId, chapterId: step.chapterId, readerId: row.id,
    expectedRevision: step.revision, expectedContext: step.contextId, expectedReaderRevision: row.readerRevision,
    expectedGoal: { chapterId: target.chapterId, revision: target.revision, contextId: target.contextId },
    // 两个面板目标不同也可能要补读同一章，使用同一份事务回执。
    requestId: "trial-" + sha256Hex(JSON.stringify([row.id, target.bookId, step.chapterId, step.revision, step.contextId])).slice(0, 48),
  });
  return { number: step.number, stars: result.rating.stars, status: result.rating.status,
    comment: result.rating.chapterComment, repaired: result.repaired };
}
