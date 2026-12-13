import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseBackup, backupJson } from './backup';
import { toRows } from '../sync/progress';

const fakeStorage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe('sub-topic counters', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('counts practice and test answers per sub-topic beside the topic, and survive backup and sync', async () => {
    vi.stubGlobal('localStorage', fakeStorage());
    vi.stubGlobal('sessionStorage', fakeStorage());
    const store = await import('./store');
    store.actions.addProfile({ name: 'x', avatar: '🦊', grade: 5 });
    const pid = store.getData().profiles[0].id;
    const T = 'g5.hebrew.noun-adjective';
    store.actions.recordAnswer(pid, T, 1, 'first', undefined, 'proper');
    store.actions.recordAnswer(pid, T, 1, 'wrong', { prompt: 'p', given: 'g', correct: 'c' }, 'proper');
    store.actions.recordAnswer(pid, T, 1, 'second', undefined, 'adjective');
    store.actions.recordAnswer(pid, T, 1, 'first');
    store.actions.recordExam(pid, { packId: 'g5.hebrew', topicIds: [T], difficulty: 'easy', questions: 2, correct: 1, score: 50 }, [
      { topicId: T, level: 2, correct: true, sub: 'proper' },
      { topicId: T, level: 2, correct: false, sub: 'proper' },
    ]);

    const topics = store.getData().progress[pid].topics;
    const proper = topics[store.subKey(T, 'proper')];
    expect([proper.attempts, proper.firstTry, proper.secondTry, proper.byLevel]).toEqual([4, 2, 0, [1, 1, 0]]);
    expect(proper.level).toBe(1); // the adaptive level stays the topic's
    const adj = topics[store.subKey(T, 'adjective')];
    expect([adj.attempts, adj.firstTry, adj.secondTry]).toEqual([1, 0, 1]);
    expect(topics[T].attempts).toBe(6); // the topic still counts every answer once

    // the key passes the backup sanitizer and the sync database's topic-id rule
    const restored = parseBackup(backupJson(store.getData()));
    expect(restored.progress[pid].topics[store.subKey(T, 'proper')].attempts).toBe(4);
    const rows = toRows(store.getData().progress[pid], pid, 'f', store.getData().deviceId, Date.now());
    for (const r of rows.topics) expect(r.topic_id).toMatch(/^g[0-9]+\.[a-z0-9-]+\.[a-z0-9-]+$/);
    expect(rows.topics.map((r) => r.topic_id)).toContain(store.subKey(T, 'proper'));
  });
});
