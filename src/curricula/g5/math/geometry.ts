import type { Level, QuadKind, Question, Topic } from '../../../engine/types';
import { choice, fmt, markAll, ordered, pick, randInt, shuffle, chance } from '../../../engine/math';
import { partsTopic } from '../../../engine/parts';

const UNIT = 'geometry';

/* ---------------- ד1. זוויות ---------------- */

const angleType = (d: number) => (d < 90 ? 'חדה' : d === 90 ? 'ישרה' : d < 180 ? 'קהה' : 'שטוחה');

type AngleKind = 'type' | 'estimate' | 'straight' | 'compass' | 'runway';

function anglesQ(level: Level, kind: AngleKind): Question {
  if (kind === 'type') {
    const deg = pick([pick([25, 35, 45, 60, 70]), 90, 90, pick([110, 125, 140, 155]), 180]);
    const t = angleType(deg);
    return {
      prompt: 'איזו זווית זו?',
      visual: { type: 'angle', degrees: deg },
      answer: { kind: 'choice', options: ['חדה', 'ישרה', 'קהה', 'שטוחה'], correct: ['חדה', 'ישרה', 'קהה', 'שטוחה'].indexOf(t) },
      hint: 'השוו לפינה של דף (זווית ישרה = 90°).',
      solution: [`הזווית היא ${deg}°.`, `${deg < 90 ? 'קטנה מ-90° ← חדה' : deg === 90 ? 'בדיוק 90° ← ישרה' : deg < 180 ? 'בין 90° ל-180° ← קהה' : '180° ← שטוחה'}.`],
    };
  }
  if (kind === 'estimate') {
    const deg = pick([30, 45, 60, 90, 120, 135, 150]);
    const all = [30, 45, 60, 90, 120, 135, 150, 170];
    const distract = all.filter((x) => Math.abs(x - deg) >= 30);
    return {
      prompt: 'אמדו: בערך כמה מעלות יש בזווית?',
      visual: { type: 'angle', degrees: deg, showArc: true },
      answer: choice(`${deg}°`, shuffleTake(distract, 3).map((x) => `${x}°`)),
      hint: 'זווית ישרה = 90°, חצי ממנה = 45°. האם הזווית גדולה מישרה או קטנה ממנה?',
      solution: [`הזווית היא בערך ${deg}° – ${deg < 90 ? 'קטנה' : deg === 90 ? 'שווה' : 'גדולה'} מזווית ישרה.`],
    };
  }
  if (kind === 'straight') {
    const a = randInt(20, 160);
    return {
      prompt: `שתי זוויות יחד יוצרות זווית שטוחה. אחת מהן ${a}°. כמה מעלות בזווית השנייה?`,
      answer: { kind: 'number', value: 180 - a },
      hint: 'זווית שטוחה = 180°.',
      solution: [`[[180 - ${a} = ${180 - a}]]°`],
    };
  }
  if (kind === 'compass') {
    const dirs = ['צפון', 'צפון-מזרח', 'מזרח', 'דרום-מזרח', 'דרום', 'דרום-מערב', 'מערב', 'צפון-מערב'];
    const s = randInt(0, 7);
    const turn = level === 2 ? pick([90, 180]) : pick([45, 90, 135, 180]);
    const cw = chance(0.5);
    const e = (s + (cw ? 1 : -1) * (turn / 45) + 8) % 8;
    return {
      prompt: `אתם עומדים ופניכם ל${dirs[s]}. מסתובבים ${turn}° ${cw ? 'עם' : 'נגד'} כיוון השעון. לאיזה כיוון אתם פונים עכשיו?`,
      visual: { type: 'compass' },
      answer: choice(dirs[e], [dirs[(e + 2) % 8], dirs[(e + 6) % 8], dirs[(e + 4) % 8], dirs[(e + 1) % 8]]),
      hint: 'בשושנת הרוחות, בין כל שני כיוונים סמוכים יש 45°.',
      solution: [`${turn}° זה ${turn / 45} צעדים של 45° ${cw ? 'עם' : 'נגד'} כיוון השעון.`, `מ${dirs[s]} מגיעים ל${dirs[e]}.`],
    };
  }
  const r = randInt(1, 36);
  const other = r > 18 ? r - 18 : r + 18;
  const pad = (x: number) => String(x).padStart(2, '0');
  return {
    prompt: `מסלולי המראה נקראים לפי הזווית שלהם עם הצפון, בלי האפס האחרון (מסלול ${pad(r)} פונה ל-${r * 10}°). מה מספר המסלול כשנוסעים עליו בכיוון ההפוך?`,
    answer: { kind: 'number', value: other },
    hint: 'כיוון הפוך = סיבוב של 180°. כמה זה במספר מסלול?',
    solution: [`[[${r * 10}° + 180° = ${r * 10 + 180}°]]`, `מספר המסלול: ${pad(other)}.`],
  };
}

function shuffleTake<T>(a: T[], n: number): T[] {
  return [...a].sort(() => Math.random() - 0.5).slice(0, n);
}

/* ---------------- ד2-3. מרובעים וריצוף ---------------- */

const QUAD_NAMES: Record<QuadKind, string> = {
  square: 'ריבוע',
  rectangle: 'מלבן',
  rhombus: 'מעוין',
  parallelogram: 'מקבילית',
  trapezoid: 'טרפז',
  kite: 'דלתון',
};

const TRUE_FALSE: { s: string; t: boolean; why: string }[] = [
  { s: 'בכל מלבן האלכסונים שווים זה לזה.', t: true, why: 'במלבן האלכסונים שווים באורכם.' },
  { s: 'בכל מעוין כל הצלעות שוות.', t: true, why: 'זו ההגדרה של מעוין.' },
  { s: 'בכל מעוין כל הזוויות ישרות.', t: false, why: 'רק במעוין שהוא גם ריבוע. מעוין "נטוי" אין לו זוויות ישרות.' },
  { s: 'בכל מקבילית הצלעות הנגדיות שוות.', t: true, why: 'במקבילית כל זוג צלעות נגדיות מקבילות ושוות.' },
  { s: 'לטרפז יש בדיוק זוג אחד של צלעות מקבילות.', t: true, why: 'זו ההגדרה של טרפז (בתכנית בית הספר).' },
  { s: 'במעוין האלכסונים מאונכים זה לזה.', t: true, why: 'אלכסוני המעוין מאונכים.' },
  { s: 'בכל מקבילית האלכסונים מאונכים זה לזה.', t: false, why: 'רק במעוין (ובריבוע). במקבילית רגילה – לא.' },
  { s: 'לדלתון יש שני זוגות של צלעות סמוכות שוות.', t: true, why: 'זו ההגדרה של דלתון.' },
  { s: 'בכל מלבן כל הצלעות שוות.', t: false, why: 'רק אם המלבן הוא ריבוע.' },
  { s: 'במקבילית הזוויות הנגדיות שוות.', t: true, why: 'במקבילית זוויות נגדיות שוות.' },
  { s: 'לטרפז יש שתי זוויות ישרות תמיד.', t: false, why: 'רק לטרפז ישר-זווית.' },
];

const INCLUSION: { s: string; t: boolean; why: string }[] = [
  { s: 'כל ריבוע הוא מלבן.', t: true, why: 'לריבוע 4 זוויות ישרות – לכן הוא מלבן.' },
  { s: 'כל מלבן הוא ריבוע.', t: false, why: 'למלבן לא תמיד כל הצלעות שוות.' },
  { s: 'כל ריבוע הוא מעוין.', t: true, why: 'לריבוע 4 צלעות שוות – לכן הוא מעוין.' },
  { s: 'כל מעוין הוא ריבוע.', t: false, why: 'למעוין לא תמיד יש זוויות ישרות.' },
  { s: 'כל מלבן הוא מקבילית.', t: true, why: 'במלבן הצלעות הנגדיות מקבילות.' },
  { s: 'כל מקבילית היא מלבן.', t: false, why: 'למקבילית לא תמיד יש זוויות ישרות.' },
  { s: 'כל מעוין הוא מקבילית.', t: true, why: 'במעוין הצלעות הנגדיות מקבילות.' },
  { s: 'כל מעוין הוא דלתון.', t: true, why: 'במעוין כל הצלעות שוות, אז בוודאי יש שני זוגות צלעות סמוכות שוות.' },
  { s: 'כל טרפז הוא מקבילית.', t: false, why: 'בטרפז יש רק זוג אחד של צלעות מקבילות.' },
];

function tf(item: { s: string; t: boolean; why: string }, prompt: string): Question {
  return {
    prompt: `${prompt}\n**${item.s}**`,
    answer: { kind: 'choice', options: ['נכון ✔', 'לא נכון ✘'], correct: item.t ? 0 : 1 },
    hint: 'נסו לצייר דוגמה – ואם אפשר, גם דוגמה נגדית.',
    solution: [item.why],
  };
}

type QuadsKind = 'name' | 'tf' | 'which' | 'inclusion' | 'family' | 'tiling';

function quadsQ(kind: QuadsKind): Question {
  if (kind === 'name') {
    const kind = pick(Object.keys(QUAD_NAMES) as QuadKind[]);
    return {
      prompt: 'איך נקרא המרובע? (בחרו את השם המדויק ביותר)',
      visual: { type: 'quad', kind },
      answer: choice(QUAD_NAMES[kind], Object.values(QUAD_NAMES).filter((n) => n !== QUAD_NAMES[kind]).sort(() => Math.random() - 0.5)),
      hint: 'בדקו: כמה זוגות של צלעות מקבילות? האם הצלעות שוות? האם יש זוויות ישרות?',
      solution: [
        {
          square: 'ריבוע: 4 צלעות שוות ו-4 זוויות ישרות.',
          rectangle: 'מלבן: 4 זוויות ישרות, צלעות נגדיות שוות.',
          rhombus: 'מעוין: 4 צלעות שוות, הזוויות לא ישרות.',
          parallelogram: 'מקבילית: שני זוגות של צלעות מקבילות.',
          trapezoid: 'טרפז: זוג אחד בלבד של צלעות מקבילות.',
          kite: 'דלתון: שני זוגות של צלעות סמוכות שוות.',
        }[kind],
      ],
    };
  }
  if (kind === 'tf') return tf(pick(TRUE_FALSE), 'נכון או לא נכון?');
  if (kind === 'which') {
    const qs: [string, QuadKind][] = [
      ['באיזה מרובע כל הצלעות שוות, אבל הזוויות לא חייבות להיות ישרות?', 'rhombus'],
      ['באיזה מרובע יש בדיוק זוג אחד של צלעות מקבילות?', 'trapezoid'],
      ['לאיזה מרובע 4 זוויות ישרות, אבל הצלעות לא חייבות להיות שוות?', 'rectangle'],
      ['לאיזה מרובע יש שני זוגות של צלעות סמוכות שוות (ולא כל הצלעות שוות)?', 'kite'],
      ['לאיזה מרובע 4 צלעות שוות ו-4 זוויות ישרות?', 'square'],
    ];
    const [q, k] = pick(qs);
    return {
      prompt: q,
      answer: choice(QUAD_NAMES[k], Object.values(QUAD_NAMES).filter((n) => n !== QUAD_NAMES[k]).sort(() => Math.random() - 0.5)),
      hint: 'חשבו על התכונות של כל מרובע.',
      solution: [`${QUAD_NAMES[k]}.`],
    };
  }
  if (kind === 'inclusion') return tf(pick(INCLUSION), 'נכון או לא נכון?');
  if (kind === 'family') {
    // the family of quadrilaterals, as in INCLUSION: a square is a rectangle, a rhombus, a parallelogram and a kite;
    // a rhombus is a parallelogram and a kite
    const fam = pick([
      { kind: 'square' as const, is: ['מלבן', 'מעוין', 'מקבילית', 'דלתון'], not: ['טרפז'], why: 'לריבוע 4 זוויות ישרות (מלבן), 4 צלעות שוות (מעוין, ולכן גם דלתון) ושני זוגות צלעות מקבילות (מקבילית). טרפז – לא: יש בו רק זוג אחד של צלעות מקבילות.' },
      { kind: 'rhombus' as const, is: ['מקבילית', 'דלתון'], not: ['מלבן', 'ריבוע', 'טרפז'], why: 'במעוין הצלעות הנגדיות מקבילות (מקבילית), וכל הצלעות שוות, אז יש שני זוגות צלעות סמוכות שוות (דלתון). הזוויות שלו לא חייבות להיות ישרות, לכן הוא לא תמיד מלבן או ריבוע.' },
    ]);
    return {
      prompt: `כל ${QUAD_NAMES[fam.kind]} הוא גם... סמנו את **כל** השמות שמתאימים לכל ${QUAD_NAMES[fam.kind]}:`,
      visual: { type: 'quad', kind: fam.kind },
      answer: markAll(fam.is, fam.not),
      hint: 'בדקו לכל שם: האם יש לכל ' + QUAD_NAMES[fam.kind] + ' את התכונות שלו?',
      solution: [fam.why],
    };
  }
  return {
    prompt: 'סמנו את **כל** המצולעים המשוכללים שאפשר לרצף בהם משטח (בלי רווחים ובלי חפיפות), כשכל המרצפות זהות:',
    answer: markAll(['משולש שווה צלעות', 'ריבוע', 'משושה משוכלל'], ['מחומש משוכלל', 'מתומן משוכלל', 'משובע משוכלל']),
    hint: 'אפשר לרצף רק אם הזוויות שנפגשות בנקודה אחת משלימות בדיוק סיבוב שלם (360°).',
    solution: ['רק שלושה מצולעים משוכללים מרצפים: משולש שווה צלעות (6 × 60° = 360°), ריבוע (4 × 90° = 360°) ומשושה משוכלל (3 × 120° = 360°).'],
  };
}

/* ---------------- ד4. משולשים וגבהים ---------------- */

type TriKind = 'sides' | 'angles' | 'isHeight' | 'facts' | 'area';

function trianglesQ(kind: TriKind): Question {
  if (kind === 'sides' || kind === 'angles') {
    if (kind === 'sides') {
      const t = pick(['eq', 'iso', 'sca'] as const);
      const a = randInt(3, 12);
      const s = Math.max(a, 5); // keeps the scalene triangle valid (triangle inequality)
      const sides = t === 'eq' ? [a, a, a] : t === 'iso' ? [a, a, randInt(2, 2 * a - 1)] : [s, s + randInt(1, 2), s + randInt(3, 4)];
      if (t === 'iso' && sides[2] === a) sides[2] = a + 1;
      const name = { eq: 'שווה צלעות', iso: 'שווה שוקיים', sca: 'שונה צלעות' }[t];
      return {
        prompt: `אורכי הצלעות של משולש: [[${sides.join(' , ')}]] ס"מ. איזה משולש זה?`,
        answer: { kind: 'choice', options: ['שווה צלעות', 'שווה שוקיים', 'שונה צלעות'], correct: ['שווה צלעות', 'שווה שוקיים', 'שונה צלעות'].indexOf(name) },
        hint: 'כמה צלעות שוות זו לזו?',
        solution: [t === 'eq' ? 'כל שלוש הצלעות שוות.' : t === 'iso' ? 'שתי צלעות שוות (השוקיים).' : 'כל הצלעות שונות.', `לכן: משולש ${name}.`],
      };
    }
    const t = pick(['acute', 'right', 'obtuse'] as const);
    const big = t === 'acute' ? randInt(61, 85) : t === 'right' ? 90 : randInt(100, 140);
    const rest = 180 - big;
    const b = randInt(Math.max(10, rest - big + 1), Math.min(big - 1, rest - 10));
    const angles = [big, b, rest - b].sort(() => Math.random() - 0.5);
    const name = { acute: 'חד זוויות', right: 'ישר זווית', obtuse: 'קהה זווית' }[t];
    return {
      prompt: `הזוויות של משולש: [[${angles.map((x) => x + '°').join(' , ')}]]. איזה משולש זה?`,
      answer: { kind: 'choice', options: ['חד זוויות', 'ישר זווית', 'קהה זווית'], correct: ['חד זוויות', 'ישר זווית', 'קהה זווית'].indexOf(name) },
      hint: 'חפשו את הזווית הגדולה ביותר: האם היא חדה, ישרה או קהה?',
      solution: [`הזווית הגדולה היא ${big}° – ${angleType(big)}.`, `לכן: משולש ${name}.`],
    };
  }
  if (kind === 'isHeight' || kind === 'facts') {
    if (kind === 'isHeight') {
      const isHeight = chance(0.5);
      const apexX = pick([0.3, 0.45, 0.6, 0.75]);
      return {
        prompt: 'האם הקו המקווקו הוא **גובה** במשולש?',
        visual: { type: 'triangleHeight', apexX, isHeight },
        answer: { kind: 'choice', options: ['כן, זה גובה', 'לא, זה לא גובה'], correct: isHeight ? 0 : 1 },
        hint: 'גובה יוצא מקדקוד ו**מאונך** לצלע שמולו (יוצר זווית ישרה).',
        solution: [isHeight ? 'הקו יוצא מהקדקוד ויוצר זווית ישרה עם הצלע שמולו – זה גובה.' : 'הקו לא מאונך לצלע (הזווית אינה ישרה) – לכן זה לא גובה.'],
      };
    }
    const qs: { q: string; a: string; d: string[]; why: string }[] = [
      { q: 'כמה גבהים יש לכל משולש?', a: '3', d: ['1', '2', '4'], why: 'מכל קדקוד אפשר להוריד גובה לצלע שמולו – 3 גבהים.' },
      { q: 'במשולש ישר זווית, שניים מהגבהים הם...', a: 'הניצבים (הצלעות שליד הזווית הישרה)', d: ['היתר והניצב', 'מחוץ למשולש', 'אלכסונים'], why: 'הניצבים מאונכים זה לזה, לכן כל אחד מהם הוא גובה לשני.' },
      { q: 'במשולש קהה זווית, כמה גבהים נמצאים מחוץ למשולש?', a: '2', d: ['0', '1', '3'], why: 'שני הגבהים שיוצאים מהזוויות החדות נופלים מחוץ למשולש (על המשך הצלע).' },
      { q: 'גובה במקבילית הוא קטע...', a: 'מאונך לשתי צלעות מקבילות, שמחבר ביניהן', d: ['שמחבר שני קדקודים נגדיים', 'ששווה לצלע הקצרה', 'שיוצא תמיד מאמצע הצלע'], why: 'גובה במקבילית הוא המרחק בין שתי צלעות מקבילות – קטע מאונך לשתיהן.' },
    ];
    const it = pick(qs);
    // a number is typed; only the descriptive answers are picked
    const answer = /^\d+$/.test(it.a) ? { kind: 'number' as const, value: Number(it.a) } : choice(it.a, it.d);
    return { prompt: it.q, answer, hint: 'גובה = קטע מאונך מקדקוד לצלע שמולו (או להמשכה).', solution: [it.why] };
  }
  // level 3 – height via area
  const area2 = pick([60, 72, 84, 96, 120, 144, 180]);
  const divisors = [];
  for (let i = 4; i <= 20; i++) if (area2 % i === 0 && area2 / i >= 3 && area2 / i <= 30) divisors.push(i);
  const s1 = pick(divisors);
  let s2 = pick(divisors);
  if (s2 === s1) s2 = divisors[(divisors.indexOf(s1) + 1) % divisors.length];
  if (s1 === s2) return trianglesQ(kind);
  const h1 = area2 / s1, h2 = area2 / s2;
  return {
    prompt: `במשולש, אורכה של צלע אחת ${s1} ס"מ ואורכה של צלע אחרת ${s2} ס"מ. הגובה לצלע שאורכה ${s1} ס"מ הוא ${h1} ס"מ. מה אורך הגובה לצלע שאורכה ${s2} ס"מ?`,
    answer: { kind: 'number', value: h2, unit: 'ס"מ' },
    hint: 'שטח המשולש לא משתנה, לא משנה לפי איזו צלע מחשבים. חשבו את השטח קודם.',
    solution: [`שטח: [[(${s1} × ${h1}) : 2 = ${area2 / 2}]] סמ"ר.`, `[[(${s2} × ?) : 2 = ${area2 / 2}]] ← [[${s2} × ? = ${area2}]]`, `[[? = ${area2} : ${s2} = ${h2}]] ס"מ.`],
  };
}

/* ---------------- ה. שטחים והיקפים ---------------- */

type AreaKind = 'rect' | 'para' | 'tri' | 'missing' | 'L' | 'units' | 'square';

function areaQ(kind: AreaKind): Question {
  if (kind === 'rect') {
    const w = randInt(3, 15), h = randInt(2, 12);
    const perim = chance(0.45);
    return {
      prompt: `מה ${perim ? 'ההיקף' : 'השטח'} של המלבן?`,
      visual: { type: 'rect', w, h, unit: 'ס"מ' },
      answer: { kind: 'number', value: perim ? 2 * (w + h) : w * h, unit: perim ? 'ס"מ' : 'סמ"ר' },
      hint: perim ? 'היקף = סכום כל הצלעות.' : 'שטח מלבן = אורך × רוחב.',
      solution: perim ? [`[[${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}]] ס"מ`] : [`[[${w} × ${h} = ${w * h}]] סמ"ר`],
    };
  }
  if (kind === 'para' || kind === 'tri' || kind === 'missing') {
    if (kind === 'para') {
      const base = randInt(4, 15), height = randInt(3, 10), side = height + randInt(1, 4);
      return {
        prompt: 'מה השטח של המקבילית?',
        visual: { type: 'parallelogram', base, height, side, unit: 'ס"מ' },
        answer: { kind: 'number', value: base * height, unit: 'סמ"ר' },
        hint: 'שטח מקבילית = צלע × הגובה לצלע הזו (לא הצלע המשופעת!).',
        solution: [`[[${base} × ${height} = ${base * height}]] סמ"ר`, `(הצלע המשופעת ${side} לא משתתפת בחישוב השטח.)`],
      };
    }
    if (kind === 'tri') {
      let base = randInt(4, 16), height = randInt(3, 12);
      if ((base * height) % 2) base++;
      const obtuse = chance(0.3);
      return {
        prompt: 'מה השטח של המשולש?',
        visual: { type: 'triangleArea', base, height, unit: 'ס"מ', obtuse },
        answer: { kind: 'number', value: (base * height) / 2, unit: 'סמ"ר' },
        hint: 'שטח משולש = (צלע × הגובה לצלע) : 2. משולש הוא חצי ממלבן/מקבילית.',
        solution: [`[[(${base} × ${height}) : 2 = ${base * height} : 2 = ${(base * height) / 2}]] סמ"ר`],
      };
    }
    const w = randInt(3, 12), h = randInt(3, 12);
    return {
      prompt: `שטח מלבן הוא ${w * h} סמ"ר. אורך צלע אחת ${w} ס"מ. מה אורך הצלע השנייה?`,
      answer: { kind: 'number', value: h, unit: 'ס"מ' },
      hint: `איזה מספר כפול ${w} נותן ${w * h}?`,
      solution: [`[[${w * h} : ${w} = ${h}]] ס"מ`],
    };
  }
  if (kind === 'L') {
    const W = randInt(6, 14), H = randInt(6, 12), cutW = randInt(2, W - 3), cutH = randInt(2, H - 3);
    const perim = chance(0.4);
    const area = W * H - cutW * cutH;
    return {
      prompt: `מה ${perim ? 'ההיקף' : 'השטח'} של הצורה? (כל הזוויות ישרות)`,
      visual: { type: 'lShape', W, H, cutW, cutH, unit: 'ס"מ' },
      answer: { kind: 'number', value: perim ? 2 * (W + H) : area, unit: perim ? 'ס"מ' : 'סמ"ר' },
      hint: perim ? 'חשבו את אורכי הצלעות החסרות. טריק: ההיקף שווה להיקף המלבן השלם!' : 'חשבו את המלבן הגדול, והחסירו את המלבן שנחתך.',
      solution: perim
        ? [`הצלעות החסרות: [[${W} - ${cutW} = ${W - cutW}]] ו-[[${H} - ${cutH} = ${H - cutH}]].`, `[[${W} + ${H} + ${W - cutW} + ${cutH} + ${cutW} + ${H - cutH} = ${2 * (W + H)}]] ס"מ`]
        : [`מלבן גדול: [[${W} × ${H} = ${W * H}]]`, `החלק החסר: [[${cutW} × ${cutH} = ${cutW * cutH}]]`, `[[${W * H} - ${cutW * cutH} = ${area}]] סמ"ר`],
    };
  }
  if (kind === 'units') {
    const items: { q: string; a: number; why: string }[] = [
      { q: 'כמה סמ"ר יש במ"ר אחד?', a: 10000, why: 'מ"ר = ריבוע של 100 ס"מ על 100 ס"מ: [[100 × 100 = 10,000]] סמ"ר.' },
      { q: 'כמה מ"ר יש בדונם אחד?', a: 1000, why: 'דונם = 1,000 מ"ר.' },
      { q: 'כמה ממ"ר יש בסמ"ר אחד?', a: 100, why: 'סמ"ר = 10 מ"מ על 10 מ"מ: [[10 × 10 = 100]] ממ"ר.' },
      { q: 'כמה סמ"ר יש בדצמ"ר אחד?', a: 100, why: 'דצמ"ר = 10 ס"מ על 10 ס"מ: [[10 × 10 = 100]] סמ"ר.' },
      { q: `מגרש בשטח ${randInt(2, 9)} דונם. כמה מ"ר זה?`, a: 0, why: '' },
    ];
    const it = pick(items);
    if (it.a === 0) {
      const n = Number(it.q.match(/\d+/)![0]);
      return { prompt: it.q, answer: { kind: 'number', value: n * 1000, unit: 'מ"ר' }, hint: 'דונם = 1,000 מ"ר.', solution: [`[[${n} × 1,000 = ${fmt(n * 1000)}]] מ"ר`] };
    }
    return { prompt: it.q, answer: { kind: 'number', value: it.a }, hint: 'ציירו ריבוע וחשבו כמה יחידות קטנות נכנסות בכל צלע.', solution: [it.why] };
  }
  const s = randInt(3, 12);
  return {
    prompt: `היקף של ריבוע הוא ${4 * s} ס"מ. מה השטח שלו?`,
    answer: { kind: 'number', value: s * s, unit: 'סמ"ר' },
    hint: 'מצאו קודם את אורך הצלע (לריבוע 4 צלעות שוות).',
    solution: [`צלע: [[${4 * s} : 4 = ${s}]] ס"מ`, `שטח: [[${s} × ${s} = ${s * s}]] סמ"ר`],
  };
}

/** Order angles described in words by size. */
function orderAnglesQ(): Question {
  const all: [string, number][] = [
    ['חצי זווית ישרה', 45],
    ['זווית ישרה', 90],
    ['זווית שטוחה', 180],
    ['סיבוב שלם', 360],
    ['שליש זווית ישרה', 30],
    ['זווית של 60°', 60],
    ['זווית קהה של 120°', 120],
    ['זווית קהה של 150°', 150],
    ['שלושה רבעים של סיבוב', 270],
  ];
  const chosen = shuffle(all).slice(0, 4);
  const sorted = [...chosen].sort((a, b) => a[1] - b[1]);
  return {
    prompt: 'סדרו את הזוויות מהקטנה לגדולה:',
    answer: ordered(sorted.map(([n]) => n)),
    hint: 'כתבו לכל זווית כמה מעלות יש בה. זווית ישרה = 90°, שטוחה = 180°, סיבוב שלם = 360°.',
    solution: [sorted.map(([n, d]) => `${n} (${d}°)`).join(' ← ')],
  };
}

/* ---------------- ד. חזרה: אלכסונים, מקבילים ומאונכים, צלעות סמוכות ונגדיות ---------------- */

const POLY: [string, number][] = [['מרובע', 4], ['מחומש', 5], ['משושה', 6], ['מתומן', 8]];
const SIDES = ['AB', 'BC', 'CD', 'DA'];
const seg = (s: string) => `[[${s}]]`;

function basicsQ(level: Level): Question {
  if (level !== 2) {
    const [name, n] = level === 1 ? pick(POLY.slice(0, 2)) : pick(POLY.slice(1));
    const diag = (n * (n - 3)) / 2;
    return {
      prompt: `**אלכסון** הוא קטע שמחבר שני קדקודים שאינם סמוכים. כמה אלכסונים יש ל${name}?`,
      ...(n === 4 ? { visual: { type: 'quad' as const, kind: 'parallelogram' as const } } : {}),
      answer: { kind: 'number', value: diag },
      hint: `מכל קדקוד יוצאים אלכסונים לכל הקדקודים חוץ ממנו ומשני השכנים שלו: [[${n} - 3 = ${n - 3}]]. כל אלכסון נספר פעמיים (משני קצותיו).`,
      solution: [`מכל קדקוד: [[${n} - 3 = ${n - 3}]] אלכסונים.`, `[[${n} × ${n - 3} = ${n * (n - 3)}]], וכל אלכסון נספר פעמיים: [[${n * (n - 3)} : 2 = ${diag}]].`],
    };
  }
  const i = randInt(0, 3);
  const side = SIDES[i];
  const adjacent = [SIDES[(i + 1) % 4], SIDES[(i + 3) % 4]];
  const opposite = SIDES[(i + 2) % 4];
  const kind = pick(['adjacent', 'diagonals', 'perp', 'parallel'] as const);
  if (kind === 'adjacent')
    return {
      prompt: `במרובע [[ABCD]] (הקדקודים לפי הסדר), סמנו את **כל** הצלעות ה**סמוכות** לצלע ${seg(side)}:`,
      answer: markAll(adjacent.map(seg), [opposite, 'AC', 'BD'].map(seg)),
      hint: 'צלעות סמוכות נפגשות בקדקוד משותף.',
      solution: [`${seg(side)} נפגשת עם ${seg(adjacent[0])} ועם ${seg(adjacent[1])} בקדקודים – אלה הסמוכות.`, `${seg(opposite)} היא הצלע ה**נגדית**, ו-${seg('AC')}, ${seg('BD')} הם אלכסונים.`],
    };
  if (kind === 'diagonals')
    return {
      prompt: 'במרובע [[ABCD]] (הקדקודים לפי הסדר), סמנו את **כל** הקטעים שהם **אלכסונים**:',
      answer: markAll(['AC', 'BD'].map(seg), shuffle([...SIDES]).slice(0, 3).map(seg)),
      hint: 'אלכסון מחבר שני קדקודים שאינם שכנים.',
      solution: [`${seg('AC')} ו-${seg('BD')} מחברים קדקודים לא שכנים – אלה האלכסונים. השאר הם צלעות.`],
    };
  if (kind === 'perp')
    return {
      prompt: `במלבן [[ABCD]], סמנו את **כל** הצלעות ש**מאונכות** לצלע ${seg(side)}:`,
      visual: { type: 'quad', kind: 'rectangle' },
      answer: markAll(adjacent.map(seg), [opposite, 'AC'].map(seg)),
      hint: 'במלבן כל הזוויות ישרות, לכן כל שתי צלעות סמוכות מאונכות זו לזו.',
      solution: [`${seg(adjacent[0])} ו-${seg(adjacent[1])} סמוכות ל-${seg(side)} ויוצרות איתה זווית ישרה.`, `${seg(opposite)} **מקבילה** ל-${seg(side)}, לא מאונכת.`],
    };
  return {
    prompt: `במקבילית [[ABCD]] (הקדקודים לפי הסדר), איזו צלע **מקבילה** לצלע ${seg(side)}? כתבו את שתי האותיות שלה.`,
    visual: { type: 'quad', kind: 'parallelogram' },
    answer: { kind: 'text', accept: [opposite, opposite.split('').reverse().join('')] },
    hint: 'במקבילית כל צלע מקבילה לצלע שמולה – הצלע הנגדית.',
    solution: [`הצלע הנגדית ל-${seg(side)} היא ${seg(opposite)}, ובמקבילית צלעות נגדיות מקבילות.`],
  };
}

/* ---------------- ד. סימטריה ואלכסונים במרובעים ---------------- */

function symmetryQ(level: Level): Question {
  if (level <= 2) {
    const [kind, axes, why] = pick([
      ['square', 4, 'שני צירים דרך אמצעי הצלעות ושניים לאורך האלכסונים.'],
      ['rectangle', 2, 'שני צירים דרך אמצעי הצלעות הנגדיות. האלכסונים **אינם** צירי סימטריה במלבן.'],
      ['rhombus', 2, 'שני הצירים הם האלכסונים.'],
      ['kite', 1, 'ציר אחד – האלכסון שעובר בין שני זוגות הצלעות השוות.'],
      ['parallelogram', 0, 'למקבילית (שאינה מלבן או מעוין) אין ציר סימטריה: אי אפשר לקפל אותה כך ששני החצאים יתלכדו.'],
    ] as const);
    return {
      prompt: `כמה **צירי סימטריה** יש ל${QUAD_NAMES[kind]}? (אם אין – כתבו 0)`,
      visual: { type: 'quad', kind },
      answer: { kind: 'number', value: axes },
      hint: 'ציר סימטריה הוא קו שאם מקפלים לאורכו – שני החצאים מתלכדים בדיוק.',
      solution: [`ל${QUAD_NAMES[kind]} יש ${axes} צירי סימטריה: ${why}`],
    };
  }
  const q = pick([
    { p: 'באילו מרובעים האלכסונים **תמיד מאונכים** זה לזה?', right: ['ריבוע', 'מעוין', 'דלתון'], wrong: ['מלבן', 'מקבילית'], why: 'בריבוע, במעוין ובדלתון האלכסונים מאונכים. במלבן ובמקבילית – לא תמיד.' },
    { p: 'באילו מרובעים האלכסונים **תמיד שווים** באורכם?', right: ['ריבוע', 'מלבן'], wrong: ['מעוין', 'מקבילית', 'דלתון'], why: 'רק במלבן (וריבוע הוא מלבן) האלכסונים שווים.' },
    { p: 'באילו מרובעים האלכסונים **חוצים זה את זה** (נפגשים באמצע של שניהם)?', right: ['ריבוע', 'מלבן', 'מעוין', 'מקבילית'], wrong: ['דלתון', 'טרפז'], why: 'בכל מקבילית – וגם במלבן, במעוין ובריבוע, שהם מקביליות – האלכסונים חוצים זה את זה.' },
  ]);
  return {
    prompt: `סמנו את **כל** התשובות: ${q.p}`,
    answer: markAll(q.right, q.wrong),
    hint: 'ציירו כל מרובע עם האלכסונים שלו, ובדקו.',
    solution: [q.why],
  };
}

/** Tiling with regular polygons: the angles around a point make 360°. */
function tilingQ(): Question {
  const q = pick([
    { p: 'בריצוף במשושים משוכללים נפגשים 3 משושים בכל נקודה. כמה מעלות יש בכל זווית של המשושה?', a: 120, why: '[[360 : 3 = 120]]°' },
    { p: 'בריצוף בריבועים – כמה ריבועים נפגשים בכל נקודה?', a: 4, why: 'לכל זווית של ריבוע 90°, ו-[[4 × 90 = 360]]°.' },
    { p: 'לכל זווית של משולש שווה צלעות יש 60°. בריצוף במשולשים כאלה – כמה משולשים נפגשים בכל נקודה?', a: 6, why: '[[360 : 60 = 6]]' },
    { p: 'לכל זווית של מחומש משוכלל יש 108°. שלושה מחומשים נפגשים בנקודה. כמה מעלות חסרות להשלמת סיבוב שלם?', a: 36, why: '[[3 × 108 = 324]], [[360 - 324 = 36]]. נשאר רווח – לכן אי אפשר לרצף במחומשים משוכללים.' },
  ]);
  return {
    prompt: q.p,
    answer: { kind: 'number', value: q.a },
    hint: 'הזוויות שנפגשות בנקודה אחת בריצוף משלימות סיבוב שלם: 360°.',
    solution: [q.why],
  };
}

/* ---------------- ה. יחידות אורך ---------------- */

function lengthUnitsQ(level: Level): Question {
  if (level === 1) {
    const q = pick([
      { p: 'כמה ס"מ יש במטר אחד?', a: 100, why: '1 מ\' = 100 ס"מ.' },
      { p: 'כמה מ"מ יש בסנטימטר אחד?', a: 10, why: '1 ס"מ = 10 מ"מ.' },
      { p: 'כמה מטרים יש בקילומטר אחד?', a: 1000, why: '1 ק"מ = 1,000 מ\'.' },
      { p: 'כמה מ"מ יש במטר אחד?', a: 1000, why: '1 מ\' = 100 ס"מ, ובכל ס"מ 10 מ"מ: [[100 × 10 = 1,000]].' },
    ]);
    if (chance(0.5)) return { prompt: q.p, answer: { kind: 'number', value: q.a }, hint: 'קילו = אלף, סנטי = מאית, מילי = אלפית.', solution: [q.why] };
    const n = randInt(2, 9);
    const [from, to, k] = pick([['מ\'', 'ס"מ', 100], ['ס"מ', 'מ"מ', 10], ['ק"מ', 'מ\'', 1000]] as const);
    return {
      prompt: `${n} ${from} = ? ${to}`,
      answer: { kind: 'number', value: n * k, unit: to },
      hint: `ב-1 ${from} יש ${fmt(k)} ${to}.`,
      solution: [`[[${n} × ${fmt(k)} = ${fmt(n * k)}]] ${to}`],
    };
  }
  if (level === 2) {
    const [big, small, k, maxSmall] = pick([['מ\'', 'ס"מ', 100, 99], ['ס"מ', 'מ"מ', 10, 9], ['ק"מ', 'מ\'', 1000, 999]] as const);
    const w = randInt(1, 9), r = randInt(1, maxSmall);
    return {
      prompt: `${w} ${big} ו-${r} ${small} = ? ${small}`,
      answer: { kind: 'number', value: w * k + r, unit: small },
      hint: `קודם הפכו את ה-${w} ${big} ל${small}, ואז הוסיפו.`,
      solution: [`[[${w} × ${fmt(k)} = ${fmt(w * k)}]] ${small}`, `[[${fmt(w * k)} + ${r} = ${fmt(w * k + r)}]] ${small}`],
    };
  }
  if (chance(0.5)) {
    const [small, big, k] = pick([['מ\'', 'ק"מ', 1000], ['ס"מ', 'מ\'', 100], ['מ"מ', 'ס"מ', 10]] as const);
    const n = randInt(k + 1, k * 9);
    if (n % k === 0) return lengthUnitsQ(level);
    return {
      prompt: `${fmt(n)} ${small} = ? ${big} (אפשר לענות במספר עשרוני)`,
      answer: { kind: 'number', value: n / k, unit: big },
      hint: `ב-1 ${big} יש ${fmt(k)} ${small}, לכן מחלקים ב-${fmt(k)}.`,
      solution: [`[[${fmt(n)} : ${fmt(k)} = ${fmt(n / k)}]] ${big}`],
    };
  }
  // order lengths given in different units
  const items: [string, number][] = shuffle([
    `${randInt(2, 9) * 100} מ'`,
    `1 ק"מ`,
    `${fmt(randInt(11, 19) * 10000)} ס"מ`,
    `${fmt(randInt(5, 9) * 100000)} מ"מ`,
  ]).map((t) => {
    const n = Number(t.replace(/[^\d]/g, ''));
    const mm = t.endsWith('ק"מ') ? n * 1000000 : t.endsWith("מ'") ? n * 1000 : t.endsWith('ס"מ') ? n * 10 : n;
    return [t, mm] as [string, number];
  });
  if (new Set(items.map(([, v]) => v)).size < 4) return lengthUnitsQ(level);
  const sorted = [...items].sort((a, b) => a[1] - b[1]);
  return {
    prompt: 'סדרו את האורכים מהקצר לארוך:',
    answer: ordered(sorted.map(([t]) => t)),
    hint: 'הפכו את כולם לאותה יחידה – למשל למטרים.',
    solution: [sorted.map(([t, mm]) => `${t} = ${fmt(mm / 1000)} מ'`).join(' , ')],
  };
}

/* ---------------- ה. אורך מול שטח; שינוי צלע ---------------- */

const rectName = (a: number, b: number) => `מלבן [[${a} × ${b}]] ס"מ`;

function lengthAreaQ(level: Level): Question {
  if (level === 1) {
    const A = pick([24, 36, 48, 30, 40, 60]);
    const pairs: [number, number][] = [];
    for (let a = 2; a * a <= A; a++) if (A % a === 0) pairs.push([a, A / a]);
    const right = shuffle(pairs).slice(0, Math.min(3, pairs.length));
    // same perimeter, different area: the classic mix-up of length and area
    const traps = right.flatMap(([a, b]) => [[a - 1, b + 1], [a + 1, b - 1]] as [number, number][]).filter(([a, b]) => a >= 1 && b >= 1 && a * b !== A && a <= b);
    const wrong = [...new Map(traps.map((t) => [t.join('x'), t])).values()].slice(0, 2);
    if (right.length < 2 || !wrong.length) return lengthAreaQ(level);
    return {
      prompt: `סמנו את **כל** המלבנים ששטחם ${A} סמ"ר:`,
      answer: markAll(right.map(([a, b]) => rectName(a, b)), wrong.map(([a, b]) => rectName(a, b))),
      hint: 'שטח = אורך × רוחב. אל תתבלבלו עם ההיקף!',
      solution: [...right.map(([a, b]) => `[[${a} × ${b} = ${A}]] ✓`), ...wrong.map(([a, b]) => `[[${a} × ${b} = ${a * b}]] – אותו היקף כמו אחד המלבנים הנכונים, אבל שטח אחר.`)],
    };
  }
  if (level === 2) {
    if (chance(0.5)) {
      const A = pick([24, 36, 48, 60, 72]);
      const divs = Array.from({ length: A }, (_, i) => i + 1).filter((d) => A % d === 0 && d >= 2 && d <= A / 2);
      const a = pick(divs);
      const c = pick(divs.filter((d) => d !== a && d !== A / a));
      if (c === undefined) return lengthAreaQ(level);
      return {
        prompt: `למלבן אורך ${a} ס"מ ורוחב ${A / a} ס"מ. למלבן אחר יש **אותו שטח**, ואורך צלע אחת שלו ${c} ס"מ. מה אורך הצלע השנייה שלו?`,
        answer: { kind: 'number', value: A / c, unit: 'ס"מ' },
        hint: 'חשבו קודם את השטח של המלבן הראשון.',
        solution: [`שטח: [[${a} × ${A / a} = ${A}]] סמ"ר.`, `[[${A} : ${c} = ${A / c}]] ס"מ.`, 'שני מלבנים שונים – עם אותו שטח.'],
      };
    }
    const a = randInt(3, 9), b = randInt(3, 9), x = randInt(1, 5);
    return {
      prompt: `למלבן צלעות של ${a} ס"מ ו-${b} ס"מ. מאריכים את הצלע שאורכה ${a} ס"מ ב-${x} ס"מ, והצלע השנייה לא משתנה. **בכמה סמ"ר** גדל השטח?`,
      visual: { type: 'rect', w: a, h: b, unit: 'ס"מ' },
      answer: { kind: 'number', value: x * b, unit: 'סמ"ר' },
      hint: `נוספת "רצועה" של ${x} על ${b}.`,
      solution: [`לפני: [[${a} × ${b} = ${a * b}]]. אחרי: [[${a + x} × ${b} = ${(a + x) * b}]].`, `[[${(a + x) * b} - ${a * b} = ${x * b}]] סמ"ר (רצועה של [[${x} × ${b}]]).`],
    };
  }
  if (chance(0.5)) {
    const a = randInt(2, 8), b = randInt(2, 8), k = pick([2, 3]);
    const both = chance(0.5);
    return {
      prompt: both
        ? `למלבן צלעות של ${a} ס"מ ו-${b} ס"מ. מגדילים **את שתי הצלעות** פי ${k}. פי כמה גדל השטח?`
        : `למלבן צלעות של ${a} ס"מ ו-${b} ס"מ. מגדילים **צלע אחת** פי ${k}. פי כמה גדל השטח?`,
      answer: { kind: 'number', value: both ? k * k : k },
      hint: 'חשבו את השטח לפני ואחרי, וחלקו.',
      solution: both
        ? [`לפני: [[${a} × ${b} = ${a * b}]]. אחרי: [[${a * k} × ${b * k} = ${a * b * k * k}]].`, `[[${a * b * k * k} : ${a * b} = ${k * k}]] – פי ${k * k}, לא פי ${k}!`]
        : [`לפני: [[${a} × ${b} = ${a * b}]]. אחרי: [[${a * k} × ${b} = ${a * b * k}]].`, `[[${a * b * k} : ${a * b} = ${k}]] – פי ${k}.`],
    };
  }
  const A = pick([24, 36, 48, 60]);
  const pairs: [number, number][] = [];
  for (let a = 2; a * a <= A; a++) if (A % a === 0) pairs.push([a, A / a]);
  const [p1, p2] = shuffle(pairs);
  if (!p2) return lengthAreaQ(level);
  const per = (p: [number, number]) => 2 * (p[0] + p[1]);
  return {
    prompt: `לשני מלבנים אותו שטח, ${A} סמ"ר: ${rectName(...p1)} ו${rectName(...p2)}. מה ההפרש בין ההיקפים שלהם (בס"מ)?`,
    answer: { kind: 'number', value: Math.abs(per(p1) - per(p2)), unit: 'ס"מ' },
    hint: 'חשבו את ההיקף של כל מלבן.',
    solution: [`היקפים: [[${per(p1)}]] ו-[[${per(p2)}]] ס"מ.`, `ההפרש: [[${Math.abs(per(p1) - per(p2))}]] ס"מ – אותו שטח, היקף שונה.`],
  };
}

/* ---------------- ה. שטח פנים של תיבה ---------------- */

function boxQ(level: Level): Question {
  if (level <= 2) {
    const s = randInt(2, 10);
    return {
      prompt: `לקובייה צלע של ${s} ס"מ. מה שטח הפנים שלה (כל 6 הפאות יחד)?`,
      answer: { kind: 'number', value: 6 * s * s, unit: 'סמ"ר' },
      hint: 'לקובייה 6 פאות, וכל פאה היא ריבוע.',
      solution: [`פאה אחת: [[${s} × ${s} = ${s * s}]] סמ"ר.`, `6 פאות: [[6 × ${s * s} = ${6 * s * s}]] סמ"ר.`],
    };
  }
  const a = randInt(2, 10), b = randInt(2, 8), c = randInt(2, 6);
  const open = chance(0.35);
  const total = open ? a * b + 2 * (a * c + b * c) : 2 * (a * b + a * c + b * c);
  return {
    prompt: open
      ? `קופסה בצורת תיבה, **בלי מכסה**: אורך ${a} ס"מ, רוחב ${b} ס"מ וגובה ${c} ס"מ. כמה סמ"ר קרטון צריך כדי לבנות אותה?`
      : `לתיבה אורך ${a} ס"מ, רוחב ${b} ס"מ וגובה ${c} ס"מ. מה שטח הפנים שלה?`,
    answer: { kind: 'number', value: total, unit: 'סמ"ר' },
    hint: open ? 'יש תחתית אחת (בלי מכסה) ועוד 4 דפנות: שתיים מכל סוג.' : 'לתיבה 6 פאות: שלושה זוגות של מלבנים שווים.',
    solution: open
      ? [`תחתית: [[${a} × ${b} = ${a * b}]]`, `דפנות: [[2 × ${a} × ${c} + 2 × ${b} × ${c} = ${2 * (a * c + b * c)}]]`, `סך הכול: [[${a * b} + ${2 * (a * c + b * c)} = ${total}]] סמ"ר`]
      : [`[[${a} × ${b} = ${a * b}]] , [[${a} × ${c} = ${a * c}]] , [[${b} × ${c} = ${b * c}]]`, `כל אחד פעמיים: [[2 × (${a * b} + ${a * c} + ${b * c}) = ${total}]] סמ"ר`],
  };
}

const ang = (k: AngleKind) => (l: Level) => anglesQ(l, k);
const qd = (k: QuadsKind) => () => quadsQ(k);
const tr = (k: TriKind) => () => trianglesQ(k);
const ar = (k: AreaKind) => () => areaQ(k);

export const geometryTopics: Topic[] = [
  partsTopic({
    id: 'angles',
    unit: UNIT,
    title: 'זוויות ושושנת הרוחות',
    emoji: '📐',
    lesson: [
      { kind: 'text', text: 'זווית נמדדת ב**מעלות** (°). סיבוב שלם = 360°.' },
      { kind: 'visual', visual: { type: 'angle', degrees: 45, showArc: true }, caption: '**חדה** – פחות מ-90°' },
      { kind: 'visual', visual: { type: 'angle', degrees: 90, showArc: true }, caption: '**ישרה** – בדיוק 90° (כמו פינת דף)' },
      { kind: 'visual', visual: { type: 'angle', degrees: 130, showArc: true }, caption: '**קהה** – בין 90° ל-180°' },
      { kind: 'text', text: '**שטוחה** – 180°, נראית כמו קו ישר.' },
      { kind: 'visual', visual: { type: 'compass' }, caption: 'שושנת הרוחות: 4 כיוונים ראשיים ו-4 משניים. בין כל שניים סמוכים – 45°.' },
    ],
    parts: [
      {
        id: 'types',
        title: 'סוגי זוויות וסידור לפי גודל',
        levels: { 1: [ang('type')], 2: [orderAnglesQ] },
        lesson: [
          { kind: 'text', text: '**חדה** – פחות מ-90°. **ישרה** – בדיוק 90°. **קהה** – בין 90° ל-180°. **שטוחה** – 180°.' },
          { kind: 'visual', visual: { type: 'angle', degrees: 130, showArc: true }, caption: 'זווית קהה: גדולה מישרה, קטנה משטוחה' },
          { kind: 'text', text: 'כדי לסדר זוויות לפי גודל – כותבים לכל אחת כמה מעלות יש בה: חצי זווית ישרה = 45°, סיבוב שלם = 360°.' },
          { kind: 'tip', text: 'בדקו את עצמכם: איזו זווית גדולה יותר – זווית שטוחה או שלושה רבעים של סיבוב? (שלושה רבעים של סיבוב: 270°)' },
        ],
      },
      {
        id: 'estimate',
        title: 'אומדן זוויות וחישוב',
        levels: { 2: [ang('estimate')], 3: [ang('straight')] },
        lesson: [
          { kind: 'text', text: 'אומדים לפי זוויות מוכרות: 90° (פינת דף), חצי ממנה 45°, שליש ממנה 30°, ושני שלישים 60°.' },
          { kind: 'visual', visual: { type: 'angle', degrees: 60, showArc: true }, caption: 'בערך 60°: יותר מחצי ישרה, פחות מישרה' },
          { kind: 'text', text: 'שתי זוויות שיחד יוצרות קו ישר משלימות ל-180°: אם אחת 130°, השנייה [[180 - 130 = 50]]°.' },
          { kind: 'tip', text: 'בדקו את עצמכם: זווית אחת 75°, ויחד עם זווית שנייה הן יוצרות זווית שטוחה. כמה מעלות בשנייה? (התשובה: 105°)' },
        ],
      },
      {
        id: 'compass',
        title: 'שושנת הרוחות ומסלולי המראה',
        levels: { 2: [ang('compass')], 3: [ang('compass'), ang('runway')] },
        lesson: [
          { kind: 'visual', visual: { type: 'compass' }, caption: '4 כיוונים ראשיים ו-4 משניים. בין כל שניים סמוכים – 45°.' },
          { kind: 'text', text: 'סיבוב של 90° עם כיוון השעון מצפון מביא למזרח; 180° – לכיוון ההפוך.' },
          { kind: 'text', text: 'מסלול המראה נקרא לפי הזווית שלו עם הצפון בלי האפס האחרון: מסלול 09 פונה ל-90° (מזרח). בכיוון ההפוך מוסיפים 180°: מסלול 27.' },
          { kind: 'tip', text: 'בדקו את עצמכם: פונים לדרום ומסתובבים 90° עם כיוון השעון. לאן פונים? (התשובה: מערב)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'quadrilaterals',
    unit: UNIT,
    title: 'מרובעים וריצוף',
    emoji: '🔷',
    lesson: [
      { kind: 'visual', visual: { type: 'quad', kind: 'parallelogram' }, caption: '**מקבילית** – שני זוגות של צלעות מקבילות' },
      { kind: 'visual', visual: { type: 'quad', kind: 'rectangle' }, caption: '**מלבן** – מקבילית עם 4 זוויות ישרות' },
      { kind: 'visual', visual: { type: 'quad', kind: 'rhombus' }, caption: '**מעוין** – מקבילית עם 4 צלעות שוות' },
      { kind: 'visual', visual: { type: 'quad', kind: 'square' }, caption: '**ריבוע** – גם מלבן וגם מעוין!' },
      { kind: 'visual', visual: { type: 'quad', kind: 'trapezoid' }, caption: '**טרפז** – זוג אחד בלבד של צלעות מקבילות' },
      { kind: 'visual', visual: { type: 'quad', kind: 'kite' }, caption: '**דלתון** – שני זוגות של צלעות סמוכות שוות' },
      { kind: 'tip', text: '**קשרי הכלה**: כל ריבוע הוא מלבן, אבל לא כל מלבן הוא ריבוע.' },
      { kind: 'text', text: '**ריצוף**: מבין המצולעים המשוכללים, רק משולש שווה צלעות, ריבוע ומשושה משוכלל מרצפים משטח.' },
    ],
    parts: [
      {
        id: 'basics',
        title: 'אלכסונים, מקבילים ומאונכים, צלעות סמוכות ונגדיות',
        levels: { 1: [basicsQ], 2: [basicsQ], 3: [basicsQ] },
        lesson: [
          { kind: 'text', text: 'במרובע [[ABCD]] (הקדקודים לפי הסדר): **צלעות סמוכות** נפגשות בקדקוד ([[AB]] ו-[[BC]]). **צלעות נגדיות** – זו מול זו ([[AB]] ו-[[CD]]).' },
          { kind: 'text', text: '**אלכסון** מחבר שני קדקודים שאינם סמוכים: [[AC]] ו-[[BD]]. למרובע 2 אלכסונים.' },
          { kind: 'text', text: '**ישרים מקבילים** לא נפגשים לעולם. **ישרים מאונכים** נפגשים בזווית ישרה. במלבן צלעות נגדיות מקבילות, וצלעות סמוכות מאונכות.' },
          { kind: 'visual', visual: { type: 'quad', kind: 'rectangle' }, caption: 'מלבן: 2 זוגות של צלעות מקבילות, 4 זוויות ישרות' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה אלכסונים יש למחומש? (התשובה: 5)' },
        ],
      },
      {
        id: 'family',
        title: 'סוגי המרובעים וקשרי הכלה',
        levels: { 1: [qd('name')], 2: [qd('which')], 3: [qd('inclusion'), qd('family')] },
        lesson: [
          { kind: 'text', text: '**מקבילית** – שני זוגות צלעות מקבילות. **מלבן** – מקבילית עם 4 זוויות ישרות. **מעוין** – מקבילית עם 4 צלעות שוות. **ריבוע** – גם מלבן וגם מעוין. **טרפז** – זוג אחד בלבד של צלעות מקבילות. **דלתון** – שני זוגות של צלעות סמוכות שוות.' },
          { kind: 'visual', visual: { type: 'quad', kind: 'rhombus' }, caption: 'מעוין: 4 צלעות שוות – הוא גם מקבילית וגם דלתון' },
          { kind: 'text', text: '**קשרי הכלה**: כל ריבוע הוא מלבן, אבל לא כל מלבן הוא ריבוע. כל מעוין הוא מקבילית.' },
          { kind: 'tip', text: 'בדקו את עצמכם: האם כל מלבן הוא מקבילית? (כן: יש לו שני זוגות של צלעות מקבילות)' },
        ],
      },
      {
        id: 'symmetry',
        title: 'תכונות, אלכסונים וסימטריה',
        levels: { 2: [qd('tf'), symmetryQ], 3: [symmetryQ] },
        lesson: [
          { kind: 'text', text: '**ציר סימטריה** – קו שאם מקפלים לאורכו, שני החצאים מתלכדים. לריבוע 4 צירים, למלבן ולמעוין 2, לדלתון 1, ולמקבילית רגילה – אף אחד.' },
          { kind: 'visual', visual: { type: 'quad', kind: 'kite' }, caption: 'דלתון: ציר סימטריה אחד, לאורך אחד האלכסונים' },
          { kind: 'text', text: '**אלכסונים**: במלבן הם שווים. במעוין ובדלתון הם מאונכים. בכל מקבילית הם חוצים זה את זה.' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה צירי סימטריה יש למלבן שאינו ריבוע? (התשובה: 2 – האלכסונים אינם צירים)' },
        ],
      },
      {
        id: 'tiling',
        title: 'ריצוף ומצולעים משוכללים',
        levels: { 2: [tilingQ], 3: [qd('tiling'), tilingQ] },
        lesson: [
          { kind: 'text', text: '**מצולע משוכלל** – כל הצלעות שוות וכל הזוויות שוות: משולש שווה צלעות, ריבוע, משושה משוכלל...' },
          { kind: 'text', text: 'כדי לרצף בלי רווחים ובלי חפיפות, הזוויות שנפגשות בכל נקודה צריכות להשלים **360°**.' },
          { kind: 'example', text: 'משולשים: [[6 × 60 = 360]]. ריבועים: [[4 × 90 = 360]]. משושים: [[3 × 120 = 360]]. מחומשים: [[3 × 108 = 324]] – נשאר רווח.' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה ריבועים נפגשים בכל נקודה בריצוף בריבועים? (התשובה: 4)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'triangles-heights',
    unit: UNIT,
    title: 'משולשים וגבהים',
    emoji: '🔺',
    lesson: [
      { kind: 'text', text: 'לפי **צלעות**: שווה צלעות (3 שוות), שווה שוקיים (2 שוות), שונה צלעות.' },
      { kind: 'text', text: 'לפי **זוויות**: חד זוויות (כל הזוויות חדות), ישר זווית (זווית אחת ישרה), קהה זווית (זווית אחת קהה).' },
      { kind: 'visual', visual: { type: 'triangleHeight', apexX: 0.4, isHeight: true }, caption: '**גובה** – קטע מקדקוד, **מאונך** לצלע שמולו' },
      { kind: 'text', text: 'בכל משולש יש **3 גבהים**. במשולש ישר זווית – שניים מהם הם הניצבים. במשולש קהה זווית – שניים נופלים **מחוץ** למשולש.' },
      { kind: 'tip', text: 'גם במקבילית יש גובה: קטע מאונך בין שתי צלעות מקבילות.' },
    ],
    parts: [
      {
        id: 'types',
        title: 'סוגי משולשים',
        levels: { 1: [tr('sides'), tr('angles')] },
        lesson: [
          { kind: 'text', text: 'לפי **צלעות**: שווה צלעות (3 שוות), שווה שוקיים (2 שוות), שונה צלעות (אין שוות).' },
          { kind: 'text', text: 'לפי **זוויות**: מסתכלים על הזווית הגדולה ביותר. חדה – חד זוויות; ישרה – ישר זווית; קהה – קהה זווית.' },
          { kind: 'tip', text: 'בדקו את עצמכם: משולש עם זוויות 100°, 50°, 30° – איזה הוא? (קהה זווית)' },
        ],
      },
      {
        id: 'heights',
        title: 'גובה במשולש ובמקבילית',
        levels: { 2: [tr('isHeight'), tr('facts')] },
        lesson: [
          { kind: 'text', text: '**גובה** – קטע שיוצא מקדקוד ו**מאונך** לצלע שמולו (או להמשך שלה).' },
          { kind: 'visual', visual: { type: 'triangleHeight', apexX: 0.4, isHeight: true }, caption: 'הקו המקווקו יוצר זווית ישרה עם הצלע – זה גובה' },
          { kind: 'text', text: 'בכל משולש 3 גבהים. במשולש ישר זווית שניים מהם הם הניצבים; במשולש קהה זווית שניים נופלים מחוץ למשולש. במקבילית – גובה הוא קטע מאונך בין שתי צלעות מקבילות.' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה גבהים יש למשולש ישר זווית? (3 – ושניים מהם הם הניצבים)' },
        ],
      },
      {
        id: 'height-area',
        title: 'שטח לפי כל צלע והגובה אליה',
        levels: { 3: [tr('area')] },
        lesson: [
          { kind: 'text', text: 'את שטח המשולש אפשר לחשב לפי **כל** צלע, עם הגובה **אליה**: (צלע × הגובה אליה) : 2. התוצאה תמיד אותו שטח.' },
          { kind: 'example', text: 'צלע 12 וגובה אליה 5 – שטח [[(12 × 5) : 2 = 30]]. לצלע 10 הגובה הוא: [[30 × 2 : 10 = 6]].' },
          { kind: 'tip', text: 'בדקו את עצמכם: שטח משולש 24 סמ"ר, וצלע אחת 8 ס"מ. מה הגובה אליה? (התשובה: 6 ס"מ)' },
        ],
      },
    ],
  }),
  partsTopic({
    id: 'area-perimeter',
    unit: UNIT,
    title: 'שטח, היקף ומידות',
    emoji: '🟩',
    lesson: [
      { kind: 'text', text: '**היקף** – אורך המסגרת (ס"מ). **שטח** – כמה משטח הצורה מכסה (סמ"ר).' },
      { kind: 'visual', visual: { type: 'rect', w: 6, h: 4, unit: 'ס"מ' }, caption: 'מלבן: שטח [[6 × 4 = 24]] סמ"ר, היקף [[6 + 4 + 6 + 4 = 20]] ס"מ' },
      { kind: 'visual', visual: { type: 'parallelogram', base: 6, height: 4, side: 5, unit: 'ס"מ' }, caption: 'מקבילית: שטח = צלע × גובה = [[6 × 4 = 24]]' },
      { kind: 'visual', visual: { type: 'triangleArea', base: 6, height: 4, unit: 'ס"מ' }, caption: 'משולש: שטח = (צלע × גובה) : 2 = [[24 : 2 = 12]]' },
      { kind: 'text', text: 'יחידות שטח: [[1]] מ"ר = [[10,000]] סמ"ר. [[1]] דונם = [[1,000]] מ"ר. [[1]] סמ"ר = [[100]] ממ"ר.' },
      { kind: 'tip', text: 'צורה מורכבת – מפרקים למלבנים, או מחסירים חלק חסר ממלבן גדול.' },
    ],
    parts: [
      {
        id: 'rect',
        title: 'שטח והיקף של מלבן וריבוע',
        levels: { 1: [ar('rect')], 2: [ar('missing')], 3: [ar('square')] },
        lesson: [
          { kind: 'text', text: '**היקף** – סכום כל הצלעות (ס"מ). **שטח מלבן** – אורך × רוחב (סמ"ר).' },
          { kind: 'visual', visual: { type: 'rect', w: 6, h: 4, unit: 'ס"מ' }, caption: 'שטח [[6 × 4 = 24]] סמ"ר, היקף [[6 + 4 + 6 + 4 = 20]] ס"מ' },
          { kind: 'text', text: 'צלע חסרה: שטח : הצלע הידועה. לריבוע 4 צלעות שוות, לכן צלע = היקף : 4.' },
          { kind: 'tip', text: 'בדקו את עצמכם: היקף ריבוע 20 ס"מ. מה שטחו? (התשובה: 25 סמ"ר)' },
        ],
      },
      {
        id: 'para-tri',
        title: 'שטח מקבילית ומשולש',
        levels: { 2: [ar('para'), ar('tri')] },
        lesson: [
          { kind: 'text', text: '**מקבילית**: צלע × הגובה אליה (לא הצלע המשופעת!).' },
          { kind: 'visual', visual: { type: 'parallelogram', base: 6, height: 4, side: 5, unit: 'ס"מ' }, caption: '[[6 × 4 = 24]] סמ"ר' },
          { kind: 'text', text: '**משולש**: (צלע × הגובה אליה) : 2 – כי משולש הוא חצי ממקבילית. גם במשולש קהה זווית, כשהגובה בחוץ.' },
          { kind: 'tip', text: 'בדקו את עצמכם: משולש עם צלע 10 ס"מ וגובה אליה 7 ס"מ. מה שטחו? (התשובה: 35 סמ"ר)' },
        ],
      },
      {
        id: 'composite',
        title: 'צורות מורכבות',
        levels: { 2: [ar('L')], 3: [ar('L')] },
        lesson: [
          { kind: 'text', text: '**שטח**: מפרקים למלבנים ומחברים, או מחשבים מלבן גדול ומחסירים את החלק החסר.' },
          { kind: 'visual', visual: { type: 'lShape', W: 10, H: 8, cutW: 4, cutH: 3, unit: 'ס"מ' }, caption: '[[10 × 8 - 4 × 3 = 80 - 12 = 68]] סמ"ר' },
          { kind: 'text', text: '**היקף**: מוצאים את הצלעות החסרות ומחברים את כולן. בצורת "מדרגה" כמו זו – ההיקף שווה להיקף המלבן השלם.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה ההיקף של הצורה שלמעלה? (התשובה: [[2 × (10 + 8) = 36]] ס"מ)' },
        ],
      },
      {
        id: 'units',
        title: 'יחידות אורך ושטח',
        levels: { 1: [lengthUnitsQ], 2: [lengthUnitsQ], 3: [lengthUnitsQ, ar('units')] },
        lesson: [
          { kind: 'text', text: '**אורך**: 1 ק"מ = 1,000 מ\'. 1 מ\' = 100 ס"מ. 1 ס"מ = 10 מ"מ.' },
          { kind: 'example', text: '3 מ\' ו-45 ס"מ = [[300 + 45 = 345]] ס"מ. ובחזרה: 345 ס"מ = [[3.45]] מ\'.' },
          { kind: 'text', text: '**שטח**: 1 מ"ר = 10,000 סמ"ר (100 × 100). 1 סמ"ר = 100 ממ"ר (10 × 10). 1 דונם = 1,000 מ"ר.' },
          { kind: 'tip', text: 'בדקו את עצמכם: כמה מטרים הם 2 ק"מ ו-300 מ\'? (התשובה: 2,300)' },
        ],
      },
      {
        id: 'length-vs-area',
        title: 'אורך מול שטח; שינוי צלע',
        levels: { 1: [lengthAreaQ], 2: [lengthAreaQ], 3: [lengthAreaQ] },
        lesson: [
          { kind: 'text', text: 'היקף ושטח הם דברים שונים: למלבן [[6 × 6]] ולמלבן [[4 × 9]] אותו שטח (36 סמ"ר), אבל היקף שונה (24 ס"מ ו-26 ס"מ).' },
          { kind: 'text', text: '**שינוי צלע**: מגדילים צלע אחת פי 2 – השטח גדל פי 2. מגדילים **את שתי הצלעות** פי 2 – השטח גדל **פי 4**.' },
          { kind: 'visual', visual: { type: 'rect', w: 6, h: 3, unit: 'ס"מ' }, caption: '[[3 × 3 = 9]] ← [[6 × 3 = 18]] (פי 2) ← [[6 × 6 = 36]] (פי 4)' },
          { kind: 'tip', text: 'בדקו את עצמכם: למלבן 5 על 4 מוסיפים 2 ס"מ לצלע של 5. בכמה גדל השטח? (התשובה: [[2 × 4 = 8]] סמ"ר)' },
        ],
      },
      {
        id: 'box',
        title: 'שטח פנים של תיבה',
        levels: { 2: [boxQ], 3: [boxQ] },
        lesson: [
          { kind: 'text', text: '**שטח פנים** – סכום השטחים של כל הפאות. לתיבה 6 פאות מלבניות: 3 זוגות של פאות שוות.' },
          { kind: 'example', text: 'תיבה 5 × 3 × 2:', expression: '2 × (5 × 3 + 5 × 2 + 3 × 2) = 2 × (15 + 10 + 6) = 62' },
          { kind: 'text', text: '**קובייה** – כל 6 הפאות ריבועים שווים: שטח פנים = 6 × צלע × צלע. קופסה **בלי מכסה** – מוותרים על פאה אחת.' },
          { kind: 'tip', text: 'בדקו את עצמכם: מה שטח הפנים של קובייה שצלעה 3 ס"מ? (התשובה: [[6 × 9 = 54]] סמ"ר)' },
        ],
      },
    ],
  }),
];
