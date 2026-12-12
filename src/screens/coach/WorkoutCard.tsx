// Картка одного тренування клієнта: вправи, підходи, нотатка і розмова з клієнтом.
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { CommentThread } from '../../cloud/CommentThread';
import type { Comment } from '../../cloud/account';
import { DEMO_COACH, demoCoachProfile, demoComments } from '../../cloud/demoCoach';
import { Icon } from '../../components/Icon';
import { dayMark, Mark } from '../../components/Mark';
import { Tap } from '../../components/ui';
import { presetExercises } from '../../data/exercises';
import { toT, tr, tUnit } from '../../i18n';
import { alpha, colors } from '../../theme';
import { computePRs, fmtNum, fmtSets, formatDayShort, relativeDay, volume } from '../../utils';
import { Item, tplOf } from './digest';
import { p, SURFACE, SURFACE_HI } from './parts';

export function useExercises(it: Item) {
  return useMemo(() => {
    const all = [...presetExercises, ...(it.data?.customExercises ?? [])];
    return (id: string) => all.find((e) => e.id === id);
  }, [it.data]);
}

export function WorkoutCard({ it, date, compact, startOpen, gold }: { it: Item; date: string; compact?: boolean; startOpen?: boolean; gold?: boolean }) {
  const [open, setOpen] = useState(!!startOpen);
  const exById = useExercises(it);
  const data = it.data;
  const w = data?.workouts.find((x) => x.date === date);
  const prs = useMemo(() => new Set(computePRs(data?.sessions ?? []).filter((x) => x.date === date).map((x) => x.exerciseId)), [data, date]);
  if (!data || !w) return null;
  const t = tplOf(data, w.typeId);
  const ss = data.sessions.filter((x) => x.date === date);
  const tons = Math.round((ss.reduce((n, x) => n + volume(x.sets), 0) / 1000) * 10) / 10;
  const rows = compact ? ss.slice(0, 5) : ss;
  return (
    <View style={[s.card, gold && { borderColor: alpha(colors.accent, 0.6) }]}>
      <View style={s.head}>
        <Mark color={t.color} label={dayMark(t)} icon="check" size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.name} numberOfLines={1}>{t.id === 'free' ? tr("Вільне тренування") : t.name || t.short}</Text>
          <Text style={s.date} numberOfLines={1}>{formatDayShort(date)} · {relativeDay(date)}</Text>
        </View>
        {tons ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.tons}>{fmtNum(toT(tons))} {tUnit()}</Text>
            <Text style={s.tonsL}>{tr("піднято")}</Text>
          </View>
        ) : null}
      </View>
      <View style={s.rows}>
        {rows.map((x, i) => {
          const ex = exById(x.exerciseId);
          return (
            <View key={x.id} style={[s.row, i > 0 && s.rowLine]}>
              <Text style={s.exName} numberOfLines={1}>{ex?.name ?? x.exerciseId}</Text>
              {prs.has(x.exerciseId) ? <View style={s.pr}><Text style={s.prText}>{tr("рекорд")}</Text></View> : null}
              <Text style={s.sets} numberOfLines={1}>{fmtSets(x.sets, ex?.timed)}</Text>
            </View>
          );
        })}
      </View>
      {compact && ss.length > rows.length ? <Text style={[p.small, { marginTop: 6 }]}>{tr("і ще {0}", ss.length - rows.length)}</Text> : null}
      {w.note ? <Text style={s.note}>«{w.note}»</Text> : null}
      {it.kind === 'app' ? (
        <>
          <Tap onPress={() => setOpen(!open)} style={s.cBtn} accessibilityRole="button">
            <Icon name="message" size={14} color={colors.ink} />
            <Text style={s.cBtnText}>{open ? tr("Сховати коментарі") : tr("Коментарі")}</Text>
          </Tap>
          {open ? <View style={{ marginTop: 10 }}>{DEMO_COACH ? <DemoThread athleteId={it.id} name={it.name} day={date} /> : <CommentThread athleteId={it.id} day={date} compact />}</View> : null}
        </>
      ) : null}
    </View>
  );
}

/** Розмова в прикладі: живе лише на екрані */
function DemoThread({ athleteId, name, day }: { athleteId: string; name: string; day: string }) {
  const [items, setItems] = useState<Comment[]>(() => demoComments(athleteId, day));
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    setItems((l) => [...l, { id: `n${l.length}`, athlete_id: athleteId, author_id: demoCoachProfile.id, day, exercise_id: null, body: text.trim(), created_at: new Date().toISOString() }]);
    setText('');
  };
  return (
    <View style={{ gap: 8 }}>
      {items.map((c) => {
        const mine = c.author_id === demoCoachProfile.id;
        return (
          <View key={c.id} style={[s.msg, mine ? { backgroundColor: SURFACE_HI, marginLeft: 32 } : { backgroundColor: 'rgba(236,234,228,0.07)', marginRight: 32 }]}>
            <Text style={[s.author, !mine && { color: colors.accent }]}>{mine ? demoCoachProfile.display_name : name}</Text>
            <Text style={s.body}>{c.body}</Text>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <TextInput value={text} onChangeText={setText} placeholder={tr("Написати коментар")} placeholderTextColor={colors.faint} multiline style={s.input} accessibilityLabel={tr("Коментар")} />
        <Tap onPress={send} disabled={!text.trim()} style={[s.send, !text.trim() && { opacity: 0.4 }]} accessibilityLabel={tr("Надіслати")}>
          <Icon name="send" size={18} color={colors.bg} />
        </Tap>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: '800' },
  date: { color: colors.muted, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  tons: { color: colors.ink, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tonsL: { color: colors.faint, fontSize: 11, marginTop: 1 },
  rows: { marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 },
  rowLine: { borderTopWidth: 1, borderTopColor: alpha(colors.accent, 0.08) },
  exName: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1, minWidth: 0 },
  sets: { color: colors.muted, fontSize: 13, fontVariant: ['tabular-nums'], flexShrink: 1, maxWidth: '50%', textAlign: 'right' },
  pr: { height: 18, paddingHorizontal: 7, borderRadius: 9, justifyContent: 'center', backgroundColor: colors.accent },
  prText: { color: colors.onAccent, fontSize: 10, fontWeight: '800' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19, fontStyle: 'italic', marginTop: 10 },
  cBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: colors.hair, marginTop: 12 },
  cBtnText: { color: colors.ink, fontSize: 12.5, fontWeight: '700' },
  msg: { padding: 12, borderRadius: 14, gap: 4 },
  author: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  body: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 14, backgroundColor: SURFACE_HI, color: colors.ink, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
