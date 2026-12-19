import type { Level, Question, Topic } from '../../../engine/types';
import { fmt, fr, frBoth, markAll, ordered, pick, randInt, shuffle, simplify, sum, chance, person } from '../../../engine/math';
import { partsTopic } from '../../../engine/parts';

const UNIT = 'data';

/** n integers in [lo,hi] whose sum is divisible by n (integer average). */
function intAvgSet(n: number, lo: number, hi: number): number[] {
  for (;;) {
    const xs = Array.from({ length: n }, () => randInt(lo, hi));
    if (sum(xs) % n === 0) return xs;
  }
}

/* ---------------- ג. ממוצע ---------------- */

type AvgKind = 'list' | 'chart' | 'sum' | 'missing' | 'property' | 'effect' | 'decimal';

function averageQ(kind: AvgKind): Question {
  if (kind === 'list') {
    const n = randInt(3, 5);
    const xs = intAvgSet(n, 1, 20);
    const s = sum(xs);
    return {
      prompt: 'מה הממוצע של המספרים?',
      expression: xs.join(' , '),
      answer: { kind: 'number', value: s / n },
      hint: 'מחברים את כל המספרים ומחלקים בכמות המספרים.',
      solution: [`סכום: [[${xs.join(' + ')} = ${s}]]`, `יש ${n} מספרים: [[${s} : ${n} = ${s / n}]]`],
    };
  }
  if (kind === 'chart') {
    const days = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳'];
    const n = randInt(4, 5);
    const vals = intAvgSet(n, 2, 12);
    return {
      prompt: 'בדיאגרמה – מספר הספרים שהשאילו בספרייה בכל יום. מה הממוצע ליום?',
      visual: { type: 'barChart', labels: days.slice(0, n), values: vals, title: 'ספרים שהושאלו', showValues: true },
      answer: { kind: 'number', value: sum(vals) / n },
      hint: 'קראו את גובה כל עמודה, חברו, וחלקו במספר הימים.',
      solution: [`[[${vals.join(' + ')} = ${sum(vals)}]]`, `[[${sum(vals)} : ${n} = ${sum(vals) / n}]]`],
    };
  }
  if (kind === 'sum') {
    const n = randInt(3, 8), avg = randInt(4, 25);
    return {
      prompt: `הממוצע של ${n} מספרים הוא ${avg}. מה הסכום שלהם?`,
      answer: { kind: 'number', value: n * avg },
      hint: 'ממוצע = סכום : כמות. אז סכום = ?',
      solution: [`סכום = ממוצע × כמות: [[${avg} × ${n} = ${n * avg}]]`],
    };
  }
  if (kind === 'missing') {
    const n = randInt(4, 6), avg = randInt(5, 20);
    const known = Array.from({ length: n - 1 }, () => randInt(Math.max(1, avg - 8), avg + 8));
    const last = n * avg - sum(known);
    if (last < 1) return averageQ(kind);
    return {
      prompt: `הממוצע של ${n} מספרים הוא ${avg}. ${n - 1} מהם הם: [[${known.join(' , ')}]]. מה המספר החסר?`,
      answer: { kind: 'number', value: last },
      hint: 'חשבו מה צריך להיות הסכום של כל המספרים.',
      solution: [`סכום כולם: [[${avg} × ${n} = ${n * avg}]]`, `סכום הידועים: [[${sum(known)}]]`, `החסר: [[${n * avg} - ${sum(known)} = ${last}]]`],
    };
  }
  if (kind === 'property') {
    const xs = intAvgSet(4, 3, 30).sort((a, b) => a - b);
    if (xs[0] === xs[3]) return averageQ(kind);
    const avg = sum(xs) / 4;
    const lies = [xs[3] + randInt(2, 10), xs[0] - randInt(1, 2), sum(xs)];
    if (new Set(lies).size < 3) return averageQ(kind);
    const { name, v } = person();
    return {
      prompt: `${name} ${v('חישב', 'חישבה')} את הממוצע של [[${xs.join(' , ')}]]. בלי לחשב: סמנו את **כל** התוצאות שבוודאי שגויות.`,
      answer: markAll(lies.map(String), [fmt(avg)]),
      hint: 'הממוצע תמיד בין המספר הקטן ביותר לגדול ביותר.',
      solution: [`הממוצע חייב להיות בין ${xs[0]} ל-${xs[3]}, לכן ${lies.join(', ')} שגויים.`, `[[${xs.join(' + ')} = ${sum(xs)}]] , [[${sum(xs)} : 4 = ${fmt(avg)}]]`],
    };
  }
  if (kind === 'effect') {
    const avg = randInt(10, 40);
    const add = pick([avg + randInt(5, 30), Math.max(0, avg - randInt(5, 9)), avg]);
    const correct = add > avg ? 'הממוצע יגדל' : add < avg ? 'הממוצע יקטן' : 'הממוצע לא ישתנה';
    return {
      prompt: `הממוצע של קבוצת מספרים הוא ${avg}. מוסיפים לקבוצה את המספר ${add}. מה יקרה לממוצע?`,
      answer: { kind: 'choice', options: ['הממוצע יגדל', 'הממוצע יקטן', 'הממוצע לא ישתנה'], correct: ['הממוצע יגדל', 'הממוצע יקטן', 'הממוצע לא ישתנה'].indexOf(correct) },
      hint: 'האם המספר החדש גדול מהממוצע, קטן ממנו או שווה לו?',
      solution: [add === avg ? `המספר החדש שווה לממוצע – הממוצע לא משתנה.` : `המספר החדש ${add > avg ? 'גדול' : 'קטן'} מהממוצע, לכן ${correct}.`],
    };
  }
  // non-integer average
  const n = pick([2, 4]);
  let xs = Array.from({ length: n }, () => randInt(1, 20));
  if (sum(xs) % n === 0) xs = [...xs.slice(0, -1), xs[n - 1] + 1];
  xs = shuffle(xs);
  return {
    prompt: 'מה הממוצע? (התשובה יכולה להיות מספר עשרוני)',
    expression: xs.join(' , '),
    answer: { kind: 'number', value: sum(xs) / n },
    hint: 'הממוצע לא חייב להיות מספר שלם.',
    solution: [`[[${xs.join(' + ')} = ${sum(xs)}]]`, `[[${sum(xs)} : ${n} = ${fmt(sum(xs) / n)}]]`],
  };
}

/* ---------------- ג. קריאת דיאגרמות וטבלאות ---------------- */

const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳'];
const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'];

/** Distinct values (so ordering and "most" questions have one answer). */
function distinct(n: number, lo: number, hi: number, even = false): number[] {
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((x) => !even || x % 2 === 0);
  return shuffle(pool).slice(0, n);
}

function barQ(level: Level): Question {
  const n = 5;
  const title = 'ספרים שהושאלו בספרייה';
  if (level === 1) {
    const vals = distinct(n, 2, 14, true);
    const i = randInt(0, n - 1);
    if (chance(0.5))
      return {
        prompt: `בדיאגרמה – מספר הספרים שהושאלו בכל יום. כמה ספרים הושאלו ביום ${DAY_NAMES[i]}?`,
        visual: { type: 'barChart', labels: DAYS, values: vals, title },
        answer: { kind: 'number', value: vals[i] },
        hint: 'הסתכלו על ראש העמודה, ועקבו בקו הרוחב עד הציר עם המספרים.',
        solution: [`העמודה של יום ${DAY_NAMES[i]} מגיעה ל-${vals[i]}.`],
      };
    let j = randInt(0, n - 1);
    if (j === i) j = (i + 1) % n;
    const [hi, lo] = vals[i] > vals[j] ? [i, j] : [j, i];
    return {
      prompt: `בדיאגרמה – מספר הספרים שהושאלו בכל יום. בכמה ספרים **יותר** הושאלו ביום ${DAY_NAMES[hi]} מאשר ביום ${DAY_NAMES[lo]}?`,
      visual: { type: 'barChart', labels: DAYS, values: vals, title },
      answer: { kind: 'number', value: vals[hi] - vals[lo] },
      hint: 'קראו את שתי העמודות, והחסירו.',
      solution: [`יום ${DAY_NAMES[hi]}: ${vals[hi]}, יום ${DAY_NAMES[lo]}: ${vals[lo]}.`, `[[${vals[hi]} - ${vals[lo]} = ${vals[hi] - vals[lo]}]]`],
    };
  }
  if (level === 2) {
    const vals = distinct(n, 1, 14);
    if (chance(0.5))
      return {
        prompt: 'בדיאגרמה – מספר הספרים שהושאלו בכל יום. כמה ספרים הושאלו בכל הימים יחד?',
        visual: { type: 'barChart', labels: DAYS, values: vals, title, showValues: true },
        answer: { kind: 'number', value: sum(vals) },
        hint: 'חברו את הגבהים של כל העמודות.',
        solution: [`[[${vals.join(' + ')} = ${sum(vals)}]]`],
      };
    const t = pick([5, 6, 7, 8, 9]);
    const above = vals.map((v, i) => [v, i] as const).filter(([v]) => v > t);
    if (above.length < 2 || above.length > 4 || vals.includes(t)) return barQ(level);
    return {
      prompt: `בדיאגרמה – מספר הספרים שהושאלו בכל יום. סמנו את **כל** הימים שבהם הושאלו **יותר מ-${t}** ספרים:`,
      visual: { type: 'barChart', labels: DAYS, values: vals, title, showValues: true },
      answer: markAll(
        above.map(([, i]) => `יום ${DAY_NAMES[i]}`),
        vals.map((v, i) => [v, i] as const).filter(([v]) => v < t).map(([, i]) => `יום ${DAY_NAMES[i]}`),
      ),
      hint: `העמודות שעוברות את הקו של ${t}.`,
      solution: above.map(([v, i]) => `יום ${DAY_NAMES[i]}: ${v}`),
    };
  }
  if (chance(0.5)) {
    const vals = distinct(4, 1, 14);
    const idx = [0, 1, 2, 3];
    const sorted = [...idx].sort((a, b) => vals[a] - vals[b]);
    return {
      prompt: 'בדיאגרמה – מספר הספרים שהושאלו בכל יום. סדרו את הימים מהיום שבו הושאלו **הכי מעט** ספרים ועד היום שבו הושאלו **הכי הרבה**:',
      visual: { type: 'barChart', labels: DAYS.slice(0, 4), values: vals, title },
      answer: ordered(sorted.map((i) => `יום ${DAY_NAMES[i]}`)),
      hint: 'השוו את גובה העמודות.',
      solution: [sorted.map((i) => `${DAY_NAMES[i]} (${vals[i]})`).join(' ← ')],
    };
  }
  const small = randInt(2, 5), k = pick([2, 3]);
  const vals = shuffle([small, small * k, ...distinct(8, 1, 14).filter((x) => x !== small && x !== small * k).slice(0, 3)]);
  const i = vals.indexOf(small * k), j = vals.indexOf(small);
  return {
    prompt: `בדיאגרמה – מספר הספרים שהושאלו בכל יום. ביום ${DAY_NAMES[i]} הושאלו **פי כמה** ספרים מאשר ביום ${DAY_NAMES[j]}?`,
    visual: { type: 'barChart', labels: DAYS, values: vals, title, showValues: true },
    answer: { kind: 'number', value: k },
    hint: `כמה פעמים ${small} נכנס ב-${small * k}?`,
    solution: [`יום ${DAY_NAMES[i]}: ${small * k}, יום ${DAY_NAMES[j]}: ${small}.`, `[[${small * k} : ${small} = ${k}]], כלומר פי ${k}.`],
  };
}

const SPORTS = ['כדורגל', 'שחייה', 'ריצה', 'טניס', 'כדורסל'];
const CLASSES: [string, string] = ['ה׳1', 'ה׳2'];

function doubleQ(level: Level): Question {
  const cats = SPORTS.slice(0, 4);
  const a = cats.map(() => randInt(1, 7) * 2), b = cats.map(() => randInt(1, 7) * 2);
  const visual = (showValues: boolean) => ({ type: 'barChart' as const, labels: cats, values: a, series2: b, legend: CLASSES, title: 'ענף הספורט האהוב', showValues });
  const intro = 'בדיאגרמה – כמה תלמידים בכל כיתה בחרו בכל ענף ספורט.';
  if (level === 1) {
    const i = randInt(0, 3), c = randInt(0, 1);
    const val = (c ? b : a)[i];
    return {
      prompt: `${intro} כמה תלמידים בכיתה ${CLASSES[c]} בחרו ב${cats[i]}?`,
      visual: visual(false),
      answer: { kind: 'number', value: val },
      hint: `לכל כיתה צבע משלה (ראו את המקרא למעלה). מצאו את העמודה של ${CLASSES[c]} מעל "${cats[i]}".`,
      solution: [`העמודה של ${CLASSES[c]} מעל "${cats[i]}" מגיעה ל-${val}.`],
    };
  }
  if (level === 2) {
    if (chance(0.5)) {
      const diffs = cats.map((_, i) => i).filter((i) => a[i] !== b[i]);
      if (!diffs.length) return doubleQ(level);
      const i = pick(diffs);
      const [hi, lo] = a[i] > b[i] ? [0, 1] : [1, 0];
      const vals = [a[i], b[i]];
      return {
        prompt: `${intro} בכמה תלמידים **יותר** בחרו ב${cats[i]} בכיתה ${CLASSES[hi]} מאשר בכיתה ${CLASSES[lo]}?`,
        visual: visual(true),
        answer: { kind: 'number', value: vals[hi] - vals[lo] },
        hint: `השוו את שתי העמודות מעל "${cats[i]}".`,
        solution: [`${CLASSES[hi]}: ${vals[hi]}, ${CLASSES[lo]}: ${vals[lo]}.`, `[[${vals[hi]} - ${vals[lo]} = ${vals[hi] - vals[lo]}]]`],
      };
    }
    const more = cats.filter((_, i) => a[i] > b[i]);
    const notMore = cats.filter((_, i) => a[i] <= b[i]);
    if (more.length < 2 || !notMore.length) return doubleQ(level);
    return {
      prompt: `${intro} סמנו את **כל** הענפים שבהם בחרו **יותר** תלמידים מכיתה ${CLASSES[0]} מאשר מכיתה ${CLASSES[1]}:`,
      visual: visual(true),
      answer: markAll(more, notMore),
      hint: `בכל ענף – האם העמודה של ${CLASSES[0]} גבוהה מזו של ${CLASSES[1]}?`,
      solution: cats.map((c, i) => `${c}: ${a[i]} לעומת ${b[i]}`),
    };
  }
  if (sum(a) === sum(b)) return doubleQ(level);
  const [hi, lo] = sum(a) > sum(b) ? [0, 1] : [1, 0];
  const tot = [sum(a), sum(b)];
  return {
    prompt: `${intro} בכמה תלמידים יותר יש בכיתה ${CLASSES[hi]} מאשר בכיתה ${CLASSES[lo]}, אם כל תלמיד בחר ענף אחד?`,
    visual: visual(true),
    answer: { kind: 'number', value: tot[hi] - tot[lo] },
    hint: 'חשבו כמה תלמידים יש בכל כיתה (חברו את כל העמודות שלה), ואז השוו.',
    solution: [`${CLASSES[0]}: [[${a.join(' + ')} = ${tot[0]}]]`, `${CLASSES[1]}: [[${b.join(' + ')} = ${tot[1]}]]`, `[[${tot[hi]} - ${tot[lo]} = ${tot[hi] - tot[lo]}]]`],
  };
}

const FRUITS = ['תפוח', 'בננה', 'ענבים', 'אבטיח', 'תות'];

/** Counts that add up to `total`, each at least 1. */
function partition(total: number, parts: number): number[] {
  for (;;) {
    const cuts = shuffle(Array.from({ length: total - 1 }, (_, i) => i + 1)).slice(0, parts - 1).sort((x, y) => x - y);
    const xs = [...cuts, total].map((c, i) => c - (i ? cuts[i - 1] : 0));
    if (xs.every((x) => x >= 1)) return xs;
  }
}

function tableQ(level: Level): Question {
  const k = randInt(3, 4);
  const cats = shuffle(FRUITS).slice(0, k);
  const head = ['פרי אהוב', 'מספר תלמידים'];
  const intro = 'בטבלה – תוצאות סקר: איזה פרי הכי אהוב על התלמידים.';
  if (level === 1) {
    const counts = cats.map(() => randInt(2, 15));
    return {
      prompt: `${intro} כמה תלמידים השתתפו בסקר (כל תלמיד בחר פרי אחד)?`,
      visual: { type: 'table', head, rows: cats.map((c, i) => [c, counts[i]]) },
      answer: { kind: 'number', value: sum(counts) },
      hint: 'חברו את כל המספרים בעמודה.',
      solution: [`[[${counts.join(' + ')} = ${sum(counts)}]]`],
    };
  }
  const total = level === 3 && chance(0.5) ? pick([20, 25, 50]) : pick([12, 20, 24, 30, 40]);
  const counts = partition(total, k);
  const i = randInt(0, k - 1);
  const rows = cats.map((c, j) => [c, counts[j]]);
  if (level === 3 && 100 % total === 0) {
    return {
      prompt: `${intro} כמה **אחוזים** מהתלמידים בחרו ב${cats[i]}?`,
      visual: { type: 'table', head, rows },
      answer: { kind: 'number', value: (counts[i] * 100) / total, unit: '%' },
      hint: `קודם חשבו כמה תלמידים השתתפו בסקר. אחוז הוא חלק מ-100: הרחיבו את השבר למכנה 100.`,
      solution: [`בסקר השתתפו [[${counts.join(' + ')} = ${total}]] תלמידים.`, `[[${fr(counts[i], total)} = ${fr(counts[i] * (100 / total), 100)} = ${(counts[i] * 100) / total}%]]`],
    };
  }
  if (level === 2 && chance(0.4)) {
    const d = pick([2, 4, 5, 10]);
    const T = d * randInt(3, 10);
    return {
      wordProblem: true,
      prompt: `בסקר השתתפו ${T} תלמידים. השכיחות היחסית של התלמידים שבחרו ב${cats[0]} היא ${frBoth(1, d)}. כמה תלמידים בחרו ב${cats[0]}?`,
      answer: { kind: 'number', value: T / d },
      hint: `שכיחות יחסית היא החלק מכל המשתתפים. כמה זה [[${fr(1, d)}]] מ-${T}?`,
      solution: [`[[${T} : ${d} = ${T / d}]]`],
    };
  }
  const [sn, sd] = simplify(counts[i], total);
  return {
    prompt: `${intro} מהי **השכיחות היחסית** של התלמידים שבחרו ב${cats[i]}? כתבו כשבר מצומצם.`,
    visual: { type: 'table', head, rows },
    answer: { kind: 'fraction', num: sn, den: sd, form: 'simplest' },
    hint: 'שכיחות יחסית = כמה בחרו בפרי הזה, מתוך כל המשתתפים.',
    solution: [`בסקר השתתפו [[${counts.join(' + ')} = ${total}]] תלמידים.`, `[[${fr(counts[i], total)}${sd !== total ? ` = ${fr(sn, sd)}` : ''}]]`],
  };
}

/** Is the average meaningful, estimating an average, comparing two groups by their averages. */
function avgMeaningQ(level: Level): Question {
  if (chance(0.5)) {
    // compare two groups
    const n = 4;
    const A = intAvgSet(n, 50, 100), B = intAvgSet(n, 50, 100);
    const ma = sum(A) / n, mb = sum(B) / n;
    if (ma === mb) return avgMeaningQ(level);
    const [hi, lo] = ma > mb ? ['א׳', 'ב׳'] : ['ב׳', 'א׳'];
    return {
      prompt: `ציוני קבוצה א׳: [[${A.join(' , ')}]]\nציוני קבוצה ב׳: [[${B.join(' , ')}]]\nבכמה נקודות גבוה הממוצע של קבוצה ${hi} מהממוצע של קבוצה ${lo}?`,
      answer: { kind: 'number', value: Math.abs(ma - mb) },
      hint: 'חשבו את הממוצע של כל קבוצה, ואז החסירו.',
      solution: [`א׳: [[${A.join(' + ')} = ${sum(A)}]] , [[${sum(A)} : ${n} = ${ma}]]`, `ב׳: [[${B.join(' + ')} = ${sum(B)}]] , [[${sum(B)} : ${n} = ${mb}]]`, `[[${Math.max(ma, mb)} - ${Math.min(ma, mb)} = ${Math.abs(ma - mb)}]]`],
    };
  }
  if (level === 2) {
    // estimate by distances from a round number
    const c = pick([40, 50, 60, 70, 80, 90]);
    const n = 5, k = randInt(-2, 2);
    let offs: number[];
    do offs = Array.from({ length: n }, () => randInt(-4, 4));
    while (sum(offs) !== n * k);
    const xs = offs.map((o) => c + o);
    return {
      prompt: `כל המספרים קרובים ל-${c}: [[${xs.join(' , ')}]]. מה הממוצע? (אפשר בלי לחבר הכול: בכמה כל מספר רחוק מ-${c}?)`,
      answer: { kind: 'number', value: c + k },
      hint: `כתבו לכל מספר כמה הוא מעל ${c} (+) או מתחת (-). חברו את ההפרשים וחלקו ב-${n}.`,
      solution: [`ההפרשים מ-${c}: [[${offs.map((o) => (o >= 0 ? `+${o}` : `${o}`)).join(' , ')}]], סכומם [[${n * k}]].`, `[[${n * k} : ${n} = ${k}]], לכן הממוצע [[${c} ${k >= 0 ? '+' : '-'} ${Math.abs(k)} = ${c + k}]].`],
    };
  }
  // an outlier makes the average unrepresentative
  const many = randInt(4, 5), out = randInt(1, 2);
  for (;;) {
    const small = Array.from({ length: many }, () => randInt(8, 15));
    const big = Array.from({ length: out }, () => randInt(55, 70));
    const xs = shuffle([...small, ...big]);
    const n = xs.length;
    if (sum(xs) % n) continue;
    const avg = sum(xs) / n;
    const above = xs.filter((x) => x > avg).length;
    const askAbove = chance(0.5);
    return {
      prompt: `כמה דקות לוקח לכל ילד בקבוצה להגיע לבית הספר: [[${xs.join(' , ')}]]. הממוצע הוא ${avg} דקות. כמה ילדים בקבוצה מגיעים ב**${askAbove ? 'יותר' : 'פחות'}** זמן מהממוצע?`,
      answer: { kind: 'number', value: askAbove ? above : n - above },
      hint: `עברו על המספרים אחד-אחד והשוו ל-${avg}.`,
      solution: [
        `${askAbove ? 'יותר' : 'פחות'} מ-${avg}: ${askAbove ? above : n - above} ילדים.`,
        `${out === 1 ? 'ילד אחד שגר רחוק "מושך"' : 'שני ילדים שגרים רחוק "מושכים"'} את הממוצע למעלה, ולכן הוא **לא מייצג** את רוב הקבוצה.`,
      ],
    };
  }
}

const aq = (k: AvgKind) => () => averageQ(k);

export const dataTopics: Topic[] = [
  partsTopic({
    id: 'average',
    unit: UNIT,
    title: 'ממוצע ודיאגרמות',
    emoji: '📊',
    lesson: [
      { kind: 'text', text: '**ממוצע** – "עושים שיהיה שווה". אם נחלק את הכול שווה בשווה – כמה יקבל כל אחד?' },
      { kind: 'example', text: 'הממוצע של 10, 7, 7, 5, 3, 3:', expression: '(10 + 7 + 7 + 5 + 3 + 3) : 6 = 35 : 6 = {5 5/6}' },
      { kind: 'visual', visual: { type: 'barChart', labels: ['א׳', 'ב׳', 'ג׳', 'ד׳'], values: [2, 6, 4, 8], title: 'הממוצע הוא 5', showValues: true }, caption: '[[(2 + 6 + 4 + 8) : 4 = 5]]' },
      { kind: 'text', text: '**תכונות הממוצע:**' },
      { kind: 'text', text: '• הממוצע תמיד **בין** המספר הקטן ביותר לגדול ביותר.\n• הוא לא חייב להיות אחד המספרים, ולא חייב להיות שלם.\n• מוסיפים מספר גדול מהממוצע ← הממוצע גדל. קטן מהממוצע ← קטן.' },
      { kind: 'tip', text: 'סכום = ממוצע × כמות. שימושי כשחסר מספר!' },
    ],
    parts: [
      {
        id: 'compute',
        title: 'חישוב ממוצע (גם מדיאגרמה)',
        levels: { 1: [aq('list')], 2: [aq('chart')], 3: [aq('decimal')] },
        lesson: [
          { kind: 'text', text: '**ממוצע** = סכום כל המספרים : כמה מספרים יש.' },
          { kind: 'visual', visual: { type: 'barChart', labels: ['א׳', 'ב׳', 'ג׳', 'ד׳'], values: [2, 6, 4, 8], title: 'הממוצע הוא 5', showValues: true }, caption: '[[(2 + 6 + 4 + 8) : 4 = 20 : 4 = 5]]' },
          { kind: 'text', text: 'הממוצע לא חייב להיות שלם: הממוצע של 3 ו-4 הוא [[3.5]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה הממוצע של 6, 9, 12? (התשובה: 9)' },
        ],
      },
      {
        id: 'sum-missing',
        title: 'סכום ומספר חסר',
        levels: { 2: [aq('sum')], 3: [aq('missing')] },
        lesson: [
          { kind: 'text', text: 'אם ממוצע = סכום : כמות, אז **סכום = ממוצע × כמות**.' },
          { kind: 'example', text: 'הממוצע של 4 מספרים הוא 10, ושלושה מהם 8, 12, 9:', expression: '10 × 4 = 40   →   8 + 12 + 9 = 29   →   40 - 29 = 11' },
          { kind: 'tip', text: 'בדקו את עצמכם: הממוצע של 5 מספרים הוא 7. מה סכומם? (התשובה: 35)' },
        ],
      },
      {
        id: 'properties',
        title: 'תכונות הממוצע',
        levels: { 2: [aq('effect')], 3: [aq('property'), aq('effect')] },
        lesson: [
          { kind: 'text', text: 'הממוצע תמיד **בין** המספר הקטן ביותר לגדול ביותר. תוצאה מחוץ לטווח – בוודאי שגויה.' },
          { kind: 'text', text: 'מוסיפים מספר **גדול** מהממוצע ← הממוצע גדל. **קטן** מהממוצע ← הממוצע קטן. **שווה** לממוצע ← הממוצע לא משתנה.' },
          { kind: 'tip', text: 'בדקו את עצמכם: הממוצע הוא 20, ומוסיפים את 12. מה יקרה לממוצע? (יקטן)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'data-reading',
    unit: UNIT,
    title: 'קריאת דיאגרמות וטבלאות',
    emoji: '📈',
    lesson: [
      { kind: 'text', text: 'ב**דיאגרמת עמודות** גובה כל עמודה מראה כמות. קוראים אותה בעזרת הציר עם המספרים.' },
      { kind: 'visual', visual: { type: 'barChart', labels: ['א׳', 'ב׳', 'ג׳', 'ד׳'], values: [4, 10, 6, 8], title: 'ספרים שהושאלו' }, caption: 'ביום ב׳ הושאלו 10 ספרים – הכי הרבה' },
      { kind: 'text', text: 'ב**דיאגרמה כפולה** יש שתי עמודות בכל מקום – אחת לכל קבוצה. המקרא אומר איזה צבע שייך לאיזו קבוצה.' },
      { kind: 'text', text: '**שכיחות יחסית** – איזה חלק מכל המשתתפים: 5 מתוך 20 הם [[{5/20} = {1/4}]], כלומר 25%.' },
      { kind: 'tip', text: 'ממוצע **לא תמיד מייצג**: מספר אחד חריג (גדול מאוד או קטן מאוד) יכול "למשוך" אותו.' },
    ],
    parts: [
      {
        id: 'bar-chart',
        title: 'דיאגרמת עמודות',
        levels: { 1: [barQ], 2: [barQ], 3: [barQ] },
        lesson: [
          { kind: 'text', text: 'כדי לקרוא עמודה – הולכים מראש העמודה בקו ישר אל הציר עם המספרים.' },
          { kind: 'visual', visual: { type: 'barChart', labels: ['א׳', 'ב׳', 'ג׳', 'ד׳'], values: [4, 10, 6, 8], title: 'ספרים שהושאלו' }, caption: 'א׳: 4 · ב׳: 10 · ג׳: 6 · ד׳: 8' },
          { kind: 'text', text: '"בכמה יותר" – מחסרים. "פי כמה" – מחלקים. "בסך הכול" – מחברים.' },
          { kind: 'tip', text: 'בדקו את עצמכם: בדיאגרמה שלמעלה, בכמה ספרים יותר הושאלו ביום ב׳ מאשר ביום א׳? (התשובה: 6)' },
        ],
      },
      {
        id: 'double-bar',
        title: 'דיאגרמה כפולה: השוואת שתי קבוצות',
        levels: { 1: [doubleQ], 2: [doubleQ], 3: [doubleQ] },
        lesson: [
          { kind: 'text', text: 'בדיאגרמת עמודות **כפולה** יש בכל מקום שתי עמודות – אחת לכל קבוצה. המקרא (למעלה) מראה איזה צבע שייך לאיזו קבוצה.' },
          { kind: 'visual', visual: { type: 'barChart', labels: ['כדורגל', 'שחייה', 'ריצה'], values: [8, 4, 6], series2: [4, 8, 6], legend: ['ה׳1', 'ה׳2'], title: 'ענף הספורט האהוב', showValues: true } },
          { kind: 'text', text: 'אפשר להשוות בכל ענף בנפרד (בכדורגל בחרו יותר תלמידים מ-ה׳1), או את כל הקבוצה (מחברים את כל העמודות שלה).' },
          { kind: 'tip', text: 'בדקו את עצמכם: בדיאגרמה שלמעלה, כמה תלמידים יש בכל כיתה? (התשובה: 18 בכל אחת)' },
        ],
      },
      {
        id: 'table',
        title: 'טבלה ושכיחות יחסית',
        levels: { 1: [tableQ], 2: [tableQ], 3: [tableQ] },
        lesson: [
          { kind: 'text', text: '**שכיחות** – כמה פעמים משהו מופיע. **שכיחות יחסית** – איזה חלק זה מכל המשתתפים.' },
          { kind: 'visual', visual: { type: 'table', head: ['פרי אהוב', 'מספר תלמידים'], rows: [['תפוח', 5], ['בננה', 10], ['ענבים', 5]] } },
          { kind: 'example', text: 'בסקר 20 תלמידים. בננה: [[{10/20} = {1/2}]] (50%). תפוח: [[{5/20} = {1/4}]] (25%).' },
          { kind: 'tip', text: 'סכום כל השכיחויות היחסיות הוא תמיד 1 (100%). בדקו את עצמכם: מה השכיחות היחסית של ענבים בטבלה? (התשובה: [[{1/4}]])' },
        ],
      },
      {
        id: 'average-meaning',
        title: 'מתי הממוצע מייצג, אומדן והשוואה',
        levels: { 2: [avgMeaningQ], 3: [avgMeaningQ] },
        lesson: [
          { kind: 'text', text: '**השוואת קבוצות**: מחשבים ממוצע לכל קבוצה ומשווים. כך אפשר להשוות גם קבוצות בגודל שונה.' },
          { kind: 'text', text: '**אומדן ממוצע**: כשכל המספרים קרובים למספר עגול – בודקים בכמה כל אחד מעליו או מתחתיו. 78, 83, 80, 79 ← ההפרשים מ-80: [[-2 , +3 , 0 , -1]], סכומם 0, והממוצע 80.' },
          { kind: 'text', text: '**ממוצע לא מייצג**: 10, 12, 11, 9, 58 – הממוצע 20, אבל כמעט כולם הרבה מתחתיו. מספר חריג אחד "משך" את הממוצע.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה הממוצע של 49, 52, 51, 48? (התשובה: 50)' },
        ],
      },
    ],
  }),
];
