// Індекс сили й висновки «що робити далі» для вкладки «Прогрес». Лише розрахунки, без екрана.
import { Session, Workout } from './store';
import { GroupId, groups } from './theme';
import { addDays, best1RM, toDateKey, topWeight, weekStart, workSets } from './utils';
import { fmtW, getStepKg, num, tr, wUnit } from './i18n';

export type StrengthIndex = {
  /** Значення за кожен тиждень від першого тренування; 100 = старт */
  points: number[];
  now: number;
  /** Зміна за останні 4 тижні, у пунктах індексу */
  d30: number | null;
  /** Скільки вправ з вагою враховано */
  exercises: number;
};

type Pt = { date: string; v: number };

/** Значення вправи на дату: кращий із двох останніх записів (один слабкий день не валить індекс) */
function at(l: Pt[], to: string): number | null {
  let i = -1;
  for (let k = 0; k < l.length && l[k].date <= to; k++) i = k;
  if (i < 0) return null;
  return Math.max(l[i].v, i > 0 ? l[i - 1].v : 0);
}

/** Історія розрахункового максимуму по кожній вправі з вагою, від старих до нових */
function series(sessions: Session[]): Map<string, Pt[]> {
  const by = new Map<string, Pt[]>();
  for (const s of sessions) {
    const v = best1RM(s.sets);
    if (v > 0) by.set(s.exerciseId, [...(by.get(s.exerciseId) ?? []), { date: s.date, v }]);
  }
  for (const l of by.values()) l.sort((a, b) => (a.date < b.date ? -1 : 1));
  return by;
}

/**
 * Індекс сили: 100 на старті, далі щотижня множиться на середню зміну розрахункового максимуму
 * в усіх вправах з вагою. Нова вправа індекс не збиває: вона починає впливати з другого свого тижня.
 */
export function strengthIndex(sessions: Session[], now: Date = new Date()): StrengthIndex | null {
  const lists = [...series(sessions).values()];
  if (!lists.length) return null;
  const first = lists.reduce((m, l) => (l[0].date < m ? l[0].date : m), '9999');
  const start = weekStart(new Date(`${first}T12:00:00`));
  const end = weekStart(now);
  const weeks = Math.round((end.getTime() - start.getTime()) / (7 * 864e5)) + 1;
  if (weeks < 2) return null;

  const points: number[] = [100];
  let prev = lists.map((l) => at(l, toDateKey(addDays(start, 6))));
  for (let w = 1; w < weeks; w++) {
    const cur = lists.map((l) => at(l, toDateKey(addDays(start, w * 7 + 6))));
    const ratios: number[] = [];
    cur.forEach((c, i) => { if (c && prev[i]) ratios.push(c / prev[i]!); });
    const change = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 1;
    points.push(points[w - 1] * change);
    prev = cur;
  }
  const last = points[points.length - 1];
  const back = points.length > 4 ? points[points.length - 5] : null;
  return { points, now: Math.round(last), d30: back === null ? null : Math.round(last - back), exercises: lists.length };
}

export type Verdict = {
  kind: 'stall' | 'muscle' | 'regular' | 'drop' | 'grow';
  title: string;
  text: string;
  exerciseId?: string;
};

type Item = { id: string; last: Session; usesWeight: boolean; stalled: boolean; change: number; baseVal: number | null; lastVal: number };

/** Висновки простою мовою, найважливіше зверху; не більше трьох */
export function buildVerdicts(o: {
  items: Item[];
  sessions: Session[];
  workouts: Workout[];
  weeklyGoal: number;
  nameOf: (id: string) => string | undefined;
  groupOf: (id: string) => GroupId | undefined;
  index: StrengthIndex | null;
  now?: Date;
}): Verdict[] {
  const now = o.now ?? new Date();
  const out: Verdict[] = [];
  const recent = toDateKey(addDays(now, -21));

  // 1. Вправа стоїть: що конкретно зробити
  const stalled = o.items.filter((x) => x.stalled && x.last.date >= recent);
  for (const x of stalled.slice(0, 1)) {
    const name = o.nameOf(x.id);
    if (!name) continue;
    if (x.usesWeight) {
      const w = topWeight(x.last.sets);
      const step = getStepKg();
      const lighter = Math.max(step, Math.round((w * 0.9) / step) * step);
      out.push({
        kind: 'stall',
        exerciseId: x.id,
        title: tr("{0}: три тренування на {1} {2}", name, fmtW(w), wUnit()),
        text: tr("Зніми вагу до {0} {1} і зроби на 1–2 повтори більше в кожному підході. За два тижні повернись до {2} {1}.", fmtW(lighter), wUnit(), fmtW(w)),
      });
    } else {
      out.push({
        kind: 'stall',
        exerciseId: x.id,
        title: tr("{0}: три тренування без змін", name),
        text: tr("Додай один підхід або опускайся повільніше, на три рахунки. Так повтори знову підуть угору."),
      });
    }
  }

  // 2. Група м'язів, якій дістається мало
  const from = toDateKey(addDays(now, -27));
  const lately = o.sessions.filter((s) => s.date >= from);
  const days = new Set(lately.map((s) => s.date)).size;
  if (days >= 4) {
    const sets = new Map<GroupId, number>();
    for (const s of lately) {
      const g = o.groupOf(s.exerciseId);
      if (g) sets.set(g, (sets.get(g) ?? 0) + workSets(s.sets).length);
    }
    const main: GroupId[] = ['legs', 'back', 'chest', 'shoulders', 'arms'];
    const low = main.map((g) => ({ g, n: (sets.get(g) ?? 0) / 4 })).sort((a, b) => a.n - b.n)[0];
    if (low && low.n < 6) {
      const gName = groups.find((x) => x.id === low.g)?.name ?? '';
      out.push({
        kind: 'muscle',
        title: low.n === 0 ? tr("{0}: жодного підходу за 4 тижні", gName) : tr("{0}: лише {1} підх. на тиждень", gName, num(Math.round(low.n * 10) / 10)),
        text: tr("Для росту м'язу радять від 10 робочих підходів на тиждень. Додай одну вправу на цю групу в найближче тренування."),
      });
    }
  }

  // 3. Регулярність за два тижні
  const from14 = toDateKey(addDays(now, -13));
  const done = o.workouts.filter((w) => w.date >= from14 && o.sessions.some((s) => s.date === w.date)).length;
  const hadBefore = o.workouts.some((w) => w.date < from14);
  if (hadBefore && o.weeklyGoal > 0 && done < o.weeklyGoal * 2 * 0.6) {
    out.push({
      kind: 'regular',
      title: tr("За два тижні {0} з {1} тренувань", done, o.weeklyGoal * 2),
      text: tr("Регулярність дає більше, ніж будь-яка програма. Вибери в календарі день наступного тренування вже зараз."),
    });
  }

  // 4. Індекс падає
  if (o.index?.d30 != null && o.index.d30 <= -3) {
    out.push({
      kind: 'drop',
      title: tr("Індекс сили впав на {0}", Math.abs(o.index.d30)),
      text: tr("Після перерви чи хвороби це нормально і повернеться за пару тижнів. Якщо перерви не було, зроби легший тиждень і виспися."),
    });
  }

  // 5. Що росте найшвидше
  const best = o.items
    .filter((x) => x.change > 0 && x.baseVal && x.usesWeight)
    .sort((a, b) => b.change / b.baseVal! - a.change / a.baseVal!)[0];
  if (best && o.nameOf(best.id)) {
    out.push({
      kind: 'grow',
      exerciseId: best.id,
      title: tr("{0}: +{1} {2} за місяць", o.nameOf(best.id)!, fmtW(best.change), wUnit()),
      text: tr("Це росте найшвидше. Тримай той самий порядок вправ і додавай потроху."),
    });
  }

  return out.slice(0, 3);
}

export type GroupChange = { g: GroupId; name: string; pct: number; n: number };

/** Що рухає індекс: на скільки відсотків за 4 тижні змінилася сила в кожній групі м'язів */
export function groupChanges(sessions: Session[], groupOf: (id: string) => GroupId | undefined, now: Date = new Date()): GroupChange[] {
  const today = toDateKey(now);
  const back = toDateKey(addDays(now, -28));
  const acc = new Map<GroupId, number[]>();
  for (const [id, l] of series(sessions)) {
    const g = groupOf(id);
    const cur = at(l, today);
    const old = at(l, back);
    // вправа, яку не робили останні 6 тижнів, уже нічого не каже про теперішню силу
    if (!g || !cur || !old || l[l.length - 1].date < toDateKey(addDays(now, -42))) continue;
    acc.set(g, [...(acc.get(g) ?? []), cur / old]);
  }
  return groups
    .filter((x) => acc.has(x.id))
    .map((x) => {
      const r = acc.get(x.id)!;
      return { g: x.id, name: x.name, n: r.length, pct: Math.round((r.reduce((a, b) => a + b, 0) / r.length - 1) * 1000) / 10 };
    });
}

export type Status = { id: 'start' | 'pause' | 'grow' | 'hold' | 'drop' | 'irregular'; word: string; why: string; tone: 'good' | 'calm' | 'warn' };

/** Одне слово про те, що зараз відбувається, і причина поруч із ним */
export function trainingStatus(o: { index: StrengthIndex | null; sessions: Session[]; workouts: Workout[]; weeklyGoal: number; now?: Date }): Status | null {
  const now = o.now ?? new Date();
  if (!o.sessions.length) return null;
  const last = o.sessions.reduce((m, s) => (s.date > m ? s.date : m), '');
  const daysOff = Math.round((new Date(`${toDateKey(now)}T12:00:00`).getTime() - new Date(`${last}T12:00:00`).getTime()) / 864e5);
  const from14 = toDateKey(addDays(now, -13));
  const done = new Set(o.sessions.filter((s) => s.date >= from14).map((s) => s.date)).size;
  if (daysOff >= 10) {
    return { id: 'pause', tone: 'warn', word: tr("Пауза"), why: tr("Останнє тренування було {0} дн. тому. Перше після паузи зроби на 10 % легшим, сила повернеться швидко.", daysOff) };
  }
  if (!o.index || o.index.d30 === null) {
    return { id: 'start', tone: 'calm', word: tr("Розгін"), why: tr("Перші тижні індекс збирає точку відліку. Тренуйся як звик, порівняння з'явиться на п'ятому тижні.") };
  }
  const d = o.index.d30;
  if (d >= 2) {
    return { id: 'grow', tone: 'good', word: tr("Ростеш"), why: tr("Сила +{0} за 4 тижні, {1} тренувань за останні два. Нічого не міняй.", d, done) };
  }
  if (d <= -3) {
    return { id: 'drop', tone: 'warn', word: tr("Спад"), why: tr("Індекс {0} за 4 тижні. Найчастіше причина в недосипі або в завеликому навантаженні: зроби легший тиждень.", d) };
  }
  if (o.weeklyGoal > 0 && done < o.weeklyGoal * 2 * 0.6) {
    return { id: 'irregular', tone: 'warn', word: tr("Нерегулярно"), why: tr("За два тижні {0} з {1} тренувань. Сила тримається, але без регулярності не росте.", done, o.weeklyGoal * 2) };
  }
  return { id: 'hold', tone: 'calm', word: tr("Тримаєш форму"), why: tr("Сила на місці при регулярних тренуваннях. Щоб рости, додавай повтор або крок ваги там, де підходи даються легко.") };
}
