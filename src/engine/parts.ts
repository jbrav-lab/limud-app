import type { LessonBlock, Level, Question, QuestionUse, Subtopic, Topic } from './types';
import { pick } from './math';

/**
 * Parts for generated (math) topics, the counterpart of bank items' `s`.
 *
 * A part lists, per level, the question makers it uses (a maker is one kind of question; repeat one
 * to make it more frequent). `generate(level, subs)` then picks a maker from the chosen parts at that
 * level, or at the nearest level that has one (as banks do), and tags the question with its part and
 * the level it was made at, so results, reports and short lessons work by part as they do for Hebrew.
 */
export type Maker = (level: Level) => Question;

export interface GenPart extends Subtopic {
  levels: Partial<Record<Level, readonly Maker[]>>;
}

export function partsGenerator(parts: readonly GenPart[]): (level: Level, subs?: readonly string[], use?: QuestionUse) => Question {
  return (level, subs) => {
    const chosen = subs ? parts.filter((p) => subs.includes(p.id)) : [];
    const from = chosen.length ? chosen : parts;
    const atDistance = (d: number) =>
      from.flatMap((p) =>
        [...new Set([level - d, level + d])]
          .filter((l): l is Level => l >= 1 && l <= 3)
          .flatMap((l) => (p.levels[l] ?? []).map((make) => ({ p, make, l }))),
      );
    const pool = [0, 1, 2].map(atDistance).find((x) => x.length) ?? [];
    const { p, make, l } = pick(pool);
    return { ...make(l), sub: p.id, level: l };
  };
}

/** A generated topic made of parts; each part has a short lesson. */
export function partsTopic(t: { id: string; unit: string; title: string; emoji: string; lesson: LessonBlock[]; parts: GenPart[] }): Topic {
  return {
    id: t.id,
    unit: t.unit,
    title: t.title,
    emoji: t.emoji,
    lesson: t.lesson,
    generate: partsGenerator(t.parts),
    subtopics: t.parts.map(({ id, title, lesson }) => ({ id, title, ...(lesson ? { lesson } : {}) })),
  };
}
