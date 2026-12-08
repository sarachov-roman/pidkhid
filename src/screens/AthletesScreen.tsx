import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AthleteInfo, useAccount } from '../cloud/account';
import { CommentThread } from '../cloud/CommentThread';
import { Icon } from '../components/Icon';
import { Button, Card, Header, SectionTitle, Segmented, Tap } from '../components/ui';
import { DayTemplate, defaultTemplates, freeDay } from '../data/templates';
import { presetExercises } from '../data/exercises';
import type { Data } from '../store';
import { alpha, colors, fonts } from '../theme';
import { addDays, computePRs, countOf, fmtNum, fmtSets, formatDayShort, relativeDay, toDateKey, volume, weekStart } from '../utils';
import { ProgramEditor } from './ProgramEditor';
import { fmtW, toT, tr } from '../i18n';

const tplOf = (data: Data | null, id: string): DayTemplate =>
  (data?.program && data.program.length ? data.program : defaultTemplates).find((t) => t.id === id) ?? freeDay;

function weekCount(data: Data | null) {
  if (!data) return 0;
  const a = toDateKey(weekStart(new Date()));
  return data.workouts.filter((w) => w.date >= a).length;
}

/** Тренер: список учнів */
export function AthletesScreen({ onBack, onOpen, onAccount }: { onBack?: () => void; onOpen: (id: string) => void; onAccount: () => void }) {
  const acc = useAccount();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<AthleteInfo[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setList(await acc.listAthletes());
      setErr(null);
    } catch {
      setErr(tr("Не вдалося завантажити учнів. Перевір інтернет."));
      setList([]);
    }
  }, [acc.listAthletes]);

  useEffect(() => {
    if (acc.user && acc.profile?.is_coach) void load();
  }, [load, acc.user, acc.profile?.is_coach]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Учні")} right={acc.profile?.is_coach ? <Tap onPress={load} hitSlop={10}><Icon name="repeat" size={20} color={colors.muted} /></Tap> : null} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}>
        <Text style={st.title}>{tr("Учні")}</Text>
        {!acc.user || !acc.profile?.is_coach ? (
          <Card style={st.card}>
            <Text style={st.p}>{tr("Щоб бачити учнів, увійди в акаунт і ввімкни режим тренера.")}</Text>
            <Button label={tr("Відкрити акаунт")} icon="user" onPress={onAccount} style={{ marginTop: 12 }} />
          </Card>
        ) : (
          <>
            <Card style={[st.card, st.codeCard]}>
              <View style={{ flex: 1 }}>
                <Text style={st.p}>{tr("Код для нових учнів")}</Text>
                <Text style={st.code}>{acc.profile.coach_code}</Text>
              </View>
              <Text style={[st.p, { flex: 1 }]}>{tr("Учень вводить його в Налаштування → Акаунт → Мій тренер.")}</Text>
            </Card>
            {err && <Text style={st.err}>{err}</Text>}
            {list === null ? (
              <ActivityIndicator color={colors.muted} style={{ marginTop: 30 }} />
            ) : list.length === 0 ? (
              <Text style={[st.p, { marginTop: 20 }]}>{tr("Поки що жодного учня. Дай комусь свій код.")}</Text>
            ) : (
              <View style={{ gap: 10, marginTop: 14 }}>
                {list.map((a) => {
                  const last = a.data ? [...a.data.workouts].sort((x, y) => (x.date < y.date ? 1 : -1))[0] : undefined;
                  const t = last ? tplOf(a.data, last.typeId) : null;
                  const wk = weekCount(a.data);
                  return (
                    <Tap key={a.profile.id} onPress={() => onOpen(a.profile.id)} style={st.row} accessibilityRole="button">
                      <View style={st.avatar}>
                        <Text style={st.avatarText}>{(a.profile.display_name || a.profile.email || '?').slice(0, 1).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={st.name} numberOfLines={1}>{a.profile.display_name || a.profile.email}</Text>
                        <Text style={st.meta} numberOfLines={1}>
                          {last ? tr("Останнє {0}: {1}", relativeDay(last.date), t?.name) : tr("Ще не тренувався")}
                        </Text>
                      </View>
                      <View style={st.weekPill}>
                        <Text style={st.weekNum}>{wk}</Text>
                        <Text style={st.weekLabel}>{tr("цього тижня")}</Text>
                      </View>
                      <Icon name="right" size={18} color={colors.faint} />
                    </Tap>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Тренер: один учень */
export function AthleteScreen({ athleteId, onBack }: { athleteId: string; onBack: () => void }) {
  const acc = useAccount();
  const insets = useSafeAreaInsets();
  const [info, setInfo] = useState<AthleteInfo | null | undefined>(undefined);
  const [tab, setTab] = useState<'log' | 'prs' | 'program'>('log');
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setInfo(await acc.getAthlete(athleteId));
    } catch {
      setErr(tr("Не вдалося завантажити дані учня."));
      setInfo(null);
    }
  }, [acc.getAthlete, athleteId]);

  useEffect(() => {
    void load();
  }, [load]);

  const data = info?.data ?? null;
  const exName = useMemo(() => {
    const all = [...presetExercises, ...(data?.customExercises ?? [])];
    return (id: string) => all.find((e) => e.id === id);
  }, [data]);

  const workouts = useMemo(() => (data ? [...data.workouts].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 40) : []), [data]);
  const prs = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    return computePRs(data.sessions).filter((p) => (seen.has(p.exerciseId) ? false : (seen.add(p.exerciseId), true)));
  }, [data]);
  const stats = useMemo(() => {
    if (!data) return null;
    const monthAgo = toDateKey(addDays(new Date(), -30));
    const recent = data.sessions.filter((s) => s.date >= monthAgo);
    return {
      month: data.workouts.filter((w) => w.date >= monthAgo).length,
      tons: Math.round(recent.reduce((n, s) => n + volume(s.sets), 0) / 100) / 10,
      week: weekCount(data),
      goal: data.settings.weeklyGoal,
    };
  }, [data]);

  const name = info?.profile.display_name || info?.profile.email || tr("Учень");

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Учень")} right={<Tap onPress={load} hitSlop={10}><Icon name="repeat" size={20} color={colors.muted} /></Tap>} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}>
        {info === undefined ? (
          <ActivityIndicator color={colors.muted} style={{ marginTop: 40 }} />
        ) : info === null ? (
          <Text style={st.err}>{err ?? tr("Учня не знайдено. Можливо, він відключився.")}</Text>
        ) : (
          <>
            <Text style={st.title}>{name}</Text>
            <Text style={st.lead}>{info.profile.email}</Text>
            {stats && (
              <View style={st.stats}>
                <View style={st.stat}><Text style={st.statNum}>{stats.week}<Text style={st.statOf}>/{stats.goal}</Text></Text><Text style={st.statLabel}>{tr("цього тижня")}</Text></View>
                <View style={st.stat}><Text style={st.statNum}>{stats.month}</Text><Text style={st.statLabel}>{tr("за 30 днів")}</Text></View>
                <View style={st.stat}><Text style={st.statNum}>{fmtNum(toT(stats.tons))}<Text style={st.statOf}>{' '}{tr("т")}</Text></Text><Text style={st.statLabel}>{tr("піднято за 30 днів")}</Text></View>
              </View>
            )}
            <View style={{ marginTop: 16 }}>
              <Segmented
                options={[{ id: 'log', label: tr("Тренування") }, { id: 'prs', label: tr("Рекорди") }, { id: 'program', label: tr("Програма") }]}
                value={tab}
                onChange={setTab}
              />
            </View>

            {tab === 'log' && (
              <View style={{ gap: 10, marginTop: 16 }}>
                {!data || workouts.length === 0 ? <Text style={st.p}>{tr("Записів ще нема.")}</Text> : null}
                {workouts.map((w) => {
                  const t = tplOf(data, w.typeId);
                  const ss = data!.sessions.filter((s) => s.date === w.date);
                  const open = openDay === w.date;
                  return (
                    <Card key={w.date} style={st.wCard}>
                      <View style={{ flex: 1, padding: 14, gap: 6 }}>
                        <View style={st.wHead}>
                          <Text style={st.wDate}>{formatDayShort(w.date)}</Text>
                          <Text style={[st.wType, { color: t.color }]}>{t.id === 'free' ? tr("Без плану") : t.short}</Text>
                        </View>
                        <Text style={st.wName}>{t.name}</Text>
                        {ss.map((s) => {
                          const ex = exName(s.exerciseId);
                          return (
                            <View key={s.id} style={st.exRow}>
                              <Text style={st.exName} numberOfLines={1}>{ex?.name ?? s.exerciseId}</Text>
                              <Text style={st.exSets}>{fmtSets(s.sets, ex?.timed)}</Text>
                            </View>
                          );
                        })}
                        {w.note ? <Text style={st.note}>«{w.note}»</Text> : null}
                        <Tap onPress={() => setOpenDay(open ? null : w.date)} style={st.commentToggle} accessibilityRole="button">
                          <Icon name="message" size={16} color={colors.accent} />
                          <Text style={st.commentToggleText}>{open ? tr("Сховати коментарі") : tr("Коментарі")}</Text>
                        </Tap>
                        {open && <CommentThread athleteId={athleteId} day={w.date} compact />}
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}

            {tab === 'prs' && (
              <Card style={{ marginTop: 16, overflow: 'hidden' }}>
                {prs.length === 0 ? <Text style={[st.p, { padding: 16 }]}>{tr("Рекордів ще нема.")}</Text> : null}
                {prs.map((p, i) => (
                  <View key={p.exerciseId} style={[st.prRow, i < prs.length - 1 && st.divider]}>
                    <View style={st.prIcon}><Icon name="trophy" size={16} color={colors.gold} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={st.exName} numberOfLines={1}>{exName(p.exerciseId)?.name ?? p.exerciseId}</Text>
                      <Text style={st.meta}>{relativeDay(p.date)}{p.kind === '1rm' ? tr(", розрахунковий максимум") : ''}</Text>
                    </View>
                    <Text style={st.prVal}>{fmtW(Math.round(p.value * 2) / 2)} <Text style={st.statOf}>{tr("кг")}</Text></Text>
                  </View>
                ))}
              </Card>
            )}

            {tab === 'program' && (
              <ProgramEditor athleteId={athleteId} customExercises={data?.customExercises ?? []} />
            )}

            <SectionTitle style={{ paddingHorizontal: 4 }}>{tr("Керування")}</SectionTitle>
            {confirmRemove ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button kind="danger" label={tr("Відключити учня")} onPress={async () => { const e = await acc.removeAthlete(athleteId); if (e) setErr(e); else onBack(); }} style={{ flex: 1 }} />
                <Button kind="ghost" label={tr("Скасувати")} onPress={() => setConfirmRemove(false)} style={{ flex: 1 }} />
              </View>
            ) : (
              <Button kind="ghost" label={tr("Відключити учня")} onPress={() => setConfirmRemove(true)} />
            )}
            {err && <Text style={st.err}>{err}</Text>}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 29, letterSpacing: 0.3, lineHeight: 32, marginTop: 8, paddingHorizontal: 4 },
  lead: { color: colors.muted, fontSize: 15, marginTop: 4, paddingHorizontal: 4 },
  card: { padding: 16, marginTop: 16 },
  codeCard: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  code: { color: colors.accent, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 29, letterSpacing: 0.3 },
  p: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  err: { color: colors.down, fontSize: 14, marginTop: 12 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: alpha(colors.accent, 0.14), alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.accent, fontFamily: fonts.display, fontSize: 16 },
  name: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  weekPill: { alignItems: 'center', paddingHorizontal: 8 },
  weekNum: { color: colors.ink, fontFamily: fonts.display, fontSize: 17, lineHeight: 19 },
  weekLabel: { color: colors.faint, fontSize: 10, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 10, marginTop: 16, flexWrap: 'wrap' },
  stat: { flex: 1, minWidth: 120, padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  statNum: { color: colors.ink, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.5, lineHeight: 24 },
  statOf: { color: colors.muted, fontSize: 11, fontFamily: fonts.displaySemi },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  wCard: { flexDirection: 'row', overflow: 'hidden' },
  wStripe: { width: 5 },
  wHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wDate: { color: colors.muted, fontFamily: fonts.displaySemi, fontSize: 13 },
  wType: { fontFamily: fonts.display, fontSize: 13 },
  wName: { color: colors.ink, fontFamily: fonts.display, fontSize: 14, marginBottom: 4 },
  exRow: { flexDirection: 'row', gap: 10, alignItems: 'baseline' },
  exName: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1 },
  exSets: { color: colors.muted, fontSize: 13 },
  note: { color: colors.muted, fontSize: 13, fontStyle: 'italic', marginTop: 4 },
  commentToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  commentToggleText: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  prRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  prIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: alpha(colors.gold, 0.12), alignItems: 'center', justifyContent: 'center' },
  prVal: { color: colors.ink, fontFamily: fonts.display, fontSize: 17 },
});
