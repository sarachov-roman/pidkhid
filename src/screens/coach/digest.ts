// Кабінет тренера: зріз по клієнту, статус і стрічка тренувань. Лише розрахунки, без екрана.
import type { AthleteInfo, Client } from '../../cloud/account';
import { DayTemplate, defaultTemplates, freeDay, templateById } from '../../data/templates';
import { tr } from '../../i18n';
import { serviceOf } from '../../service';
import type { Data, Workout } from '../../store';
import { addDays, computePRs, fromDateKey, PREvent, toDateKey, volume, weekStart, workSets } from '../../utils';

/** Клієнт у списку: з власним акаунтом (app) або той, кого тренер веде сам (own, «паперовий») */
export type Item = {
  kind: 'app' | 'own';
  id: string;
  name: string;
  avatar: string | null;
  email: string | null;
  data: Data | null;
  /** коли записи востаннє оновились, мс; 0 — невідомо */
  syncedAt: number;
  a?: AthleteInfo;
  c?: Client;
};

export const fromAthlete = (a: AthleteInfo): Item => ({
  kind: 'app', id: a.profile.id, name: a.profile.display_name || a.profile.email || tr("Клієнт"), avatar: a.profile.avatar ?? null,
  email: a.profile.email, data: a.data, syncedAt: a.updatedAt || a.data?.updatedAt || 0, a,
});
export const fromClient = (c: Client): Item => ({
  kind: 'own', id: c.id, name: c.name, avatar: c.avatar, email: null, data: c.data, syncedAt: Date.parse(c.updated_at) || 0, c,
});

export const tplOf = (data: Data | null, id: string): DayTemplate => {
  const own = (data?.program && data.program.length ? data.program : defaultTemplates).find((t) => t.id === id);
  if (own) return own;
  const past = data?.pastDays?.find((t) => t.id === id);
  if (past) return past;
  const any = templateById(id);
  return any.id === id ? any : freeDay;
};

export type StatusId = 'ok' | 'quiet' | 'skipping' | 'new';
export type Digest = {
  /** Дні, коли справді були підходи; від нових до старих */
  workouts: Workout[];
  last?: Workout;
  daysSince: number | null;
  week: number;
  goal: number;
  /** Тренувань за минулий тиждень і за позаминулий */
  prevWeeks: [number, number];
  bestPRs: PREvent[];
  newPRs: PREvent[];
  month: number;
  tons: number;
  trainedToday: boolean;
  /** тижнів поспіль хоч з одним тренуванням */
  streak: number;
  status: StatusId;
};

const dayDiff = (a: string, b: string) => Math.round((fromDateKey(a).getTime() - fromDateKey(b).getTime()) / 86400000);

/**
 * Статус клієнта, одне правило на весь кабінет:
 *  «Новий»     — ще жодного тренування;
 *  «Затих»     — 7 і більше днів без тренування;
 *  «Пропускає» — два минулі тижні поспіль менше за тижневу ціль (і почав не пізніше позаминулого тижня);
 *  «На ходу»   — усе інше.
 */
export function statusOf(o: { total: number; daysSince: number | null; goal: number; prevWeeks: [number, number]; firstDate?: string; now?: Date }): StatusId {
  if (!o.total || o.daysSince === null) return 'new';
  if (o.daysSince >= 7) return 'quiet';
  const twoBack = toDateKey(addDays(weekStart(o.now ?? new Date()), -14));
  const started = !!o.firstDate && o.firstDate < toDateKey(addDays(fromDateKey(twoBack), 7));
  if (started && o.goal > 0 && o.prevWeeks[0] < o.goal && o.prevWeeks[1] < o.goal) return 'skipping';
  return 'ok';
}

export const needsAttention = (s: StatusId) => s === 'quiet' || s === 'skipping';

export function statusLabel(s: StatusId): string {
  if (s === 'quiet') return tr("Затих");
  if (s === 'skipping') return tr("Пропускає");
  if (s === 'new') return tr("Новий");
  return tr("На ходу");
}

/** Короткий зріз по клієнту для списку й сторінки */
export function digest(d: Data | null, now: Date = new Date()): Digest {
  const today = toDateKey(now);
  const ws = weekStart(now);
  const wk = toDateKey(ws);
  const wk1 = toDateKey(addDays(ws, -7));
  const wk2 = toDateKey(addDays(ws, -14));
  const d7 = toDateKey(addDays(now, -7));
  const d30 = toDateKey(addDays(now, -30));
  const done = new Set((d?.sessions ?? []).filter((s) => workSets(s.sets).length).map((s) => s.date));
  const workouts = d ? d.workouts.filter((w) => done.has(w.date) && w.date <= today).sort((x, y) => (x.date < y.date ? 1 : -1)) : [];
  const last = workouts[0];
  const daysSince = last ? dayDiff(today, last.date) : null;
  const week = workouts.filter((w) => w.date >= wk).length;
  const goal = d?.settings?.weeklyGoal || 3;
  const prevWeeks: [number, number] = [
    workouts.filter((w) => w.date >= wk1 && w.date < wk).length,
    workouts.filter((w) => w.date >= wk2 && w.date < wk1).length,
  ];
  const prs = d ? computePRs(d.sessions) : [];
  const seen = new Set<string>();
  const bestPRs = prs.filter((p) => (seen.has(p.exerciseId) ? false : (seen.add(p.exerciseId), true)));
  const newPRs = bestPRs.filter((p) => p.date >= d7);
  const month = workouts.filter((w) => w.date >= d30).length;
  const tons = d ? d.sessions.filter((s) => s.date >= d30).reduce((n, s) => n + volume(s.sets), 0) / 1000 : 0;
  const days = workouts.map((w) => w.date).reverse();
  const streak = days.length ? serviceOf(days, goal).streak : 0;
  const status = statusOf({ total: workouts.length, daysSince, goal, prevWeeks, firstDate: days[0], now });
  return { workouts, last, daysSince, week, goal, prevWeeks, bestPRs, newPRs, month, tons, trainedToday: daysSince === 0, streak, status };
}

export type Entry = { it: Item; g: Digest; /** Нові відповіді клієнта в коментарях, яких тренер ще не відкривав */ unread?: number };

/** Спершу ті, кому потрібна увага (хто мовчить найдовше), далі нові, далі решта за свіжістю */
export function sortEntries(list: Entry[]): Entry[] {
  const rank = (s: StatusId) => (s === 'quiet' ? 0 : s === 'skipping' ? 1 : s === 'new' ? 2 : 3);
  return [...list].sort((a, b) => {
    const r = rank(a.g.status) - rank(b.g.status);
    if (r) return r;
    const da = a.g.daysSince ?? 0;
    const db = b.g.daysSince ?? 0;
    if (a.g.status === 'quiet') return db - da;
    if (da !== db) return da - db;
    return a.it.name.localeCompare(b.it.name);
  });
}

/** «сьогодні», «вчора», «5 днів тому», «2 тижні тому» */
export function agoLabel(days: number | null): string {
  if (days === null) return tr("тренувань ще не було");
  if (days <= 0) return tr("сьогодні");
  if (days === 1) return tr("вчора");
  if (days < 14) return tr("{0} дн. тому", days);
  if (days < 60) return tr("{0} тижн. тому", Math.floor(days / 7));
  return tr("{0} міс. тому", Math.floor(days / 30));
}

/** Коли записи клієнта востаннє оновились: «щойно», «3 год тому», «вчора», «12 дн. тому» */
export function syncLabel(ms: number, now: number = Date.now()): string | null {
  if (!ms) return null;
  const min = Math.max(0, Math.round((now - ms) / 60000));
  if (min < 2) return tr("щойно");
  if (min < 60) return tr("{0} хв тому", min);
  if (min < 60 * 24) return tr("{0} год тому", Math.round(min / 60));
  return agoLabel(Math.round(min / 1440));
}

export type FeedRow = { it: Item; date: string; tpl: DayTemplate; tons: number; exercises: number; prs: number; at: number };

/** Останні тренування всіх клієнтів, від найновіших */
export function buildFeed(list: Entry[], limit = 10): FeedRow[] {
  const rows: FeedRow[] = [];
  for (const { it, g } of list) {
    if (!it.data) continue;
    const prs = computePRs(it.data.sessions);
    for (const w of g.workouts.slice(0, limit)) {
      const ss = it.data.sessions.filter((s) => s.date === w.date);
      rows.push({
        it, date: w.date, tpl: tplOf(it.data, w.typeId),
        tons: ss.reduce((n, s) => n + volume(s.sets), 0) / 1000,
        exercises: ss.length,
        prs: new Set(prs.filter((p) => p.date === w.date).map((p) => p.exerciseId)).size,
        at: w.finishedAt ?? w.endedAt ?? 0,
      });
    }
  }
  return rows.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.at - a.at)).slice(0, limit);
}
