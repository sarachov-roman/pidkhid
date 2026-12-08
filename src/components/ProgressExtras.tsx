// Додаткові блоки «Прогресу»: що рухає індекс за групами м'язів і карта відновлення
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { musclesOf } from './ExerciseArt';
import { Muscle, MuscleMap, muscleName } from './MuscleMap';
import { GroupChange } from '../progressIndex';
import { useStore } from '../store';
import { alpha, colors } from '../theme';
import { toDateKey, workSets } from '../utils';
import { num, tr } from '../i18n';

/** Смужки від нуля: ліворуч група ослабла, праворуч посилилась */
export function GroupDrivers({ list, style }: { list: GroupChange[]; style?: any }) {
  if (list.length < 2) return null;
  const max = Math.max(5, ...list.map((x) => Math.abs(x.pct)));
  return (
    <View style={[st.card, style]}>
      {list.map((x) => {
        const w = (Math.abs(x.pct) / max) * 50;
        const up = x.pct > 0;
        const color = x.pct === 0 ? colors.faint : up ? colors.accent : colors.down;
        return (
          <View key={x.g} style={st.dRow}>
            <Text style={st.dName} numberOfLines={1}>{x.name}</Text>
            <View style={st.dTrack}>
              <View style={st.dZero} />
              <View style={[st.dBar, { width: `${Math.max(1.5, w)}%`, backgroundColor: color }, up ? { left: '50%' } : { right: '50%' }]} />
            </View>
            <Text style={[st.dVal, { color }]}>{x.pct > 0 ? '+' : ''}{num(x.pct)} %</Text>
          </View>
        );
      })}
      <Text style={st.hint}>{tr("Зміна розрахункового максимуму за 4 тижні, у середньому по вправах групи.")}</Text>
    </View>
  );
}

const ALL: Muscle[] = ['chest', 'delts', 'triceps', 'biceps', 'forearms', 'abs', 'lats', 'midBack', 'traps', 'lowerBack', 'glutes', 'quads', 'hamstrings', 'calves'];
const HOUR = 36e5;

/** Скільки відсотків м'яз відновився після останніх тренувань: що більше підходів, то довше */
function useRecovery() {
  const { sessions, workouts, exerciseById } = useStore();
  return useMemo(() => {
    const now = Date.now();
    const from = toDateKey(new Date(now - 5 * 24 * HOUR));
    // навантаження на м'яз за кожен день
    const load = new Map<string, Map<Muscle, number>>();
    for (const s of sessions) {
      if (s.date < from) continue;
      const ex = exerciseById(s.exerciseId);
      const n = workSets(s.sets).length;
      if (!ex || !n) continue;
      const day = load.get(s.date) ?? new Map<Muscle, number>();
      const mu = musclesOf(ex);
      for (const m of mu.p) day.set(m, (day.get(m) ?? 0) + n);
      for (const m of mu.s) if (!mu.p.includes(m)) day.set(m, (day.get(m) ?? 0) + n * 0.5);
      load.set(s.date, day);
    }
    const out = new Map<Muscle, { pct: number; left: number }>();
    for (const m of ALL) out.set(m, { pct: 1, left: 0 });
    for (const [date, day] of load) {
      const w = workouts.find((x) => x.date === date);
      const end = w?.finishedAt ?? w?.endedAt ?? new Date(`${date}T19:00:00`).getTime();
      const since = Math.max(0, (now - end) / HOUR);
      for (const [m, sets] of day) {
        const need = Math.min(96, 30 + 6 * sets);
        const pct = Math.min(1, since / need);
        const cur = out.get(m);
        // м'язи, яких немає на схемі (наприклад, шия), пропускаємо
        if (cur && pct < cur.pct) out.set(m, { pct, left: Math.max(0, need - since) });
      }
    }
    return { map: out, any: load.size > 0 };
  }, [sessions, workouts, exerciseById]);
}

const leftText = (h: number) => (h <= 20 ? tr("до вечора чи ранку") : h <= 36 ? tr("ще близько доби") : tr("ще {0} дн.", Math.round(h / 24)));

export function RecoveryCard({ style }: { style?: any }) {
  const { map, any } = useRecovery();
  const ready = ALL.filter((m) => map.get(m)!.pct >= 0.9);
  const mid = ALL.filter((m) => { const p = map.get(m)!.pct; return p >= 0.5 && p < 0.9; });
  const tired = ALL.filter((m) => map.get(m)!.pct < 0.5);
  const names = (l: Muscle[]) => l.map(muscleName).join(', ');
  const longest = (l: Muscle[]) => Math.max(0, ...l.map((m) => map.get(m)!.left));
  return (
    <View style={[st.card, style]}>
      <View style={st.rec}>
        <MuscleMap primary={ready} secondary={mid} color={colors.accent} height={170} legend={false} />
        <View style={{ flex: 1, minWidth: 150, gap: 10 }}>
          {!any ? <Text style={st.line}>{tr("За останні п'ять днів тренувань не було: усі м'язи свіжі.")}</Text> : null}
          {tired.length ? (
            <View style={st.leg}>
              <View style={[st.sw, { backgroundColor: 'rgba(255,255,255,0.16)' }]} />
              <Text style={st.line}><Text style={st.head}>{tr("Втомлені")}</Text> ({leftText(longest(tired))}): {names(tired)}</Text>
            </View>
          ) : null}
          {mid.length ? (
            <View style={st.leg}>
              <View style={[st.sw, { backgroundColor: alpha(colors.accent, 0.42) }]} />
              <Text style={st.line}><Text style={st.head}>{tr("Відновлюються")}</Text> ({leftText(longest(mid))}): {names(mid)}</Text>
            </View>
          ) : null}
          {any && ready.length ? (
            <View style={st.leg}>
              <View style={[st.sw, { backgroundColor: colors.accent }]} />
              <Text style={st.line}><Text style={st.head}>{tr("Готові")}</Text>: {ready.length === ALL.length ? tr("усі м'язи") : names(ready)}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Text style={st.hint}>{tr("Оцінка за кількістю підходів і часом після тренування. Це орієнтир, а не заборона: слухай тіло.")}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { marginHorizontal: 16, padding: 16, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, gap: 12 },
  dRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 26 },
  dName: { width: 70, color: colors.ink, fontSize: 14, fontWeight: '700' },
  dTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' },
  dZero: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.25)' },
  dBar: { position: 'absolute', top: 0, bottom: 0, borderRadius: 5 },
  dVal: { width: 62, textAlign: 'right', fontSize: 14, fontWeight: '800' },
  hint: { color: colors.faint, fontSize: 12, lineHeight: 17 },
  rec: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  leg: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  sw: { width: 12, height: 12, borderRadius: 4, marginTop: 4 },
  line: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 19 },
  head: { color: colors.ink, fontWeight: '800' },
});
