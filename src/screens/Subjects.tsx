import type { ReactNode } from 'react';
import { ParentTestsBanner } from './ChildTests';
import { gradeLabel, packsForGrade, usePacks } from '../curricula';
import type { Pack } from '../curricula/types';
import { topicProgress, useData } from '../engine/store';
import { TopBar } from './Home';

/** Renders children once the given curriculum packs are loaded. */
export function WithPacks({ ids, children }: { ids: string[]; children: (packs: Pack[]) => ReactNode }) {
  const packs = usePacks(ids);
  if (!packs) return <div className="screen loading">⏳</div>;
  return <>{children(packs)}</>;
}

/** "מה לומדים היום?": the subjects of the child's grade. */
export function Subjects({
  pid,
  onPick,
  onSwitch,
  onParent,
  onTest,
}: {
  pid: string;
  onPick: (packId: string) => void;
  onSwitch: () => void;
  onParent: () => void;
  onTest: (assignmentId: string) => void;
}) {
  const data = useData();
  const profile = data.profiles.find((p) => p.id === pid);
  const infos = packsForGrade(profile?.grade ?? 0);
  const packs = usePacks(infos.map((p) => p.id));
  if (!profile) return null;

  return (
    <div className="screen subjects">
      <TopBar pid={pid} onSwitch={onSwitch} onParent={onParent} />
      <h1 className="center">מה לומדים היום?</h1>
      <p className="center muted">{gradeLabel(profile.grade)}</p>
      <ParentTestsBanner pid={pid} onOpen={onTest} />

      {infos.length === 0 && (
        <div className="card center">
          <p>עוד אין מקצועות ל{gradeLabel(profile.grade)}. בקרוב! 🙂</p>
          <p className="muted small-text">אפשר לשנות כיתה באזור ההורים ← הגדרות.</p>
        </div>
      )}

      <div className="subject-grid">
        {infos.map((info) => {
          const pack = packs?.find((p) => p.id === info.id);
          const practised = pack ? pack.topics.filter((t) => topicProgress(data, pid, t.id).attempts > 0).length : 0;
          const total = pack ? pack.topics.length : 0;
          return (
            <button key={info.id} className="subject-card" onClick={() => onPick(info.id)}>
              <span className="s-emoji">{info.emoji}</span>
              <span className="s-title">{info.title}</span>
              {pack && (
                <span className="s-meta">
                  {practised ? `${practised} מתוך ${total} נושאים` : `${total} נושאים`}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
