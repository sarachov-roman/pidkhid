// Вкладка «Прогрес»: індекс сили, рекорди і вага тіла клієнта.
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fmtW, toWd, tr, wUnit } from '../../../i18n';
import { strengthIndex, trainingStatus } from '../../../progressIndex';
import { alpha, colors } from '../../../theme';
import { fmtNum, relativeDay } from '../../../utils';
import { Entry } from '../digest';
import { Caps, GhostButton, p, Panel, usePhone, WARN } from '../parts';
import { useExercises } from '../WorkoutCard';

export function Progress({ e }: { e: Entry }) {
  const phone = usePhone();
  const { it, g } = e;
  const exById = useExercises(it);
  const [allPRs, setAllPRs] = useState(false);
  const data = it.data;
  const index = useMemo(() => (data ? strengthIndex(data.sessions) : null), [data]);
  const status = useMemo(() => (data ? trainingStatus({ index, sessions: data.sessions, workouts: data.workouts, weeklyGoal: g.goal }) : null), [data, index, g.goal]);
  const bw = useMemo(() => [...(data?.bodyweight ?? [])].sort((a, b) => (a.date < b.date ? 1 : -1)), [data]);
  const pts = index ? index.points.slice(-12) : [];
  const min = pts.length ? Math.min(...pts) : 0;
  const max = pts.length ? Math.max(...pts) : 1;
  const tone = status ? (status.tone === 'good' ? colors.accent : status.tone === 'warn' ? WARN : colors.ink) : colors.ink;
  const bwDelta = bw.length > 1 ? Math.round((bw[0].kg - bw[bw.length - 1].kg) * 10) / 10 : null;

  return (
    <View style={[s.cols, phone && { flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={phone ? s.colPhone : s.col}>
        <Panel gold={!!index}>
          <Caps>{tr("Індекс сили")}</Caps>
          {index ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
                <Text style={s.big}>{index.now}</Text>
                <View style={{ flex: 1, minWidth: 0, paddingBottom: 8 }}>
                  {status ? <Text style={[s.word, { color: tone }]}>{status.word}</Text> : null}
                  <Text style={p.small} numberOfLines={2}>
                    {index.d30 === null ? tr("100 було на старті") : tr("{0} за 4 тижні · 100 було на старті", `${index.d30 > 0 ? '+' : ''}${index.d30}`)}
                  </Text>
                </View>
              </View>
              <View style={s.bars}>
                {pts.map((v, i) => (
                  <View key={i} style={s.barBox}>
                    <View style={[s.bar, { height: 8 + ((v - min) / Math.max(1, max - min)) * 40 }, i === pts.length - 1 && { backgroundColor: colors.accent }]} />
                  </View>
                ))}
              </View>
              <Text style={[p.small, { marginTop: 8 }]}>{tr("Стовпчик — тиждень. Індекс росте, коли ростуть ваги у вправах.")}</Text>
            </>
          ) : (
            <Text style={[p.sub, { marginTop: 8 }]}>{tr("З’явиться після другого тижня тренувань з вагою.")}</Text>
          )}
        </Panel>

        <Panel>
          <Caps>{tr("Вага тіла")}</Caps>
          {bw.length ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
                <Text style={s.mid}>{fmtNum(toWd(bw[0].kg))}<Text style={s.unit}> {wUnit()}</Text></Text>
                <Text style={[p.small, { flex: 1, paddingBottom: 6 }]} numberOfLines={2}>
                  {relativeDay(bw[0].date)}{bwDelta !== null && bwDelta !== 0 ? ` · ${bwDelta > 0 ? '+' : '−'}${fmtNum(toWd(Math.abs(bwDelta)))} ${wUnit()} ${tr("від першого запису")}` : ''}
                </Text>
              </View>
              {bw.slice(1, 5).map((x) => (
                <View key={x.date} style={s.row}>
                  <Text style={s.rowName}>{relativeDay(x.date)}</Text>
                  <Text style={s.rowVal}>{fmtNum(toWd(x.kg))} {wUnit()}</Text>
                </View>
              ))}
            </>
          ) : (
            <Text style={[p.sub, { marginTop: 8 }]}>{tr("Клієнт ще не записував вагу.")}</Text>
          )}
        </Panel>
      </View>

      <Panel style={[phone ? s.colPhone : s.col, { gap: 0 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
          <Text style={[p.h2, { flex: 1 }]}>{tr("Рекорди")}</Text>
          {g.newPRs.length ? <Text style={s.fresh}>{tr("нових за тиждень: {0}", g.newPRs.length)}</Text> : null}
        </View>
        {(allPRs ? g.bestPRs : g.bestPRs.slice(0, 8)).map((x, i) => (
          <View key={x.exerciseId} style={[s.row, i === 0 && { borderTopWidth: 0 }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.rowName} numberOfLines={1}>{exById(x.exerciseId)?.name ?? x.exerciseId}</Text>
              <Text style={s.rowMeta} numberOfLines={1}>{relativeDay(x.date)}{x.kind === '1rm' ? ` · ${tr("розрахунковий максимум")}` : ''}</Text>
            </View>
            <Text style={[s.rowVal, g.newPRs.includes(x) && { color: colors.accent }]}>{fmtW(Math.round(x.value * 2) / 2)} {wUnit()}</Text>
          </View>
        ))}
        {!allPRs && g.bestPRs.length > 8 ? <GhostButton small label={tr("Показати всі: {0}", g.bestPRs.length)} onPress={() => setAllPRs(true)} style={{ alignSelf: 'flex-start', marginTop: 10 }} /> : null}
        {!g.bestPRs.length ? <Text style={[p.sub, { marginTop: 4 }]}>{tr("Рекордів ще нема: вони з’являються, коли вага у вправі росте.")}</Text> : null}
      </Panel>
    </View>
  );
}

const s = StyleSheet.create({
  cols: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0, gap: 14 },
  colPhone: { gap: 14 },
  big: { color: colors.ink, fontSize: 56, lineHeight: 62, fontWeight: '800', letterSpacing: -1.6, fontVariant: ['tabular-nums'] },
  word: { fontSize: 16, lineHeight: 21, fontWeight: '800' },
  mid: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.6, fontVariant: ['tabular-nums'], marginTop: 4 },
  unit: { color: colors.faint, fontSize: 15, fontWeight: '800' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 50, marginTop: 10 },
  barBox: { flex: 1, justifyContent: 'flex-end', height: 50 },
  bar: { borderRadius: 4, backgroundColor: alpha(colors.accent, 0.4) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.hair },
  rowName: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700', flexShrink: 1 },
  rowMeta: { color: colors.faint, fontSize: 12, lineHeight: 16, marginTop: 1 },
  rowVal: { color: colors.ink, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'], marginLeft: 'auto' },
  fresh: { color: colors.accent, fontSize: 12, fontWeight: '800' },
});
