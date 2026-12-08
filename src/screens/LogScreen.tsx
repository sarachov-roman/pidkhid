import { equipOf } from '../data/exerciseInfo';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { extraOf, packOf, photosOf } from '../data/exerciseMedia';
import { ExerciseArt, ExerciseHowTo, ExerciseMuscles, ExerciseThumb } from '../components/ExerciseArt';
import { Icon } from '../components/Icon';
import { ProgressChart } from '../components/ProgressChart';
import { Button, Card, Chip, Delta, Header, SectionTitle, Tap } from '../components/ui';
import { useRest } from '../rest';
import { useStore } from '../store';
import { alpha, colors, fonts, groupById, radius } from '../theme';
import {
  best1RM, bestReps, fmtNum, fmtSet, fmtSets, formatDayShort, markPRs, parseNum, platesPerSide, relativeDay, suggestNext,
  toDateKey, topWeight, WorkSet, workSets,
  topStats,
} from '../utils';
import { fmtW, fromW, getStepKg, isLb, num, toW, toWd, tr } from '../i18n';
import { toggleFav, useFavs } from '../favorites';

/** Підсумок порівняно з минулим разом, щоб одразу було видно: прогрес чи стоїш на місці */
function verdict(sets: WorkSet[], prev: WorkSet[], timed?: boolean): { text: string; tone: 'up' | 'down' | 'same' } | null {
  const a = workSets(sets);
  const b = workSets(prev);
  if (!a.length || !b.length) return null;
  const unit = timed ? tr("с") : tr("повт.");
  const dw = topWeight(a) - topWeight(b);
  const ta = topStats(a);
  const tb = topStats(b);
  const dr = ta.reps - tb.reps;
  if (dw > 0) return { text: tr("Робоча вага більша на {0} кг", num(toWd(dw))), tone: 'up' };
  if (dw < 0) return { text: tr("Робоча вага менша на {0} кг", num(toWd(-dw))), tone: 'down' };
  if (dr > 0) return { text: tr("Та сама робоча вага, на ній разом на {0} {1} більше", dr, unit), tone: 'up' };
  if (dr < 0) return { text: tr("Та сама робоча вага, на ній разом на {0} {1} менше", -dr, unit), tone: 'down' };
  return { text: tr("Як минулого разу: та сама вага й повтори"), tone: 'same' };
}

export function LogScreen({ exerciseId, date, onBack }: { exerciseId: string; date: string; onBack: () => void }) {
  const { exerciseById, historyOf, saveSets, deleteSession, notes, setNote, settings: appSettings } = useStore();
  const rest = useRest();
  const insets = useSafeAreaInsets();
  const ex = exerciseById(exerciseId);
  const today = date;

  const history = historyOf(exerciseId);
  const todaySession = history.find((h) => h.date === today);
  const prev = history.find((h) => h.date < today);
  const past = history.filter((h) => h.date < today);

  const [sets, setSets] = useState<WorkSet[]>(() => todaySession?.sets ?? []);
  const [sel, setSel] = useState<number>(() => (todaySession ? todaySession.sets.length - 1 : -1));
  const [metric, setMetric] = useState<'w' | '1rm'>('w');
  const favs = useFavs();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [showPlates, setShowPlates] = useState(false);
  const [howOpen, setHowOpen] = useState(true);

  const update = (next: WorkSet[]) => {
    setSets(next);
    saveSets(exerciseId, date, next);
  };

  if (!ex) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Header onBack={onBack} />
        <Text style={{ color: colors.muted, padding: 20 }}>{tr("Вправу не знайдено.")}</Text>
      </View>
    );
  }

  const g = groupById(ex.group);
  const repUnit = ex.timed ? tr("с") : tr("повт");
  const prevSets = prev?.sets ?? [];
  const prevWork = workSets(prevSets);
  const todayWork = workSets(sets).length;
  const ghosts = prevWork.slice(todayWork);
  const prs = markPRs(sets, past);
  const gotPR = prs.some(Boolean);

  const addSet = () => {
    const i = sets.length;
    const fallback: WorkSet = ex.bodyweight ? { weight: 0, reps: ex.timed ? 30 : 10 } : { weight: 20, reps: 10 };
    // новий підхід = такий самий, як цей підхід минулого разу; якщо його не було, то як попередній сьогодні
    const lastWork = [...sets].reverse().find((x) => !x.warm);
    const base = prevWork[todayWork] ?? lastWork ?? sets[i - 1] ?? prevWork[prevWork.length - 1] ?? fallback;
    update([...sets, { weight: base.weight, reps: base.reps }]);
    setSel(i);
    rest.start();
  };

  const patch = (i: number, p: Partial<WorkSet>) => {
    update(sets.map((x, j) => (j === i ? { ...x, ...p } : x)));
  };

  const removeSel = () => {
    const next = sets.filter((_, j) => j !== sel);
    update(next);
    setSel(Math.min(sel, next.length - 1));
  };

  const current = sel >= 0 ? sets[sel] : undefined;
  const v = verdict(sets, prevSets, ex.timed);
  const sug = prevWork.length ? suggestNext(prevSets, ex.timed, equipOf(ex.id) === 'dumbbell') : null;
  const barKg = appSettings.barKg ?? 20;
  const plates = current && current.weight > barKg && !current.warm ? platesPerSide(current.weight, barKg) : null;

  // для вправ з власною вагою без обтяження стежимо за повторами
  const useReps = past.concat(todaySession ? [todaySession] : []).every((h) => topWeight(h.sets) === 0);
  const by1 = !useReps && metric === '1rm';
  const chartVal = (x: WorkSet[]) => (useReps ? bestReps(x) : toW(by1 ? Math.round(best1RM(x) * 2) / 2 : topWeight(x)));
  const chartPoints = [...past].reverse().slice(-20).map((h) => ({ date: h.date, value: chartVal(h.sets) }));
  if (todayWork) chartPoints.push({ date: today, value: chartVal(sets) });

  const prev1rm = prev ? best1RM(prev.sets) : 0;
  let workIdx = -1;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Header onBack={onBack} right={sets.length > 0 ? <Tap onPress={onBack} hitSlop={10}><Text style={st.done}>{tr("Готово")}</Text></Tap> : null} />

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 340 + insets.bottom }}>
          <View style={st.titleBlock}>
            <View style={st.groupRow}>
              <Text style={[st.groupName, { color: g.color }]}>{g.name}</Text>
              <View style={{ flex: 1 }} />
              <Tap onPress={() => toggleFav(ex.id)} hitSlop={10} style={st.favBtn} accessibilityRole="button" accessibilityLabel={favs.includes(ex.id) ? tr("Прибрати з улюблених") : tr("В улюблені")}>
                <Icon name="star" size={20} color={favs.includes(ex.id) ? colors.gold : colors.faint} fill={favs.includes(ex.id) ? colors.gold : 'none'} />
                <Text style={[st.favText, favs.includes(ex.id) && { color: colors.gold }]}>{favs.includes(ex.id) ? tr("Улюблена") : tr("В улюблені")}</Text>
              </Tap>
            </View>
            <Text style={st.title}>{ex.name}</Text>
          </View>

          <View style={st.howWrap}>
            {howOpen ? (
              <View style={{ gap: 12 }}>
                <ExerciseArt ex={ex} radius={18} />
                <ExerciseHowTo ex={ex} />
                <Card style={{ padding: 16, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
                  <ExerciseMuscles ex={ex} />
                </Card>
                <Tap onPress={() => setHowOpen(false)} hitSlop={8} style={{ alignSelf: 'center' }} accessibilityRole="button">
                  <Text style={st.howHide}>{tr("Сховати")}</Text>
                </Tap>
              </View>
            ) : (
              <Tap onPress={() => setHowOpen(true)} style={st.how} accessibilityRole="button">
                <ExerciseThumb ex={ex} width={64} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={st.howTitle}>{tr("Як виконувати")}</Text>
                  <Text style={st.howSub}>{packOf(ex.id) || photosOf(ex.id) || extraOf(ex.id) ? tr("Малюнок руху й задіяні м’язи") : tr("Задіяні м’язи")}</Text>
                </View>
                <Icon name="right" size={18} color={colors.faint} />
              </Tap>
            )}
          </View>

          {gotPR && (
            <View style={st.prBanner}>
              <Icon name="trophy" size={20} color={colors.gold} />
              <Text style={st.prBannerText}>{tr("Новий рекорд! Такого в цій вправі ще не було.")}</Text>
            </View>
          )}

          {prev ? (
            <Card style={st.lastCard}>
              <Text style={st.lastLabel}>{tr("Минулого разу,")}{' '}{formatDayShort(prev.date)}{formatDayShort(prev.date).includes(relativeDay(prev.date, toDateKey())) ? '' : ` (${relativeDay(prev.date, toDateKey())})`}</Text>
              <Text style={st.lastSets}>{fmtSets(prev.sets, ex.timed)}</Text>
              {prev1rm > 0 && !ex.timed && <Text style={st.lastMeta}>{tr("Розрахунковий максимум ≈")}{' '}{fmtW(Math.round(prev1rm * 2) / 2)}{' '}{tr("кг")}</Text>}
              {v && v.tone !== 'down' && (
                <Text style={[st.verdict, { color: v.tone === 'up' ? colors.up : colors.ink }]}>
                  {v.tone === 'up' ? '▲ ' : '= '}{v.text}
                </Text>
              )}
              {notes[exerciseId] ? <Text style={st.lastNote}>{tr("Нотатка:")}{' '}{notes[exerciseId]}</Text> : null}
            </Card>
          ) : (
            <Text style={[st.sub, { paddingHorizontal: 20 }]}>{tr("Перший запис цієї вправи. Поїхали.")}</Text>
          )}

          {sug && todayWork === 0 && (
            <View style={[st.sug, { borderColor: alpha(g.color, 0.5), backgroundColor: alpha(g.color, 0.1) }]}>
              <View style={st.sugHead}>
                <Icon name="zap" size={18} color={g.color} fill={alpha(g.color, 0.3)} />
                <Text style={st.sugLabel}>{tr("Ціль на сьогодні")}</Text>
              </View>
              <Text style={st.sugBig}>{fmtSet({ weight: sug.weight, reps: sug.reps }, ex.timed)}</Text>
              <Text style={st.sugReason}>{sug.reason}</Text>
              <View style={st.sugBtns}>
                <Chip
                  label={tr("Взяти ціль")}
                  icon="plus"
                  color={g.color}
                  on
                  onPress={() => {
                    update([{ weight: sug.weight, reps: sug.reps }]);
                    setSel(0);
                    rest.start();
                  }}
                />
                <Chip
                  label={tr("Повторити як було")}
                  icon="repeat"
                  onPress={() => {
                    update(prevSets.map((x) => ({ ...x })));
                    setSel(prevSets.length - 1);
                    rest.start();
                  }}
                />
              </View>
            </View>
          )}

          <View style={st.table}>
            <View style={st.thead}>
              <Text style={[st.th, { width: 30 }]}>#</Text>
              <Text style={[st.th, { flex: 1 }]}>{date === toDateKey() ? tr("Сьогодні") : formatDayShort(date)}</Text>
              <Text style={[st.th, { width: 92, textAlign: 'right' }]}>{tr("Минулого разу")}</Text>
            </View>
            {sets.length === 0 && ghosts.length === 0 && <Text style={st.emptyRow}>{tr("Натисни «Додати підхід», щоб записати перший.")}</Text>}
            {sets.map((t, i) => {
              if (!t.warm) workIdx++;
              const p = t.warm ? undefined : prevWork[workIdx];
              const active = i === sel;
              const pr = prs[i];
              let delta: React.ReactNode = null;
              if (p) {
                const dw = t.weight - p.weight;
                // показуємо лише прогрес; менше — не червоним, а просто «було»
                if (dw > 0) delta = <Delta value={toWd(dw)} unit={tr("кг")} />;
                else if (dw === 0 && t.reps > p.reps) delta = <Delta value={t.reps - p.reps} unit={repUnit} />;
                else delta = <Text style={{ color: colors.muted, fontSize: 12 }}>{dw === 0 && t.reps === p.reps ? tr("як минулого") : tr("було {0}", fmtSet(p, ex.timed))}</Text>;
              }
              return (
                <Tap
                  key={i}
                  onPress={() => setSel(i)}
                  style={[st.tr, active && { borderColor: g.color, backgroundColor: colors.surfaceHi }, t.warm && { opacity: 0.8 }]}
                  accessibilityLabel={`${t.warm ? tr("Розминка") : tr("Підхід {0}", workIdx + 1)}`}
                >
                  <Text style={[st.idx, active && { color: colors.ink }, t.warm && { color: colors.muted }]}>{t.warm ? tr("Р") : workIdx + 1}</Text>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                    <Text style={[st.setBig, t.warm && { color: colors.muted }]}>
                      {t.weight ? fmtW(t.weight) : ex.timed ? '' : tr("вага тіла")}
                      {t.weight ? <Text style={st.setUnit}>{' '}{tr("кг")}</Text> : null}
                      <Text style={st.times}>{t.weight || !ex.timed ? '  ×  ' : ''}</Text>
                      {t.reps}
                      {ex.timed ? <Text style={st.setUnit}>{' '}{tr("с")}</Text> : null}
                    </Text>
                    {delta}
                    {pr && (
                      <View style={st.prTag}>
                        <Icon name="star" size={12} color={colors.bg} fill={colors.bg} />
                        <Text style={st.prTagText}>{pr === 'weight' ? tr("рекорд") : tr("макс. 1ПМ")}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={st.prev}>{p ? fmtSet(p, ex.timed) : ''}</Text>
                </Tap>
              );
            })}
            {ghosts.map((p, k) => (
              <Tap
                key={`g${k}`}
                onPress={k === 0 ? addSet : undefined}
                style={[st.tr, { opacity: 0.5 }]}
                accessibilityLabel={tr("Підхід {0}", todayWork + k + 1)}
              >
                <Text style={st.idx}>{todayWork + k + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.setGhost}>{k === 0 ? tr("+ повторити") : '—'}</Text>
                </View>
                <Text style={st.prev}>{fmtSet(p, ex.timed)}</Text>
              </Tap>
            ))}
          </View>

          {chartPoints.length >= 2 && (
            <>
              <SectionTitle hint={useReps ? tr("найкращий підхід") : by1 ? tr("розрахунковий максимум на 1 повтор") : tr("робоча вага")}>{tr("Прогрес")}</SectionTitle>
              {!useReps && (
                <View style={st.metricRow}>
                  <Chip label={tr("Робоча вага")} on={metric === 'w'} onPress={() => setMetric('w')} />
                  <Chip label={tr("1ПМ")} on={metric === '1rm'} onPress={() => setMetric('1rm')} />
                </View>
              )}
              <Card style={st.card}>
                <ProgressChart points={chartPoints} color={g.color} unit={useReps ? repUnit : tr("кг")} />
              </Card>
            </>
          )}

          <SectionTitle hint={tr("тренажер, хват, сидіння")}>{tr("Нотатка")}</SectionTitle>
          <Card style={st.card}>
            <TextInput
              value={notes[exerciseId] ?? ''}
              onChangeText={(t) => setNote(exerciseId, t)}
              placeholder={tr("Наприклад: сидіння на 4, спинка на 2")}
              placeholderTextColor={colors.faint}
              multiline
              style={st.noteInput}
              accessibilityLabel={tr("Нотатка до вправи")}
            />
          </Card>

          {past.length > 0 && (
            <>
              <SectionTitle hint={`${past.length} ${past.length === 1 ? tr("запис") : past.length < 5 ? tr("записи") : tr("записів")}`}>{tr("Історія")}</SectionTitle>
              <Card style={st.card}>
                {past.map((h, i) => (
                  <View key={h.id} style={[st.histRow, i < past.length - 1 && st.histDivider]}>
                    {confirmId === h.id ? (
                      <>
                        <Text style={[st.histDate, { flex: 1 }]}>{tr("Видалити запис за")}{' '}{formatDayShort(h.date)}?</Text>
                        <Tap onPress={() => { deleteSession(h.id); setConfirmId(null); }} style={st.histBtn}>
                          <Text style={{ color: colors.down, fontWeight: '600' }}>{tr("Видалити")}</Text>
                        </Tap>
                        <Tap onPress={() => setConfirmId(null)} style={st.histBtn}>
                          <Text style={{ color: colors.ink }}>{tr("Скасувати")}</Text>
                        </Tap>
                      </>
                    ) : (
                      <>
                        <View style={{ flex: 1 }}>
                          <Text style={st.histDate}>{formatDayShort(h.date)}</Text>
                          <Text style={st.histSets}>{fmtSets(h.sets, ex.timed)}</Text>
                        </View>
                        <Tap onPress={() => setConfirmId(h.id)} hitSlop={10} accessibilityLabel={tr("Видалити запис")} style={st.histBtn}>
                          <Icon name="x" size={18} color={colors.faint} />
                        </Tap>
                      </>
                    )}
                  </View>
                ))}
              </Card>
            </>
          )}
        </ScrollView>

        <View style={[st.pad, { paddingBottom: insets.bottom + 14 }]}>
          {current && (
            <>
              <View style={st.padHead}>
                <Text style={st.padTitle}>{current.warm ? tr("Розминка") : tr("Підхід {0}", sets.slice(0, sel + 1).filter((x) => !x.warm).length)}</Text>
                <Tap onPress={removeSel} hitSlop={8} style={st.removeBtn}>
                  <Icon name="trash" size={15} color={colors.muted} />
                  <Text style={st.padRemove}>{tr("Прибрати")}</Text>
                </Tap>
              </View>
              <View style={st.padRow}>
                <Stepper
                  label={ex.bodyweight ? tr("Обтяження, кг") : tr("Вага, кг")}
                  value={toW(current.weight)}
                  step={toW(getStepKg())}
                  min={0}
                  decimal
                  onChange={(x) => patch(sel, { weight: fromW(x) })}
                />
                <Stepper
                  label={ex.timed ? tr("Секунди") : tr("Повтори")}
                  value={current.reps}
                  step={ex.timed ? 5 : 1}
                  min={1}
                  onChange={(x) => patch(sel, { reps: x })}
                />
              </View>
              <View style={st.chips}>
                <Chip label={tr("Розминка")} on={!!current.warm} color={colors.gold} onPress={() => patch(sel, { warm: !current.warm })} />
                {!isLb() && <Chip label={tr("Млинці")} icon="layers" on={showPlates} onPress={() => setShowPlates((x) => !x)} />}
                <Chip label={tr("Відпочинок")} icon="timer" onPress={() => rest.start()} />
              </View>
              {showPlates && !isLb() && (
                <Text style={st.plates}>
                  {plates
                    ? tr("З кожного боку грифа (20 кг): {0}{1}", plates.map(fmtNum).join(' + '), Math.abs(plates.reduce((a, b) => a + b, 0) * 2 + 20 - current.weight) > 0.01 ? tr(" (точніше не набрати)") : '')
                    : current.weight > 0 && current.weight <= 20
                      ? tr("Це лише гриф або менше")
                      : tr("Введи вагу більше 20 кг")}
                </Text>
              )}
            </>
          )}
          <Button
            label={sets.length === 0 && prevWork.length > 0 ? tr("Почати: {0}", fmtSet(prevWork[0], ex.timed)) : tr("Додати підхід")}
            icon="plus"
            color={g.color === '#E8EAED' ? undefined : g.color}
            onPress={addSet}
            style={{ marginTop: current ? 10 : 0 }}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Stepper({
  label, value, step, min, decimal, onChange,
}: {
  label: string; value: number; step: number; min: number; decimal?: boolean; onChange: (v: number) => void;
}) {
  const [text, setText] = useState(fmtNum(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(fmtNum(value)); }, [value, focused]);

  const set = (v: number) => onChange(Math.max(min, Math.round(v * 100) / 100));

  return (
    <View style={st.stepper}>
      <Text style={st.stepLabel}>{label}</Text>
      <View style={st.stepRow}>
        <Tap onPress={() => set(value - step)} style={st.stepBtn} accessibilityLabel={tr("{0}: мінус {1}", label, fmtNum(step))}>
          <Icon name="minus" size={22} />
        </Tap>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            const n = parseNum(t);
            if (n !== null) onChange(decimal ? n : Math.round(n));
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          style={st.stepValue}
          accessibilityLabel={label}
        />
        <Tap onPress={() => set(value + step)} style={st.stepBtn} accessibilityLabel={tr("{0}: плюс {1}", label, fmtNum(step))}>
          <Icon name="plus" size={22} />
        </Tap>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  howWrap: { paddingHorizontal: 20, marginTop: 14, marginBottom: 4 },
  how: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, paddingRight: 16, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  howTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  howSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  howHide: { color: colors.muted, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  done: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  titleBlock: { paddingHorizontal: 20, paddingTop: 4 },
  groupRow: { flexDirection: 'row', alignItems: 'center' },
  favBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  favText: { color: colors.faint, fontSize: 13, fontWeight: '700' },
  metricRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  groupDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  groupName: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 29, letterSpacing: 0.3, lineHeight: 32, marginTop: 6 },
  sub: { color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 8 },

  prBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 14, padding: 14, borderRadius: radius.m,
    backgroundColor: alpha(colors.gold, 0.14), borderWidth: 1, borderColor: alpha(colors.gold, 0.5),
  },
  prBannerText: { color: colors.gold, fontSize: 15, fontWeight: '700', flex: 1 },

  table: { marginHorizontal: 16, marginTop: 16 },
  lastCard: { marginHorizontal: 16, marginTop: 16, padding: 16 },
  lastLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  lastSets: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 22, letterSpacing: 0.3, lineHeight: 26, marginTop: 4 },
  lastMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  lastNote: { color: colors.muted, fontSize: 13, marginTop: 8, fontStyle: 'italic' },
  verdict: { fontSize: 15, fontWeight: '700', marginTop: 8 },

  sug: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: radius.l, borderWidth: 1 },
  sugHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sugLabel: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  sugBig: { color: colors.ink, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6, lineHeight: 29, marginTop: 4 },
  sugReason: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 2 },
  sugBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },

  thead: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 6 },
  th: { color: colors.faint, fontSize: 12, fontWeight: '600' },
  emptyRow: { color: colors.muted, fontSize: 15, padding: 12 },
  tr: {
    flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 12,
    borderRadius: radius.m, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.surface, marginBottom: 6,
  },
  idx: { width: 30, color: colors.faint, fontFamily: fonts.displaySemi, fontSize: 13 },
  setBig: { color: colors.ink, fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.5 },
  setUnit: { fontSize: 12, color: colors.muted, fontFamily: fonts.displayMedium },
  times: { fontSize: 14, color: colors.faint, fontFamily: fonts.displayMedium },
  setGhost: { color: colors.muted, fontSize: 15 },
  prev: { width: 92, textAlign: 'right', color: colors.muted, fontFamily: fonts.displayMedium, fontSize: 13 },
  prTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.gold, borderRadius: 8, paddingHorizontal: 7, height: 22 },
  prTagText: { color: colors.bg, fontSize: 11, fontWeight: '800' },

  card: { marginHorizontal: 16, padding: 16 },
  noteInput: { color: colors.ink, fontSize: 15, lineHeight: 21, minHeight: 44, padding: 0, textAlignVertical: 'top' },
  histRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 8 },
  histDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  histDate: { color: colors.muted, fontSize: 13 },
  histSets: { color: colors.ink, fontFamily: fonts.displayMedium, fontSize: 14, marginTop: 2 },
  histBtn: { paddingHorizontal: 8, paddingVertical: 6 },

  pad: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 16, paddingTop: 14, backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line,
  },
  padHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  padTitle: { color: colors.ink, fontFamily: fonts.displaySemi, fontSize: 14 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  padRemove: { color: colors.muted, fontSize: 14 },
  padRow: { flexDirection: 'row', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  plates: { color: colors.muted, fontSize: 13, marginTop: 8 },
  stepper: { flex: 1 },
  stepLabel: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  stepRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.m, height: 64, borderWidth: 1, borderColor: colors.hair },
  stepBtn: { width: 50, height: 64, alignItems: 'center', justifyContent: 'center' },
  stepValue: {
    flex: 1, minWidth: 0, textAlign: 'center', color: colors.ink, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6, padding: 0, height: 64,
  },
});

