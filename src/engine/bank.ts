import type { LessonBlock, Level, Question, QuestionUse, RichText, Topic, Subtopic } from './types';
import { shuffle } from './math';

/**
 * Question banks: authored questions (as data) instead of code generators.
 * Used by subjects like science, Hebrew and English. Each item has a level (1-3) and one shape:
 *   choice:  { q, a: correct, d: [distractors] }
 *   true/false: { tf: statement, t: true|false }
 *   multi (choose all correct): { q, multi: [all correct], d: [distractors] }
 *   order:   { q, order: [items in the correct order] }
 *   match:   { q, match: [[left, right], ...] }
 *   number:  { q, num, unit? }
 *   text:    { q, text: [accepted answers; the first is shown as the answer] }
 * `why` is the explanation shown after answering; `hint` is optional.
 * `x: true` marks a test-only item: practice never shows it, so a test can check understanding
 * rather than memory of a practised question.
 */
interface Base {
  l: Level;
  /** Sub-topic id, for topics that declare `subtopics`. */
  s?: string;
  /** Test-only: never asked in practice. */
  x?: true;
  why: RichText | RichText[];
  hint?: RichText;
}
export type BankItem = Base &
  (
    | { q: RichText; a: RichText; d: RichText[] }
    | { tf: RichText; t: boolean }
    | { q: RichText; multi: RichText[]; d: RichText[] }
    | { q: RichText; order: RichText[] }
    | { q: RichText; match: [RichText, RichText][] }
    | { q: RichText; num: number; unit?: string }
    | { q: RichText; text: string[] }
  );

export const TRUE_LABEL = 'נכון ✔';
export const FALSE_LABEL = 'לא נכון ✘';

export function bankQuestion(item: BankItem): Question {
  const solution = Array.isArray(item.why) ? item.why : [item.why];
  const common = { solution, hint: item.hint, wordProblem: true, level: item.l, ...(item.s ? { sub: item.s } : {}) };
  if ('tf' in item) {
    return { ...common, prompt: `נכון או לא נכון?\n**${item.tf}**`, answer: { kind: 'choice', options: [TRUE_LABEL, FALSE_LABEL], correct: item.t ? 0 : 1 } };
  }
  if ('a' in item) {
    const options = shuffle([item.a, ...item.d]);
    return { ...common, prompt: item.q, answer: { kind: 'choice', options, correct: options.indexOf(item.a) } };
  }
  if ('multi' in item) {
    const options = shuffle([...item.multi, ...item.d]);
    return { ...common, prompt: item.q, answer: { kind: 'multi', options, correct: item.multi.map((m) => options.indexOf(m)) } };
  }
  if ('order' in item) {
    const n = item.order.length;
    let start = shuffle([...Array(n).keys()]);
    while (start.every((v, i) => v === i)) start = shuffle(start); // never start already solved
    return { ...common, prompt: item.q, answer: { kind: 'order', items: item.order, start } };
  }
  if ('match' in item) {
    return { ...common, prompt: item.q, answer: { kind: 'match', pairs: item.match, rights: shuffle(item.match.map(([, r]) => r)) } };
  }
  if ('text' in item) {
    return { ...common, prompt: item.q, answer: { kind: 'text', accept: item.text } };
  }
  return { ...common, prompt: item.q, answer: { kind: 'number', value: item.num, unit: item.unit } };
}

/**
 * Recently asked items per topic (indices into its bank, newest first), so a bank goes through every
 * question before it repeats one. Kept per device in localStorage under RECENT_KEY so a new visit
 * doesn't start with the same questions: item indices only, nothing about the child.
 */
export const RECENT_KEY = 'limud-recent-v1';
const MAX_RECENT = 120;
let recent: Map<string, number[]> | undefined;

function recentMap(): Map<string, number[]> {
  if (recent) return recent;
  recent = new Map();
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RECENT_KEY) : null;
    const obj: unknown = raw ? JSON.parse(raw) : null;
    if (obj && typeof obj === 'object')
      for (const [k, v] of Object.entries(obj as Record<string, unknown>))
        if (k.length <= 200 && Array.isArray(v)) recent.set(k, v.filter((n): n is number => Number.isInteger(n) && n >= 0).slice(0, MAX_RECENT));
  } catch {
    // unreadable or blocked storage: rotate within this visit only
  }
  return recent;
}

function remember(key: string, idx: number, keep: number) {
  const m = recentMap();
  m.set(key, [idx, ...(m.get(key) ?? []).filter((i) => i !== idx)].slice(0, Math.max(1, Math.min(keep, MAX_RECENT))));
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RECENT_KEY, JSON.stringify(Object.fromEntries(m)));
  } catch {
    // full or blocked storage: the in-memory rotation still works
  }
}

/** For tests: forget the rotation (as on a new device). */
export function resetRotation() {
  recent = new Map();
}

/** A short fingerprint of a bank: topics in different grades may share a local id, and a changed bank starts a fresh rotation. */
function fingerprint(all: BankItem[]): string {
  const text = all.map((it) => JSON.stringify('q' in it ? it.q : it.tf)).join('|');
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '.' + all.length;
}

export function bankGenerator(localId: string, all: BankItem[]): (level: Level, subs?: readonly string[], use?: QuestionUse) => Question {
  const topicKey = localId + '#' + fingerprint(all);
  return (level: Level, subs?: readonly string[], use: QuestionUse = 'practice') => {
    // keep each item's index in the whole bank; practice never sees test-only items
    const every = all.map((it, i) => [it, i] as const).filter(([it]) => use === 'test' || !it.x);
    const chosen = subs ? every.filter(([it]) => it.s !== undefined && subs.includes(it.s)) : every;
    const indexed = chosen.length ? chosen : every;
    const key = (use === 'test' ? 't|' : '') + (subs ? topicKey + '|' + [...subs].sort().join(',') : topicKey);
    const seen = recentMap().get(key) ?? [];
    const fresh = (p: (readonly [BankItem, number])[]) => p.filter(([, i]) => !seen.includes(i));
    const atDistance = (d: number) => indexed.filter(([it]) => Math.abs(it.l - level) === d);
    const own = atDistance(0);
    const levelPool = own.length ? own : atDistance(1).length ? atDistance(1) : atDistance(2);
    let pick: (readonly [BankItem, number])[];
    if (use === 'test') {
      // a test stays at the asked level (the test builder moves levels itself): unseen test-only items
      // first, then unseen shared ones, then the least recently asked
      pick = [fresh(levelPool.filter(([it]) => it.x)), fresh(levelPool)].find((p) => p.length) ?? [];
    } else {
      // practice: unseen at this level, then unseen one level away (never two: too big a jump), then the least recently asked here
      pick = [fresh(levelPool), fresh(atDistance(1))].find((p) => p.length) ?? [];
    }
    if (!pick.length) {
      // all used: the least recently asked (practice: at this level or one away, so it cycles through more)
      const pool = use === 'test' || !own.length ? levelPool : [...levelPool, ...atDistance(1)];
      const age = (i: number) => (seen.includes(i) ? seen.indexOf(i) : Infinity);
      const oldest = Math.max(...pool.map(([, i]) => age(i)));
      pick = pool.filter(([, i]) => age(i) === oldest);
    }
    const [item, idx] = pick[Math.floor(Math.random() * pick.length)];
    // remember all but one of the pool, so every question comes up before any repeats
    remember(key, idx, indexed.length - 1);
    return bankQuestion(item);
  };
}

/** Build a topic whose questions come from a bank. */
export function bankTopic(t: {
  id: string;
  unit: string;
  title: string;
  emoji: string;
  lesson: LessonBlock[];
  items: BankItem[];
  subtopics?: Subtopic[];
}): Topic {
  return {
    id: t.id,
    unit: t.unit,
    title: t.title,
    emoji: t.emoji,
    lesson: t.lesson,
    generate: bankGenerator(t.id, t.items),
    bank: t.items,
    ...(t.subtopics ? { subtopics: t.subtopics } : {}),
  };
}
