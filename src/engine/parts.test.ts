import { describe, expect, it } from 'vitest';
import { partsTopic } from './parts';
import type { Level, Question } from './types';
import { loadPack, topicById } from '../curricula';

const q = (tag: string) => (l: Level): Question => ({ prompt: `${tag}@${l}`, answer: { kind: 'number', value: l }, solution: ['-'] });

const topic = partsTopic({
  id: 't',
  unit: 'u',
  title: 'T',
  emoji: '·',
  lesson: [{ kind: 'text', text: '-' }],
  parts: [
    { id: 'a', title: 'A', levels: { 1: [q('a')], 2: [q('a')] } },
    { id: 'b', title: 'B', levels: { 3: [q('b')] } },
  ],
});

describe('parts for generated topics', () => {
  it('declares the parts as sub-topics', () => {
    expect(topic.subtopics!.map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('asks only the chosen parts and tags each question with its part and level', () => {
    for (let i = 0; i < 50; i++) {
      const x = topic.generate(2, ['a']);
      expect([x.sub, x.level, x.prompt]).toEqual(['a', 2, 'a@2']);
    }
  });

  it('uses the nearest level when a chosen part has nothing at the asked one', () => {
    for (let i = 0; i < 50; i++) expect(topic.generate(1, ['b'])).toMatchObject({ sub: 'b', level: 3, prompt: 'b@3' });
    for (let i = 0; i < 50; i++) expect(topic.generate(3, ['a'])).toMatchObject({ sub: 'a', level: 2 });
  });

  it('without parts chosen, asks every part that has the level', () => {
    const seen = new Set(Array.from({ length: 60 }, () => topic.generate(3).sub));
    expect([...seen]).toEqual(['b']);
    expect(new Set(Array.from({ length: 60 }, () => topic.generate(2, ['a', 'b']).sub))).toEqual(new Set(['a']));
  });

  it('works for the grade-5 math pack: a part-only round stays in that part', async () => {
    await loadPack('g5.math');
    const t = topicById('g5.math.fraction-compare')!;
    for (const l of [1, 2, 3] as Level[]) for (let i = 0; i < 30; i++) expect(t.generate(l, ['benchmarks']).sub).toBe('benchmarks');
    expect(topicById('g5.math.data-reading')!.subtopics!.length).toBeGreaterThanOrEqual(3);
  });
});
