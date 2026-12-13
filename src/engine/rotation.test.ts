import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BankItem } from './bank';
import type { Level } from './types';

/** A small 4/4/4 bank, plus 3 test-only items per level. */
const ITEMS: BankItem[] = [1, 2, 3].flatMap((l) => [
  ...[1, 2, 3, 4].map((n) => ({ l: l as Level, q: `L${l} שאלה ${n}`, a: 'כן', d: ['לא'], why: 'כי' })),
  ...[1, 2, 3].map((n) => ({ l: l as Level, x: true as const, q: `L${l} מבחן ${n}`, a: 'כן', d: ['לא'], why: 'כי' })),
]);

const fakeStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe('question rotation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('a 10-question practice round never repeats while unused questions are left, and never shows test-only ones', async () => {
    const { bankGenerator, resetRotation } = await import('./bank');
    resetRotation();
    const gen = bankGenerator('g5.x.small', ITEMS);
    // level 2 can borrow from 1 and 3: 12 questions, so a round of 10 has no repeat
    const round = Array.from({ length: 10 }, () => gen(2));
    expect(new Set(round.map((q) => q.prompt)).size).toBe(10);
    expect(round.some((q) => q.prompt.includes('מבחן'))).toBe(false);
    // the first 4 come from the child's level, then a neighbouring level lends its questions, marked with their own level
    expect(round.slice(0, 4).every((q) => q.level === 2)).toBe(true);
    expect(round.slice(4).every((q) => q.level !== 2)).toBe(true);
  });

  it('practice never borrows from two levels away; when all is used it repeats the least recently asked', async () => {
    const { bankGenerator, resetRotation } = await import('./bank');
    resetRotation();
    const gen = bankGenerator('g5.x.small', ITEMS);
    const asked = Array.from({ length: 24 }, () => gen(1));
    expect(asked.some((q) => q.level === 3)).toBe(false);
    // levels 1 and 2 hold 8 practice questions: every run of 8 has each of them once
    for (let i = 0; i + 8 <= asked.length; i += 8) expect(new Set(asked.slice(i, i + 8).map((q) => q.prompt)).size).toBe(8);
  });

  it('a test asks test-only questions first, then shared ones, and stays at its level', async () => {
    const { bankGenerator, resetRotation } = await import('./bank');
    resetRotation();
    const gen = bankGenerator('g5.x.small', ITEMS);
    const asked = Array.from({ length: 7 }, () => gen(2, undefined, 'test'));
    expect(asked.slice(0, 3).every((q) => q.prompt.startsWith('L2 מבחן'))).toBe(true);
    expect(asked.slice(3).every((q) => q.prompt.startsWith('L2 שאלה'))).toBe(true);
    expect(new Set(asked.map((q) => q.prompt)).size).toBe(7);
  });

  it('remembers what was asked when the app is opened again', async () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    const first = (await import('./bank')).bankGenerator('g5.x.small', ITEMS);
    const day1 = [first(1), first(1)].map((q) => q.prompt);
    vi.resetModules();
    const again = (await import('./bank')).bankGenerator('g5.x.small', ITEMS);
    const day2 = [again(1), again(1)].map((q) => q.prompt);
    expect(day2.some((p) => day1.includes(p))).toBe(false);
    const saved = JSON.parse(storage.getItem('limud-recent-v1')!);
    expect(Object.values(saved).flat().every((n) => Number.isInteger(n))).toBe(true); // indices only
  });

  it('a test still reaches its length when a level runs out of questions', async () => {
    const { bankTopic, resetRotation } = await import('./bank');
    const { buildExam } = await import('./exam');
    resetRotation();
    const topic = bankTopic({ id: 'g5.x.small', unit: 'u', title: 't', emoji: '🧪', lesson: [], items: ITEMS });
    const exam = buildExam([topic], 'easy', 12, () => 1);
    expect(exam).toHaveLength(12);
    expect(new Set(exam.map((e) => e.q.prompt)).size).toBe(12);
    expect(exam.filter((e) => e.q.prompt.includes('מבחן')).length).toBeGreaterThanOrEqual(3);
  });
});
