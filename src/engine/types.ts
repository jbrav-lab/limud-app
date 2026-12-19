// Text markup used in prompts, options, lessons and solutions:
//   {3/4}      -> stacked fraction       {2 3/4} -> mixed number
//   [[ ... ]]  -> a left-to-right math span inside Hebrew text
//   **bold**   -> emphasis
export type RichText = string;

export type Level = 1 | 2 | 3;

export type QuadKind = 'square' | 'rectangle' | 'rhombus' | 'parallelogram' | 'trapezoid' | 'kite';

export type Visual =
  | { type: 'fractionBar'; parts: number; shaded: number; wholes?: number }
  | { type: 'numberLine'; min: number; max: number; ticksPerUnit: number; markAt?: number; labels?: boolean }
  | { type: 'decimalGrid'; shaded: number }
  | { type: 'angle'; degrees: number; showArc?: boolean }
  // series2 + legend: a double bar chart (two groups side by side, legend names [values, series2])
  | { type: 'barChart'; labels: string[]; values: number[]; title?: string; showValues?: boolean; series2?: number[]; legend?: [string, string] }
  | { type: 'table'; head: string[]; rows: (string | number)[][] }
  | { type: 'quad'; kind: QuadKind }
  | {
      type: 'triangleHeight';
      // Triangle with apex above base; dashed segment from apex to base line.
      apexX: number; // 0..1 along the base (can be outside for obtuse)
      isHeight: boolean;
    }
  | { type: 'rect'; w: number; h: number; unit: string; showLabels?: { w?: boolean; h?: boolean } }
  | { type: 'parallelogram'; base: number; height: number; side?: number; unit: string }
  | { type: 'triangleArea'; base: number; height: number; unit: string; obtuse?: boolean }
  | { type: 'lShape'; W: number; H: number; cutW: number; cutH: number; unit: string }
  | { type: 'compass' };

export type Answer =
  | { kind: 'number'; value: number; unit?: string }
  // value = num/den. form: any equivalent / must be fully reduced / must be a mixed number (whole + proper fraction)
  | { kind: 'fraction'; num: number; den: number; form?: 'any' | 'simplest' | 'mixed'; allowWhole?: boolean }
  | { kind: 'choice'; options: RichText[]; correct: number }
  | { kind: 'compare'; correct: '<' | '>' | '=' }
  | { kind: 'divRem'; q: number; r: number }
  // "choose all that are correct": the child must pick exactly the correct set
  | { kind: 'multi'; options: RichText[]; correct: number[] }
  // put items in order; `items` is the correct order, `start` the scrambled order shown (indices into items)
  | { kind: 'order'; items: RichText[]; start: number[] }
  // match each left item to one right item; pairs[i] = [left, right]; `rights` = right items in display order
  | { kind: 'match'; pairs: [RichText, RichText][]; rights: RichText[] }
  // a typed word or short phrase; any of `accept` is right (compared without case, niqqud or end punctuation). accept[0] is shown as the answer
  | { kind: 'text'; accept: string[] };

export interface Question {
  prompt: RichText;
  expression?: RichText; // shown big, left-to-right
  visual?: Visual;
  answer: Answer;
  hint?: RichText;
  solution: RichText[];
  /** A story/word problem: fractions in its prompt must appear in words AND as numbers (frBoth). */
  wordProblem?: boolean;
  /** The sub-topic (part) it comes from, in topics with `subtopics` (bank or generated), for results by part. */
  sub?: string;
  /** The level it was made at: a bank item's level, or a part's nearest level when the asked one has nothing (it counts at this level). */
  level?: Level;
}

export type LessonBlock =
  | { kind: 'text'; text: RichText }
  | { kind: 'example'; text: RichText; expression?: RichText }
  | { kind: 'visual'; visual: Visual; caption?: RichText }
  | { kind: 'tip'; text: RichText };

export interface Topic {
  id: string;
  unit: string;
  title: string;
  emoji: string;
  lesson: LessonBlock[];
  /**
   * `subs`: only questions from these sub-topics (topics with `subtopics`); omitted = all.
   * `use`: 'practice' (default) never asks a bank's test-only items; 'test' asks them first.
   */
  generate: (level: Level, subs?: readonly string[], use?: QuestionUse) => Question;
  /** For bank-based topics: the authored items (used by tests and future tools). */
  bank?: readonly { l: Level; s?: string }[];
  /**
   * Parts of the topic: a parent can pick them on their own when building a test, and results and
   * reports are given per part. Every bank item names one (`s`); generated topics declare them with
   * `partsTopic` (src/engine/parts.ts). `lesson`: a short lesson on just
   * that part (if one part has one, all must).
   */
  subtopics?: readonly Subtopic[];
}

/** What a question is for: practice, or a test (which may use test-only bank items). */
export type QuestionUse = 'practice' | 'test';

export interface Subtopic {
  id: string;
  title: string;
  lesson?: LessonBlock[];
}

export interface Unit {
  id: string;
  title: string;
  color: string;
}
