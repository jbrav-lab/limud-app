import { describe, expect, it } from 'vitest';
import { loadPack, topicById } from '../curricula';
import { partsOf } from './Practice';

await loadPack('g5.hebrew');
await loadPack('g5.math');

describe('practice results by part', () => {
  it('tags bank questions with their sub-topic', () => {
    const t = topicById('g5.hebrew.noun-adjective')!;
    for (let i = 0; i < 30; i++) expect(t.generate(1, ['proper']).sub).toBe('proper');
  });

  it('groups by sub-topic when the topic has them, otherwise by topic', () => {
    const parts = partsOf([
      { result: 'first', topicId: 'g5.hebrew.noun-adjective', sub: 'proper' },
      { result: 'wrong', topicId: 'g5.hebrew.noun-adjective', sub: 'proper' },
      { result: 'second', topicId: 'g5.hebrew.noun-adjective', sub: 'adjective' },
      { result: 'wrong', topicId: 'g5.math.average' },
    ]);
    expect(parts.map((p) => [p.title, p.right, p.total])).toEqual([
      ['שם עצם פרטי וכללי', 1, 2],
      ['שם תואר והתאמה', 1, 1],
      [topicById('g5.math.average')!.title, 0, 1],
    ]);
  });
});
