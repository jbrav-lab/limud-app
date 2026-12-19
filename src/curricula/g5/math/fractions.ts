import type { Level, Question, Topic } from '../../../engine/types';
import { cmp, fr, frBoth, gcd, lcm, markAll, ordered, pick, randInt, shuffle, simplify, chance, person, sum } from '../../../engine/math';
import { partsTopic } from '../../../engine/parts';

const UNIT = 'fractions';

/* ---------------- א1. משמעויות השבר ---------------- */

type MeaningKind = 'bar' | 'quantity' | 'toMixed' | 'toImproper' | 'between' | 'line' | 'division';

function meaningQ(level: Level, kind: MeaningKind): Question {
  if (kind === 'bar') {
    const parts = pick([3, 4, 5, 6, 8, 10]);
    const shaded = randInt(1, parts - 1);
    return {
      prompt: 'איזה חלק מהמלבן צבוע?',
      visual: { type: 'fractionBar', parts, shaded },
      answer: { kind: 'fraction', num: shaded, den: parts },
      hint: `ספרו לכמה חלקים שווים מחולק המלבן (זה המכנה), וכמה מהם צבועים (זה המונה).`,
      solution: [`המלבן מחולק ל-${parts} חלקים שווים, ${shaded} מהם צבועים.`, `לכן החלק הצבוע הוא [[${fr(shaded, parts)}]].`],
    };
  }
  if (kind === 'quantity') {
    const d = level === 1 ? pick([2, 3, 4, 5, 10]) : pick([3, 4, 5, 6, 8]);
    let n = level === 1 ? 1 : randInt(2, d - 1);
    while (gcd(n, d) !== 1) n = randInt(2, d - 1); // reduced fractions read naturally in a story
    const k = randInt(2, level === 1 ? 10 : 12);
    const total = d * k;
    const [item, them] = pick([['תפוחים', 'מהם'], ['גולות', 'מהן'], ['מדבקות', 'מהן'], ['קלפים', 'מהם'], ['עפרונות', 'מהם']] as const);
    return {
      prompt: `לנועה יש ${total} ${item}. היא נתנה לחברה ${frBoth(n, d)} ${them}. כמה ${item} נתנה?`,
      wordProblem: true,
      answer: { kind: 'number', value: n * k },
      hint: `קודם מצאו כמה זה [[${fr(1, d)}]] מ-${total}: מחלקים ל-${d} חלקים שווים.`,
      solution: [`[[${fr(1, d)}]] מ-${total} הוא [[${total} : ${d} = ${k}]].`, ...(n > 1 ? [`[[${fr(n, d)}]] הוא ${n} חלקים כאלה: [[${n} × ${k} = ${n * k}]].`] : []), `התשובה: ${n * k}.`],
    };
  }
  if (kind === 'toMixed') {
    const d = pick([2, 3, 4, 5, 6, 8, 10]);
    const w = randInt(1, 5);
    let r = randInt(1, d - 1);
    while (gcd(r, d) !== 1) r = randInt(1, d - 1);
    const n = w * d + r;
    return {
      prompt: `כתבו את השבר כמספר מעורב:`,
      expression: fr(n, d),
      answer: { kind: 'fraction', num: n, den: d, form: 'mixed', allowWhole: true },
      hint: `כמה פעמים ${d} נכנס ב-${n}? זה החלק השלם. מה שנשאר – הוא המונה.`,
      solution: [`[[${n} : ${d} = ${w}]] ושארית ${r}.`, `כלומר ${w} שלמים ועוד [[${fr(r, d)}]].`, `[[${fr(n, d)} = ${fr(n, d, true)}]]`],
    };
  }
  if (kind === 'toImproper') {
    const d = pick([2, 3, 4, 5, 6, 8]);
    const w = randInt(1, 6);
    const r = randInt(1, d - 1);
    const n = w * d + r;
    return {
      prompt: `כתבו את המספר המעורב כשבר (גדול מ-1):`,
      expression: `{${w} ${r}/${d}}`,
      answer: { kind: 'fraction', num: n, den: d },
      hint: `בכל שלם יש ${d} חלקים של [[${fr(1, d)}]]. כמה חלקים יש ב-${w} שלמים?`,
      solution: [`ב-${w} שלמים יש [[${w} × ${d} = ${w * d}]] חלקים של [[${fr(1, d)}]].`, `ועוד ${r} חלקים: [[${w * d} + ${r} = ${n}]].`, `[[{${w} ${r}/${d}} = ${fr(n, d)}]]`],
    };
  }
  if (kind === 'between') {
    const d = pick([3, 4, 5, 6, 7, 8]);
    const w = randInt(1, 8);
    const r = randInt(1, d - 1);
    const n = w * d + r;
    return {
      prompt: `השבר [[${fr(n, d)}]] נמצא בין שני מספרים שלמים. מהו **הקטן** מביניהם?`,
      answer: { kind: 'number', value: w },
      hint: `חשבו כמה שלמים יש ב-[[${fr(n, d)}]]: כמה פעמים ${d} נכנס ב-${n}?`,
      solution: [`[[${w} × ${d} = ${w * d}]] ו-[[${w + 1} × ${d} = ${(w + 1) * d}]].`, `${n} נמצא בין ${w * d} ל-${(w + 1) * d}, לכן [[${fr(n, d)}]] נמצא בין ${w} ל-${w + 1}.`],
    };
  }
  if (kind === 'line') {
    const d = pick([2, 3, 4, 5, 6, 8]);
    const max = level === 2 ? 1 : pick([1, 2, 2, 3]);
    let n = randInt(1, d * max - 1);
    if (n % d === 0) n++;
    return {
      prompt: `איזה שבר מסומן בחץ על ישר המספרים?`,
      visual: { type: 'numberLine', min: 0, max, ticksPerUnit: d, markAt: n / d, labels: true },
      answer: { kind: 'fraction', num: n, den: d, allowWhole: true },
      hint: `לכמה חלקים שווים מחולק כל קטע בין שני שלמים? כל קפיצה היא [[${fr(1, d)}]].`,
      solution: [`כל שלם מחולק ל-${d} חלקים, כל קפיצה היא [[${fr(1, d)}]].`, `החץ נמצא אחרי ${n} קפיצות מ-0, כלומר [[${fr(n, d)}]]${n > d ? ` (או [[${fr(n, d, true)}]])` : ''}.`],
    };
  }
  // division meaning
  const kids = pick([3, 4, 5, 6, 8]);
  let pizzas = randInt(1, kids * 2);
  if (pizzas % kids === 0) pizzas++;
  return {
    prompt: `${pizzas} פיצות חולקו שווה בשווה בין ${kids} ילדים. כמה פיצה קיבל כל ילד?`,
    wordProblem: true,
    answer: { kind: 'fraction', num: pizzas, den: kids, allowWhole: true },
    hint: `שבר הוא גם תוצאה של חילוק: [[${pizzas} : ${kids}]] אפשר לכתוב כשבר.`,
    solution: [`[[${pizzas} : ${kids} = ${fr(pizzas, kids)}]]`, ...(pizzas > kids ? [`כמספר מעורב: [[${fr(pizzas, kids, true)}]]`] : []), `כל ילד קיבל [[${fr(pizzas, kids)}]] פיצה.`],
  };
}

/* ---------------- א2. צמצום והרחבה ---------------- */

function expandQ(level: Level): Question {
  const d = pick([2, 3, 4, 5, 6]);
  const n = randInt(1, d - 1);
  const k = randInt(2, level === 1 ? 5 : 9);
  const askNum = chance(0.6);
  return {
    prompt: 'השלימו את המספר החסר:',
    expression: askNum ? `${fr(n, d)} = {?/${d * k}}` : `${fr(n, d)} = {${n * k}/?}`,
    answer: { kind: 'number', value: askNum ? n * k : d * k },
    hint: askNum ? `פי כמה גדל המכנה? (מ-${d} ל-${d * k}). גם המונה צריך לגדול פי אותו מספר.` : `פי כמה גדל המונה? (מ-${n} ל-${n * k}). גם המכנה צריך לגדול פי אותו מספר.`,
    solution: [`זו הרחבה פי ${k}: כופלים את המונה ואת המכנה ב-${k}.`, `[[${fr(n, d)} = {${n} × ${k}/${d} × ${k}} = ${fr(n * k, d * k)}]]`],
  };
}

function reduceQ(level: Level): Question {
  if (level <= 2) {
    const d = pick([3, 4, 5, 6, 7, 8, 9]);
    let n = randInt(1, d - 1);
    while (gcd(n, d) !== 1) n = randInt(1, d - 1);
    const k = randInt(2, 6);
    return {
      prompt: 'צמצמו את השבר עד הסוף:',
      expression: fr(n * k, d * k),
      answer: { kind: 'fraction', num: n, den: d, form: 'simplest' },
      hint: `חפשו מספר שמחלק גם את ${n * k} וגם את ${d * k}.`,
      solution: [`גם ${n * k} וגם ${d * k} מתחלקים ב-${k}.`, `[[${fr(n * k, d * k)} = {${n * k} : ${k}/${d * k} : ${k}} = ${fr(n, d)}]]`, `אי אפשר לצמצם יותר.`],
    };
  }
  const d = pick([4, 5, 6, 8, 9, 12]);
  let n = randInt(1, d - 1);
  while (gcd(n, d) !== 1) n = randInt(1, d - 1);
  const k = pick([4, 6, 8, 9, 12]);
  return {
    prompt: 'צמצמו את השבר עד הסוף:',
    expression: fr(n * k, d * k),
    answer: { kind: 'fraction', num: n, den: d, form: 'simplest' },
    hint: `אפשר לצמצם בכמה שלבים: קודם ב-2, אחר כך שוב...`,
    solution: [`המחלק המשותף הגדול ביותר של ${n * k} ו-${d * k} הוא ${k}.`, `[[${fr(n * k, d * k)} = ${fr(n, d)}]]`],
  };
}

function sameValueQ(): Question {
  const d = pick([3, 4, 5, 6]);
  const n = randInt(1, d - 1);
  const [sn, sd] = simplify(n, d);
  const mults = shuffle([2, 3, 4, 5, 6]).slice(0, 3);
  const equal = mults.map((k) => fr(sn * k, sd * k));
  const odd = fr(sn * mults[0] + 1, sd * mults[0]);
  const odd2 = fr(sn * mults[1] + 1, sd * mults[1]);
  return {
    prompt: `סמנו את **כל** השברים ששווים ל-[[${fr(sn, sd)}]]:`,
    answer: markAll(equal.map((o) => `[[${o}]]`), [odd, odd2].map((o) => `[[${o}]]`)),
    hint: 'צמצמו כל אחד מהשברים עד הסוף והשוו.',
    solution: [`[[${equal.join(' = ')} = ${fr(sn, sd)}]]`, `[[${odd}]] ו-[[${odd2}]] אינם שווים ל-[[${fr(sn, sd)}]].`],
  };
}

/** Reduce the fraction inside a mixed number: {2 6/8} = {2 3/4}. */
function mixedReduceQ(level: Level): Question {
  const d = pick([3, 4, 5, 6, 7, 8]);
  let r = randInt(1, d - 1);
  while (gcd(r, d) !== 1) r = randInt(1, d - 1);
  const k = randInt(2, level === 3 ? 6 : 4);
  const w = randInt(1, 6);
  return {
    prompt: 'צמצמו עד הסוף (כתבו כמספר מעורב):',
    expression: `{${w} ${r * k}/${d * k}}`,
    answer: { kind: 'fraction', num: w * d + r, den: d, form: 'mixed' },
    hint: 'השלמים נשארים כמו שהם. מצמצמים רק את השבר.',
    solution: [`השלמים נשארים: ${w}.`, `[[${fr(r * k, d * k)} = {${r * k} : ${k}/${d * k} : ${k}} = ${fr(r, d)}]]`, `[[{${w} ${r * k}/${d * k}} = ${fr(w * d + r, d, true)}]]`],
  };
}

/* ---------------- א3. השוואת שברים ---------------- */

const SIGN_PROMPT = 'השלימו את הסימן: [[> , < , =]]';

function sameDenQ(): Question {
  const d = pick([5, 6, 7, 8, 9, 10, 12]);
  const a = randInt(1, d);
  let b = randInt(1, d);
  if (chance(0.15)) b = a;
  return {
    prompt: SIGN_PROMPT,
    expression: `${fr(a, d)} ? ${fr(b, d)}`,
    answer: { kind: 'compare', correct: cmp(a, b) },
    hint: 'למכנים שווים – משווים את המונים.',
    solution: [`המכנים שווים (${d}), לכן משווים את המונים: ${a} ו-${b}.`, `[[${fr(a, d)} ${cmp(a, b)} ${fr(b, d)}]]`],
  };
}

function sameNumQ(): Question {
  const n = randInt(1, 5);
  const d1 = randInt(n + 1, 12);
  let d2 = randInt(n + 1, 12);
  if (d2 === d1) d2 = d1 === 12 ? 11 : d1 + 1;
  return {
    prompt: SIGN_PROMPT,
    expression: `${fr(n, d1)} ? ${fr(n, d2)}`,
    answer: { kind: 'compare', correct: cmp(n / d1, n / d2) },
    hint: 'המונים שווים. מה גדול יותר – חלק ממשהו שחולק להרבה חלקים, או למעט חלקים?',
    solution: [`המונים שווים. ככל שהמכנה גדול יותר – כל חלק קטן יותר.`, `[[${fr(n, d1)} ${cmp(n / d1, n / d2)} ${fr(n, d2)}]]`],
  };
}

function expandOneQ(): Question {
  const d1 = pick([2, 3, 4, 5, 6]);
  const k = pick([2, 3, 4]);
  const d2 = d1 * k;
  const a = randInt(1, d1 - 1 || 1);
  let b = randInt(1, d2 - 1);
  if (chance(0.2)) b = a * k;
  const [x, y] = chance(0.5) ? [[a, d1], [b, d2]] : [[b, d2], [a, d1]];
  const r = cmp(x[0] / x[1], y[0] / y[1]);
  return {
    prompt: SIGN_PROMPT,
    expression: `${fr(x[0], x[1])} ? ${fr(y[0], y[1])}`,
    answer: { kind: 'compare', correct: r },
    hint: `הרחיבו את [[${fr(a, d1)}]] למכנה ${d2}.`,
    solution: [`[[${fr(a, d1)} = ${fr(a * k, d2)}]]`, `עכשיו משווים [[${fr(a * k, d2)}]] ו-[[${fr(b, d2)}]].`, `[[${fr(x[0], x[1])} ${r} ${fr(y[0], y[1])}]]`],
  };
}

function generalCompareQ(): Question {
  const d1 = pick([3, 4, 5, 6, 7, 8]);
  let d2 = pick([3, 4, 5, 6, 7, 8, 9, 10]);
  if (d2 === d1) d2++;
  const a = randInt(1, d1 + 2);
  const b = randInt(1, d2 + 2);
  const L = lcm(d1, d2);
  const r = cmp(a / d1, b / d2);
  return {
    prompt: SIGN_PROMPT,
    expression: `${fr(a, d1)} ? ${fr(b, d2)}`,
    answer: { kind: 'compare', correct: r },
    hint: `מצאו מכנה משותף ל-${d1} ול-${d2} (למשל ${L}).`,
    solution: [`מכנה משותף: ${L}.`, `[[${fr(a, d1)} = ${fr(a * (L / d1), L)}]] , [[${fr(b, d2)} = ${fr(b * (L / d2), L)}]]`, `[[${fr(a, d1)} ${r} ${fr(b, d2)}]]`],
  };
}

function betweenFracQ(): Question {
  const d = pick([3, 4, 5, 6]);
  const a = randInt(1, d - 2);
  // between a/d and (a+1)/d: expand by 2 -> (2a+1)/(2d)
  const good = fr(2 * a + 1, 2 * d);
  return {
    prompt: `כתבו שבר שהמכנה שלו ${2 * d} ושנמצא בין [[${fr(a, d)}]] ל-[[${fr(a + 1, d)}]].`,
    answer: { kind: 'fraction', num: 2 * a + 1, den: 2 * d, form: 'any' },
    hint: `הרחיבו את שני השברים פי 2: למכנה ${2 * d}.`,
    solution: [`[[${fr(a, d)} = ${fr(2 * a, 2 * d)}]] ו-[[${fr(a + 1, d)} = ${fr(2 * a + 2, 2 * d)}]].`, `ביניהם נמצא [[${good}]].`],
  };
}

function orderFracQ(): Question {
  const fracs: [number, number][] = [];
  while (fracs.length < 4) {
    const d = randInt(2, 10);
    const n = randInt(1, d - 1);
    if (!fracs.some(([x, y]) => Math.abs(x / y - n / d) < 0.02)) fracs.push([n, d]);
  }
  const sorted = [...fracs].sort((x, y) => x[0] / x[1] - y[0] / y[1]);
  return {
    prompt: 'סדרו את השברים מהקטן לגדול:',
    answer: ordered(sorted.map(([n, d]) => `[[${fr(n, d)}]]`)),
    hint: 'השוו כל שבר לחצי: האם המונה גדול מחצי המכנה? ואז השוו בין הגדולים מחצי.',
    solution: [`[[${sorted.map(([n, d]) => fr(n, d)).join(' < ')}]]`, `אפשר לבדוק בעזרת מכנה משותף, או לבדוק מי הכי קרוב ל-1.`],
  };
}

/** Mark every fraction greater than a half. */
function gtHalfQ(): Question {
  for (;;) {
    const fracs: [number, number][] = [];
    while (fracs.length < 5) {
      const d = randInt(3, 12);
      const n = randInt(1, d - 1);
      if (2 * n !== d && !fracs.some(([x, y]) => x * d === n * y)) fracs.push([n, d]);
    }
    const big = fracs.filter(([n, d]) => 2 * n > d);
    if (big.length < 2 || big.length > 4) continue;
    const show = ([n, d]: [number, number]) => `[[${fr(n, d)}]]`;
    return {
      prompt: 'סמנו את **כל** השברים הגדולים מחצי:',
      answer: markAll(big.map(show), fracs.filter(([n, d]) => 2 * n < d).map(show)),
      hint: 'שבר גדול מחצי כשהמונה גדול מחצי המכנה.',
      solution: fracs.map(([n, d]) => `${show([n, d])}: חצי של ${d} הוא ${fmtHalf(d)}, ו-${n} ${2 * n > d ? 'גדול ממנו – גדול מחצי' : 'קטן ממנו – קטן מחצי'}.`),
    };
  }
}
const fmtHalf = (d: number) => (d % 2 ? `${(d - 1) / 2}.5` : `${d / 2}`);

/** Compare by way of a half: one fraction above it, one below. */
function viaHalfQ(): Question {
  const d1 = pick([5, 7, 9, 11, 6, 8]);
  const n1 = randInt(Math.floor(d1 / 2) + 1, d1 - 1);
  const d2 = pick([3, 4, 5, 7, 9, 10, 12]);
  const n2 = randInt(1, Math.ceil(d2 / 2) - 1);
  const big = fr(n1, d1), small = fr(n2, d2);
  const swap = chance(0.5);
  const [x, y] = swap ? [small, big] : [big, small];
  const r = swap ? '<' : '>';
  return {
    prompt: SIGN_PROMPT,
    expression: `${x} ? ${y}`,
    answer: { kind: 'compare', correct: r },
    hint: 'אין צורך במכנה משותף: השוו כל שבר לחצי.',
    solution: [`[[${big}]] גדול מחצי (${n1} יותר מחצי של ${d1}).`, `[[${small}]] קטן מחצי (${n2} פחות מחצי של ${d2}).`, `[[${x} ${r} ${y}]]`],
  };
}

/** Which is closer to 1: (d-m)/d against (e-m)/e, the same part missing. */
function nearOneQ(): Question {
  const m = pick([1, 1, 2]);
  const d1 = randInt(m + 2, 12);
  let d2 = randInt(m + 2, 12);
  if (d2 === d1) d2 = d1 === 12 ? 11 : d1 + 1;
  if (gcd(d1 - m, d1) !== 1 || gcd(d2 - m, d2) !== 1) return nearOneQ();
  const r = cmp((d1 - m) / d1, (d2 - m) / d2);
  return {
    prompt: SIGN_PROMPT,
    expression: `${fr(d1 - m, d1)} ? ${fr(d2 - m, d2)}`,
    answer: { kind: 'compare', correct: r },
    hint: 'כמה חסר לכל שבר עד 1? למי שחסר פחות – הוא גדול יותר.',
    solution: [
      `ל-[[${fr(d1 - m, d1)}]] חסר [[${fr(m, d1)}]] עד 1, ול-[[${fr(d2 - m, d2)}]] חסר [[${fr(m, d2)}]].`,
      `[[${fr(m, Math.max(d1, d2))}]] קטן יותר, לכן [[${fr(Math.max(d1, d2) - m, Math.max(d1, d2))}]] קרוב יותר ל-1.`,
      `[[${fr(d1 - m, d1)} ${r} ${fr(d2 - m, d2)}]]`,
    ],
  };
}

/* ---------------- א3. חיבור וחיסור שברים ---------------- */

const PAIRS = [[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [4, 5], [6, 8], [3, 8], [2, 7]];

function addsubQ(level: Level, mode: 'same' | 'diff' | 'mixed'): Question {
  const plus = chance(0.55);
  let d1: number, d2: number;
  let w1 = 0;
  let w2 = 0;
  if (mode === 'same') {
    d1 = d2 = pick([3, 4, 5, 6, 7, 8, 9, 10]);
  } else if (mode === 'diff' && level <= 2) {
    d1 = pick([2, 3, 4, 5]);
    d2 = d1 * pick([2, 3]);
    if (chance(0.5)) [d1, d2] = [d2, d1];
  } else if (mode === 'mixed' && level <= 2) {
    d1 = d2 = pick([3, 4, 5, 6, 8]);
  } else {
    [d1, d2] = pick(PAIRS);
    if (chance(0.5)) [d1, d2] = [d2, d1];
  }
  if (mode === 'mixed') {
    w1 = randInt(1, 4);
    w2 = plus ? randInt(1, w1) : randInt(0, w1 - 1);
  }
  let n1 = randInt(1, d1 - 1);
  let n2 = randInt(1, d2 - 1);
  const L = lcm(d1, d2);
  let A = (w1 * d1 + n1) * (L / d1);
  let B = (w2 * d2 + n2) * (L / d2);
  if (!plus && A < B) {
    [w1, w2] = [w2, w1];
    [d1, d2] = [d2, d1];
    [n1, n2] = [n2, n1];
    [A, B] = [B, A];
  }
  if (!plus && A === B) return addsubQ(level, mode);
  const R = plus ? A + B : A - B;
  const op = plus ? '+' : '-';
  const a = w1 ? `{${w1} ${n1}/${d1}}` : fr(n1, d1);
  const b = w2 ? `{${w2} ${n2}/${d2}}` : fr(n2, d2);
  const [sn, sd] = simplify(R, L);
  const steps: string[] = [];
  if (d1 !== d2) steps.push(`מכנה משותף: ${L}.`);
  if (w1 || w2) steps.push(`נכתוב כשברים: [[${fr(A, L)} ${op} ${fr(B, L)}]]`);
  else if (d1 !== d2) steps.push(`[[${fr(n1, d1)} = ${fr(A, L)}]] , [[${fr(n2, d2)} = ${fr(B, L)}]]`);
  steps.push(`[[${fr(A, L)} ${op} ${fr(B, L)} = ${fr(R, L)}]]`);
  if (sd !== L || sn >= sd) steps.push(`ואפשר לכתוב: [[${fr(R, L)} = ${sn % sd === 0 ? sn / sd : fr(sn, sd, true)}]]`);
  return {
    prompt: 'פתרו (אפשר לענות כשבר או כמספר מעורב):',
    expression: `${a} ${op} ${b} = ?`,
    answer: { kind: 'fraction', num: R, den: L, allowWhole: true },
    hint: d1 === d2 ? (w1 || w2 ? 'חברו או חסרו שלמים עם שלמים ושברים עם שברים (או הפכו הכול לשברים).' : 'כשהמכנים שווים – מחברים או מחסרים רק את המונים.') : `הביאו את השברים למכנה משותף – למשל ${L}.`,
    solution: steps,
  };
}

/** Three fractions with a common denominator for all three. */
function threeFracQ(): Question {
  const dens = shuffle(pick([[2, 3, 6], [2, 4, 8], [3, 4, 12], [2, 3, 4], [2, 5, 10], [3, 6, 9], [4, 6, 12], [2, 4, 5]]));
  const ns = dens.map((d) => randInt(1, d - 1));
  const L = dens.reduce((x, y) => lcm(x, y));
  const parts = dens.map((d, i) => ns[i] * (L / d));
  const R = sum(parts);
  const [sn, sd] = simplify(R, L);
  const terms = dens.map((d, i) => fr(ns[i], d));
  return {
    prompt: 'פתרו (אפשר לענות כשבר או כמספר מעורב):',
    expression: `${terms.join(' + ')} = ?`,
    answer: { kind: 'fraction', num: R, den: L, allowWhole: true },
    hint: `מצאו מספר שגם ${dens[0]}, גם ${dens[1]} וגם ${dens[2]} מחלקים אותו – למשל ${L}.`,
    solution: [
      `מכנה משותף לשלושת השברים: ${L}.`,
      `[[${parts.map((p) => fr(p, L)).join(' + ')} = ${fr(R, L)}]]`,
      ...(sd !== L || sn >= sd ? [`ואפשר לכתוב: [[${fr(R, L)} = ${sn % sd === 0 ? sn / sd : fr(sn, sd, true)}]]`] : []),
    ],
  };
}

/* ---------------- א4. שאלות מילוליות בשברים ---------------- */

function partOfAmountQ(level: Level): Question {
  const { name, v } = person();
  if (level <= 2) {
    const d = pick(level === 1 ? [3, 4, 5, 6, 10] : [4, 5, 6, 8, 10, 12]);
    let n = randInt(1, d - 1);
    while (gcd(n, d) !== 1) n = randInt(1, d - 1); // reduced fractions read naturally in a story
    const total = d * randInt(3, 8);
    const part = (total / d) * n;
    if (level === 1)
      return {
        prompt: `בכיתה ${total} תלמידים. ${frBoth(n, d)} מהם הגיעו באופניים. כמה תלמידים הגיעו באופניים?`,
        wordProblem: true,
        answer: { kind: 'number', value: part },
        hint: `מצאו קודם כמה זה [[${fr(1, d)}]] מהכיתה.`,
        solution: [`[[${total} : ${d} = ${total / d}]] – זה [[${fr(1, d)}]].`, `[[${n} × ${total / d} = ${part}]]`],
      };
    return {
      prompt: `בכיתה ${total} תלמידים. ${frBoth(n, d)} מהם הגיעו ברגל, והשאר הגיעו באוטובוס. כמה תלמידים הגיעו באוטובוס?`,
      wordProblem: true,
      answer: { kind: 'number', value: total - part },
      hint: `חשבו כמה הגיעו ברגל, ואז החסירו מכל הכיתה. (או: איזה חלק הגיע באוטובוס?)`,
      solution: [`[[${fr(1, d)}]] מהכיתה: [[${total} : ${d} = ${total / d}]].`, `ברגל: [[${n} × ${total / d} = ${part}]].`, `באוטובוס: [[${total} - ${part} = ${total - part}]].`],
    };
  }
  const d = pick([3, 4, 5, 6]);
  const n = randInt(1, d - 1);
  const part = randInt(2, 9);
  const total = part * d;
  return {
    wordProblem: true,
    prompt: `${name} ${v('קרא', 'קראה')} ${frBoth(n, d)} מהספר. ${v('נשארו לו', 'נשארו לה')} ${(d - n) * part} עמודים לקרוא. כמה עמודים יש בספר?`,
    answer: { kind: 'number', value: total },
    hint: `אם ${v('קרא', 'קראה')} [[${fr(n, d)}]], איזה חלק נשאר? כמה עמודים יש בכל [[${fr(1, d)}]]?`,
    solution: [`נשאר [[${fr(d - n, d)}]] מהספר = ${(d - n) * part} עמודים.`, `[[${fr(1, d)}]] מהספר = [[${(d - n) * part} : ${d - n} = ${part}]] עמודים.`, `כל הספר: [[${part} × ${d} = ${total}]] עמודים.`],
  };
}

function addPartsQ(level: Level): Question {
  const { name, v } = person();
  if (level === 1) {
    const d = pick([5, 6, 8, 10, 12]);
    const a = randInt(1, d - 2);
    const b = randInt(1, d - a - 1);
    return {
      prompt: `${name} ${v('אכל', 'אכלה')} ${frBoth(a, d)} מהעוגה בבוקר ו${frBoth(b, d)} מהעוגה בערב. איזה חלק מהעוגה נאכל?`,
      wordProblem: true,
      answer: { kind: 'fraction', num: a + b, den: d },
      hint: 'מחברים את שני החלקים. המכנים שווים.',
      solution: [`[[${fr(a, d)} + ${fr(b, d)} = ${fr(a + b, d)}]]`],
    };
  }
  const pairs = level === 2 ? [[8, 4], [5, 10], [3, 6], [4, 12], [6, 3], [8, 2], [10, 5]] : [[3, 4], [5, 2], [4, 6], [3, 5], [6, 8], [4, 10]];
  const [d1, d2] = pick(pairs);
  const L = lcm(d1, d2);
  let n1 = randInt(1, d1 - 1);
  let n2 = randInt(1, d2 - 1);
  while (n1 * (L / d1) + n2 * (L / d2) >= L) {
    n1 = randInt(1, d1 - 1);
    n2 = randInt(1, d2 - 1);
  }
  const spent = n1 * (L / d1) + n2 * (L / d2);
  const askLeft = chance(0.5);
  const val = askLeft ? L - spent : spent;
  return {
    wordProblem: true,
    prompt: `${name} ${v('הוציא', 'הוציאה')} ${frBoth(n1, d1)} ${v('מכספו', 'מכספה')} על ספרים ו${frBoth(n2, d2)} ${v('מכספו', 'מכספה')} על מחברות. ${askLeft ? 'איזה חלק מהכסף נשאר?' : `איזה חלק מהכסף ${v('הוציא', 'הוציאה')} בסך הכול?`}`,
    answer: { kind: 'fraction', num: val, den: L },
    hint: askLeft ? `קודם חשבו כמה ${v('הוציא', 'הוציאה')} בסך הכול, ואז החסירו מהשלם (1 = [[${fr(L, L)}]]).` : `מחברים את שני השברים בעזרת מכנה משותף: ${L}.`,
    solution: [
      `[[${fr(n1, d1)} + ${fr(n2, d2)} = ${fr(n1 * (L / d1), L)} + ${fr(n2 * (L / d2), L)} = ${fr(spent, L)}]]`,
      ...(askLeft ? [`נשאר: [[1 - ${fr(spent, L)} = ${fr(L, L)} - ${fr(spent, L)} = ${fr(L - spent, L)}]]`] : []),
    ],
  };
}

function measureQ(level: Level): Question {
  const d = pick(level === 2 ? [2, 4] : [2, 4, 8]);
  const total = randInt(level === 2 ? 3 : 4, level === 2 ? 6 : 7) * d + randInt(1, d - 1);
  const cut1 = randInt(1, 2) * d + randInt(1, d - 1);
  if (level === 2) {
    const left = total - cut1;
    return {
      prompt: `לחבל באורך ${frBoth(total, d, true)} מטר. חתכו ממנו חתיכה של ${frBoth(cut1, d, true)} מטר. כמה מטרים נשארו?`,
      wordProblem: true,
      answer: { kind: 'fraction', num: left, den: d, allowWhole: true },
      hint: 'מחסרים שלמים משלמים ושברים משברים. אם השבר הראשון קטן מדי – פורטים שלם.',
      solution: [`נשאר: [[${fr(total, d, true)} - ${fr(cut1, d, true)} = ${fr(left, d, true)}]] מטר.`],
    };
  }
  const cut2 = randInt(0, 1) * d + randInt(1, d - 1);
  if (cut1 + cut2 >= total) return measureQ(level);
  const left = total - cut1 - cut2;
  return {
    prompt: `לחבל באורך ${frBoth(total, d, true)} מטר. חתכו ממנו חתיכה של ${frBoth(cut1, d, true)} מטר ועוד חתיכה של ${frBoth(cut2, d, true)} מטר. כמה מטרים נשארו?`,
    wordProblem: true,
    answer: { kind: 'fraction', num: left, den: d, allowWhole: true },
    hint: 'חברו קודם את שתי החתיכות, ואז החסירו מאורך החבל.',
    solution: [`נחתך: [[${fr(cut1, d, true)} + ${fr(cut2, d, true)} = ${fr(cut1 + cut2, d, true)}]]`, `נשאר: [[${fr(total, d, true)} - ${fr(cut1 + cut2, d, true)} = ${fr(left, d, true)}]] מטר.`],
  };
}

const m = (k: MeaningKind) => (l: Level) => meaningQ(l, k);
const as = (mode: 'same' | 'diff' | 'mixed') => (l: Level) => addsubQ(l, mode);

export const fractionTopics: Topic[] = [
  partsTopic({
    id: 'fraction-meaning',
    unit: UNIT,
    title: 'מהו שבר? מספרים מעורבים',
    emoji: '🍕',
    lesson: [
      { kind: 'text', text: 'שבר מתאר **חלק משלם**. המכנה (למטה) אומר לכמה חלקים **שווים** חילקנו, והמונה (למעלה) אומר כמה חלקים לקחנו.' },
      { kind: 'visual', visual: { type: 'fractionBar', parts: 4, shaded: 3 }, caption: 'שלושה רבעים: [[{3/4}]]' },
      { kind: 'text', text: 'שבר יכול להיות **גדול מ-1**. למשל [[{7/4}]] זה 7 רבעים – שלם אחד (4 רבעים) ועוד 3 רבעים. כותבים אותו כ**מספר מעורב**: [[{1 3/4}]].' },
      { kind: 'visual', visual: { type: 'numberLine', min: 0, max: 2, ticksPerUnit: 4, markAt: 7 / 4, labels: true }, caption: '[[{7/4} = {1 3/4}]] על ישר המספרים' },
      { kind: 'tip', text: 'שבר הוא גם **חילוק**: 3 פיצות ל-4 ילדים → כל ילד מקבל [[3 : 4 = {3/4}]] פיצה.' },
      { kind: 'example', text: 'כמה זה [[{2/5}]] מ-30? קודם [[30 : 5 = 6]] (חמישית), ואז [[2 × 6 = 12]].' },
    ],
    parts: [
      {
        id: 'part-of-whole',
        title: 'שבר כחלק משלם ומכמות',
        levels: { 1: [m('bar'), m('bar'), m('quantity')], 3: [m('quantity')] },
        lesson: [
          { kind: 'text', text: 'המכנה (למטה) – לכמה חלקים **שווים** חילקו את השלם. המונה (למעלה) – כמה חלקים לקחו.' },
          { kind: 'visual', visual: { type: 'fractionBar', parts: 5, shaded: 2 }, caption: 'שתי חמישיות: [[{2/5}]]' },
          { kind: 'example', text: 'כמה זה [[{3/4}]] מ-20? רבע מ-20: [[20 : 4 = 5]]. שלושה רבעים: [[3 × 5 = 15]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה זה [[{2/3}]] מ-12? (התשובה: 8)' },
        ],
      },
      {
        id: 'mixed',
        title: 'שבר גדול מ-1 ומספר מעורב',
        levels: { 2: [m('toMixed'), m('toImproper'), m('between')] },
        lesson: [
          { kind: 'text', text: 'כשהמונה גדול מהמכנה, השבר גדול מ-1. מחלקים את המונה במכנה: **המנה** – השלמים, **השארית** – המונה של השבר.' },
          { kind: 'example', text: '[[11 : 4 = 2]] ושארית 3:', expression: '{11/4} = {2 3/4}' },
          { kind: 'text', text: 'ובחזרה: ב-[[{2 3/4}]] יש [[2 × 4 = 8]] רבעים בשלמים, ועוד 3 רבעים: [[{11/4}]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: בין אילו שני שלמים נמצא [[{17/5}]]? (התשובה: בין 3 ל-4, כי [[{17/5} = {3 2/5}]])' },
        ],
      },
      {
        id: 'line-division',
        title: 'שבר על ישר המספרים ושבר כחילוק',
        levels: { 2: [m('line')], 3: [m('line'), m('division')] },
        lesson: [
          { kind: 'text', text: 'על ישר המספרים: סופרים לכמה קפיצות שוות מחולק כל שלם (המכנה), וכמה קפיצות יש מ-0 עד החץ (המונה).' },
          { kind: 'visual', visual: { type: 'numberLine', min: 0, max: 2, ticksPerUnit: 3, markAt: 5 / 3, labels: true }, caption: 'כל שלם – 3 קפיצות. החץ אחרי 5 קפיצות: [[{5/3}]]' },
          { kind: 'text', text: '**שבר הוא גם חילוק**: [[3 : 4 = {3/4}]]. 3 פיצות ל-4 ילדים – כל ילד מקבל [[{3/4}]] פיצה.' },
          { kind: 'tip', text: 'בדקו את עצמכם: 7 עוגות חולקו שווה בשווה בין 2 ילדים. כמה קיבל כל ילד? (התשובה: [[{7/2} = {3 1/2}]])' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'fraction-equivalent',
    unit: UNIT,
    title: 'הרחבה וצמצום',
    emoji: '🔍',
    lesson: [
      { kind: 'text', text: 'לאותו שבר יש הרבה שמות! [[{1/2} = {2/4} = {4/8}]] – כולם אותו חלק.' },
      { kind: 'visual', visual: { type: 'fractionBar', parts: 2, shaded: 1 }, caption: '[[{1/2}]]' },
      { kind: 'visual', visual: { type: 'fractionBar', parts: 8, shaded: 4 }, caption: '[[{4/8}]] – אותו גודל' },
      { kind: 'text', text: '**הרחבה**: כופלים את המונה **ואת** המכנה באותו מספר (לא 0).' },
      { kind: 'example', text: 'הרחבה פי 3:', expression: '{2/7} = {2 × 3/7 × 3} = {6/21}' },
      { kind: 'text', text: '**צמצום**: מחלקים את המונה **ואת** המכנה באותו מספר.' },
      { kind: 'example', text: 'צמצום ב-4:', expression: '{8/12} = {8 : 4/12 : 4} = {2/3}' },
      { kind: 'tip', text: '"צמצום עד הסוף" – ממשיכים עד שאין מספר (חוץ מ-1) שמחלק גם את המונה וגם את המכנה.' },
    ],
    parts: [
      {
        id: 'expand',
        title: 'הרחבה',
        levels: { 1: [expandQ], 2: [expandQ] },
        lesson: [
          { kind: 'text', text: '**הרחבה**: כופלים את המונה **ואת** המכנה באותו מספר. השבר נשאר באותו גודל.' },
          { kind: 'example', text: 'הרחבה פי 4:', expression: '{3/5} = {3 × 4/5 × 4} = {12/20}' },
          { kind: 'text', text: 'כדי למצוא מספר חסר, שאלו: **פי כמה** גדל המכנה (או המונה)? באותו מספר כופלים גם את השני.' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{2/3} = {?/15}]] (התשובה: 10, כי המכנה גדל פי 5)' },
        ],
      },
      {
        id: 'reduce',
        title: 'צמצום עד הסוף',
        levels: { 2: [reduceQ], 3: [reduceQ] },
        lesson: [
          { kind: 'text', text: '**צמצום**: מחלקים את המונה **ואת** המכנה באותו מספר. "עד הסוף" – עד שאין מספר (חוץ מ-1) שמחלק את שניהם.' },
          { kind: 'example', text: 'אפשר בשלבים – ב-2 ואז ב-3:', expression: '{18/24} = {9/12} = {3/4}' },
          { kind: 'tip', text: 'בדקו את עצמכם: צמצמו את [[{12/16}]] עד הסוף. (התשובה: [[{3/4}]])' },
        ],
      },
      {
        id: 'same-value',
        title: 'שברים שווים ומספר מעורב',
        levels: { 2: [mixedReduceQ], 3: [sameValueQ, mixedReduceQ] },
        lesson: [
          { kind: 'text', text: 'כדי לבדוק אם שני שברים שווים – מצמצמים את שניהם עד הסוף ומשווים.' },
          { kind: 'visual', visual: { type: 'fractionBar', parts: 3, shaded: 2 }, caption: '[[{2/3}]]' },
          { kind: 'visual', visual: { type: 'fractionBar', parts: 6, shaded: 4 }, caption: '[[{4/6}]] – אותו גודל' },
          { kind: 'text', text: 'במספר מעורב מצמצמים **רק את השבר**. השלמים נשארים: [[{2 6/8} = {2 3/4}]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: האם [[{6/9}]] שווה ל-[[{2/3}]]? (כן: בצמצום ב-3, [[{6/9} = {2/3}]])' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'fraction-compare',
    unit: UNIT,
    title: 'השוואת שברים',
    emoji: '⚖️',
    lesson: [
      { kind: 'text', text: '**מכנים שווים** – הגדול הוא זה עם המונה הגדול: [[{5/8} > {3/8}]].' },
      { kind: 'text', text: '**מונים שווים** – הגדול הוא זה עם המכנה **הקטן** (חלקים גדולים יותר): [[{2/5} > {2/7}]].' },
      { kind: 'text', text: '**שונים** – מביאים ל**מכנה משותף** בעזרת הרחבה, ואז משווים.' },
      { kind: 'example', text: 'מה גדול יותר, [[{2/3}]] או [[{3/4}]]? מכנה משותף 12:', expression: '{2/3} = {8/12}   ,   {3/4} = {9/12}   →   {3/4} > {2/3}' },
      { kind: 'tip', text: 'טריקים: השוו לחצי או ל-1. [[{3/5}]] גדול מחצי ו-[[{1/3}]] קטן מחצי, לכן [[{3/5} > {1/3}]].' },
    ],
    parts: [
      {
        id: 'same-parts',
        title: 'מכנים שווים או מונים שווים',
        levels: { 1: [sameDenQ, sameNumQ] },
        lesson: [
          { kind: 'text', text: '**מכנים שווים** – הגדול הוא בעל המונה הגדול: [[{5/8} > {3/8}]].' },
          { kind: 'text', text: '**מונים שווים** – הגדול הוא בעל המכנה **הקטן**, כי כל חלק גדול יותר: [[{2/5} > {2/7}]].' },
          { kind: 'visual', visual: { type: 'fractionBar', parts: 5, shaded: 2 }, caption: '[[{2/5}]]' },
          { kind: 'visual', visual: { type: 'fractionBar', parts: 7, shaded: 2 }, caption: '[[{2/7}]] – חלקים קטנים יותר' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה גדול יותר, [[{3/10}]] או [[{3/4}]]? (התשובה: [[{3/4}]])' },
        ],
      },
      {
        id: 'common-den',
        title: 'השוואה בעזרת מכנה משותף',
        levels: { 2: [expandOneQ], 3: [generalCompareQ] },
        lesson: [
          { kind: 'text', text: 'כשגם המונים וגם המכנים שונים – מרחיבים את השברים לאותו מכנה, ואז משווים את המונים.' },
          { kind: 'example', text: 'מה גדול יותר, [[{2/3}]] או [[{3/4}]]? מכנה משותף 12:', expression: '{2/3} = {8/12}   ,   {3/4} = {9/12}   →   {2/3} < {3/4}' },
          { kind: 'text', text: 'מכנה משותף – מספר ששני המכנים מחלקים אותו. לפעמים מספיק להרחיב רק שבר אחד: ב-[[{1/2}]] ו-[[{3/8}]] מרחיבים את [[{1/2}]] ל-[[{4/8}]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{3/5} ? {7/10}]] (התשובה: [[{6/10} < {7/10}]], כלומר הסימן <)' },
        ],
      },
      {
        id: 'benchmarks',
        title: 'השוואה לחצי ול-1, וסידור',
        levels: { 1: [gtHalfQ], 2: [viaHalfQ, nearOneQ], 3: [orderFracQ, betweenFracQ, nearOneQ] },
        lesson: [
          { kind: 'text', text: '**לעומת חצי**: שבר גדול מחצי כשהמונה גדול מחצי המכנה. ב-[[{4/7}]], 4 יותר מחצי של 7 – גדול מחצי. ב-[[{3/8}]], 3 פחות מ-4 – קטן מחצי.' },
          { kind: 'text', text: '**קרוב ל-1**: בודקים כמה חסר עד 1. ל-[[{7/8}]] חסרה שמינית, ל-[[{5/6}]] חסרה שישית. שמינית קטנה משישית, לכן [[{7/8}]] קרוב יותר ל-1 – והוא הגדול.' },
          { kind: 'text', text: '**שבר בין שני שברים**: מרחיבים את שניהם (למשל פי 2) ומחפשים מונה באמצע: בין [[{1/3} = {2/6}]] ל-[[{2/3} = {4/6}]] נמצא [[{3/6}]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה גדול יותר, [[{5/9}]] או [[{2/5}]]? (התשובה: [[{5/9}]] – הוא גדול מחצי, ו-[[{2/5}]] קטן מחצי)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'fraction-addsub',
    unit: UNIT,
    title: 'חיבור וחיסור שברים',
    emoji: '➕',
    lesson: [
      { kind: 'text', text: 'כשהמכנים **שווים** – מחברים (או מחסרים) רק את המונים. המכנה נשאר.' },
      { kind: 'example', text: '', expression: '{2/7} + {3/7} = {5/7}' },
      { kind: 'text', text: 'כשהמכנים **שונים** – קודם מביאים למכנה משותף.' },
      { kind: 'example', text: '', expression: '{1/2} + {1/3} = {3/6} + {2/6} = {5/6}' },
      { kind: 'text', text: '**מספרים מעורבים**: אפשר לחבר שלמים עם שלמים ושברים עם שברים, או להפוך הכול לשבר.' },
      { kind: 'example', text: '', expression: '{2 1/4} + {1 1/2} = {2 1/4} + {1 2/4} = {3 3/4}' },
      { kind: 'tip', text: 'בסוף – בדקו אם אפשר לצמצם את התשובה.' },
    ],
    parts: [
      {
        id: 'same-den',
        title: 'מכנים שווים',
        levels: { 1: [as('same')] },
        lesson: [
          { kind: 'text', text: 'כשהמכנים שווים – מחברים או מחסרים **רק את המונים**. המכנה נשאר כמו שהוא.' },
          { kind: 'example', text: '', expression: '{2/9} + {5/9} = {7/9}' },
          { kind: 'example', text: 'ובסוף מצמצמים אם אפשר:', expression: '{7/8} - {3/8} = {4/8} = {1/2}' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{4/7} + {2/7}]] (התשובה: [[{6/7}]])' },
        ],
      },
      {
        id: 'diff-den',
        title: 'מכנה משותף (גם לשלושה שברים)',
        levels: { 2: [as('diff')], 3: [as('diff'), threeFracQ] },
        lesson: [
          { kind: 'text', text: 'כשהמכנים שונים – מרחיבים למכנה משותף, ורק אז מחברים או מחסרים.' },
          { kind: 'example', text: '', expression: '{1/2} + {1/3} = {3/6} + {2/6} = {5/6}' },
          { kind: 'text', text: 'גם לשלושה שברים מחפשים מכנה **אחד** שכל המכנים מחלקים אותו.' },
          { kind: 'example', text: 'מכנה משותף 12:', expression: '{1/2} + {1/3} + {1/4} = {6/12} + {4/12} + {3/12} = {13/12} = {1 1/12}' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{3/4} - {1/2}]] (התשובה: [[{1/4}]])' },
        ],
      },
      {
        id: 'mixed',
        title: 'מספרים מעורבים',
        levels: { 2: [as('mixed')], 3: [as('mixed')] },
        lesson: [
          { kind: 'text', text: 'מחברים שלמים עם שלמים ושברים עם שברים. אם השבר יצא גדול מ-1 – מעבירים ממנו שלם.' },
          { kind: 'example', text: '', expression: '{2 3/4} + {1 2/4} = {3 5/4} = {4 1/4}' },
          { kind: 'text', text: 'בחיסור, כשהשבר הראשון קטן מדי – **פורטים שלם**: [[{3 1/4} = {2 5/4}]].' },
          { kind: 'example', text: '', expression: '{3 1/4} - {1 3/4} = {2 5/4} - {1 3/4} = {1 2/4} = {1 1/2}' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{1 1/2} + {2 1/4}]] (התשובה: [[{3 3/4}]])' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'fraction-word',
    unit: UNIT,
    title: 'בעיות מילוליות בשברים',
    emoji: '📖',
    lesson: [
      { kind: 'text', text: 'בבעיה מילולית: קראו לאט, סמנו מה **ידוע** ומה **שואלים**.' },
      { kind: 'text', text: '"איזה חלק נשאר?" – השלם הוא 1. מחסרים מ-1 את מה שהשתמשו בו.' },
      { kind: 'example', text: 'רנה הוציאה [[{3/8}]] מכספה על ספרים ו-[[{1/4}]] על מחברות. כמה נשאר?', expression: '{3/8} + {2/8} = {5/8}   →   1 - {5/8} = {3/8}' },
      { kind: 'tip', text: '"[[{2/5}]] מ-30" – מחלקים ל-5 וכופלים ב-2.' },
    ],
    parts: [
      {
        id: 'part-of-amount',
        title: 'חלק מכמות, ומהחלק אל השלם',
        levels: { 1: [partOfAmountQ], 2: [partOfAmountQ], 3: [partOfAmountQ] },
        lesson: [
          { kind: 'text', text: '"[[{3/5}]] מ-40" – מחלקים ל-5 (חמישית: [[40 : 5 = 8]]) וכופלים ב-3: [[3 × 8 = 24]].' },
          { kind: 'text', text: '"**והשאר**" – מחסרים מהכמות כולה את החלק שחישבתם.' },
          { kind: 'text', text: '**מהחלק אל השלם**: אם רבע מהספר הוא 30 עמודים, כל הספר הוא [[4 × 30 = 120]] עמודים.' },
          { kind: 'tip', text: 'בדקו את עצמכם: בכיתה 28 תלמידים, ורבע מהם משחקים כדורסל. כמה תלמידים משחקים כדורסל? (התשובה: 7)' },
        ],
      },
      {
        id: 'add-parts',
        title: 'חלקים שמצטרפים, ומה נשאר',
        levels: { 1: [addPartsQ], 2: [addPartsQ], 3: [addPartsQ] },
        lesson: [
          { kind: 'text', text: 'מחברים את החלקים (במכנה משותף). "איזה חלק נשאר?" – השלם הוא 1, ומחסרים ממנו את מה שהשתמשו בו.' },
          { kind: 'example', text: 'הוציאו [[{3/8}]] מהכסף ועוד [[{1/4}]] ממנו:', expression: '{3/8} + {2/8} = {5/8}   →   1 - {5/8} = {3/8}' },
          { kind: 'tip', text: 'בדקו את עצמכם: אכלו [[{1/3}]] מהעוגה ועוד [[{1/6}]] ממנה. איזה חלק נשאר? (התשובה: [[{1/2}]])' },
        ],
      },
      {
        id: 'mixed-measure',
        title: 'מידות במספרים מעורבים',
        levels: { 2: [measureQ], 3: [measureQ] },
        lesson: [
          { kind: 'text', text: 'אורכים ומשקלים כתובים לפעמים כמספר מעורב: [[{2 1/2}]] מטר, [[{1 3/4}]] ק"ג. מחשבים כמו בחיבור וחיסור של מספרים מעורבים.' },
          { kind: 'example', text: 'חבל של [[{5 1/4}]] מטר, חתכו ממנו [[{2 3/4}]] מטר:', expression: '{5 1/4} - {2 3/4} = {4 5/4} - {2 3/4} = {2 2/4} = {2 1/2}' },
          { kind: 'tip', text: 'בשאלה עם כמה שלבים – כתבו כל שלב בשורה משלו. בדקו את עצמכם: [[{1 1/2} + {1 1/2}]] (התשובה: 3)' },
        ],
      },
    ],
  }),
];
