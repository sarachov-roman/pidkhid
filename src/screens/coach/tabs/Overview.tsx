// Вкладка «Огляд»: цей тиждень проти цілі, останнє тренування, 30 днів і нотатка тренера.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Tap } from '../../../components/ui';
import { toT, tr, tUnit } from '../../../i18n';
import { kv } from '../../../kv';
import { alpha, colors } from '../../../theme';
import { addDays, fmtNum, toDateKey, weekStart } from '../../../utils';
import { Entry } from '../digest';
import { Caps, GhostButton, p, Panel, Stat, SURFACE_HI, usePhone } from '../parts';
import type { CoachData } from '../useCoachData';
import { WorkoutCard } from '../WorkoutCard';

const NOTES_KEY = 'virtus-coach-notes';
const readNotes = (): Record<string, string> => {
  try { return JSON.parse(kv.get(NOTES_KEY) ?? '{}') ?? {}; } catch { return {}; }
};

const letters = () => [tr("Пн"), tr("Вт"), tr("Ср"), tr("Чт"), tr("Пт"), tr("Сб"), tr("Нд")];

export function Overview({ e, coach, onDay, onAll }: { e: Entry; coach: CoachData; onDay: (date: string) => void; onAll: () => void }) {
  const phone = usePhone();
  const { it, g } = e;
  const today = toDateKey();
  const ws = weekStart(new Date());
  const done = new Set(g.workouts.map((w) => w.date));
  const left = Math.max(0, g.goal - g.week);
  const weeks = Array.from({ length: 5 }, (_, r) => Array.from({ length: 7 }, (_, d) => toDateKey(addDays(ws, (r - 4) * 7 + d))));

  return (
    <View style={[s.cols, phone && { flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={phone ? s.colPhone : [s.col, { flex: 1.25 }]}>
        <Panel gold={g.week >= g.goal}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Caps>{tr("Цей тиждень")}</Caps>
              <Text style={s.big}>{g.week}<Text style={s.bigOf}> / {g.goal}</Text></Text>
            </View>
            <Text style={[s.verdict, left === 0 && { color: colors.accent }]} numberOfLines={2}>
              {left === 0 ? tr("Ціль тижня виконано") : tr("До цілі ще {0}", left)}
            </Text>
          </View>
          <View style={s.grid}>
            <View style={s.gridRow}>
              {letters().map((l) => <Text key={l} style={s.letter}>{l}</Text>)}
            </View>
            {weeks.map((row, r) => (
              <View key={r} style={s.gridRow}>
                {row.map((d) => {
                  const on = done.has(d);
                  const cur = r === 4;
                  const cell = (
                    <View style={[s.cell, cur && s.cellCur, on && s.cellOn, d === today && s.cellToday, d > today && { opacity: 0.35 }]}>
                      {cur ? <Text style={[s.cellText, on && { color: colors.onAccent }]}>{Number(d.slice(8))}</Text> : null}
                    </View>
                  );
                  return on ? (
                    <Tap key={d} onPress={() => onDay(d)} style={s.cellBox} accessibilityRole="button" accessibilityLabel={tr("Тренування {0}", d)}>{cell}</Tap>
                  ) : (
                    <View key={d} style={s.cellBox}>{cell}</View>
                  );
                })}
              </View>
            ))}
          </View>
          <Text style={[p.small, { marginTop: 10 }]}>{tr("Останні п’ять тижнів. Золотий день — було тренування; натисни, щоб відкрити.")}</Text>
        </Panel>

        <View style={s.secHead}>
          <Text style={p.h2}>{tr("Останнє тренування")}</Text>
          {g.workouts.length > 1 ? <Tap onPress={onAll} accessibilityRole="button"><Text style={s.link}>{tr("Усі тренування")}</Text></Tap> : null}
        </View>
        {g.last ? (
          <WorkoutCard it={it} date={g.last.date} compact />
        ) : (
          <Panel>
            <Text style={s.noneTitle}>{tr("Тренувань ще нема")}</Text>
            <Text style={[p.small, { marginTop: 4 }]}>
              {it.kind === 'own' ? tr("Натисни «Записати тренування» вгорі, щоб додати перше.") : tr("Щойно клієнт запише перше тренування, воно з’явиться тут.")}
            </Text>
          </Panel>
        )}
      </View>

      <View style={phone ? s.colPhone : s.col}>
        <Panel>
          <Caps>{tr("За 30 днів")}</Caps>
          <View style={s.stats}>
            <Stat n={String(g.month)} l={tr("тренувань")} />
            <Stat n={`${fmtNum(toT(Math.round(g.tons * 10) / 10))} ${tUnit()}`} l={tr("піднято")} />
          </View>
          <View style={[s.stats, s.statsLine]}>
            <Stat n={String(g.newPRs.length)} l={tr("рекордів за тиждень")} color={g.newPRs.length ? colors.accent : undefined} />
            <Stat n={String(g.streak)} l={tr("тижнів поспіль")} />
          </View>
        </Panel>
        <NoteCard e={e} coach={coach} />
      </View>
    </View>
  );
}

/** Нотатка тренера: для паперового клієнта зберігається разом із ним, для клієнта з акаунтом — лише на цьому пристрої */
function NoteCard({ e, coach }: { e: Entry; coach: CoachData }) {
  const { it } = e;
  const own = it.kind === 'own';
  const saved = own ? it.c?.note ?? '' : readNotes()[it.id] ?? '';
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [base, setBase] = useState(saved);
  useEffect(() => { setBase(saved); }, [saved]);
  const dirty = text.trim() !== base.trim();
  const save = async () => {
    const v = text.trim();
    if (own) {
      setBusy(true);
      const err = await coach.updateClient(it.id, { note: v || null });
      setBusy(false);
      if (err) return setMsg({ ok: false, text: err });
      void coach.reload();
    } else {
      const all = readNotes();
      if (v) all[it.id] = v; else delete all[it.id];
      kv.set(NOTES_KEY, JSON.stringify(all));
    }
    setBase(v);
    setMsg({ ok: true, text: tr("Збережено") });
  };
  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text style={[p.h2, { fontSize: 17, flex: 1 }]}>{tr("Моя нотатка")}</Text>
        <Text style={p.small}>{tr("бачиш тільки ти")}</Text>
      </View>
      <TextInput
        value={text}
        onChangeText={(v) => { setText(v); setMsg(null); }}
        placeholder={tr("Травми, цілі, про що домовились…")}
        placeholderTextColor={colors.faint}
        multiline
        maxLength={2000}
        style={s.note}
        accessibilityLabel={tr("Моя нотатка")}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, minHeight: 36 }}>
        {dirty ? <GhostButton small label={busy ? tr("Зберігаю…") : tr("Зберегти")} icon="check" onPress={save} disabled={busy} /> : null}
        {msg ? <Text style={[msg.ok ? p.small : p.err, { flex: 1 }, msg.ok && { color: colors.accent }]}>{msg.text}</Text> : null}
        {!dirty && !msg ? <Text style={[p.small, { flex: 1 }]}>{own ? tr("Клієнт її не побачить, навіть коли підключиться.") : tr("Зберігається на цьому пристрої.")}</Text> : null}
      </View>
    </Panel>
  );
}

const s = StyleSheet.create({
  cols: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0, gap: 14 },
  colPhone: { gap: 14 },
  big: { color: colors.ink, fontSize: 44, lineHeight: 50, fontWeight: '800', letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  bigOf: { color: colors.faint, fontSize: 24, fontWeight: '800' },
  verdict: { color: colors.muted, fontSize: 13.5, lineHeight: 18, fontWeight: '700', textAlign: 'right', paddingBottom: 8, maxWidth: '50%' },
  grid: { marginTop: 14, gap: 5 },
  gridRow: { flexDirection: 'row', gap: 5 },
  letter: { flex: 1, textAlign: 'center', color: colors.faint, fontSize: 10.5, fontWeight: '800' },
  cellBox: { flex: 1 },
  cell: { height: 10, borderRadius: 4, backgroundColor: 'rgba(243,232,210,0.06)', alignItems: 'center', justifyContent: 'center' },
  cellCur: { height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.hair },
  cellOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  cellToday: { borderWidth: 1.5, borderColor: colors.ink },
  cellText: { color: colors.muted, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  secHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 6 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '800' },
  noneTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: 12, marginTop: 10 },
  statsLine: { paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.hair },
  note: { minHeight: 96, maxHeight: 220, marginTop: 10, borderRadius: 14, backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: alpha(colors.accent, 0.14), color: colors.ink, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14.5, lineHeight: 21, textAlignVertical: 'top' },
});
