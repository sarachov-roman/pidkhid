// Служба: тижні в строю, «відпустка» (заморозка серії) і тріумфи місяців.
// Усе рахується з історії тренувань, окремо нічого не зберігаємо.
import { useMemo } from 'react';
import { useStore } from './store';
import { addDays, toDateKey, weekStart, workSets } from './utils';

export type Honor = 'triumph' | 'ovation';
export type Service = {
  /** тижнів, де виконано тижневу ціль (це й є ранг) */
  hits: number;
  /** відпусток у запасі, 0–2 */
  bank: number;
  /** тижні, які закрила відпустка */
  frozen: Set<string>;
  /** тижнів поспіль хоч з одним тренуванням (відпустка серію не рве) */
  streak: number;
  /** до наступної відпустки лишилось тижнів у строю */
  toNext: number;
  /** місяці, де кожен тиждень у строю: тріумф; з однією відпусткою: овація */
  honors: Map<string, Honor>;
  /** цей тиждень уже в строю: саме зараз ранг і міг вирости */
  nowHit: boolean;
};

export const BANK_MAX = 2;
export const BANK_EVERY = 4;

export function serviceOf(days: string[], goal: number): Service {
  const perWeek = new Map<string, number>();
  for (const d of days) {
    const k = toDateKey(weekStart(new Date(`${d}T12:00:00`)));
    perWeek.set(k, (perWeek.get(k) ?? 0) + 1);
  }
  const frozen = new Set<string>();
  const honors = new Map<string, Honor>();
  let hits = 0, bank = 0, streak = 0, sinceBank = 0;
  if (!perWeek.size) return { hits, bank, frozen, streak, toNext: BANK_EVERY, honors, nowHit: false };
  const first = [...perWeek.keys()].sort()[0];
  const nowK = toDateKey(weekStart(new Date()));
  let w = weekStart(new Date(`${first}T12:00:00`));
  for (let i = 0; i < 800; i++) {
    const k = toDateKey(w);
    if (k > nowK) break;
    const n = perWeek.get(k) ?? 0;
    if (n >= goal) {
      hits++;
      streak++;
      if (bank < BANK_MAX) {
        sinceBank++;
        if (sinceBank >= BANK_EVERY) { bank++; sinceBank = 0; }
      }
    } else if (n > 0) streak++;
    else if (k !== nowK) {
      if (bank > 0) { bank--; frozen.add(k); } else streak = 0;
    }
    w = addDays(w, 7);
  }
  // місяці, що вже скінчились: усі їхні тижні (за понеділком) мають бути в строю
  let m = new Date(Number(first.slice(0, 4)), Number(first.slice(5, 7)) - 1, 1);
  for (let i = 0; i < 240; i++) {
    const next = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    const weeks: string[] = [];
    let d = weekStart(m);
    if (d < m) d = addDays(d, 7);
    for (; d < next; d = addDays(d, 7)) weeks.push(toDateKey(d));
    if (!weeks.length || weeks[weeks.length - 1] >= nowK) break;
    if (weeks[0] >= first) {
      const miss = weeks.filter((k) => (perWeek.get(k) ?? 0) < goal);
      const ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
      if (!miss.length) honors.set(ym, 'triumph');
      else if (miss.length === 1 && frozen.has(miss[0])) honors.set(ym, 'ovation');
    }
    m = next;
  }
  return { hits, bank, frozen, streak, toNext: bank >= BANK_MAX ? 0 : BANK_EVERY - sinceBank, honors, nowHit: (perWeek.get(nowK) ?? 0) >= goal };
}

export function useService(): Service {
  const { sessions, settings } = useStore();
  return useMemo(() => {
    const days = [...new Set(sessions.filter((s) => workSets(s.sets).length).map((s) => s.date))].sort();
    return serviceOf(days, settings.weeklyGoal || 3);
  }, [sessions, settings.weeklyGoal]);
}
