import { useEffect, useState } from 'react';
import { ParentTestsBanner } from './ChildTests';
import { actions, childProgress, mastery, topicProgress, useData } from '../engine/store';
import { AvatarGrid } from './Profiles';
import type { Pack } from '../curricula/types';

/** How many of a topic's 3 levels are done: one square per level. */
export function Levels({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <span className="levels" role="img" aria-label={`${n} מתוך ${of} רמות`}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={i < n ? 'on' : 'off'} />
      ))}
    </span>
  );
}

/** A bottom sheet where the child picks a new avatar. Saved only on "שמירה". */
function AvatarSheet({ pid, current, onClose }: { pid: string; current: string; onClose: () => void }) {
  const [avatar, setAvatar] = useState(current);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="בחירת דמות" onClick={(e) => e.stopPropagation()}>
        <h2>בחרו דמות חדשה</h2>
        <div className="sheet-preview" aria-hidden>
          {avatar}
        </div>
        <AvatarGrid value={avatar} onPick={setAvatar} />
        <div className="row">
          <button
            className="btn primary"
            onClick={() => {
              actions.setAvatar(pid, avatar);
              onClose();
            }}
          >
            שמירה
          </button>
          <button className="btn ghost" onClick={onClose}>
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
}

/** The child's top bar: their avatar (tap to change it), name (tap to switch child) and the parent lock. */
export function TopBar({ pid, onSwitch, onParent }: { pid: string; onSwitch: () => void; onParent: () => void }) {
  const data = useData();
  const [picking, setPicking] = useState(false);
  const profile = data.profiles.find((p) => p.id === pid);
  if (!profile) return null;
  return (
    <header className="topbar">
      <div className="me">
        <button className="me-avatar" onClick={() => setPicking(true)} aria-label="החלפת הדמות שלי">
          <span className="avatar sm">{profile.avatar}</span>
          <span className="edit-dot" aria-hidden>
            ✏️
          </span>
        </button>
        <button className="me-name" onClick={onSwitch} aria-label="החלפת ילד/ה">
          {profile.name}
        </button>
      </div>
      {picking && <AvatarSheet pid={pid} current={profile.avatar} onClose={() => setPicking(false)} />}
      <div className="chips">
        <button className="chip btnchip" onClick={onParent} aria-label="אזור הורים">
          🔒
        </button>
      </div>
    </header>
  );
}

/** A subject's home: its units and topics, test prep and mixed practice. */
export function Home({
  pid,
  pack,
  onTopic,
  onMixed,
  onSwitch,
  onParent,
  onExam,
  onTest,
  onSubjects,
}: {
  pid: string;
  pack: Pack;
  onTopic: (id: string) => void;
  onMixed: (unitId?: string) => void;
  onSwitch: () => void;
  onParent: () => void;
  onExam: () => void;
  /** Open a test a parent made (ChildTests.tsx). */
  onTest: (assignmentId: string) => void;
  /** Back to the subject list (only when the child's grade has more than one subject). */
  onSubjects?: () => void;
}) {
  const data = useData();
  const c = childProgress(data, pid);
  const practiced = pack.topics.filter((t) => topicProgress(data, pid, t.id).attempts > 0).length;
  const lastExam = c.exams?.find((e) => e.packId === pack.id);

  return (
    <div className="screen home">
      <TopBar pid={pid} onSwitch={onSwitch} onParent={onParent} />

      <div className="subject-head">
        {onSubjects && (
          <button className="back" onClick={onSubjects} aria-label="כל המקצועות">
            →
          </button>
        )}
        <h1>
          {pack.emoji} {pack.title}
        </h1>
      </div>

      <ParentTestsBanner pid={pid} onOpen={onTest} />

      <div className="home-actions">
        <button className="btn exam-btn" onClick={onExam}>
          <span className="ea-icon">📝</span>
          <span className="ea-text">
            <b>הכנה למבחן</b>
            <small>{lastExam ? `ציון אחרון: ${lastExam.score}` : 'מבחן לדוגמה עם ציון מ-100'}</small>
          </span>
        </button>
        {practiced >= 2 && (
          <button className="btn mixed-btn" onClick={() => onMixed()}>
            🎲 תרגול מעורב
          </button>
        )}
      </div>

      {pack.units.map((u) => {
        const ts = pack.topics.filter((t) => t.unit === u.id);
        return (
          <section key={u.id} className="unit" style={{ '--unit': u.color } as React.CSSProperties}>
            <div className="unit-head">
              <h2>{u.title}</h2>
              {ts.length > 1 && ts.some((t) => topicProgress(data, pid, t.id).attempts > 0) && (
                <button className="link small" onClick={() => onMixed(u.id)}>
                  🎲 תרגול מעורב
                </button>
              )}
            </div>
            <div className="topic-grid" dir={pack.dir}>
              {ts.map((t) => {
                const tp = topicProgress(data, pid, t.id);
                const m = mastery(tp);
                return (
                  <button key={t.id} className={`topic-card ${m === 3 ? 'mastered' : ''}`} onClick={() => onTopic(t.id)}>
                    <span className="temoji">{t.emoji}</span>
                    <span className="ttitle">{t.title}</span>
                    <span className="tmeta">
                      <Levels n={m} />
                      {tp.attempts > 0 && <span className="lvl">רמה {tp.level}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="footnote">כל משבצת היא רמה שעברתם: 5 תשובות נכונות ברמה 1, ברמה 2 וברמה 3.</p>
    </div>
  );
}
