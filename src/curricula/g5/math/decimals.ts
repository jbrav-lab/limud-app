import type { Level, Question, Topic } from '../../../engine/types';
import { choice, cmp, fixed, fmt, fr, markAll, ordered, pick, randInt, shuffle, simplify, chance } from '../../../engine/math';
import { partsTopic, type Maker } from '../../../engine/parts';

const UNIT = 'decimals';
const PLACE = ['עשיריות', 'מאיות', 'אלפיות'];

/** n units of 10^-places, e.g. dec(273, 2) = 2.73 (exact-ish, formatted via fmt). */
const dec = (n: number, places: number) => n / 10 ** places;

/* ---------------- א5. משמעות השבר העשרוני ---------------- */

type MeaningKind = 'grid' | 'words' | 'fromFrac' | 'placeValue' | 'howManyHundredths' | 'equalZeros' | 'toFraction' | 'percentOf' | 'percentFrac' | 'thousandths';

function meaningQ(kind: MeaningKind): Question {
  if (kind === 'grid') {
    const n = randInt(1, 99);
    return {
      prompt: 'הריבוע הגדול הוא שלם אחד, מחולק ל-100 משבצות. איזה מספר עשרוני מתאר את החלק הצבוע?',
      visual: { type: 'decimalGrid', shaded: n },
      answer: { kind: 'number', value: dec(n, 2) },
      hint: 'כל משבצת היא מאית אחת (0.01). כל עמודה שלמה היא עשירית (0.1).',
      solution: [`צבועות ${n} משבצות מתוך 100, כלומר ${n} מאיות.`, `[[${fr(n, 100)} = ${fixed(dec(n, 2), 2)}]]`],
    };
  }
  if (kind === 'words') {
    const t = randInt(0, 9);
    const h = randInt(1, 9);
    const w = randInt(0, 5);
    const v = w + t / 10 + h / 100;
    const words = `${w ? `${w} שלמים, ` : ''}${t} עשיריות ו-${h} מאיות`;
    return {
      prompt: `כתבו כמספר עשרוני: **${words}**`,
      answer: { kind: 'number', value: v },
      hint: 'הספרה הראשונה אחרי הנקודה – עשיריות, השנייה – מאיות.',
      solution: [`שלמים: ${w}, עשיריות: ${t}, מאיות: ${h}.`, `[[${fixed(v, 2)}]]`],
    };
  }
  if (kind === 'fromFrac') {
    const p = pick([1, 2] as const);
    const den = 10 ** p;
    const n = randInt(1, den - 1);
    return {
      prompt: 'כתבו כמספר עשרוני:',
      expression: fr(n, den),
      answer: { kind: 'number', value: dec(n, p) },
      hint: p === 1 ? 'מכנה 10 – ספרה אחת אחרי הנקודה.' : 'מכנה 100 – שתי ספרות אחרי הנקודה.',
      solution: [`[[${fr(n, den)} = ${fixed(dec(n, p), p)}]] (${n} ${PLACE[p - 1]}).`],
    };
  }
  if (kind === 'placeValue') {
    const digits = [randInt(1, 9), randInt(0, 9), randInt(0, 9), randInt(0, 9)];
    const pos = randInt(1, 3); // index into digits after the whole digit
    // make chosen digit unique & non-zero
    const d = randInt(1, 9);
    digits[pos] = d;
    for (let i = 0; i < 4; i++) if (i !== pos && digits[i] === d) digits[i] = 0;
    const num = `${digits[0]}.${digits[1]}${digits[2]}${digits[3]}`;
    const correct = `${d} ${PLACE[pos - 1]}`;
    return {
      prompt: `מה הערך של הספרה ${d} במספר [[${num}]]?`,
      answer: choice(correct, [`${d} יחידות`, ...PLACE.map((p) => `${d} ${p}`)]),
      hint: 'אחרי הנקודה: מקום ראשון – עשיריות, שני – מאיות, שלישי – אלפיות.',
      solution: [`הספרה ${d} נמצאת במקום ה-${pos} אחרי הנקודה – מקום ה${PLACE[pos - 1]}.`],
    };
  }
  if (kind === 'howManyHundredths') {
    const n = randInt(11, 99);
    return {
      prompt: `[[${fixed(dec(n, 2), 2)}]] הם כמה מאיות?`,
      answer: { kind: 'number', value: n },
      hint: `[[0.01]] היא מאית אחת. כמה מאיות יש ב-[[${fixed(dec(n, 2), 2)}]]?`,
      solution: [`[[${fixed(dec(n, 2), 2)} = ${fr(n, 100)}]], כלומר ${n} מאיות (${Math.floor(n / 10)} עשיריות ו-${n % 10} מאיות).`],
    };
  }
  if (kind === 'equalZeros') {
    const a = randInt(1, 9);
    const b = randInt(1, 9);
    const base = `0.${a}${b}`;
    const same = `0.${a}${b}0`;
    const diffs = [`0.${a}0${b}`, `0.0${a}${b}`, `${a}.${b}`];
    return {
      prompt: `סמנו את **כל** המספרים ששווים ל-[[${base}]]:`,
      answer: markAll([`[[${same}]]`, `[[${same}0]]`], diffs.map((d) => `[[${d}]]`)),
      hint: 'אפס בסוף החלק העשרוני לא משנה את הערך. אפס באמצע – כן משנה!',
      solution: [`[[${base} = ${same}]] – בשניהם ${a} עשיריות ו-${b} מאיות.`],
    };
  }
  if (kind === 'toFraction') {
    const p = pick([1, 2] as const);
    const den = 10 ** p;
    let n = randInt(1, den - 1);
    if (n % 10 === 0 && p === 2) n++;
    const [sn, sd] = simplify(n, den);
    return {
      prompt: 'כתבו כשבר פשוט מצומצם:',
      expression: fixed(dec(n, p), p),
      answer: { kind: 'fraction', num: sn, den: sd, form: 'simplest' },
      hint: `כתבו קודם כשבר עם מכנה ${den}, ואז צמצמו.`,
      solution: [`[[${fixed(dec(n, p), p)} = ${fr(n, den)}]]`, ...(sd !== den ? [`צמצום: [[${fr(n, den)} = ${fr(sn, sd)}]]`] : [])],
    };
  }
  if (kind === 'percentOf') {
    const pct = pick([50, 25, 10]);
    const base = pct === 25 ? randInt(2, 20) * 4 : pct === 50 ? randInt(2, 40) * 2 : randInt(2, 30) * 10;
    return {
      prompt: `כמה זה ${pct}% מ-${base}?`,
      answer: { kind: 'number', value: (base * pct) / 100 },
      hint: pct === 50 ? '50% זה חצי.' : pct === 25 ? '25% זה רבע.' : '10% זה עשירית.',
      solution: [`${pct}% = [[${fr(pct, 100)} = ${pct === 50 ? '{1/2}' : pct === 25 ? '{1/4}' : '{1/10}'}]]`, `[[${base} : ${100 / pct} = ${(base * pct) / 100}]]`],
    };
  }
  if (kind === 'percentFrac') {
    const pct = pick([50, 25, 10, 75]);
    const map: Record<number, string> = { 50: '{1/2}', 25: '{1/4}', 10: '{1/10}', 75: '{3/4}' };
    return {
      prompt: `כתבו כשבר מצומצם: ${pct}% = ?`,
      answer: { kind: 'fraction', num: { 50: 1, 25: 1, 10: 1, 75: 3 }[pct]!, den: { 50: 2, 25: 4, 10: 10, 75: 4 }[pct]!, form: 'simplest' },
      hint: `אחוז הוא מאית: ${pct}% = [[${fr(pct, 100)}]]. צמצמו.`,
      solution: [`[[${pct}% = ${fr(pct, 100)} = ${map[pct]}]]`],
    };
  }
  const n = randInt(1, 999);
  const v = dec(n, 3);
  return {
    prompt: `כתבו כמספר עשרוני:`,
    expression: fr(n, 1000),
    answer: { kind: 'number', value: v },
    hint: 'מכנה 1000 – שלוש ספרות אחרי הנקודה (אפשר להוסיף אפסים משמאל).',
    solution: [`[[${fr(n, 1000)} = ${fixed(v, 3)}]] (${n} ${PLACE[2]}).`],
  };
}

/** Where the decimal point goes: agorot to shekels, a digit in a given place, the largest number from given digits. */
function pointQ(level: Level): Question {
  if (level === 1) {
    const ag = randInt(101, 999);
    if (ag % 100 === 0) return pointQ(level);
    return {
      prompt: `${ag} אגורות הם כמה שקלים? (בשקל אחד יש 100 אגורות)`,
      wordProblem: true,
      answer: { kind: 'number', value: dec(ag, 2), unit: '₪' },
      hint: 'אגורה היא מאית של שקל: שתי ספרות אחרי הנקודה.',
      solution: [`[[${ag} : 100 = ${fixed(dec(ag, 2), 2)}]]`, `כלומר ${Math.floor(ag / 100)} שקלים ו-${ag % 100} אגורות.`],
    };
  }
  if (level === 2) {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const pos = randInt(1, 3); // how many digits after the point
    const target = digits[3]; // the last digit ends up in place `pos` after the point
    const intPart = digits.slice(0, 4 - pos).join('');
    const fracPart = digits.slice(4 - pos).join('');
    const value = Number(`${intPart}.${fracPart}`);
    const placeName = PLACE[pos - 1];
    return {
      prompt: `הספרות [[${digits.join(' ')}]] כתובות בסדר הזה. היכן שמים את הנקודה העשרונית כך שהספרה ${target} תהיה ספרת ה${placeName}? כתבו את המספר.`,
      answer: { kind: 'number', value },
      hint: `ספרת ה${placeName} היא הספרה ה-${pos} אחרי הנקודה.`,
      solution: [`צריך ${pos} ${pos === 1 ? 'ספרה' : 'ספרות'} אחרי הנקודה, והאחרונה היא ${target}.`, `[[${intPart}.${fracPart}]]`],
    };
  }
  const digits = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  if (digits.filter((d) => d > 0).length < 3) return pointQ(level);
  const big = chance(0.5);
  const sorted = [...digits].sort((a, b) => (big ? b - a : a - b));
  const value = Number(`${sorted[0]}.${sorted[1]}${sorted[2]}`);
  return {
    prompt: `השתמשו בכל אחת מהספרות [[${digits.join(' , ')}]] פעם אחת, וכתבו את המספר העשרוני ${big ? 'הגדול' : 'הקטן'} ביותר עם שתי ספרות אחרי הנקודה.`,
    answer: { kind: 'number', value },
    hint: big ? 'הספרה הגדולה ביותר במקום השלמים, אחריה העשיריות, ואז המאיות.' : 'הספרה הקטנה ביותר במקום השלמים, אחריה העשיריות, ואז המאיות.',
    solution: [`המקום הכי "שווה" הוא השלמים, אחריו העשיריות ואז המאיות.`, `[[${fixed(value, 2)}]]`],
  };
}

/* ---------------- א6. השוואה ועיגול ---------------- */

function compareSignQ(): Question {
  const p = pick([1, 2]);
  const a = randInt(1, 10 ** p * 3);
  let b = randInt(1, 10 ** p * 3);
  if (chance(0.1)) b = a;
  const A = fixed(dec(a, p), p);
  const B = fixed(dec(b, p), p);
  return {
    prompt: 'השלימו את הסימן: [[> , < , =]]',
    expression: `${A} ? ${B}`,
    answer: { kind: 'compare', correct: cmp(a, b) },
    hint: 'משווים קודם את השלמים, אחר כך את העשיריות, ואז את המאיות.',
    solution: [`[[${A} ${cmp(a, b)} ${B}]]`],
  };
}

function compareTrapQ(): Question {
  // classic trap: different number of digits (0.5 vs 0.35, 0.12 vs 0.9)
  const t = randInt(1, 9);
  const h = randInt(10, 99);
  const A = `0.${t}`;
  const B = fixed(dec(h, 2), 2);
  const [x, y] = chance(0.5) ? [A, B] : [B, A];
  const r = cmp(Number(x), Number(y));
  return {
    prompt: 'השלימו את הסימן: [[> , < , =]]',
    expression: `${x} ? ${y}`,
    answer: { kind: 'compare', correct: r },
    hint: `השלימו אפס כדי שיהיה אותו מספר ספרות: [[0.${t} = 0.${t}0]].`,
    solution: [`[[0.${t} = 0.${t}0]] – ${t * 10} מאיות. [[${B}]] – ${h} מאיות.`, `[[${x} ${r} ${y}]]`],
  };
}

function orderDecQ(): Question {
  const vals = shuffle([
    fixed(dec(randInt(1, 9), 1), 1),
    fixed(dec(randInt(10, 99), 2), 2),
    fixed(dec(randInt(1, 9), 2), 2),
    fixed(dec(randInt(100, 999), 3), 3),
  ]);
  if (new Set(vals.map(Number)).size < 4) return orderDecQ();
  const sorted = [...vals].sort((x, y) => Number(x) - Number(y));
  return {
    prompt: 'סדרו את המספרים מהקטן לגדול:',
    answer: ordered(sorted.map((v) => `[[${v}]]`)),
    hint: 'כתבו את כולם עם 3 ספרות אחרי הנקודה (הוסיפו אפסים) והשוו.',
    solution: [vals.map((v) => `[[${v} = ${Number(v).toFixed(3)}]]`).join(' , '), `[[${sorted.join(' < ')}]]`],
  };
}

function betweenDecQ(): Question {
  const hiT = randInt(3, 9);
  const hiV = hiT * 10; // in hundredths
  const lo = randInt(Math.max(11, hiV - 40), hiV - 3);
  const loS = fixed(dec(lo, 2), 2);
  const hiS = `0.${hiT}`;
  const good = fixed(dec(randInt(lo + 1, hiV - 1), 2), 2);
  let good2 = fixed(dec(randInt(lo + 1, hiV - 1), 2), 2);
  if (good2 === good) good2 = fixed(dec(lo, 2) + 0.005, 3);
  const bad = [fixed(dec(lo - randInt(1, Math.min(9, lo - 1)), 2), 2), fixed(dec(hiV + randInt(1, 9), 2), 2), `0.0${randInt(1, 9)}`];
  return {
    prompt: `סמנו את **כל** המספרים שנמצאים בין [[${loS}]] ל-[[${hiS}]]:`,
    answer: markAll([`[[${good}]]`, `[[${good2}]]`], bad.map((b) => `[[${b}]]`)),
    hint: `[[${hiS} = ${hiS}0]]. חפשו מספר מאיות בין ${lo} ל-${hiV}.`,
    solution: [`[[${loS} < ${good} < ${hiS}]]`, `[[${loS} < ${good2} < ${hiS}]]`],
  };
}

function roundQ(level: Level): Question {
  if (level === 1) {
    const n = randInt(11, 99);
    if (n % 10 === 5 || n % 10 === 0) return roundQ(level);
    const v = dec(n, 1);
    return {
      prompt: 'עגלו למספר השלם הקרוב:',
      expression: fixed(v, 1),
      answer: { kind: 'number', value: Math.round(v) },
      hint: 'מסתכלים על ספרת העשיריות: 5 ומעלה – למעלה, פחות מ-5 – למטה.',
      solution: [`ספרת העשיריות היא ${n % 10}, ${n % 10 >= 5 ? 'לכן מעגלים למעלה' : 'לכן מעגלים למטה'}.`, `[[${fixed(v, 1)} ≈ ${Math.round(v)}]]`],
    };
  }
  if (level === 2) {
    const n = randInt(101, 999);
    const v = dec(n, 2);
    const r = Math.round(n / 10) / 10;
    return {
      prompt: `עגלו לעשיריות:`,
      expression: fixed(v, 2),
      answer: { kind: 'number', value: r },
      hint: 'מסתכלים על ספרת המאיות: 5 ומעלה – מעגלים למעלה, פחות מ-5 – למטה.',
      solution: [`ספרת המאיות היא ${n % 10}, ${n % 10 >= 5 ? 'לכן מעגלים למעלה' : 'לכן מעגלים למטה'}.`, `[[${fixed(v, 2)} ≈ ${fixed(r, 1)}]]`],
    };
  }
  const n = randInt(1001, 9999);
  const v = dec(n, 2);
  return {
    prompt: 'עגלו למספר השלם הקרוב:',
    expression: fixed(v, 2),
    answer: { kind: 'number', value: Math.round(v) },
    hint: 'מסתכלים על ספרת העשיריות.',
    solution: [`ספרת העשיריות היא ${Math.floor(n / 10) % 10}.`, `[[${fixed(v, 2)} ≈ ${Math.round(v)}]]`],
  };
}

/** Closest to 0, ½ or 1. */
function closestQ(level: Level): Question {
  if (level === 1) {
    const p = pick([1, 2]);
    const n = randInt(1, 10 ** p - 1);
    if (p === 2 && n % 10 === 0) return closestQ(level);
    const v = fixed(dec(n, p), p);
    const gap = fixed(dec(10 ** p - n, p), p);
    return {
      prompt: `כמה חסר ל-[[${v}]] כדי להגיע ל-1?`,
      answer: { kind: 'number', value: dec(10 ** p - n, p) },
      hint: p === 1 ? 'ב-1 יש 10 עשיריות.' : 'ב-1 יש 100 מאיות.',
      solution: [`[[1 - ${v} = ${gap}]]`, `בדיקה: [[${v} + ${gap} = 1]] ✓`],
    };
  }
  if (level === 2) {
    for (;;) {
      const ns = [...new Set(Array.from({ length: 5 }, () => randInt(1, 99)))].filter((n) => n !== 50);
      if (ns.length < 5) continue;
      const near1 = ns.filter((n) => n > 50);
      if (near1.length < 2 || near1.length > 4) continue;
      const show = (n: number) => `[[${fixed(dec(n, 2), 2)}]]`;
      return {
        prompt: 'סמנו את **כל** המספרים שקרובים יותר ל-1 מאשר ל-0:',
        answer: markAll(near1.map(show), ns.filter((n) => n < 50).map(show)),
        hint: 'החצי ([[0.5]]) נמצא באמצע בין 0 ל-1. מי שגדול מחצי – קרוב יותר ל-1.',
        solution: [`[[0.5]] הוא האמצע בין 0 ל-1.`, `גדולים מ-[[0.5]] (קרובים יותר ל-1): ${near1.map(show).join(' , ')}.`],
      };
    }
  }
  const t = pick([0, 0.5, 1]);
  for (;;) {
    const ns = [...new Set(Array.from({ length: 4 }, () => randInt(1, 140)))];
    const dist = (n: number) => Math.abs(n - t * 100);
    if (ns.length < 4) continue;
    const ds = ns.map(dist);
    if (new Set(ds).size < 4 || ds.includes(0)) continue;
    const sorted = [...ns].sort((a, b) => dist(a) - dist(b));
    const show = (n: number) => fmt(dec(n, 2));
    const tName = t === 0 ? '0' : t === 1 ? '1' : '[[0.5]] (חצי)';
    return {
      prompt: `סדרו את המספרים מהקרוב ביותר ל-${tName} ועד הרחוק ביותר ממנו:`,
      answer: ordered(sorted.map((n) => `[[${show(n)}]]`)),
      hint: `חשבו לכל מספר את המרחק שלו מ-${t === 0.5 ? '0.5' : t}: כמה צריך להוסיף או להחסיר כדי להגיע אליו?`,
      solution: [...sorted.map((n) => `[[${show(n)}]]: המרחק מ-${t === 0.5 ? '[[0.5]]' : t} הוא [[${fmt(dec(dist(n), 2))}]]`)],
    };
  }
}

/* ---------------- א6. חיבור וחיסור עשרוניים ---------------- */

function addsubQ(level: Level): Question {
  const p1 = level === 1 ? 1 : randInt(1, 2);
  const p2 = level === 1 ? 1 : level === 2 ? 2 : randInt(1, 3);
  const plus = chance(0.5);
  const maxW = level === 1 ? 5 : level === 2 ? 10 : 20;
  let a = randInt(1, maxW * 10 ** p1) / 10 ** p1;
  let b = randInt(1, maxW * 10 ** p2) / 10 ** p2;
  if (level === 3 && !plus && chance(0.5)) a = Math.round(a); // subtraction from a whole: 3 - 0.45
  if (!plus && a < b) [a, b] = [b, a];
  if (!plus && a === b) return addsubQ(level);
  const r = Math.round((plus ? a + b : a - b) * 1000) / 1000;
  const P = Math.max(p1, p2, level === 3 ? 2 : 1);
  const op = plus ? '+' : '-';
  return {
    prompt: 'פתרו:',
    expression: `${fmt(a)} ${op} ${fmt(b)} = ?`,
    answer: { kind: 'number', value: r },
    hint: 'כתבו במאונך: נקודה מתחת לנקודה, ספרות מאותו מקום זו מתחת לזו. אפשר להוסיף אפסים בסוף.',
    solution: [
      'נכתוב עם אותו מספר ספרות אחרי הנקודה:',
      `[[${fixed(a, P)} ${op} ${fixed(b, P)} = ${fixed(r, P)}]]`,
      plus ? `בדיקה: [[${fixed(r, P)} - ${fixed(b, P)} = ${fixed(a, P)}]] ✓` : `בדיקה: [[${fixed(r, P)} + ${fixed(b, P)} = ${fixed(a, P)}]] ✓`,
    ],
  };
}

/** A missing number, found with the opposite operation (and so the check of a subtraction by addition). */
function missingQ(level: Level): Question {
  const P = level === 2 ? 1 : 2;
  const a = randInt(10, 99 * (P === 1 ? 1 : 10)) / 10 ** P;
  const b = randInt(5, 60 * (P === 1 ? 1 : 10)) / 10 ** P;
  const kind = pick(['minuend', 'addend', 'subtrahend'] as const);
  const s = (x: number) => fixed(x, P);
  if (kind === 'minuend') {
    // ? - b = a  ->  ? = a + b
    const x = Math.round((a + b) * 100) / 100;
    return {
      prompt: 'השלימו את המספר החסר:',
      expression: `? - ${s(b)} = ${s(a)}`,
      answer: { kind: 'number', value: x },
      hint: 'בדיקת חיסור נעשית בחיבור: המספר החסר = התוצאה + המחסר.',
      solution: [`[[${s(a)} + ${s(b)} = ${s(x)}]]`, `בדיקה: [[${s(x)} - ${s(b)} = ${s(a)}]] ✓`],
    };
  }
  if (kind === 'addend') {
    // b + ? = a + b
    const c = Math.round((a + b) * 100) / 100;
    return {
      prompt: 'השלימו את המספר החסר:',
      expression: `${s(b)} + ? = ${s(c)}`,
      answer: { kind: 'number', value: a },
      hint: 'מחבר חסר = הסכום פחות המחבר הידוע.',
      solution: [`[[${s(c)} - ${s(b)} = ${s(a)}]]`, `בדיקה: [[${s(b)} + ${s(a)} = ${s(c)}]] ✓`],
    };
  }
  // c - ? = b, with c = a + b
  const c = Math.round((a + b) * 100) / 100;
  return {
    prompt: 'השלימו את המספר החסר:',
    expression: `${s(c)} - ? = ${s(b)}`,
    answer: { kind: 'number', value: a },
    hint: 'כמה צריך להחסיר מהמספר הראשון כדי להגיע לתוצאה? חסרו: הראשון פחות התוצאה.',
    solution: [`[[${s(c)} - ${s(b)} = ${s(a)}]]`, `בדיקה בחיבור: [[${s(a)} + ${s(b)} = ${s(c)}]] ✓`],
  };
}

function estimateQ(level: Level): Question {
  if (level <= 2) {
    const fracOk = (n: number) => n % 10 !== 5;
    let a = randInt(11, 99), b = randInt(11, 99);
    while (!fracOk(a)) a = randInt(11, 99);
    while (!fracOk(b)) b = randInt(11, 99);
    const plus = chance(0.6) || a <= b;
    const A = dec(a, 1), B = dec(b, 1);
    const ra = Math.round(A), rb = Math.round(B);
    const est = plus ? ra + rb : ra - rb;
    if (est < 0) return estimateQ(level);
    return {
      prompt: 'עגלו כל מספר לשלם הקרוב, וכתבו את האומדן של התוצאה:',
      expression: `${fixed(A, 1)} ${plus ? '+' : '-'} ${fixed(B, 1)} ≈ ?`,
      answer: { kind: 'number', value: est },
      hint: 'מסתכלים על ספרת העשיריות של כל מספר.',
      solution: [`[[${fixed(A, 1)} ≈ ${ra}]] , [[${fixed(B, 1)} ≈ ${rb}]]`, `[[${ra} ${plus ? '+' : '-'} ${rb} = ${est}]] (התוצאה המדויקת: [[${fmt(plus ? A + B : A - B)}]])`],
    };
  }
  // estimation: which exercise result is bigger than 10
  const ex: { s: string; v: number }[] = [];
  while (ex.length < 4) {
    const a = randInt(100, 900) / 100;
    const b = randInt(10, 600) / 100;
    const plus = chance(0.6);
    const v = plus ? a + b : a + 6 - b;
    const s = plus ? `${fixed(a, 2)} + ${fixed(b, 2)}` : `${fixed(a + 6, 2)} - ${fixed(b, 2)}`;
    if (Math.abs(v - 10) > 0.3) ex.push({ s, v });
  }
  const bigs = ex.filter((e) => e.v > 10);
  if (bigs.length < 2 || bigs.length > 3) return estimateQ(level);
  return {
    prompt: 'בלי לחשב בדיוק: סמנו את **כל** התרגילים שהתוצאה שלהם **גדולה מ-10**.',
    answer: markAll(bigs.map((e) => `[[${e.s}]]`), ex.filter((e) => e.v <= 10).map((e) => `[[${e.s}]]`)),
    hint: 'עגלו כל מספר לשלם הקרוב וחשבו בראש.',
    solution: ex.map((e) => `[[${e.s} ≈ ${fmt(Math.round(e.v * 10) / 10)}]]`),
  };
}

/** Number sequences and a missing digit. */
function sequenceQ(level: Level): Question {
  if (level === 3 && chance(0.5)) {
    // missing digit: w.?z + b = c
    const w = randInt(1, 6), y = randInt(0, 9), z = randInt(0, 9);
    const a = w * 100 + y * 10 + z; // in hundredths
    const b = randInt(105, 499);
    const c = a + b;
    return {
      prompt: 'איזו ספרה חסרה במקום סימן השאלה?',
      expression: `${w}.?${z} + ${fixed(dec(b, 2), 2)} = ${fixed(dec(c, 2), 2)}`,
      answer: { kind: 'number', value: y },
      hint: 'החסירו: התוצאה פחות המחבר השני, ותקבלו את המספר הראשון.',
      solution: [`[[${fixed(dec(c, 2), 2)} - ${fixed(dec(b, 2), 2)} = ${fixed(dec(a, 2), 2)}]]`, `הספרה החסרה: ${y}.`],
    };
  }
  const step = level === 1 ? pick([1, 2, 3, 5]) * 10 : level === 2 ? pick([5, 15, 25, 2]) : pick([25, 15, 3, 35]); // in hundredths
  const down = level === 3;
  const len = 4;
  const start = down ? randInt(step * len + 10, step * len + 300) : randInt(1, 30) * (level === 1 ? 10 : 1);
  const terms = Array.from({ length: len + 1 }, (_, i) => start + (down ? -1 : 1) * step * i);
  const P = terms.some((t) => t % 10 !== 0) ? 2 : 1;
  const show = (n: number) => fixed(dec(n, 2), P);
  return {
    prompt: 'מה המספר הבא בסדרה?',
    expression: `${terms.slice(0, len).map(show).join(' , ')} , ?`,
    answer: { kind: 'number', value: dec(terms[len], 2) },
    hint: 'בכמה גדל (או קטן) כל מספר לעומת הקודם?',
    solution: [`בכל צעד ${down ? 'מחסרים' : 'מוסיפים'} [[${fmt(dec(step, 2))}]].`, `[[${show(terms[len - 1])} ${down ? '-' : '+'} ${fmt(dec(step, 2))} = ${show(terms[len])}]]`],
  };
}

/* ---------------- א7. מעבר משבר פשוט לעשרוני ---------------- */

function decDenQ(): Question {
  const p = pick([1, 2, 3]);
  const den = 10 ** p;
  const n = randInt(1, den * 2 - 1);
  return {
    prompt: 'כתבו כמספר עשרוני:',
    expression: fr(n, den),
    answer: { kind: 'number', value: dec(n, p) },
    hint: `מכנה ${den} – ${p} ספרות אחרי הנקודה.`,
    solution: [`[[${fr(n, den)} = ${fixed(dec(n, p), p)}]]`],
  };
}

function expandDenQ(level: Level, whole: boolean): Question {
  const dens = level === 2 ? [2, 4, 5, 20, 25, 50] : [8, 40, 125, 250, 200, 4, 20];
  const d = pick(dens);
  const target = [10, 100, 1000].find((t) => t % d === 0)!;
  const k = target / d;
  const p = String(target).length - 1;
  const n = randInt(1, d - 1);
  const w = whole ? randInt(1, 5) : 0;
  const v = w + (n * k) / target;
  return {
    prompt: 'כתבו כמספר עשרוני:',
    expression: w ? `{${w} ${n}/${d}}` : fr(n, d),
    answer: { kind: 'number', value: v },
    hint: `הרחיבו את השבר כך שהמכנה יהיה ${target}: פי ${k}.`,
    solution: [`[[${fr(n, d)} = {${n} × ${k}/${d} × ${k}} = ${fr(n * k, target)} = ${fixed((n * k) / target, p)}]]`, ...(w ? [`ועם השלמים: [[${fixed(v, p)}]]`] : [])],
  };
}

/** A fraction against a decimal. */
function fracVsDecQ(): Question {
  const d = pick([2, 4, 5, 20, 25]);
  const n = randInt(1, d - 1);
  const target = d === 2 || d === 5 ? 10 : 100;
  const val = (n * (target / d)) / target;
  const off = pick([-0.1, -0.05, 0, 0.05, 0.1, -0.01, 0.01]);
  const other = Math.round((val + off) * 100) / 100;
  if (other <= 0 || other >= 1) return fracVsDecQ();
  const swap = chance(0.5);
  const r = swap ? cmp(other, val) : cmp(val, other);
  const [x, y] = swap ? [fmt(other), fr(n, d)] : [fr(n, d), fmt(other)];
  return {
    prompt: 'השלימו את הסימן: [[> , < , =]]',
    expression: `${x} ? ${y}`,
    answer: { kind: 'compare', correct: r },
    hint: 'כתבו את השבר כמספר עשרוני (הרחבה למכנה 10 או 100), ואז השוו.',
    solution: [`[[${fr(n, d)} = ${fr(n * (target / d), target)} = ${fmt(val)}]]`, `[[${x} ${r} ${y}]]`],
  };
}

const mq = (k: MeaningKind): Maker => () => meaningQ(k);

export const decimalTopics: Topic[] = [
  partsTopic({
    id: 'decimal-meaning',
    unit: UNIT,
    title: 'מהו מספר עשרוני? ואחוזים',
    emoji: '🔢',
    lesson: [
      { kind: 'text', text: 'המספר העשרוני ממשיך את שיטת הספירה שלנו. **הנקודה העשרונית** מפרידה בין השלמים (משמאל) לבין החלקים (מימין).' },
      { kind: 'example', text: 'במספר [[3.472]]:', expression: '3 שלמים  .  4 עשיריות  7 מאיות  2 אלפיות' },
      { kind: 'visual', visual: { type: 'decimalGrid', shaded: 73 }, caption: '[[0.73]] – 73 מאיות = 7 עשיריות ו-3 מאיות' },
      { kind: 'text', text: '[[0.1 = {1/10}]] , [[0.01 = {1/100}]] , [[0.001 = {1/1000}]]' },
      { kind: 'tip', text: 'אפס בסוף לא משנה: [[0.73 = 0.730]]. אבל [[0.703]] זה מספר אחר!' },
      { kind: 'text', text: '**אחוז** הוא שם אחר למאית: [[1% = {1/100}]]. [[50% = {1/2}]], [[25% = {1/4}]], [[10% = {1/10}]].' },
    ],
    parts: [
      {
        id: 'place-value',
        title: 'עשיריות, מאיות ואלפיות',
        levels: { 1: [mq('grid'), mq('words')], 2: [mq('placeValue'), mq('howManyHundredths')], 3: [mq('thousandths')] },
        lesson: [
          { kind: 'text', text: 'אחרי הנקודה: המקום הראשון – **עשיריות**, השני – **מאיות**, השלישי – **אלפיות**.' },
          { kind: 'example', text: 'במספר [[2.456]]: 2 שלמים, 4 עשיריות, 5 מאיות, 6 אלפיות.' },
          { kind: 'visual', visual: { type: 'decimalGrid', shaded: 38 }, caption: '[[0.38]] – 3 עמודות (עשיריות) ועוד 8 משבצות (מאיות)' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה מאיות יש ב-[[0.38]]? (התשובה: 38)' },
        ],
      },
      {
        id: 'decimal-fraction',
        title: 'עשרוני ושבר פשוט; אפסים בסוף',
        levels: { 1: [mq('fromFrac')], 2: [mq('equalZeros')], 3: [mq('toFraction')] },
        lesson: [
          { kind: 'text', text: 'מספר עשרוני הוא שבר עם מכנה 10, 100 או 1000: [[0.7 = {7/10}]], [[0.25 = {25/100}]].' },
          { kind: 'example', text: 'ובחזרה – כותבים כשבר ומצמצמים:', expression: '0.25 = {25/100} = {1/4}' },
          { kind: 'text', text: 'אפס **בסוף** החלק העשרוני לא משנה את הערך: [[0.4 = 0.40 = 0.400]]. אפס **באמצע** – כן: [[0.405]] שונה מ-[[0.45]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: כתבו את [[0.6]] כשבר מצומצם. (התשובה: [[{3/5}]])' },
        ],
      },
      {
        id: 'percent',
        title: 'אחוזים פשוטים',
        levels: { 2: [mq('percentFrac')], 3: [mq('percentOf'), mq('percentFrac')] },
        lesson: [
          { kind: 'text', text: '**אחוז** הוא מאית: [[1% = {1/100}]]. לכן [[50% = {1/2}]], [[25% = {1/4}]], [[10% = {1/10}]], [[75% = {3/4}]].' },
          { kind: 'example', text: '25% מ-80 הם רבע מ-80:', expression: '80 : 4 = 20' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה זה 10% מ-250? (התשובה: 25)' },
        ],
      },
      {
        id: 'point-place',
        title: 'מיקום הנקודה העשרונית',
        levels: { 1: [pointQ], 2: [pointQ], 3: [pointQ] },
        lesson: [
          { kind: 'text', text: 'הנקודה העשרונית קובעת את ערך כל ספרה. אותן ספרות במקומות אחרים הן מספר אחר: [[24.5]] , [[2.45]] , [[0.245]].' },
          { kind: 'example', text: 'שקל = 100 אגורות, ולכן אגורה היא מאית שקל: 375 אגורות = [[3.75]] ₪.' },
          { kind: 'text', text: 'כדי לבנות את המספר הגדול ביותר מספרות נתונות – שמים את הספרה הגדולה במקום השלמים, ואחריה את הגדולה הבאה.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מהספרות 3, 8, 1 – מהו המספר הגדול ביותר עם שתי ספרות אחרי הנקודה? (התשובה: [[8.31]])' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'decimal-compare',
    unit: UNIT,
    title: 'השוואה ועיגול עשרוניים',
    emoji: '📏',
    lesson: [
      { kind: 'text', text: 'משווים **מקום אחרי מקום**: קודם השלמים, אחר כך העשיריות, אחר כך המאיות.' },
      { kind: 'example', text: 'מה גדול יותר, [[0.9]] או [[0.12]]?', expression: '0.90 > 0.12' },
      { kind: 'tip', text: 'מלכודת! מספר עם יותר ספרות **לא** תמיד גדול יותר. הוסיפו אפסים כדי שיהיה אותו אורך.' },
      { kind: 'text', text: '**עיגול לעשיריות**: מסתכלים על ספרת המאיות. 5 ומעלה – מעלים, פחות מ-5 – משאירים.' },
      { kind: 'example', text: '', expression: '3.47 ≈ 3.5     ,     0.12 ≈ 0.1' },
    ],
    parts: [
      {
        id: 'compare',
        title: 'השוואה, סידור ומספר ביניהם',
        levels: { 1: [compareSignQ], 2: [compareTrapQ], 3: [orderDecQ, betweenDecQ] },
        lesson: [
          { kind: 'text', text: 'משווים **מקום אחרי מקום**: שלמים, עשיריות, מאיות.' },
          { kind: 'example', text: 'מלכודת: יותר ספרות לא אומר מספר גדול יותר. משלימים אפסים:', expression: '0.9 = 0.90 > 0.35' },
          { kind: 'text', text: 'כדי למצוא מספר **בין** [[0.4]] ל-[[0.5]]: כותבים [[0.40]] ו-[[0.50]], וביניהם [[0.41]], [[0.45]] ועוד.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה גדול יותר, [[0.7]] או [[0.68]]? (התשובה: [[0.7]], כי [[0.70 > 0.68]])' },
        ],
      },
      {
        id: 'round',
        title: 'עיגול עשרוניים',
        levels: { 1: [roundQ], 2: [roundQ], 3: [roundQ] },
        lesson: [
          { kind: 'text', text: '**לשלם**: מסתכלים על ספרת העשיריות. **לעשיריות**: מסתכלים על ספרת המאיות. 5 ומעלה – מעגלים למעלה; פחות מ-5 – למטה.' },
          { kind: 'example', text: '', expression: '6.7 ≈ 7    ,    3.47 ≈ 3.5    ,    12.31 ≈ 12' },
          { kind: 'tip', text: 'בדקו את עצמכם: עגלו את [[4.85]] לעשיריות. (התשובה: [[4.9]])' },
        ],
      },
      {
        id: 'closest',
        title: 'קרוב ל-0, לחצי או ל-1',
        levels: { 1: [closestQ], 2: [closestQ], 3: [closestQ] },
        lesson: [
          { kind: 'text', text: 'החצי ([[0.5]]) נמצא באמצע בין 0 ל-1. מספר גדול מ-[[0.5]] קרוב יותר ל-1, ומספר קטן ממנו קרוב יותר ל-0.' },
          { kind: 'visual', visual: { type: 'numberLine', min: 0, max: 1, ticksPerUnit: 10, markAt: 0.8, labels: true }, caption: '[[0.8]] – רחוק [[0.2]] מ-1 ו-[[0.8]] מ-0: קרוב יותר ל-1' },
          { kind: 'text', text: '**המרחק** בין מספר ליעד הוא כמה צריך להוסיף או להחסיר כדי להגיע אליו: מ-[[0.62]] עד [[0.5]] – [[0.12]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: מי קרוב יותר לחצי, [[0.45]] או [[0.58]]? (התשובה: [[0.45]] – מרחק [[0.05]], לעומת [[0.08]])' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'decimal-addsub',
    unit: UNIT,
    title: 'חיבור וחיסור עשרוניים',
    emoji: '🧮',
    lesson: [
      { kind: 'text', text: 'כותבים במאונך כך ש**הנקודה מתחת לנקודה** – ואז עשיריות מתחת לעשיריות, מאיות מתחת למאיות.' },
      { kind: 'example', text: 'חסר מקום? מוסיפים אפס:', expression: '3.08 - 1.2  →  3.08 - 1.20 = 1.88' },
      { kind: 'example', text: 'חיסור משלם:', expression: '8 - 0.05  →  8.00 - 0.05 = 7.95' },
      { kind: 'tip', text: 'בדיקה: אחרי חיסור – חברו את התוצאה עם המחסר. צריך לקבל את המספר הראשון.' },
      { kind: 'tip', text: 'אומדן: עגלו לשלמים ובדקו שהתשובה הגיונית.' },
    ],
    parts: [
      {
        id: 'vertical',
        title: 'חיבור וחיסור במאונך',
        levels: { 1: [addsubQ], 2: [addsubQ], 3: [addsubQ] },
        lesson: [
          { kind: 'text', text: 'כותבים **נקודה מתחת לנקודה**, וכך עשיריות מתחת לעשיריות ומאיות מתחת למאיות. מקום ריק – משלימים באפס.' },
          { kind: 'example', text: '', expression: '3.08 - 1.2  →  3.08 - 1.20 = 1.88' },
          { kind: 'example', text: 'חיסור משלם:', expression: '8 - 0.05  →  8.00 - 0.05 = 7.95' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[5.4 + 2.75]] (התשובה: [[8.15]])' },
        ],
      },
      {
        id: 'check-missing',
        title: 'בדיקה בחיבור ומספר חסר',
        levels: { 2: [missingQ], 3: [missingQ] },
        lesson: [
          { kind: 'text', text: 'חיבור וחיסור הם פעולות **הפוכות**. בודקים חיסור בחיבור: אם [[6.3 - 2.45 = 3.85]], אז [[3.85 + 2.45 = 6.3]].' },
          { kind: 'text', text: 'כך מוצאים גם מספר חסר:\n[[? - 1.5 = 2.7]] ← [[? = 2.7 + 1.5 = 4.2]]\n[[3.2 + ? = 5]] ← [[? = 5 - 3.2 = 1.8]]' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[? - 0.6 = 1.9]] (התשובה: [[2.5]])' },
        ],
      },
      {
        id: 'estimate',
        title: 'אומדן סכום והפרש',
        levels: { 2: [estimateQ], 3: [estimateQ] },
        lesson: [
          { kind: 'text', text: '**אומדן** – מעגלים כל מספר לשלם הקרוב, ומחשבים בראש. כך בודקים שהתשובה המדויקת הגיונית.' },
          { kind: 'example', text: '', expression: '4.8 + 3.1 ≈ 5 + 3 = 8' },
          { kind: 'tip', text: 'בדקו את עצמכם: אמדו את [[6.9 + 3.4]]. (התשובה: [[7 + 3 = 10]]; התוצאה המדויקת: [[10.3]])' },
        ],
      },
      {
        id: 'sequences',
        title: 'סדרות וספרות חסרות',
        levels: { 1: [sequenceQ], 2: [sequenceQ], 3: [sequenceQ] },
        lesson: [
          { kind: 'text', text: 'בסדרה מוסיפים (או מחסרים) כל פעם **אותו מספר**. מוצאים אותו מההפרש בין שני מספרים סמוכים.' },
          { kind: 'example', text: 'מוסיפים [[0.25]] בכל צעד:', expression: '0.5 , 0.75 , 1 , 1.25 , 1.5' },
          { kind: 'text', text: '**ספרה חסרה**: הופכים את התרגיל. ב-[[2.?4 + 1.3 = 3.94]] מחסרים: [[3.94 - 1.3 = 2.64]], והספרה החסרה היא 6.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה המספר הבא? [[0.2 , 0.4 , 0.6 , 0.8 , ?]] (התשובה: 1)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'fraction-to-decimal',
    unit: UNIT,
    title: 'משבר פשוט לעשרוני',
    emoji: '🔄',
    lesson: [
      { kind: 'text', text: 'שבר עם מכנה 10, 100 או 1000 קל לכתוב כעשרוני: [[{7/10} = 0.7]], [[{23/100} = 0.23]], [[{5/1000} = 0.005]].' },
      { kind: 'text', text: 'אם המכנה אחר – **מרחיבים** אותו ל-10, 100 או 1000.' },
      { kind: 'example', text: '', expression: '{3/4} = {75/100} = 0.75' },
      { kind: 'example', text: '', expression: '{1/5} = {2/10} = 0.2' },
      { kind: 'example', text: '', expression: '{3/8} = {375/1000} = 0.375' },
      { kind: 'tip', text: 'כדאי לזכור: [[{1/2} = 0.5]] , [[{1/4} = 0.25]] , [[{3/4} = 0.75]] , [[{1/5} = 0.2]].' },
    ],
    parts: [
      {
        id: 'dec-den',
        title: 'מכנה 10, 100 או 1000',
        levels: { 1: [decDenQ] },
        lesson: [
          { kind: 'text', text: 'מכנה 10 – ספרה אחת אחרי הנקודה. מכנה 100 – שתיים. מכנה 1000 – שלוש.' },
          { kind: 'example', text: '', expression: '{7/10} = 0.7    {23/100} = 0.23    {5/1000} = 0.005' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{9/100}]] (התשובה: [[0.09]])' },
        ],
      },
      {
        id: 'expand-den',
        title: 'הרחבה למכנה 10, 100 או 1000',
        levels: { 2: [(l) => expandDenQ(l, false)], 3: [(l) => expandDenQ(l, false)] },
        lesson: [
          { kind: 'text', text: 'כשהמכנה אינו 10, 100 או 1000 – מרחיבים אותו לאחד מהם.' },
          { kind: 'example', text: '', expression: '{3/4} = {75/100} = 0.75    {3/8} = {375/1000} = 0.375' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{3/5}]] (התשובה: [[{6/10} = 0.6]])' },
        ],
      },
      {
        id: 'compare-mixed',
        title: 'שבר מול עשרוני, ומספר מעורב',
        levels: { 2: [fracVsDecQ], 3: [(l) => expandDenQ(l, true), fracVsDecQ] },
        lesson: [
          { kind: 'text', text: 'כדי להשוות שבר למספר עשרוני – כותבים את השבר כעשרוני, ומשווים.' },
          { kind: 'example', text: '', expression: '{3/4} = 0.75 > 0.7' },
          { kind: 'text', text: 'במספר מעורב השלמים נשארים לפני הנקודה: [[{2 1/4} = 2.25]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[{1/5} ? 0.25]] (התשובה: [[0.2 < 0.25]], כלומר הסימן <)' },
        ],
      },
    ],
  }),
];
