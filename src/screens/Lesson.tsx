import { Expression, MathText } from '../components/MathText';
import { Visual } from '../components/Visual';
import { mastery, subKey, topicProgress, useData } from '../engine/store';
import type { LessonBlock } from '../engine/types';
import { dirClass, topicById, unitById } from '../curricula';
import { Levels } from './Home';

/** The blocks of a lesson (a topic's, or a short one on one part of it). */
export function LessonBody({ blocks, topicId }: { blocks: readonly LessonBlock[]; topicId: string }) {
  return (
    <div className={`card lesson-body ${dirClass(topicId)}`}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'text':
            return (
              <p key={i}>
                <MathText text={b.text} />
              </p>
            );
          case 'tip':
            return (
              <p key={i} className="tip">
                💡 <MathText text={b.text} />
              </p>
            );
          case 'example':
            return (
              <div key={i} className="example">
                {b.text && <MathText text={b.text} />}
                {b.expression && <Expression text={b.expression} />}
              </div>
            );
          case 'visual':
            return (
              <figure key={i}>
                <Visual v={b.visual} />
                {b.caption && (
                  <figcaption>
                    <MathText text={b.caption} />
                  </figcaption>
                )}
              </figure>
            );
        }
      })}
    </div>
  );
}

/**
 * A topic's lesson, or (with `sub`) the short lesson on one part of it.
 * `onPractice(sub)`: practice the whole topic, or only that part.
 */
export function Lesson({
  pid,
  topicId,
  sub,
  onPractice,
  onPart,
  onBack,
}: {
  pid: string;
  topicId: string;
  sub?: string;
  onPractice: (sub?: string) => void;
  /** Open the short lesson on one part. */
  onPart: (sub: string) => void;
  onBack: () => void;
}) {
  const data = useData();
  const topic = topicById(topicId);
  const unit = topic && unitById(topic.unit);
  if (!topic || !unit) return null;
  const part = sub ? topic.subtopics?.find((s) => s.id === sub && s.lesson) : undefined;
  const parts = (topic.subtopics ?? []).filter((s) => s.lesson);

  if (part) {
    const sp = topicProgress(data, pid, subKey(topicId, part.id));
    return (
      <div className="screen lesson" style={{ '--unit': unit.color } as React.CSSProperties}>
        <header className="subbar">
          <button className="back" onClick={onBack} aria-label="חזרה">
            →
          </button>
          <div>
            <div className="crumb">
              {topic.emoji} {topic.title}
            </div>
            <h1>{part.title}</h1>
          </div>
        </header>
        <LessonBody blocks={part.lesson!} topicId={topicId} />
        <button className="btn primary wide" onClick={() => onPractice(part.id)}>
          תרגול על החלק הזה ▶
        </button>
        {sp.attempts > 0 && (
          <p className="muted center small-text">
            {sp.attempts === 1 ? 'שאלה אחת' : `${sp.attempts} שאלות`} בחלק הזה עד עכשיו, {sp.firstTry + sp.secondTry} מהן נכונות
          </p>
        )}
      </div>
    );
  }

  const tp = topicProgress(data, pid, topicId);
  return (
    <div className="screen lesson" style={{ '--unit': unit.color } as React.CSSProperties}>
      <header className="subbar">
        <button className="back" onClick={onBack} aria-label="חזרה">
          →
        </button>
        <div>
          <div className="crumb">{unit.title}</div>
          <h1>
            {topic.emoji} {topic.title}
          </h1>
        </div>
      </header>

      <div className="card progress-card">
        <Levels n={mastery(tp)} />
        <span>{tp.attempts ? `רמה ${tp.level} · ${tp.attempts === 1 ? 'שאלה אחת' : `${tp.attempts} שאלות`} עד עכשיו` : 'עוד לא תרגלת את הנושא הזה'}</span>
        <button className="btn primary" onClick={() => onPractice()}>
          {tp.attempts ? 'ממשיכים לתרגל ▶' : 'מתחילים לתרגל ▶'}
        </button>
      </div>

      {parts.length > 0 && (
        <>
          <h2>📗 חלקי הנושא</h2>
          <div className="card part-links">
            {parts.map((p) => (
              <button key={p.id} className="part-link" onClick={() => onPart(p.id)}>
                <span>{p.title}</span>
                <span aria-hidden>←</span>
              </button>
            ))}
          </div>
        </>
      )}

      <h2>📘 בקצרה</h2>
      <LessonBody blocks={topic.lesson} topicId={topicId} />
      <button className="btn primary wide" onClick={() => onPractice()}>
        בואו נתרגל! ▶
      </button>
    </div>
  );
}
