import type { Level, Question, Topic } from '../../../engine/types';
import { cmp, fmt, fr, frBoth, markAll, ordered, pick, randInt, shuffle, chance, person } from '../../../engine/math';
import { partsTopic } from '../../../engine/parts';

const UNIT = 'naturals';

/* ---------------- ב1. סדר פעולות וסוגריים ---------------- */

type OrderKind = 'mulAdd' | 'divAdd' | 'paren' | 'twoProducts' | 'mix' | 'outer' | 'which';

function orderQ(level: Level, k: OrderKind): Question {
  if (k === 'mulAdd' || k === 'divAdd') {
    if (k === 'mulAdd') {
      const a = randInt(2, 30), b = randInt(2, 9), c = randInt(2, 9);
      const plus = chance(0.5);
      // subtraction variant is built so the result stays positive
      const expr = plus ? `${a} + ${b} × ${c}` : `${b * c + a} - ${b} × ${c}`;
      const val = plus ? a + b * c : a;
      return {
        prompt: 'פתרו לפי סדר הפעולות:',
        expression: `${expr} = ?`,
        answer: { kind: 'number', value: val },
        hint: 'כפל וחילוק קודמים לחיבור וחיסור.',
        solution: [`קודם הכפל: [[${b} × ${c} = ${b * c}]]`, plus ? `[[${a} + ${b * c} = ${val}]]` : `[[${b * c + a} - ${b * c} = ${val}]]`],
      };
    }
    const c = randInt(2, 9), q = randInt(2, 12), a = randInt(1, 40);
    return {
      prompt: 'פתרו לפי סדר הפעולות:',
      expression: `${a} + ${c * q} : ${c} = ?`,
      answer: { kind: 'number', value: a + q },
      hint: 'חילוק קודם לחיבור.',
      solution: [`קודם החילוק: [[${c * q} : ${c} = ${q}]]`, `[[${a} + ${q} = ${a + q}]]`],
    };
  }
  if (k === 'paren' || k === 'twoProducts') {
    if (k === 'paren') {
      const a = randInt(2, 20), b = randInt(2, 20), c = randInt(2, 9);
      const plus = chance(0.6);
      const [x, y] = plus ? [a, b] : [Math.max(a, b) + 1, Math.min(a, b)];
      const inner = plus ? x + y : x - y;
      const op = plus ? '+' : '-';
      return {
        prompt: 'פתרו:',
        expression: `(${x} ${op} ${y}) × ${c} = ?`,
        answer: { kind: 'number', value: inner * c },
        hint: 'מה שבסוגריים – מחשבים ראשון.',
        solution: [`סוגריים: [[${x} ${op} ${y} = ${inner}]]`, `[[${inner} × ${c} = ${inner * c}]]`],
      };
    }
    const a = randInt(2, 9), b = randInt(2, 12), c = randInt(2, 9), d = randInt(2, 9);
    const p1 = a * b, p2 = c * d;
    const plus = chance(0.5) || p1 < p2;
    return {
      prompt: 'פתרו לפי סדר הפעולות:',
      expression: `${a} × ${b} ${plus ? '+' : '-'} ${c} × ${d} = ?`,
      answer: { kind: 'number', value: plus ? p1 + p2 : p1 - p2 },
      hint: 'קודם שני תרגילי הכפל, ואחר כך החיבור או החיסור.',
      solution: [`[[${a} × ${b} = ${p1}]] , [[${c} × ${d} = ${p2}]]`, `[[${p1} ${plus ? '+' : '-'} ${p2} = ${plus ? p1 + p2 : p1 - p2}]]`],
    };
  }
  if (k === 'mix') {
    const b = randInt(2, 15), a = b + randInt(1, 15), c = randInt(2, 9), e = randInt(2, 9), q = randInt(2, 10);
    const r = (a - b) * c + (e * q) / e;
    return {
      prompt: 'פתרו:',
      expression: `(${a} - ${b}) × ${c} + ${e * q} : ${e} = ?`,
      answer: { kind: 'number', value: r },
      hint: 'סוגריים ← כפל וחילוק ← חיבור וחיסור.',
      solution: [`[[${a} - ${b} = ${a - b}]]`, `[[${a - b} × ${c} = ${(a - b) * c}]] , [[${e * q} : ${e} = ${q}]]`, `[[${(a - b) * c} + ${q} = ${r}]]`],
    };
  }
  if (k === 'outer') {
    const b = randInt(2, 9), c = randInt(2, 9), d = randInt(2, 6);
    const inner = (b + c) * d;
    const a = inner + randInt(5, 100);
    return {
      prompt: 'פתרו:',
      expression: `${a} - (${b} + ${c}) × ${d} = ?`,
      answer: { kind: 'number', value: a - inner },
      hint: 'קודם הסוגריים, אחר כך הכפל, ובסוף החיסור.',
      solution: [`[[${b} + ${c} = ${b + c}]]`, `[[${b + c} × ${d} = ${inner}]]`, `[[${a} - ${inner} = ${a - inner}]]`],
    };
  }
  const a = randInt(2, 9), b = randInt(2, 9), c = randInt(2, 9);
  const target = (a + b) * c;
  if (new Set([target, a + b * c, a * (b + c)]).size < 3 || a === b) return orderQ(level, k);
  return {
    prompt: `סמנו את **כל** התרגילים שהתוצאה שלהם היא ${target}:`,
    answer: markAll(
      [`[[(${a} + ${b}) × ${c}]]`, `[[${c} × (${b} + ${a})]]`],
      [`[[${a} + ${b} × ${c}]]`, `[[${a} × (${b} + ${c})]]`, `[[${b} × ${c} + ${a}]]`],
    ),
    hint: 'חשבו כל תרגיל לפי סדר הפעולות.',
    solution: [`[[(${a} + ${b}) × ${c} = ${a + b} × ${c} = ${target}]]`, `[[${a} + ${b} × ${c} = ${a + b * c}]]`, `[[${a} × (${b} + ${c}) = ${a * (b + c)}]]`],
  };
}

/* ---------------- ב1. כפל ---------------- */

function multQ(level: Level, kind: 'round' | 'split' | 'long' | 'insight'): Question {
  if (kind === 'round' || kind === 'split') {
    if (kind === 'round') {
      const a = randInt(2, 9) * pick([10, 100]), b = randInt(2, 9) * pick([1, 10, 100]);
      return {
        prompt: 'פתרו בעל פה:',
        expression: `${fmt(a)} × ${fmt(b)} = ?`,
        answer: { kind: 'number', value: a * b },
        hint: 'כפלו את הספרות שאינן אפס, ואז הוסיפו את כל האפסים.',
        solution: [`[[${String(a).replace(/0+$/, '')} × ${String(b).replace(/0+$/, '')} = ${Number(String(a).replace(/0+$/, '')) * Number(String(b).replace(/0+$/, ''))}]]`, `מוסיפים את האפסים: [[${fmt(a * b)}]]`],
      };
    }
    const a = randInt(12, 99), b = randInt(3, 9);
    const t = Math.floor(a / 10) * 10, o = a % 10;
    return {
      prompt: 'פתרו:',
      expression: `${a} × ${b} = ?`,
      answer: { kind: 'number', value: a * b },
      hint: `פרקו: [[${a} = ${t} + ${o}]].`,
      solution: [`[[${t} × ${b} = ${t * b}]] , [[${o} × ${b} = ${o * b}]]`, `[[${t * b} + ${o * b} = ${a * b}]]`],
    };
  }
  if (kind === 'insight') {
    const a = randInt(12, 49), b = randInt(12, 49);
    const p = a * b;
    const k = pick(['plus1', 'double', 'times10'] as const);
    if (k === 'plus1')
      return {
        prompt: `ידוע ש-[[${a} × ${b} = ${fmt(p)}]]. בלי לחשב בכתב – כמה זה:`,
        expression: `${a} × ${b + 1} = ?`,
        answer: { kind: 'number', value: p + a },
        hint: `[[${a} × ${b + 1}]] זה עוד ${a} אחד יותר מ-[[${a} × ${b}]].`,
        solution: [`[[${a} × ${b + 1} = ${a} × ${b} + ${a} = ${fmt(p)} + ${a} = ${fmt(p + a)}]]`],
      };
    if (k === 'double')
      return {
        prompt: `ידוע ש-[[${a} × ${b} = ${fmt(p)}]]. בלי לחשב בכתב – כמה זה:`,
        expression: `${a * 2} × ${b} = ?`,
        answer: { kind: 'number', value: p * 2 },
        hint: `${a * 2} הוא פי 2 מ-${a}.`,
        solution: [`הכפלנו גורם אחד פי 2, לכן גם המכפלה גדלה פי 2: [[${fmt(p)} × 2 = ${fmt(p * 2)}]]`],
      };
    return {
      prompt: `ידוע ש-[[${a} × ${b} = ${fmt(p)}]]. בלי לחשב בכתב – כמה זה:`,
      expression: `${a} × ${b} × 10 = ?`,
      answer: { kind: 'number', value: p * 10 },
      hint: 'כפל ב-10 מוסיף אפס.',
      solution: [`[[${fmt(p)} × 10 = ${fmt(p * 10)}]]`],
    };
  }
  const a = level === 2 ? randInt(12, 99) : randInt(102, 999);
  const b = level === 2 ? randInt(12, 99) : randInt(12, 99);
  const bt = Math.floor(b / 10) * 10, bo = b % 10;
  return {
    prompt: 'פתרו (אפשר בכפל ארוך על דף):',
    expression: `${a} × ${b} = ?`,
    answer: { kind: 'number', value: a * b },
    hint: `פרקו את ${b} לעשרות ויחידות: [[${b} = ${bt} + ${bo}]].`,
    solution: [`[[${a} × ${bo} = ${fmt(a * bo)}]]`, `[[${a} × ${bt} = ${fmt(a * bt)}]]`, `[[${fmt(a * bo)} + ${fmt(a * bt)} = ${fmt(a * b)}]]`],
  };
}

/* ---------------- ב2. חילוק במספר דו-ספרתי ---------------- */

function divisionQ(level: Level, withRem: boolean): Question {
  const d = randInt(11, level === 1 ? 25 : 60);
  const q = level === 1 ? randInt(5, 40) : randInt(21, 180);
  const r = withRem ? randInt(1, d - 1) : 0;
  const n = d * q + r;
  if (r) {
    return {
      prompt: 'חלקו: מה המנה ומה השארית?',
      expression: `${fmt(n)} : ${d} = ?`,
      answer: { kind: 'divRem', q, r },
      hint: `הכינו "לוח עזר" של כפולות של ${d}: ${d}, ${d * 2}, ${d * 3}...`,
      solution: [`[[${d} × ${q} = ${fmt(d * q)}]]`, `[[${fmt(n)} - ${fmt(d * q)} = ${r}]] – זו השארית (קטנה מ-${d} ✓).`, `התשובה: ${q} ושארית ${r}.`],
    };
  }
  return {
    prompt: 'פתרו (אפשר בחילוק ארוך על דף):',
    expression: `${fmt(n)} : ${d} = ?`,
    answer: { kind: 'number', value: q },
    hint: `נסו לאמוד: ${d} קרוב ל-${Math.round(d / 10) * 10}. כמה פעמים ${Math.round(d / 10) * 10} נכנס ב-${fmt(n)}?`,
    solution: [`[[${fmt(n)} : ${d} = ${q}]]`, `בדיקה: [[${q} × ${d} = ${fmt(n)}]] ✓`],
  };
}

/* ---------------- ב3. אומדן ---------------- */

const roundTo = (n: number, p: number) => Math.round(n / p) * p;

function estimationQ(kind: 'round' | 'product' | 'compare'): Question {
  if (kind === 'round') {
    const p = pick([10, 100, 1000]);
    const n = randInt(p === 1000 ? 10000 : 1000, p === 1000 ? 99999 : 9999);
    const name = p === 10 ? 'לעשרות' : p === 100 ? 'למאות' : 'לאלפים';
    return {
      prompt: `עגלו ${name}:`,
      expression: fmt(n),
      answer: { kind: 'number', value: roundTo(n, p) },
      hint: `מסתכלים על הספרה שמימין למקום ה${name.slice(1)}: 5 ומעלה – מעגלים למעלה.`,
      solution: [`[[${fmt(n)} ≈ ${fmt(roundTo(n, p))}]]`],
    };
  }
  if (kind === 'product') {
    const a = randInt(1, 9) * pick([10, 100]) + pick([-2, -1, 1, 2]);
    const b = randInt(2, 9) * pick([10, 100]) + pick([-1, 1, 2]);
    const est = roundTo(a, a > 100 ? 100 : 10) * roundTo(b, b > 100 ? 100 : 10);
    const unit = (x: number) => (x > 100 ? 'למאה הקרובה' : 'לעשרת הקרובה');
    return {
      prompt: `אמדו את התוצאה של [[${a} × ${b}]]: עגלו את [[${a}]] ${unit(a)} ואת [[${b}]] ${unit(b)}, ואז כפלו.`,
      answer: { kind: 'number', value: est },
      hint: 'עגלו כל מספר למספר "עגול" קרוב וכפלו.',
      solution: [`[[${a} ≈ ${roundTo(a, a > 100 ? 100 : 10)}]] , [[${b} ≈ ${roundTo(b, b > 100 ? 100 : 10)}]]`, `אומדן: [[${fmt(est)}]] (התוצאה המדויקת: ${fmt(a * b)}).`],
    };
  }
  if (chance(0.5)) {
    const a = randInt(12, 90), b = randInt(12, 90);
    const p = a * b, s = a * 10 + b;
    return {
      prompt: 'בלי לחשב בדיוק – השלימו את הסימן: [[> , < , =]]',
      expression: `${a} × ${b} ? ${a * 10} + ${b}`,
      answer: { kind: 'compare', correct: cmp(p, s) },
      hint: `[[${a} × ${b}]] זה כמו ${b} פעמים ${a}. ו-[[${a * 10}]] זה רק 10 פעמים ${a}.`,
      solution: [`[[${a} × ${b} = ${fmt(p)}]] , [[${a * 10} + ${b} = ${fmt(s)}]]`, `[[${a} × ${b} ${cmp(p, s)} ${a * 10} + ${b}]]`],
    };
  }
  const n = randInt(2000, 9000), x = randInt(100, 900);
  let y = randInt(100, 900);
  if (y === x) y += 7;
  const plus = chance(0.5);
  const A = plus ? n + x : n - x, B = plus ? n + y : n - y;
  const op = plus ? '+' : '-';
  return {
    prompt: 'בלי לחשב – השלימו את הסימן: [[> , < , =]]',
    expression: `${fmt(n)} ${op} ${x} ? ${fmt(n)} ${op} ${y}`,
    answer: { kind: 'compare', correct: cmp(A, B) },
    hint: plus ? 'המספר הראשון זהה. מוסיפים יותר ← מקבלים יותר.' : 'המספר הראשון זהה. מחסרים יותר ← נשאר פחות!',
    solution: [plus ? `${x} ${x > y ? '>' : '<'} ${y}, לכן התוצאה הראשונה ${x > y ? 'גדולה' : 'קטנה'} יותר.` : `מחסרים ${x} לעומת ${y}. מי שמחסר יותר – נשאר עם פחות.`, `[[${fmt(n)} ${op} ${x} ${cmp(A, B)} ${fmt(n)} ${op} ${y}]]`],
  };
}

/* ---------------- ב4. שאלות רב-שלביות ---------------- */

function wordQ(level: Level): Question {
  const big = level >= 2;
  const t = pick(level === 3 ? ['shelves', 'tables', 'shop', 'trucks'] : ['crates', 'shop', 'tables', 'trucks']);
  if (t === 'crates') {
    const a = randInt(2, big ? 15 : 6), b = randInt(4, big ? 24 : 10), c = randInt(2, big ? 12 : 5), d = randInt(4, big ? 24 : 8);
    return {
      wordProblem: true,
      prompt: `למסיבה הביאו ${a} ארגזים של מים, ${b} בקבוקים בכל ארגז, וגם ${c} ארגזים של מיץ, ${d} בקבוקים בכל ארגז. כמה בקבוקים הביאו בסך הכול?`,
      answer: { kind: 'number', value: a * b + c * d },
      hint: 'חשבו כמה בקבוקי מים, כמה בקבוקי מיץ, וחברו.',
      solution: [`מים: [[${a} × ${b} = ${a * b}]]`, `מיץ: [[${c} × ${d} = ${c * d}]]`, `סך הכול: [[${a * b} + ${c * d} = ${a * b + c * d}]]`],
    };
  }
  if (t === 'shop') {
    const { name, v } = person();
    const n = randInt(2, big ? 9 : 5), p = randInt(3, big ? 15 : 9), m = randInt(1, 3), q = randInt(5, 20);
    const total = n * p + m * q;
    const bill = total <= 50 ? 50 : total <= 100 ? 100 : 200;
    return {
      wordProblem: true,
      prompt: `${name} ${v('קנה', 'קנתה')} ${n} מחברות ב-${p} ₪ כל אחת ו-${m} ${m === 1 ? 'ספר' : 'ספרים'} ב-${q} ₪ ${m === 1 ? '' : 'כל אחד'}. ${v('הוא שילם', 'היא שילמה')} בשטר של ${bill} ₪. כמה עודף ${v('קיבל', 'קיבלה')}?`,
      answer: { kind: 'number', value: bill - total },
      hint: 'קודם חשבו כמה עלו כל הקניות, ואז החסירו מהשטר.',
      solution: [`מחברות: [[${n} × ${p} = ${n * p}]]`, `ספרים: [[${m} × ${q} = ${m * q}]]`, `סך הכול: [[${n * p} + ${m * q} = ${total}]] ₪`, `עודף: [[${bill} - ${total} = ${bill - total}]] ₪`],
    };
  }
  if (t === 'tables') {
    const tables = randInt(3, big ? 15 : 8), per = randInt(4, 12), kids = randInt(20, 60);
    const total = kids + tables * per;
    return {
      wordProblem: true,
      prompt: `במסיבת סיום השתתפו ${total} הורים וילדים, מהם ${kids} תלמידים. התלמידים ישבו בנפרד, ושאר המשתתפים ישבו סביב ${tables} שולחנות, אותו מספר אנשים סביב כל שולחן. כמה אנשים ישבו סביב כל שולחן?`,
      answer: { kind: 'number', value: per },
      hint: 'כמה משתתפים אינם תלמידים? ואז – חלקו בין השולחנות.',
      solution: [`[[${total} - ${kids} = ${total - kids}]] הורים.`, `[[${total - kids} : ${tables} = ${per}]] אנשים סביב כל שולחן.`],
    };
  }
  if (t === 'trucks') {
    const per = randInt(3, big ? 25 : 9), trucks = randInt(2, big ? 12 : 6);
    const left = randInt(5, 200);
    const total = per * trucks + left;
    return {
      wordProblem: true,
      prompt: `במחסן היו ${fmt(total)} טונות חיטה. העמיסו ${trucks} משאיות, ${per} טונות על כל משאית. כמה טונות נשארו במחסן?`,
      answer: { kind: 'number', value: left },
      hint: 'כמה טונות הועמסו בסך הכול?',
      solution: [`הועמסו: [[${trucks} × ${per} = ${per * trucks}]]`, `נשארו: [[${fmt(total)} - ${per * trucks} = ${left}]]`],
    };
  }
  // shelves chain (level 3)
  const s4 = randInt(3, 9), m3 = randInt(2, 6), m2 = randInt(2, 6), l1 = randInt(1, 4);
  const s3 = s4 + m3, s2 = s3 + m2, s1 = s2 - l1;
  return {
    wordProblem: true,
    prompt: `על המדף הראשון יש ${l1} ספרים **פחות** מאשר על המדף השני. על המדף השני יש ${m2} ספרים **יותר** מאשר על השלישי. על השלישי יש ${m3} ספרים **יותר** מאשר על הרביעי. על המדף הרביעי יש ${s4} ספרים. כמה ספרים על המדף הראשון?`,
    answer: { kind: 'number', value: s1 },
    hint: 'התחילו מהסוף – מהמדף הרביעי – ועלו למעלה.',
    solution: [`רביעי: ${s4}`, `שלישי: [[${s4} + ${m3} = ${s3}]]`, `שני: [[${s3} + ${m2} = ${s2}]]`, `ראשון: [[${s2} - ${l1} = ${s1}]]`],
  };
}

/* ---------------- ב1. חיבור וחיסור במאונך במספרים גדולים ---------------- */

function columnQ(level: Level): Question {
  if (level === 1) {
    const a = randInt(1000, 9999), b = randInt(1000, 9999);
    const plus = chance(0.5);
    const [x, y] = plus || a >= b ? [a, b] : [b, a];
    const r = plus ? x + y : x - y;
    const op = plus ? '+' : '-';
    return {
      prompt: 'פתרו במאונך:',
      expression: `${fmt(x)} ${op} ${fmt(y)} = ?`,
      answer: { kind: 'number', value: r },
      hint: 'יחידות מתחת ליחידות, עשרות מתחת לעשרות. מתחילים מהיחידות (מימין).',
      solution: [`[[${fmt(x)} ${op} ${fmt(y)} = ${fmt(r)}]]`, plus ? `בדיקה: [[${fmt(r)} - ${fmt(y)} = ${fmt(x)}]] ✓` : `בדיקה: [[${fmt(r)} + ${fmt(y)} = ${fmt(x)}]] ✓`],
    };
  }
  if (level === 2) {
    // subtraction across zeros: 50,003 - 2,768
    const x = randInt(2, 9) * 10 ** pick([4, 5]) + randInt(0, 9) * pick([1, 10]);
    const y = randInt(1001, Math.min(x - 1, 99999));
    return {
      prompt: 'פתרו במאונך:',
      expression: `${fmt(x)} - ${fmt(y)} = ?`,
      answer: { kind: 'number', value: x - y },
      hint: 'כשאין ממה לחסר (אפס) – פורטים מהמקום הבא שיש בו ספרה, ומעבירים עשרה הלאה.',
      solution: [`[[${fmt(x)} - ${fmt(y)} = ${fmt(x - y)}]]`, `בדיקה: [[${fmt(x - y)} + ${fmt(y)} = ${fmt(x)}]] ✓`],
    };
  }
  const n = pick([3, 3, 4]);
  const xs = Array.from({ length: n }, () => randInt(100, 99999));
  const total = xs.reduce((s, x) => s + x, 0);
  return {
    prompt: 'פתרו במאונך (כל המחוברים זה מתחת לזה):',
    expression: `${xs.map((x) => fmt(x)).join(' + ')} = ?`,
    answer: { kind: 'number', value: total },
    hint: 'כתבו את כל המספרים יישור לימין: יחידות מתחת ליחידות. חברו כל עמודה והעבירו את העשרות לעמודה הבאה.',
    solution: [`[[${xs.map((x) => fmt(x)).join(' + ')} = ${fmt(total)}]]`, `אומדן לבדיקה: בערך [[${fmt(xs.reduce((s, x) => s + Math.round(x / 1000) * 1000, 0))}]].`],
  };
}

/* ---------------- ב2. שינוי במחלק או במחולק ---------------- */

function changeQ(level: Level): Question {
  if (level <= 2) {
    const d = randInt(6, 30) * 2;
    const q = randInt(6, 40) * 2;
    const n = d * q;
    const kind = pick(['halfDivisor', 'doubleDividend', 'doubleDivisor'] as const);
    const ask = kind === 'halfDivisor' ? `${fmt(n)} : ${d / 2}` : kind === 'doubleDividend' ? `${fmt(2 * n)} : ${d}` : `${fmt(n)} : ${2 * d}`;
    const val = kind === 'doubleDivisor' ? q / 2 : q * 2;
    return {
      prompt: `ידוע ש-[[${fmt(n)} : ${d} = ${q}]]. בלי לחלק מחדש – כמה זה:`,
      expression: `${ask} = ?`,
      answer: { kind: 'number', value: val },
      hint: kind === 'doubleDividend' ? 'המחולק גדל פי 2, והמחלק לא השתנה. מה קורה למנה?' : 'אותו מחולק. מחלק קטן יותר ← מנה גדולה יותר; מחלק גדול יותר ← מנה קטנה יותר.',
      solution: [
        kind === 'halfDivisor' ? `המחלק קטן פי 2 (מ-${d} ל-${d / 2}), לכן המנה גדלה פי 2.` : kind === 'doubleDividend' ? `המחולק גדל פי 2, לכן גם המנה גדלה פי 2.` : `המחלק גדל פי 2 (מ-${d} ל-${2 * d}), לכן המנה קטנה פי 2.`,
        `[[${ask} = ${val}]]`,
      ],
    };
  }
  if (chance(0.5)) {
    const d1 = randInt(3, 15);
    const k = pick([2, 3, 4, 5]);
    const d2 = d1 * k;
    const n = d2 * randInt(4, 30);
    const small = d1, big = d2;
    return {
      prompt: `המנה של [[${fmt(n)} : ${small}]] גדולה **פי כמה** מהמנה של [[${fmt(n)} : ${big}]]?`,
      answer: { kind: 'number', value: k },
      hint: `המחולק זהה. פי כמה ${big} גדול מ-${small}?`,
      solution: [`המחולק זהה, והמחלק ${big} גדול פי ${k} מ-${small} ([[${small} × ${k} = ${big}]]).`, `לכן המנה של [[${fmt(n)} : ${small}]] גדולה פי ${k}.`, `בדיקה: [[${fmt(n)} : ${small} = ${n / small}]] , [[${fmt(n)} : ${big} = ${n / big}]] , [[${n / big} × ${k} = ${n / small}]] ✓`],
    };
  }
  const n = pick([3600, 7200, 2400, 4800]);
  const ds = shuffle([12, 15, 16, 20, 24, 25, 30, 40, 48, 60].filter((d) => n % d === 0)).slice(0, 3);
  const sorted = [...ds].sort((a, b) => b - a); // biggest divisor = smallest quotient
  return {
    prompt: 'בלי לחשב: סדרו את התרגילים מהתוצאה הקטנה לגדולה:',
    answer: ordered(sorted.map((d) => `[[${fmt(n)} : ${d}]]`)),
    hint: 'אותו מחולק בכל התרגילים. ככל שהמחלק גדול יותר – המנה קטנה יותר.',
    solution: [`המחולק זהה (${fmt(n)}), לכן המחלק הגדול ביותר נותן את המנה הקטנה ביותר.`, sorted.map((d) => `[[${fmt(n)} : ${d} = ${n / d}]]`).join(' , ')],
  };
}

/* ---------------- ב3. אומדן כמויות ותחושת מספר ---------------- */

function quantityQ(level: Level): Question {
  if (level === 1) {
    const xs = [randInt(10000, 99999), randInt(100000, 999999), randInt(100000, 999999), randInt(1000000, 1099999)];
    if (new Set(xs).size < 4) return quantityQ(level);
    const sorted = [...xs].sort((a, b) => a - b);
    return {
      prompt: 'סדרו את המספרים מהקטן לגדול:',
      answer: ordered(sorted.map((x) => `[[${fmt(x)}]]`)),
      hint: 'קודם ספרו כמה ספרות יש בכל מספר. כשמספר הספרות שווה – משווים משמאל לימין.',
      solution: [`[[${sorted.map((x) => fmt(x)).join(' < ')}]]`],
    };
  }
  if (level === 2) {
    const not5 = (lo: number, hi: number) => {
      let x = randInt(lo, hi);
      while (x % 10 === 5) x = randInt(lo, hi);
      return x;
    };
    const rows = not5(12, 49), per = not5(12, 49);
    const r10 = (x: number) => Math.round(x / 10) * 10;
    const [what, row] = pick([['כיסאות', 'שורות'], ['עציצים', 'ערוגות'], ['מושבים', 'טורים']] as const);
    return {
      wordProblem: true,
      prompt: `באולם יש ${rows} ${row}, ובכל אחת מהן ${per} ${what}. עגלו כל מספר לעשרות הקרובות ואמדו: בערך כמה ${what} יש?`,
      answer: { kind: 'number', value: r10(rows) * r10(per) },
      hint: 'עגלו כל מספר לעשרת הקרובה, ואז כפלו.',
      solution: [`[[${rows} ≈ ${r10(rows)}]] , [[${per} ≈ ${r10(per)}]]`, `[[${r10(rows)} × ${r10(per)} = ${fmt(r10(rows) * r10(per))}]] (בדיוק: [[${fmt(rows * per)}]])`],
    };
  }
  const unit = pick([100, 1000, 1000, 10000]);
  const k = randInt(12, unit === 10000 ? 99 : 999);
  if (k % 10 === 0) return quantityQ(level);
  const n = k * unit;
  const name = unit === 100 ? 'מאות' : unit === 1000 ? 'אלפים' : 'רבבות (עשרות אלפים)';
  return {
    prompt: `כמה ${name} יש ב-[[${fmt(n)}]]? (כמה פעמים [[${fmt(unit)}]] נכנס ב-[[${fmt(n)}]]?)`,
    answer: { kind: 'number', value: k },
    hint: `מחלקים ב-${fmt(unit)}: מורידים ${String(unit).length - 1} אפסים מהסוף.`,
    solution: [`[[${fmt(n)} : ${fmt(unit)} = ${k}]]`, `בדיקה: [[${k} × ${fmt(unit)} = ${fmt(n)}]] ✓`],
  };
}

/* ---------------- ב4. תכנית פתרון ---------------- */

const PLANS: { story: string; steps: string[]; level: 2 | 3 }[] = [
  {
    level: 2,
    story: 'בחנות קנו כמה מחברות, כולן באותו מחיר, ועוד ספר אחד, ושילמו בשטר. רוצים לדעת כמה עודף קיבלו.',
    steps: ['כופלים את מחיר מחברת אחת במספר המחברות', 'מוסיפים את מחיר הספר', 'מחסרים את הסכום מהשטר'],
  },
  {
    level: 2,
    story: 'במסיבה השתתפו הורים ותלמידים. התלמידים ישבו בנפרד, וההורים ישבו סביב כמה שולחנות, אותו מספר אנשים סביב כל שולחן. רוצים לדעת כמה הורים ישבו סביב כל שולחן.',
    steps: ['מחסרים את מספר התלמידים ממספר כל המשתתפים', 'מחלקים את מספר ההורים במספר השולחנות', 'בודקים: כופלים את התשובה במספר השולחנות'],
  },
  {
    level: 2,
    story: 'בארגז היו תפוחים. מכרו חלק מהם, ואת השאר חילקו שווה בשווה לכמה שקיות. רוצים לדעת כמה תפוחים יש בכל שקית.',
    steps: ['מחסרים את מספר התפוחים שנמכרו ממספר כל התפוחים', 'מחלקים את מה שנשאר במספר השקיות', 'בודקים: כופלים את התשובה במספר השקיות ומוסיפים את מה שנמכר'],
  },
  {
    level: 2,
    story: 'על המדף הרביעי יש מספר ידוע של ספרים. על השלישי יש כמה ספרים יותר מאשר על הרביעי, ועל השני – כמה ספרים יותר מאשר על השלישי. רוצים לדעת כמה ספרים יש על המדף השני.',
    steps: ['מתחילים מהמדף הרביעי – שם המספר ידוע', 'מוסיפים ומוצאים כמה ספרים יש על המדף השלישי', 'מוסיפים ומוצאים כמה ספרים יש על המדף השני'],
  },
  {
    level: 3,
    story: 'מכונית נסעה כמה שעות באותה מהירות, ואחר כך עוד קטע קצר. ידוע המרחק כולו עד היעד. רוצים לדעת כמה קילומטרים נשאר לנסוע.',
    steps: ['כופלים את המהירות במספר השעות', 'מוסיפים את אורך הקטע הקצר', 'מחסרים את כל מה שנסעו מהמרחק כולו'],
  },
  {
    level: 3,
    story: 'ידוע הממוצע של כמה ציונים, וידועים כל הציונים חוץ מאחד. רוצים למצוא את הציון החסר.',
    steps: ['כופלים את הממוצע במספר הציונים – זה הסכום של כולם', 'מחברים את הציונים הידועים', 'מחסרים את סכום הידועים מהסכום של כולם'],
  },
  {
    level: 3,
    story: 'חוסכים אותו סכום בכל שבוע כדי לקנות אופניים, וחלק מהכסף כבר נחסך. רוצים לדעת כמה שבועות עוד צריך לחסוך.',
    steps: ['מחסרים את מה שכבר נחסך ממחיר האופניים', 'מחלקים את מה שחסר בסכום שחוסכים בכל שבוע', 'אם יש שארית – מוסיפים עוד שבוע אחד'],
  },
  {
    level: 3,
    story: 'לטיול יצאו כמה כיתות, בכל כיתה אותו מספר תלמידים, ועוד כמה מורים. בכל אוטובוס יש מספר ידוע של מקומות. רוצים לדעת כמה אוטובוסים צריך להזמין.',
    steps: ['כופלים את מספר הכיתות במספר התלמידים בכל כיתה', 'מוסיפים את מספר המורים', 'מחלקים במספר המקומות באוטובוס', 'אם יש שארית – מזמינים עוד אוטובוס אחד'],
  },
];

function planQ(level: Level): Question {
  const plan = pick(PLANS.filter((p) => p.level === (level === 3 ? 3 : 2)));
  return {
    prompt: `${plan.story}\nבלי מספרים – סדרו את שלבי הפתרון לפי הסדר:`,
    answer: ordered(plan.steps),
    hint: 'מה צריך לדעת קודם כדי שאפשר יהיה לעשות את השלב הבא?',
    solution: plan.steps.map((s, i) => `${i + 1}. ${s}`),
  };
}

/* ---------------- ב4. שאלות עם שברים ובכסף ---------------- */

function mixedWordQ(level: Level): Question {
  const { name, v } = person();
  if (level === 1) {
    const sh = randInt(2, 9), ag = pick([10, 20, 25, 50, 75, 90]), n = randInt(2, 6);
    const total = n * (sh * 100 + ag);
    return {
      wordProblem: true,
      prompt: `מחברת עולה ${sh} ₪ ו-${ag} אגורות. כמה שקלים עולות ${n} מחברות? (אפשר לענות במספר עשרוני: שקלים, נקודה, אגורות)`,
      answer: { kind: 'number', value: total / 100, unit: '₪' },
      hint: `חשבו באגורות: מחברת אחת = ${sh * 100 + ag} אגורות.`,
      solution: [`מחברת אחת: [[${sh * 100 + ag}]] אגורות.`, `[[${n} × ${sh * 100 + ag} = ${total}]] אגורות.`, `[[${total}]] אגורות = [[${fmt(total / 100)}]] ₪.`],
    };
  }
  if (level === 2) {
    const d = pick([2, 3, 4, 5]);
    const total = d * randInt(10, 40);
    const part = total / d;
    const x = randInt(5, Math.max(6, total - part - 5));
    if (total - part - x < 1) return mixedWordQ(level);
    return {
      wordProblem: true,
      prompt: `${name} ${v('קיבל', 'קיבלה')} ${total} ₪ ליום ההולדת. ${v('הוא הוציא', 'היא הוציאה')} ${frBoth(1, d)} מהכסף על ספרים, ועוד ${x} ₪ על משחק. כמה כסף נשאר ${v('לו', 'לה')}?`,
      answer: { kind: 'number', value: total - part - x, unit: '₪' },
      hint: `חשבו קודם כמה זה [[${fr(1, d)}]] מ-${total}.`,
      solution: [`ספרים: [[${total} : ${d} = ${part}]] ₪.`, `הוצאות: [[${part} + ${x} = ${part + x}]] ₪.`, `נשאר: [[${total} - ${part + x} = ${total - part - x}]] ₪.`],
    };
  }
  const d1 = pick([3, 4, 5]), d2 = pick([2, 3, 4]);
  const total = d1 * d2 * randInt(2, 8);
  const spent1 = total / d1;
  const rest = total - spent1;
  const spent2 = rest / d2;
  return {
    wordProblem: true,
    prompt: `${name} ${v('חסך', 'חסכה')} ${total} ₪. ${v('הוא הוציא', 'היא הוציאה')} ${frBoth(1, d1)} מהכסף על ספרים, ואחר כך ${frBoth(1, d2)} **מהכסף שנשאר** על משחק. כמה כסף נשאר ${v('לו', 'לה')} בסוף?`,
    answer: { kind: 'number', value: rest - spent2, unit: '₪' },
    hint: 'שימו לב: החלק השני הוא מהכסף שנשאר, לא מכל הכסף.',
    solution: [`ספרים: [[${total} : ${d1} = ${spent1}]] ₪, נשאר [[${total} - ${spent1} = ${rest}]] ₪.`, `משחק: [[${rest} : ${d2} = ${spent2}]] ₪.`, `נשאר בסוף: [[${rest} - ${spent2} = ${rest - spent2}]] ₪.`],
  };
}

const oq = (k: OrderKind) => (l: Level) => orderQ(l, k);
const mq = (k: 'round' | 'split' | 'long' | 'insight') => (l: Level) => multQ(l, k);
const eq = (k: 'round' | 'product' | 'compare') => () => estimationQ(k);

export const naturalTopics: Topic[] = [
  partsTopic({
    id: 'order-of-operations',
    unit: UNIT,
    title: 'סדר פעולות וסוגריים',
    emoji: '🧩',
    lesson: [
      { kind: 'text', text: 'כשיש כמה פעולות בתרגיל, יש **סדר קבוע**:' },
      { kind: 'text', text: '1️⃣ **סוגריים** ← 2️⃣ **כפל וחילוק** (משמאל לימין) ← 3️⃣ **חיבור וחיסור** (משמאל לימין).' },
      { kind: 'example', text: 'בלי סוגריים – הכפל קודם:', expression: '5 + 3 × 4 = 5 + 12 = 17' },
      { kind: 'example', text: 'עם סוגריים – הסוגריים קודם:', expression: '(5 + 3) × 4 = 8 × 4 = 32' },
      { kind: 'tip', text: 'סמנו בעיפרון את הפעולה הראשונה לפני שמתחילים.' },
    ],
    parts: [
      {
        id: 'mult-first',
        title: 'כפל וחילוק לפני חיבור וחיסור',
        levels: { 1: [oq('mulAdd'), oq('divAdd')], 2: [oq('twoProducts')] },
        lesson: [
          { kind: 'text', text: 'בתרגיל בלי סוגריים – **כפל וחילוק קודמים** לחיבור ולחיסור, גם אם הם כתובים אחריהם.' },
          { kind: 'example', text: '', expression: '20 - 3 × 4 = 20 - 12 = 8' },
          { kind: 'example', text: 'שני תרגילי כפל – מחשבים את שניהם, ואז מחברים:', expression: '6 × 5 + 4 × 3 = 30 + 12 = 42' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[10 + 12 : 4]] (התשובה: 13)' },
        ],
      },
      {
        id: 'parens',
        title: 'סוגריים',
        levels: { 2: [oq('paren')], 3: [oq('mix'), oq('outer')] },
        lesson: [
          { kind: 'text', text: 'מה שבתוך **סוגריים** מחשבים ראשון. אחר כך כפל וחילוק, ובסוף חיבור וחיסור.' },
          { kind: 'example', text: '', expression: '50 - (4 + 6) × 3 = 50 - 10 × 3 = 50 - 30 = 20' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[(9 - 4) × 6]] (התשובה: 30)' },
        ],
      },
      {
        id: 'which',
        title: 'אילו תרגילים שווים?',
        levels: { 2: [oq('which')], 3: [oq('which')] },
        lesson: [
          { kind: 'text', text: 'סוגריים משנים את התוצאה: [[(2 + 3) × 4 = 20]], אבל [[2 + 3 × 4 = 14]].' },
          { kind: 'text', text: 'בכפל וחיבור מותר להחליף סדר: [[4 × (3 + 2)]] שווה ל-[[(2 + 3) × 4]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: האם [[3 × (5 + 1)]] שווה ל-[[3 × 5 + 1]]? (לא: 18 לעומת 16)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'multiplication',
    unit: UNIT,
    title: 'חיבור, חיסור וכפל במספרים גדולים',
    emoji: '✖️',
    lesson: [
      { kind: 'text', text: '**חיבור וחיסור במאונך**: יחידות מתחת ליחידות, עשרות מתחת לעשרות – גם כשיש יותר משני מחוברים.' },
      { kind: 'text', text: '**כפל בעשרות ומאות**: כופלים את הספרות ומוסיפים את האפסים.' },
      { kind: 'example', text: '', expression: '40 × 300 = 12,000   (4 × 3 = 12, ועוד 3 אפסים)' },
      { kind: 'text', text: '**כפל דו-ספרתי**: מפרקים אחד המספרים לעשרות ויחידות.' },
      { kind: 'example', text: '', expression: '46 × 23 = 46 × 20 + 46 × 3 = 920 + 138 = 1,058' },
      { kind: 'tip', text: 'תובנה מספרית: אם [[27 × 36 = 972]], אז [[27 × 37 = 972 + 27 = 999]].' },
    ],
    parts: [
      {
        id: 'column-addsub',
        title: 'חיבור וחיסור במאונך',
        levels: { 1: [columnQ], 2: [columnQ], 3: [columnQ] },
        lesson: [
          { kind: 'text', text: 'כותבים את המספרים זה מתחת לזה, **מיושרים לימין**: יחידות מתחת ליחידות, עשרות מתחת לעשרות. מתחילים מהיחידות.' },
          { kind: 'text', text: 'בחיבור – אם עמודה עוברת 9, כותבים את היחידות ומעבירים את העשרות לעמודה הבאה. כך גם כשיש שלושה מחוברים או יותר.' },
          { kind: 'example', text: 'חיסור כשיש אפסים – פורטים מהמקום הבא שיש בו ספרה:', expression: '5,003 - 1,268 = 3,735' },
          { kind: 'tip', text: 'בודקים חיסור בחיבור: [[3,735 + 1,268 = 5,003]] ✓. בדקו את עצמכם: [[4,506 - 2,739]] (התשובה: 1,767)' },
        ],
      },
      {
        id: 'round-mult',
        title: 'כפל בעשרות ובמאות',
        levels: { 1: [mq('round'), mq('split')] },
        lesson: [
          { kind: 'text', text: 'כופלים את הספרות שאינן אפס, ומוסיפים בסוף את **כל** האפסים משני המספרים.' },
          { kind: 'example', text: '', expression: '60 × 300 = 18,000   (6 × 3 = 18, ועוד 3 אפסים)' },
          { kind: 'text', text: 'כפל בחד-ספרתי – מפרקים לעשרות ויחידות: [[47 × 6 = 40 × 6 + 7 × 6 = 240 + 42 = 282]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: [[50 × 80]] (התשובה: 4,000)' },
        ],
      },
      {
        id: 'long-mult',
        title: 'כפל דו-ספרתי ותלת-ספרתי',
        levels: { 2: [mq('long')], 3: [mq('long')] },
        lesson: [
          { kind: 'text', text: 'מפרקים את הגורם השני ל**עשרות ויחידות**, כופלים בכל חלק, ומחברים.' },
          { kind: 'example', text: '', expression: '146 × 23 = 146 × 20 + 146 × 3 = 2,920 + 438 = 3,358' },
          { kind: 'tip', text: 'בדקו באומדן: [[146 × 23 ≈ 150 × 20 = 3,000]] – התשובה צריכה להיות קרובה. בדקו את עצמכם: [[34 × 12]] (התשובה: 408)' },
        ],
      },
      {
        id: 'insight',
        title: 'תובנה מספרית בכפל',
        levels: { 2: [mq('insight')], 3: [mq('insight')] },
        lesson: [
          { kind: 'text', text: 'אפשר להיעזר בתרגיל ידוע: אם [[27 × 36 = 972]], אז [[27 × 37]] זה עוד 27 אחד: [[972 + 27 = 999]].' },
          { kind: 'text', text: 'אם גורם אחד גדל **פי 2**, גם המכפלה גדלה פי 2: [[54 × 36 = 972 × 2 = 1,944]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: ידוע ש-[[15 × 12 = 180]]. כמה זה [[15 × 13]]? (התשובה: 195)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'long-division',
    unit: UNIT,
    title: 'חילוק במספר דו-ספרתי',
    emoji: '➗',
    lesson: [
      { kind: 'text', text: 'מחלקים בחילוק ארוך, צעד אחר צעד. כדאי להכין **לוח עזר** עם כפולות של המחלק.' },
      { kind: 'example', text: 'למשל [[828 : 23]]. לוח עזר: [[23, 46, 69, 92...]]', expression: '82 : 23 = 3  (69), שארית 13  →  138 : 23 = 6  →  36' },
      { kind: 'text', text: '**שארית** היא מה שנשאר. היא תמיד קטנה מהמחלק.' },
      { kind: 'example', text: '', expression: '100 : 15 = 6  ושארית 10   (6 × 15 = 90)' },
      { kind: 'tip', text: 'בדיקה: מנה × מחלק + שארית = המחולק.' },
    ],
    parts: [
      {
        id: 'divide',
        title: 'חילוק ארוך',
        levels: { 1: [(l) => divisionQ(l, false)], 2: [(l) => divisionQ(l, false)] },
        lesson: [
          { kind: 'text', text: 'מכינים **לוח עזר** עם כפולות המחלק, ומחלקים צעד אחר צעד משמאל לימין.' },
          { kind: 'example', text: '[[828 : 23]]. לוח עזר: [[23, 46, 69, 92]]', expression: '82 : 23 = 3  (69), נשאר 13  →  138 : 23 = 6  →  36' },
          { kind: 'tip', text: 'בדיקה: מנה × מחלק = המחולק. בדקו את עצמכם: [[384 : 12]] (התשובה: 32)' },
        ],
      },
      {
        id: 'remainder',
        title: 'חילוק עם שארית',
        levels: { 2: [(l) => divisionQ(l, true)], 3: [(l) => divisionQ(l, true)] },
        lesson: [
          { kind: 'text', text: '**שארית** היא מה שנשאר אחרי שחילקנו כמה שאפשר. היא תמיד **קטנה מהמחלק**.' },
          { kind: 'example', text: '', expression: '100 : 15 = 6  ושארית 10   (6 × 15 = 90 , 100 - 90 = 10)' },
          { kind: 'tip', text: 'בדיקה: מנה × מחלק + שארית = המחולק. בדקו את עצמכם: [[50 : 12]] (התשובה: 4 ושארית 2)' },
        ],
      },
      {
        id: 'change',
        title: 'שינוי במחלק או במחולק ("פי כמה")',
        levels: { 2: [changeQ], 3: [changeQ] },
        lesson: [
          { kind: 'text', text: 'אותו מחולק, **מחלק קטן פי 2** ← מנה **גדולה** פי 2. מחלק גדול פי 2 ← מנה קטנה פי 2.' },
          { kind: 'example', text: '', expression: '720 : 24 = 30    →    720 : 12 = 60' },
          { kind: 'text', text: 'אותו מחלק, **מחולק גדול פי 2** ← מנה גדולה פי 2: [[1,440 : 24 = 60]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: המנה של [[600 : 10]] גדולה פי כמה מהמנה של [[600 : 30]]? (התשובה: פי 3)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'estimation',
    unit: UNIT,
    title: 'אומדן ועיגול',
    emoji: '🎯',
    lesson: [
      { kind: 'text', text: '**עיגול**: מסתכלים על הספרה שמימין למקום שאליו מעגלים. 5 ומעלה – למעלה; פחות מ-5 – למטה.' },
      { kind: 'example', text: '', expression: '4,768 ≈ 4,800 (למאות)   ,   4,768 ≈ 5,000 (לאלפים)' },
      { kind: 'text', text: '**אומדן** – תשובה בערך, מהירה, בעזרת מספרים עגולים. עוזר לבדוק שהתשובה הגיונית.' },
      { kind: 'example', text: '', expression: '498 × 21 ≈ 500 × 20 = 10,000' },
      { kind: 'tip', text: '[[75 × 22]] זה הרבה יותר מ-[[750 + 22]] – כי כפל ב-22 זה כמו לחבר 22 פעמים!' },
    ],
    parts: [
      {
        id: 'rounding',
        title: 'עיגול לעשרות, מאות ואלפים',
        levels: { 1: [eq('round')], 2: [eq('round')] },
        lesson: [
          { kind: 'text', text: 'מסתכלים על הספרה **שמימין** למקום שאליו מעגלים: 5 ומעלה – מעגלים למעלה; פחות מ-5 – למטה. כל הספרות שמימין הופכות לאפסים.' },
          { kind: 'example', text: '', expression: '4,768 ≈ 4,770 (לעשרות) ≈ 4,800 (למאות) ≈ 5,000 (לאלפים)' },
          { kind: 'tip', text: 'בדקו את עצמכם: עגלו את 3,249 למאות. (התשובה: 3,200)' },
        ],
      },
      {
        id: 'estimate-result',
        title: 'אומדן תוצאות והשוואה בלי לחשב',
        levels: { 2: [eq('product')], 3: [eq('compare')] },
        lesson: [
          { kind: 'text', text: '**אומדן**: מעגלים למספרים "עגולים" ומחשבים בראש. כך בודקים שהתשובה המדויקת הגיונית.' },
          { kind: 'example', text: '', expression: '498 × 21 ≈ 500 × 20 = 10,000' },
          { kind: 'text', text: 'לפעמים אפשר להשוות בלי לחשב: [[75 × 22]] גדול בהרבה מ-[[750 + 22]], כי כפל ב-22 זה 22 פעמים 75.' },
          { kind: 'tip', text: 'בדקו את עצמכם: אמדו את [[39 × 51]]. (התשובה: [[40 × 50 = 2,000]])' },
        ],
      },
      {
        id: 'quantities',
        title: 'אומדן כמויות ומספרים גדולים',
        levels: { 1: [quantityQ], 2: [quantityQ], 3: [quantityQ] },
        lesson: [
          { kind: 'text', text: 'במספר גדול – כל מקום שווה פי 10 מהמקום שמימינו: אלף = 10 מאות, רבבה (10,000) = 10 אלפים, מיליון = 1,000 אלפים.' },
          { kind: 'text', text: '**אומדן כמות**: סופרים חלק קטן ומכפילים. 28 שורות של 31 כיסאות – בערך [[30 × 30 = 900]] כיסאות.' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה אלפים יש ב-[[250,000]]? (התשובה: 250)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'word-problems',
    unit: UNIT,
    title: 'שאלות רב-שלביות',
    emoji: '🧠',
    lesson: [
      { kind: 'text', text: 'שאלה רב-שלבית צריכה **כמה תרגילים** בזה אחר זה.' },
      { kind: 'text', text: '1. מה ידוע? 2. מה שואלים? 3. מה צריך לחשב קודם? 4. פותרים שלב-שלב. 5. בודקים שהתשובה הגיונית.' },
      { kind: 'example', text: '5 ארגזים עם 8 בקבוקים ו-4 ארגזים עם 6 בקבוקים:', expression: '5 × 8 + 4 × 6 = 40 + 24 = 64' },
      { kind: 'tip', text: 'לפעמים כדאי להתחיל מהסוף – ממה שכבר ידוע.' },
    ],
    parts: [
      {
        id: 'multi-step',
        title: 'פתרון שלב אחר שלב',
        levels: { 1: [wordQ], 2: [wordQ], 3: [wordQ] },
        lesson: [
          { kind: 'text', text: '1. מה ידוע? 2. מה שואלים? 3. מה צריך לחשב קודם? 4. פותרים שלב-שלב. 5. בודקים שהתשובה הגיונית.' },
          { kind: 'example', text: '5 ארגזים עם 8 בקבוקים ו-4 ארגזים עם 6 בקבוקים:', expression: '5 × 8 + 4 × 6 = 40 + 24 = 64' },
          { kind: 'tip', text: 'כשהשאלה מתחילה ממשהו שתלוי במשהו אחר – התחילו מהסוף, ממה שכבר ידוע.' },
        ],
      },
      {
        id: 'plan',
        title: 'תכנית פתרון בלי מספרים',
        levels: { 2: [planQ], 3: [planQ] },
        lesson: [
          { kind: 'text', text: 'לפני שמחשבים – מתכננים: **מה צריך לדעת קודם** כדי שאפשר יהיה לעשות את השלב הבא?' },
          { kind: 'example', text: 'קנו 3 מחברות ב-5 ₪ וספר ב-20 ₪, ושילמו 50 ₪. כמה עודף?\n1. מחיר המחברות: [[3 × 5]]\n2. ועוד הספר: [[15 + 20]]\n3. העודף: [[50 - 35]]' },
          { kind: 'tip', text: 'בדקו את עצמכם: כדי לחשב עודף – מה עושים אחרון? (מחסרים את המחיר מהסכום ששילמו)' },
        ],
      },
      {
        id: 'with-fractions',
        title: 'שאלות עם שברים ובשקלים ואגורות',
        levels: { 1: [mixedWordQ], 2: [mixedWordQ], 3: [mixedWordQ] },
        lesson: [
          { kind: 'text', text: 'שקל = 100 אגורות. כדאי לחשב באגורות ובסוף לחזור לשקלים: 3 ₪ ו-50 אגורות = 350 אגורות = [[3.5]] ₪.' },
          { kind: 'text', text: '"שליש מהכסף" – מחלקים ל-3. "רבע **מהכסף שנשאר**" – קודם מחשבים כמה נשאר, ורק אז מחלקים ל-4.' },
          { kind: 'example', text: 'היו 120 ₪. הוציאו שליש, ואז רבע ממה שנשאר:', expression: '120 : 3 = 40   →   120 - 40 = 80   →   80 : 4 = 20   →   80 - 20 = 60' },
          { kind: 'tip', text: 'בדקו את עצמכם: היו 60 ₪, הוציאו חצי ועוד 10 ₪. כמה נשאר? (התשובה: 20 ₪)' },
        ],
      },
    ],
  }),
];
