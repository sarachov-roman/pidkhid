// Приклад кабінету тренера для перевірки екрана без входу (EXPO_PUBLIC_DEMO_COACH=1).
// У звичайній збірці нічого з цього не викликається.
import { demoSessions } from '../data/demo';
import { Data, migrate, Session } from '../store';
import { addDays, toDateKey, uid } from '../utils';
import type { AthleteInfo, Client, Comment, Profile } from './account';

export const DEMO_COACH = process.env.EXPO_PUBLIC_DEMO_COACH === '1';

/** ?coach=empty — тренер без клієнтів, ?coach=promo — екран для того, хто ще не тренер */
export function demoCoachMode(): 'full' | 'empty' | 'promo' {
  try {
    const q = String((globalThis as any).location?.search ?? '');
    if (q.includes('coach=empty')) return 'empty';
    if (q.includes('coach=promo')) return 'promo';
  } catch { /* не веб */ }
  return 'full';
}

export const demoCoachProfile: Profile = { id: 'demo-coach', email: 'coach@virtus.app', display_name: 'Роман', is_coach: true, coach_code: 'K7M2QX' };

/**
 * Історія клієнта з прикладу: беремо готові тренування й розкладаємо їх на потрібні дні
 * (offsets — скільки днів тому було кожне, від найсвіжішого), вагу множимо на scale.
 */
function history(offsets: number[], scale: number): Session[] {
  const base = demoSessions();
  const dates = [...new Set(base.map((s) => s.date))].sort().reverse();
  const out: Session[] = [];
  offsets.forEach((off, i) => {
    const src = dates[i];
    if (!src) return;
    const date = toDateKey(addDays(new Date(), -off));
    for (const s of base.filter((x) => x.date === src)) {
      out.push({ id: uid(), exerciseId: s.exerciseId, date, sets: s.sets.map((x) => ({ ...x, weight: Math.round((x.weight * scale) / 2.5) * 2.5 })) });
    }
  });
  return out;
}

/** Кожні 7 днів ті самі дні: тижнева ціль тримається за будь-якого дня тижня */
const weekly = (first: number[], weeks: number) => Array.from({ length: weeks }, (_, w) => first.map((d) => d + w * 7)).flat();

function make(o: { offsets: number[]; scale: number; goal: number; programName?: string; bw?: number[]; note?: string }): Data {
  const d = migrate({
    sessions: history(o.offsets, o.scale),
    settings: { weeklyGoal: o.goal },
    programName: o.programName,
    bodyweight: (o.bw ?? []).map((kg, i) => ({ date: toDateKey(addDays(new Date(), -i * 7)), kg })),
  });
  if (o.note && d.workouts.length) {
    const last = [...d.workouts].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    last.note = o.note;
  }
  return { ...d, updatedAt: Date.now() };
}

const prof = (id: string, name: string, email: string): Profile => ({ id, email, display_name: name, is_coach: false, coach_code: null });
const ago = (h: number) => Date.now() - h * 3600000;

export function demoAthletes(): AthleteInfo[] {
  return [
    { profile: prof('demo-a1', 'Олена Коваль', 'olena@example.com'), updatedAt: ago(1), data: make({ offsets: weekly([0, 2, 4], 5), scale: 0.6, goal: 3, programName: 'Верх і низ', bw: [61.2, 61.6, 62.1, 62.4, 63], note: 'Присід пішов легко, наступного разу додам.' }) },
    { profile: prof('demo-a2', 'Максим Бойко', 'max@example.com'), updatedAt: ago(24 * 12), data: make({ offsets: weekly([12, 14, 16], 4), scale: 1.1, goal: 3, programName: 'Сила 3 дні' }) },
    { profile: prof('demo-a3', 'Дмитро Шевчук', 'dmytro@example.com'), updatedAt: ago(20), data: make({ offsets: weekly([1, 3, 5], 5), scale: 1.25, goal: 3, bw: [88.4, 88.9, 89.5, 90.2] }) },
  ];
}

const client = (id: string, name: string, code: string, note: string | null, hours: number, data: Data | null): Client => ({
  id, name, avatar: null, note, data, updated_at: new Date(ago(hours)).toISOString(), invite_code: code, claimed_by: null,
});

export function demoClients(): Client[] {
  return [
    client('demo-c1', 'Ірина Савчук', 'INV-4821', 'Болить ліве плече: без жиму над головою. Мета до літа: мінус 5 кг.', 72, make({ offsets: [3, 9, 15, 23, 30], scale: 0.5, goal: 4, programName: 'Фулбоді' })),
    client('demo-c2', 'Андрій Мельник', 'INV-7305', null, 30, null),
    client('demo-c3', 'Наталя Гриценко', 'INV-1946', 'Тренується вранці, вт і пт.', 48, make({ offsets: weekly([2, 5], 5), scale: 0.55, goal: 2, bw: [57.8, 58, 58.3] })),
  ];
}

/** Розмова під тренуванням у прикладі */
export function demoComments(athleteId: string, day: string): Comment[] {
  const at = (h: number) => new Date(new Date(`${day}T12:00:00`).getTime() + h * 3600000).toISOString();
  return [
    { id: `${athleteId}-${day}-1`, athlete_id: athleteId, author_id: athleteId, day, exercise_id: null, body: 'Останній підхід у присіді дався важко, коліна трохи зводило.', created_at: at(7) },
    { id: `${athleteId}-${day}-2`, athlete_id: athleteId, author_id: demoCoachProfile.id, day, exercise_id: null, body: 'Залиш цю вагу ще на тиждень і стеж за колінами. Усе інше добре.', created_at: at(9) },
  ];
}
