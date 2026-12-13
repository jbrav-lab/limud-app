import { useEffect, useRef, useState } from 'react';
import { AnswerInput, describeCorrect, describeUser, emptyUserAnswer } from '../components/AnswerInput';
import { Expression, MathText } from '../components/MathText';
import { Visual } from '../components/Visual';
import { checkAnswer, isComplete, type UserAnswer } from '../engine/check';
import { pick } from '../engine/math';
import { play } from '../engine/sound';
import { actions, getData, topicProgress } from '../engine/store';
import type { Level, Question } from '../engine/types';
import { dirClass, topicById } from '../curricula';
import { LessonBody } from './Lesson';

export const SESSION_LEN = 10;

/** One answer per question: the first answer is the one that counts (a spot check, not a guessing game). */
type Phase = 'answering' | 'correct' | 'revealed';

interface Current {
  topicId: string;
  level: Level;
  q: Question;
}

const PRAISE = ['מעולה! 🎉', 'כל הכבוד! 👏', 'נכון מאוד! ✨', 'יופי! 💪', 'אליפות! 🏆', 'מדויק! 🎯', 'וואו! 🤩'];

function nextQuestion(pid: string, topicIds: string[], prevKey?: string, subs?: readonly string[]): Current {
  for (let tries = 0; tries < 6; tries++) {
    const topicId = pick(topicIds);
    const level = topicProgress(getData(), pid, topicId).level;
    const q = topicById(topicId)!.generate(level, subs);
    const key = q.prompt + (q.expression ?? '');
    // a bank may lend a question from a nearby level once this one is used up: it counts at its own level
    if (key !== prevKey) return { topicId, level: q.level ?? level, q };
  }
  const topicId = pick(topicIds);
  const level = topicProgress(getData(), pid, topicId).level;
  const q = topicById(topicId)!.generate(level, subs);
  return { topicId, level: q.level ?? level, q };
}

type Result = 'first' | 'second' | 'wrong';

/** A part of the session for the results screen: a sub-topic when the topic has them, otherwise the topic. */
interface Part {
  key: string;
  topicId: string;
  /** The sub-topic, when the part is one. */
  sub?: string;
  title: string;
  right: number;
  total: number;
}

/** Below this share of right answers a part counts as hard, and the results offer its lesson. */
export const WEAK_SHARE = 0.6;

/** After this many wrong answers in one part during a session, practice offers its short lesson. */
export const LESSON_AFTER_WRONG = 2;

export function partsOf(log: { result: Result; topicId: string; sub?: string }[]): Part[] {
  const parts = new Map<string, Part>();
  for (const r of log) {
    const topic = topicById(r.topicId)!;
    const sub = r.sub ? topic.subtopics?.find((x) => x.id === r.sub) : undefined;
    const key = sub ? `${r.topicId}/${sub.id}` : r.topicId;
    const p = parts.get(key) ?? { key, topicId: r.topicId, ...(sub ? { sub: sub.id } : {}), title: sub ? sub.title : topic.title, right: 0, total: 0 };
    p.total++;
    if (r.result !== 'wrong') p.right++;
    parts.set(key, p);
  }
  return [...parts.values()];
}

export function Practice({
  pid,
  topicIds,
  title,
  subs,
  onExit,
  onLesson,
}: {
  pid: string;
  topicIds: string[];
  title: string;
  /** Only these parts of the (single) topic. */
  subs?: readonly string[];
  onExit: () => void;
  /** Open a topic's lesson, or the short lesson on one part (offered on the results for parts that were hard). */
  onLesson: (topicId: string, sub?: string) => void;
}) {
  const [cur, setCur] = useState<Current>(() => nextQuestion(pid, topicIds, undefined, subs));
  const [user, setUser] = useState<UserAnswer>(() => emptyUserAnswer(cur.q.answer));
  const [phase, setPhase] = useState<Phase>('answering');
  const [hintUsed, setHintUsed] = useState(false);
  const [note, setNote] = useState<string>();
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ result: Result; topicId: string; sub?: string }[]>([]);
  const [toast, setToast] = useState<string>();
  const [showSolution, setShowSolution] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');
  const [reading, setReading] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const answered = phase === 'correct' || phase === 'revealed';

  // Focus "next" only after a pause, so the Enter key that submitted the answer doesn't also skip the feedback.
  useEffect(() => {
    if (!answered) return;
    const t = setTimeout(() => nextRef.current?.focus({ preventScroll: true }), 500);
    return () => clearTimeout(t);
  }, [answered]);

  const record = (result: Result, u: UserAnswer) => {
    const r = actions.recordAnswer(
      pid,
      cur.topicId,
      cur.level,
      result,
      result === 'wrong' ? { prompt: cur.q.prompt, expression: cur.q.expression, given: describeUser(u, cur.q.answer), correct: describeCorrect(cur.q.answer) } : undefined,
      cur.q.sub,
    );
    setResults((rs) => [...rs, { result, topicId: cur.topicId, sub: cur.q.sub }]);
    if (r.levelChange === 1) {
      setToast(`🚀 עלית לרמה ${cur.level + 1}!`);
      play('levelup');
    } else if (r.levelChange === -1) {
      setToast('נתרגל קצת ברמה קלה יותר 🙂');
    }
  };

  const submit = (u: UserAnswer = user) => {
    if (phase === 'correct' || phase === 'revealed') return;
    if (!isComplete(u)) return;
    const res = checkAnswer(cur.q.answer, u);
    setNote(res.note);
    if (res.correct) {
      setPhase('correct');
      setMessage(pick(PRAISE));
      play('correct');
      record(hintUsed ? 'second' : 'first', u);
    } else {
      setPhase('revealed');
      setMessage('לא הפעם. התשובה הנכונה מסומנת, וכך פותרים:');
      setShowSolution(true);
      play('wrong');
      record('wrong', u);
    }
  };

  const loadQuestion = (n: Current) => {
    setCur(n);
    setUser(emptyUserAnswer(n.q.answer));
    setPhase('answering');
    setHintUsed(false);
    setNote(undefined);
    setShowSolution(false);
    setReading(false);
  };

  const restart = () => {
    setDone(false);
    setResults([]);
    setIndex(0);
    setToast(undefined);
    loadQuestion(nextQuestion(pid, topicIds, undefined, subs));
  };

  const next = () => {
    setToast(undefined);
    if (index + 1 >= SESSION_LEN) {
      actions.endSession(pid);
      setDone(true);
      play('finish');
      return;
    }
    loadQuestion(nextQuestion(pid, topicIds, cur.q.prompt + (cur.q.expression ?? ''), subs));
    setIndex((i) => i + 1);
  };

  if (done) {
    const right = results.filter((r) => r.result !== 'wrong').length;
    const parts = partsOf(results);
    const hard = parts.filter((p) => p.right / p.total < WEAK_SHARE);
    return (
      <div className="screen summary">
        <h1>סיימתם!</h1>
        <p className="summary-line">
          {right === 1 ? 'תשובה נכונה אחת' : `${right} תשובות נכונות`} מתוך {SESSION_LEN}
        </p>
        <div className="dots" aria-hidden>
          {results.map((r, i) => (
            <span key={i} className={`dot ${r.result}`} />
          ))}
        </div>
        <div className="card parts">
          <h3>{parts.length > 1 ? 'לפי חלק' : parts[0]?.sub ? 'החלק' : 'הנושא'}</h3>
          <ul>
            {parts.map((p) => (
              <li key={p.key} className={p.right / p.total < WEAK_SHARE ? 'hard' : ''}>
                <span className="part-title">{p.title}</span>
                <span className="part-score">
                  {p.right} מתוך {p.total}
                </span>
              </li>
            ))}
          </ul>
          {hard.length > 0 && (
            <div className="part-help">
              <p>{hard.length === 1 ? 'החלק הזה היה קשה. כדאי לקרוא שוב את ההסבר:' : 'החלקים האלה היו קשים. כדאי לקרוא שוב את ההסבר:'}</p>
              {lessonsFor(hard).map((l) => (
                <button key={l.key} className="btn ghost" onClick={() => onLesson(l.topicId, l.sub)}>
                  📖 {l.title}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="row center">
          <button className="btn primary" onClick={restart}>
            עוד סבב
          </button>
          <button className="btn ghost" onClick={onExit}>
            חזרה לנושאים
          </button>
        </div>
      </div>
    );
  }

  const topic = topicById(cur.topicId)!;
  const a = cur.q.answer;
  // The short lesson on this question's part (or the topic's lesson), offered after repeated mistakes in it.
  const part = cur.q.sub ? topic.subtopics?.find((x) => x.id === cur.q.sub) : undefined;
  const partLesson = part?.lesson ? { title: part.title, blocks: part.lesson } : { title: topic.title, blocks: topic.lesson };
  const wrongInPart = results.filter((r) => r.result === 'wrong' && r.topicId === cur.topicId && (r.sub ?? '') === (cur.q.sub ?? '')).length;
  const offerLesson = phase === 'revealed' && wrongInPart >= LESSON_AFTER_WRONG && partLesson.blocks.length > 0;
  const reveal = answered
    ? { correctIndex: a.kind === 'choice' ? a.correct : undefined, picked: user.kind === 'choice' ? user.index : undefined, correctSign: a.kind === 'compare' ? a.correct : undefined }
    : undefined;

  return (
    <div className="screen practice">
      <header className="subbar">
        <button className="back" onClick={onExit} aria-label="יציאה">
          ✕
        </button>
        <div className="pbar" aria-label={`שאלה ${index + 1} מתוך ${SESSION_LEN}`}>
          <div className="pfill" style={{ width: `${(index / SESSION_LEN) * 100}%` }} />
        </div>
        <span className="qcount">
          {index + 1}/{SESSION_LEN}
        </span>
      </header>
      <div className="qmeta">
        {topicIds.length > 1 ? `${topic.emoji} ${topic.title}` : title} · רמה {cur.level}
      </div>

      {toast && <div className="toast">{toast}</div>}

      <div className={`card question ${phase} ${dirClass(cur.topicId)}`} key={index}>
        <p className="prompt">
          <MathText text={cur.q.prompt} />
        </p>
        {cur.q.visual && <Visual v={cur.q.visual} />}
        {cur.q.expression && <Expression text={cur.q.expression} />}

        <AnswerInput answer={a} value={user} onChange={(u) => { setUser(u); setNote(undefined); }} onSubmit={submit} disabled={answered} reveal={reveal} />

        {note && <p className="note">{note}</p>}

        {hintUsed && !answered && cur.q.hint && (
          <p className="hint">
            💡 <MathText text={cur.q.hint} />
          </p>
        )}

        {phase !== 'answering' && <p className={`feedback ${phase}`}>{message}</p>}

        {phase === 'correct' && !showSolution && (
          <button className="link small" onClick={() => setShowSolution(true)}>
            איך פותרים?
          </button>
        )}
        {offerLesson && (
          <button className="btn ghost lesson-offer" onClick={() => setReading(true)}>
            📖 הסבר קצר: {partLesson.title}
          </button>
        )}
        {showSolution && (
          <div className="solution">
            {phase === 'revealed' && (
              <p>
                התשובה הנכונה: <MathText text={describeCorrect(a)} />
              </p>
            )}
            <ol>
              {cur.q.solution.map((s, i) => (
                <li key={i}>
                  <MathText text={s} />
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className="actions">
        {!answered && a.kind !== 'choice' && a.kind !== 'compare' && (
          <button className="btn primary wide" disabled={!isComplete(user)} onClick={() => submit()}>
            בדיקה ✓
          </button>
        )}
        {!answered && phase === 'answering' && !hintUsed && cur.q.hint && (
          <button className="btn ghost" onClick={() => setHintUsed(true)}>
            💡 רמז
          </button>
        )}
        {answered && (
          <button className="btn primary wide" onClick={next} ref={nextRef}>
            {index + 1 >= SESSION_LEN ? 'לתוצאות' : 'הבא ←'}
          </button>
        )}
      </div>

      {reading && (
        <div className="sheet-backdrop" onClick={() => setReading(false)}>
          <div className="sheet lesson-sheet" role="dialog" aria-modal="true" aria-label={partLesson.title} onClick={(e) => e.stopPropagation()}>
            <h2>📖 {partLesson.title}</h2>
            <LessonBody blocks={partLesson.blocks} topicId={cur.topicId} />
            <button className="btn primary wide" onClick={() => setReading(false)}>
              הבנתי, חוזרים לשאלה
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** One lesson button per hard part: its short lesson if it has one, otherwise its topic's (once). */
function lessonsFor(hard: Part[]) {
  const out = new Map<string, { key: string; topicId: string; sub?: string; title: string }>();
  for (const p of hard) {
    const topic = topicById(p.topicId)!;
    const own = p.sub && topic.subtopics?.find((x) => x.id === p.sub)?.lesson;
    const l = own ? { key: p.key, topicId: p.topicId, sub: p.sub, title: p.title } : { key: p.topicId, topicId: p.topicId, title: topic.title };
    out.set(l.key, l);
  }
  return [...out.values()];
}
