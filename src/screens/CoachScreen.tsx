import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AthleteInfo, Client, useAccount } from '../cloud/account';
import { Avatar, avColor, pickPhoto } from '../components/Avatar';
import { useClientMode } from '../clientMode';
import { TextInput } from 'react-native';
import { CommentThread } from '../cloud/CommentThread';
import { Icon, IconName } from '../components/Icon';
import { BRAND, Grad, gradOf, SoftGlow } from '../components/Glow';
import { Segmented, Tap } from '../components/ui';
import { presetExercises } from '../data/exercises';
import { DayTemplate, defaultTemplates, freeDay, templateById } from '../data/templates';
import type { Data } from '../store';
import { alpha, colors, fonts, groupById, textOn } from '../theme';
import { addDays, computePRs, countOf, fmtNum, fmtSets, formatDayShort, relativeDay, toDateKey, volume, weekStart } from '../utils';
import { dayMark, Mark } from '../components/Mark';
import { ProgramEditor } from './ProgramEditor';
import { fmtW, toT, tr } from '../i18n';

const weekLetters = [tr("Пн"), tr("Вт"), tr("Ср"), tr("Чт"), tr("Пт"), tr("Сб"), tr("Нд")];
const monthNames = [tr("Січень"), tr("Лютий"), tr("Березень"), tr("Квітень"), tr("Травень"), tr("Червень"), tr("Липень"), tr("Серпень"), tr("Вересень"), tr("Жовтень"), tr("Листопад"), tr("Грудень")];

const tplOf = (data: Data | null, id: string): DayTemplate => {
  const own = (data?.program && data.program.length ? data.program : defaultTemplates).find((t) => t.id === id);
  if (own) return own;
  const any = templateById(id);
  return any.id === id ? any : freeDay;
};

/** Учень у списку: з власним акаунтом (бачить усе в себе) або той, кого тренер веде сам */
type Item = { kind: 'app' | 'own'; id: string; name: string; avatar: string | null; email: string | null; data: Data | null; a?: AthleteInfo; c?: Client };
const fromAthlete = (a: AthleteInfo): Item => ({ kind: 'app', id: a.profile.id, name: a.profile.display_name || a.profile.email || tr("Учень"), avatar: a.profile.avatar ?? null, email: a.profile.email, data: a.data, a });
const fromClient = (c: Client): Item => ({ kind: 'own', id: c.id, name: c.name, avatar: c.avatar, email: null, data: c.data, c });

/** Короткий зріз по учню для списку й огляду */
function digest(d: Data | null) {
  const today = toDateKey();
  const ws = toDateKey(weekStart(new Date()));
  const ws7 = toDateKey(addDays(new Date(), -7));
  const ws30 = toDateKey(addDays(new Date(), -30));
  const workouts = d ? [...d.workouts].sort((x, y) => (x.date < y.date ? 1 : -1)) : [];
  const last = workouts[0];
  const daysSince = last ? Math.round((new Date(today).getTime() - new Date(last.date).getTime()) / 86400000) : null;
  const week = workouts.filter((w) => w.date >= ws).length;
  const goal = d?.settings.weeklyGoal ?? 3;
  const prs = d ? computePRs(d.sessions) : [];
  const seen = new Set<string>();
  const bestPRs = prs.filter((p) => (seen.has(p.exerciseId) ? false : (seen.add(p.exerciseId), true)));
  const newPRs = bestPRs.filter((p) => p.date >= ws7);
  const month = workouts.filter((w) => w.date >= ws30).length;
  const tons = d ? d.sessions.filter((s) => s.date >= ws30).reduce((n, s) => n + volume(s.sets), 0) / 1000 : 0;
  const trainingToday = !!last && last.date === today;
  const idle = daysSince !== null && daysSince >= 7;
  return { workouts, last, daysSince, week, goal, bestPRs, newPRs, month, tons, trainingToday, idle };
}

const usePhone = () => useWindowDimensions().width < 1000;

/** Кабінет тренера: команда, список учнів і картка вибраного учня */
export function CoachScreen({ onAccount }: { onAccount: () => void }) {
  const acc = useAccount();
  const phone = usePhone();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<Item[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const mode = useClientMode();
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const isCoach = !!acc.user && !!acc.profile?.is_coach;

  const load = useCallback(async () => {
    try {
      const [ath, cl] = await Promise.all([acc.listAthletes(), acc.listClients().catch(() => [] as Client[])]);
      setList([...ath.map(fromAthlete), ...cl.map(fromClient)]);
      setErr(null);
    } catch {
      setErr(tr("Не вдалося завантажити учнів. Перевір інтернет."));
      setList([]);
    }
  }, [acc.listAthletes, acc.listClients]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isCoach) void load();
  }, [isCoach, load]);

  const items = useMemo(() => (list ?? []).map((it) => ({ it, g: digest(it.data) })), [list]);
  const cur = items.find((x) => x.it.id === sel);
  const addNew = async () => {
    if (!newName.trim()) return;
    setPhotoBusy(true);
    const r = await acc.addClient(newName, newPhoto);
    setPhotoBusy(false);
    if (r.error) return setErr(r.error);
    setAdding(false);
    setNewName('');
    setNewPhoto(null);
    await load();
    if (r.client) setSel(r.client.id);
  };

  if (!isCoach) {
    const feats: [IconName, string, string][] = [
      ['users', tr("Усі учні в одному місці"), tr("Хто тренувався цього тижня, хто пропадає, у кого нові рекорди.")],
      ['list', tr("Програма для кожного"), tr("Складаєш дні й вправи, учень бачить їх у себе після синхронізації.")],
      ['message', tr("Коментарі до тренувань"), tr("Пишеш до конкретного дня, учень бачить на головній.")],
      ['trophy', tr("Прогрес і рекорди"), tr("Журнал підходів, тоннаж за місяць і найкращі ваги учня.")],
    ];
    return (
      <ScrollView contentContainerStyle={phone ? { paddingTop: insets.top + 16, paddingBottom: 28, paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 30, paddingBottom: 56, paddingHorizontal: 28 }}>
        <View style={[k.hero, phone && kq.hero]}>
          <SoftGlow color="#D8B25A" cx="90%" cy="-10%" r="100%" opacity={0.35} />
          <SoftGlow color="#FFFFFF" cx="0%" cy="110%" r="80%" opacity={0.25} />
          <Text style={k.cap}>{tr("Режим тренера")}</Text>
          <Text style={[k.heroTitle, phone && kq.heroTitle]}>{tr("Веди учнів у Caesar Gym")}</Text>
          <Text style={k.heroText}>
            
            {tr("Учні тренуються у своєму застосунку, а ти бачиш їхні тренування, складаєш програми й пишеш коментарі. Учень приєднується за твоїм кодом.")}
          </Text>
          <View style={[k.feats, phone && kq.feats]}>
            {feats.map(([ic, t, d]) => (
              <View key={t} style={[k.feat, phone && kq.feat]}>
                <View style={k.featIcon}><Icon name={ic} size={18} color={colors.ink} /></View>
                <Text style={k.featTitle}>{t}</Text>
                <Text style={k.featText}>{d}</Text>
              </View>
            ))}
          </View>
          {!acc.user ? (
            <Tap onPress={onAccount} style={k.cta} accessibilityRole="button">
              <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
              <Text style={k.ctaText}>{tr("Увійти в акаунт")}</Text>
            </Tap>
          ) : (
            <Tap
              onPress={async () => {
                setBusy(true);
                const e = await acc.becomeCoach();
                setBusy(false);
                if (e) setErr(e);
              }}
              style={[k.cta, busy && { opacity: 0.6 }]}
              accessibilityRole="button"
              disabled={busy}
            >
              <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
              <Text style={k.ctaText}>{busy ? tr("Вмикаю…") : tr("Увімкнути режим тренера")}</Text>
            </Tap>
          )}
          {err ? <Text style={k.err}>{err}</Text> : null}
          <Text style={k.small}>{tr("Твої власні тренування нікуди не діваються: режим тренера просто додає кабінет учнів.")}</Text>
        </View>
      </ScrollView>
    );
  }

  const team = {
    n: items.length,
    active: items.filter((x) => x.g.week > 0).length,
    idle: items.filter((x) => x.g.idle).length,
    prs: items.reduce((n, x) => n + x.g.newPRs.length, 0),
    today: items.filter((x) => x.g.trainingToday).length,
  };
  const code = acc.profile?.coach_code ?? '';
  const copy = () => {
    try {
      void (navigator as any).clipboard?.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // не страшно
    }
  };

  if (cur) {
    return (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={phone ? { paddingTop: insets.top + 12, paddingBottom: 28, paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 24, paddingBottom: 56, paddingHorizontal: 28, gap: 16 }}>
        <Tap onPress={() => setSel(null)} style={k.back} accessibilityRole="button">
          <Icon name="left" size={16} color={colors.ink} />
          <Text style={k.backText}>{tr("Усі учні")}</Text>
        </Tap>
        <AthletePanel
          key={cur.it.id}
          it={cur.it}
          g={cur.g}
          onOpen={() => cur.it.c && mode.open({ ...cur.it.c })}
          onChanged={() => void load()}
          onRemoved={() => { setSel(null); void load(); }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={phone ? { paddingTop: insets.top + 16, paddingBottom: 28, paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 30, paddingBottom: 56, paddingHorizontal: 28 }}>
      <View style={[k.head, phone && kq.head]}>
        <Tap
          onPress={async () => {
            const img = await pickPhoto();
            if (!img) return;
            setPhotoBusy(true);
            const e = await acc.setAvatar(img);
            setPhotoBusy(false);
            if (e) setErr(e);
          }}
          style={k.me}
          accessibilityRole="button"
          accessibilityLabel={tr("Змінити своє фото")}
        >
          <Avatar name={acc.profile?.display_name || tr("Я")} uri={acc.profile?.avatar} seed={acc.profile?.id ?? 'me'} size={64} />
          <View style={k.meEdit}><Icon name="plus" size={12} color="#0B0B10" /></View>
        </Tap>
        <View style={{ flex: 1 }}>
          <Text style={[k.title, phone && kq.title]}>{tr("Мої учні")}</Text>
          <Text style={k.lead}>{team.n ? `${countOf(team.n, 'учень', 'учні', 'учнів')}, ${team.today ? tr("{0} тренується сьогодні", team.today) : tr("сьогодні ще ніхто не тренувався")}` : tr("Поділися кодом або додай учня сам.")}</Text>
          <Text style={k.meHint}>{acc.profile?.avatar ? tr("Твоє фото бачать учні. Натисни, щоб змінити.") : tr("Натисни на кружечок, щоб поставити фото: його бачитимуть учні.")}</Text>
        </View>
        <View style={[k.codeBox, phone && kq.codeBox]}>
          <View>
            <Text style={k.codeCap}>{tr("Код для учнів")}</Text>
            <Text style={k.code}>{code}</Text>
          </View>
          <Tap onPress={copy} style={k.codeBtn} accessibilityRole="button">
            <Icon name={copied ? 'check' : 'plus'} size={15} color={colors.ink} />
            <Text style={k.codeBtnText}>{copied ? tr("Скопійовано") : tr("Копіювати")}</Text>
          </Tap>
          <Tap onPress={load} style={k.iconBtn} accessibilityLabel={tr("Оновити")}><Icon name="repeat" size={17} color={colors.muted} /></Tap>
        </View>
      </View>

      <View style={[k.kpis, phone && kq.kpis]}>
        <Kpi n={String(team.n)} l={tr("учнів")} />
        <Kpi n={`${team.active}/${team.n}`} l={tr("тренувались цього тижня")} color={team.active ? colors.up : undefined} />
        <Kpi n={String(team.idle)} l={tr("тиждень і довше без тренувань")} color={team.idle ? colors.down : undefined} />
        <Kpi n={String(team.prs)} l={tr("нових рекордів за 7 днів")} color={team.prs ? colors.gold : undefined} />
      </View>

      {err ? <Text style={k.err}>{err}</Text> : null}

      {list === null ? (
        <ActivityIndicator color={colors.muted} style={{ marginTop: 40 }} />
      ) : items.length === 0 && !adding ? (
        <View style={[k.cols, phone && kq.cols]}>
          <View style={[k.panel, { flex: 1 }, phone && kq.auto]}>
            <Text style={k.panelTitle}>{tr("Учень з застосунком")}</Text>
            {[tr("Учень встановлює Caesar Gym і входить в акаунт."), tr("У Налаштуваннях відкриває «Акаунт», далі «Мій тренер»."), tr("Вводить твій код {0}. Готово: він з’явиться тут.", code)].map((t, i) => (
              <View key={i} style={k.step}>
                <View style={k.stepN}><Text style={k.stepNText}>{i + 1}</Text></View>
                <Text style={k.stepText}>{t}</Text>
              </View>
            ))}
          </View>
          <View style={[k.panel, { flex: 1 }, phone && kq.auto]}>
            <Text style={k.panelTitle}>{tr("Учень без застосунку")}</Text>
            <Text style={k.stepText}>{tr("Додаєш учня сам і записуєш його тренування: календар, підходи, прогрес. Зручно, якщо ведеш людей у залі.")}</Text>
            <Tap onPress={() => setAdding(true)} style={[k.cta, { marginTop: 18 }]} accessibilityRole="button">
              <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
              <Text style={k.ctaText}>{tr("Додати учня")}</Text>
            </Tap>
          </View>
        </View>
      ) : (
        <>
          <Text style={k.gridTitle}>{tr("Учні")}</Text>
          <View style={[k.grid, phone && kq.grid]}>
            {adding ? (
              <View style={[k.sCard, phone && kq.sCard, { gap: 12 }]}>
                <Text style={k.itemName}>{tr("Новий учень")}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Tap onPress={async () => setNewPhoto((await pickPhoto()) ?? newPhoto)} accessibilityLabel={tr("Фото учня")}>
                    <Avatar name={newName || '+'} uri={newPhoto} seed={newName || 'new'} size={48} />
                  </Tap>
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder={tr("Ім’я учня")}
                    placeholderTextColor={colors.faint}
                    style={k.input}
                    autoFocus
                    onSubmitEditing={addNew}
                  />
                </View>
                <Text style={k.small}>{tr("Натисни на кружечок, щоб додати фото. Тренування цього учня записуєш ти.")}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Tap onPress={addNew} style={[k.mBtn, { backgroundColor: colors.ink, borderColor: colors.ink }, (!newName.trim() || photoBusy) && { opacity: 0.5 }]} disabled={!newName.trim() || photoBusy}>
                    <Text style={[k.mBtnText, { color: '#0B0B10' }]}>{photoBusy ? tr("Додаю…") : tr("Додати")}</Text>
                  </Tap>
                  <Tap onPress={() => { setAdding(false); setNewName(''); setNewPhoto(null); }} style={k.mBtn}><Text style={k.mBtnText}>{tr("Скасувати")}</Text></Tap>
                </View>
              </View>
            ) : (
              phone ? (
                <Tap onPress={() => setAdding(true)} style={kq.addRow} accessibilityRole="button">
                  <Text style={kq.addPlus}>+</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={k.itemName}>{tr("Додати учня")}</Text>
                    <Text style={k.itemMeta} numberOfLines={2}>{tr("Ім’я і фото. Потім учень підключиться за кодом.")}</Text>
                  </View>
                </Tap>
              ) : (
              <Tap onPress={() => setAdding(true)} style={[k.sCard, phone && kq.sCard, k.addItem, { alignItems: 'center', justifyContent: 'center', gap: 12 }]} accessibilityRole="button">
                <View style={[k.addIcon, { width: 56, height: 56, borderRadius: 28 }]}><Icon name="plus" size={22} color={colors.ink} /></View>
                <Text style={k.itemName}>{tr("Додати учня")}</Text>
                <Text style={[k.itemMeta, { textAlign: 'center' }]}>{tr("Ім’я і фото. Тренування записуєш ти, а потім учень може підключитись зі свого телефона.")}</Text>
              </Tap>
              )
            )}
            {items.map(({ it, g }) => {
              const t = g.last ? tplOf(it.data, g.last.typeId) : null;
              return (
                <Tap key={it.id} onPress={() => setSel(it.id)} style={[k.sCard, phone && kq.sCard]} accessibilityRole="button" accessibilityLabel={tr("Відкрити: {0}", it.name)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <Avatar name={it.name} uri={it.avatar} seed={it.id} size={56} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={k.sName} numberOfLines={1}>{it.name}</Text>
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                        <View style={k.ownTag}><Text style={k.ownTagText}>{it.kind === 'own' ? tr("веду сам") : tr("має застосунок")}</Text></View>
                      </View>
                    </View>
                    <Icon name="right" size={18} color={colors.faint} />
                  </View>
                  <View style={k.sStats}>
                    <View style={{ flex: 1 }}>
                      <Text style={k.sN}>{g.week}<Text style={k.wdOf}>/{g.goal}</Text></Text>
                      <Text style={k.kpiL}>{tr("цього тижня")}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={k.sN}>{g.month}</Text>
                      <Text style={k.kpiL}>{tr("за 30 днів")}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={k.sN}>{fmtNum(toT(Math.round(g.tons * 10) / 10))}<Text style={k.wdOf}>{' '}{tr("т")}</Text></Text>
                      <Text style={k.kpiL}>{tr("піднято")}</Text>
                    </View>
                  </View>
                  <Text style={k.itemMeta} numberOfLines={1}>
                    {g.trainingToday ? tr("Тренується сьогодні") : g.last ? tr("Останнє {0}: {1}", relativeDay(g.last.date), t?.id === 'free' ? tr("вільне") : t?.name) : tr("Ще не тренувався")}
                  </Text>
                  {g.idle && g.daysSince !== null ? <Text style={k.warn}>{g.daysSince}{' '}{tr("днів без тренувань")}</Text> : null}
                  {g.newPRs.length ? <Text style={k.goldText}>{countOf(g.newPRs.length, 'новий рекорд', 'нові рекорди', 'нових рекордів')}{' '}{tr("за тиждень")}</Text> : null}
                </Tap>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Kpi({ n, l, color }: { n: string; l: string; color?: string }) {
  const phone = usePhone();
  return (
    <View style={[k.kpi, phone && kq.kpi]}>
      <Text style={[k.kpiN, color ? { color } : null]}>{n}</Text>
      <Text style={k.kpiL}>{l}</Text>
    </View>
  );
}

function WeekDots({ n, goal }: { n: number; goal: number }) {
  return (
    <View style={{ alignItems: 'flex-end', gap: 5 }}>
      <Text style={k.wdN}>{n}<Text style={k.wdOf}>/{goal}</Text></Text>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: Math.max(goal, n) }, (_, i) => (
          <View key={i} style={[k.wd, i < n && { backgroundColor: n >= goal ? colors.up : colors.accent }]} />
        ))}
      </View>
    </View>
  );
}

function AthletePanel({
  it, g, onRemoved, onOpen, onChanged,
}: { it: Item; g: ReturnType<typeof digest>; onRemoved: () => void; onOpen: () => void; onChanged: () => void }) {
  const acc = useAccount();
  const phone = usePhone();
  const data = it.data;
  const own = it.kind === 'own';
  const [tab, setTab] = useState<'over' | 'log' | 'prs' | 'program'>('over');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [day, setDay] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const exById = useMemo(() => {
    const all = [...presetExercises, ...(data?.customExercises ?? [])];
    return (id: string) => all.find((e) => e.id === id);
  }, [data]);
  const today = toDateKey();
  const byDate = new Map(g.workouts.map((w) => [w.date, w]));

  const Workout = ({ date, compact }: { date: string; compact?: boolean }) => {
    const w = byDate.get(date)!;
    const t = tplOf(data, w.typeId);
    const ss = data!.sessions.filter((s) => s.date === date);
    const open = openDay === date;
    const tons = ss.reduce((n, s) => n + volume(s.sets), 0) / 1000;
    return (
      <View style={k.wCard}>
        <View style={k.wHead}>
          <Mark color={t.color} label={dayMark(t)} icon="check" size={34} />
          <Text style={k.wDate}>{formatDayShort(date)}</Text>
          <Text style={[k.wType, { color: t.color }]}>{t.id === 'free' ? tr("Вільне") : t.short}</Text>
          <View style={{ flex: 1 }} />
          {tons ? <Text style={k.wTons}>{fmtNum(toT(Math.round(tons * 10) / 10))}{' '}{tr("т")}</Text> : null}
        </View>
        <Text style={k.wName}>{t.name}</Text>
        {(compact ? ss.slice(0, 4) : ss).map((s) => {
          const ex = exById(s.exerciseId);
          return (
            <View key={s.id} style={k.exRow}>
              <Text style={k.exName} numberOfLines={1}>{ex?.name ?? s.exerciseId}</Text>
              <Text style={k.exSets} numberOfLines={1}>{fmtSets(s.sets, ex?.timed)}</Text>
            </View>
          );
        })}
        {compact && ss.length > 4 ? <Text style={k.exMore}>{tr("і ще")}{' '}{ss.length - 4}</Text> : null}
        {w.note ? <Text style={k.note}>«{w.note}»</Text> : null}
        {own ? null : (
          <Tap onPress={() => setOpenDay(open ? null : date)} style={k.cBtn} accessibilityRole="button">
            <Icon name="message" size={14} color={colors.ink} />
            <Text style={k.cBtnText}>{open ? tr("Сховати коментарі") : tr("Коментар учню")}</Text>
          </Tap>
        )}
        {open && !own ? <View style={{ marginTop: 10 }}><CommentThread athleteId={it.id} day={date} compact /></View> : null}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, minWidth: 0, gap: 16 }}>
      <View style={k.panel}>
        <SoftGlow color={avColor(it.id)} cx="100%" cy="-10%" r="90%" opacity={0.3} />
        <View style={[k.pHead, phone && kq.pHead]}>
          <Tap
            disabled={!own}
            onPress={async () => {
              const img = await pickPhoto();
              if (!img) return;
              const e = await acc.updateClient(it.id, { avatar: img });
              if (e) setErr(e);
              else onChanged();
            }}
            accessibilityLabel={own ? tr("Змінити фото учня") : undefined}
          >
            <Avatar name={it.name} uri={it.avatar} seed={it.id} size={64} />
          </Tap>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[k.pName, phone && kq.pName]} numberOfLines={1}>{it.name}</Text>
            <Text style={k.pMail} numberOfLines={1}>{own ? tr("Ведеш сам: тренування записуєш ти") : it.email}</Text>
          </View>
          {own ? (
            <Tap onPress={onOpen} style={[k.rec, phone && kq.rec]} accessibilityRole="button">
              <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
              <Icon name="plus" size={16} color="#fff" />
              <Text style={k.recText}>{tr("Записати тренування")}</Text>
            </Tap>
          ) : null}
          {g.idle ? <View style={[k.badge, { backgroundColor: alpha(colors.down, 0.15) }]}><Text style={[k.badgeText, { color: colors.down }]}>{tr("Давно не тренувався")}</Text></View> : null}
          {g.trainingToday ? <View style={[k.badge, { backgroundColor: alpha(colors.up, 0.15) }]}><Text style={[k.badgeText, { color: colors.up }]}>{tr("Тренується сьогодні")}</Text></View> : null}
        </View>
        <View style={[k.pKpis, phone && kq.pKpis]}>
          <Kpi n={`${g.week}/${g.goal}`} l={tr("цього тижня")} color={g.week >= g.goal ? colors.up : undefined} />
          <Kpi n={g.last ? relativeDay(g.last.date) : '—'} l={tr("останнє тренування")} />
          <Kpi n={String(g.month)} l={tr("тренувань за 30 днів")} />
          <Kpi n={tr("{0} т", fmtNum(toT(Math.round(g.tons * 10) / 10)))} l={tr("піднято за 30 днів")} />
        </View>
      </View>

      {own && it.c?.invite_code ? (
        <View style={[k.invite, phone && kq.invite]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={k.exName}>{tr("Підключити")}{' '}{it.name}{' '}{tr("до застосунку")}</Text>
            <Text style={[k.small, { marginTop: 4 }]}>
              
              {tr("Учень встановлює Caesar Gym, створює акаунт і в «Акаунт → Мій тренер» вводить цей код. Усі тренування, які ти записав, з’являться в нього, а ти й далі бачитимеш його прогрес.")}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 8 }}>
            <Text style={k.inviteCode}>{it.c.invite_code}</Text>
            <Tap
              onPress={() => {
                try { void (navigator as any).clipboard?.writeText(it.c!.invite_code); } catch { /* */ }
              }}
              style={k.codeBtn}
            >
              <Text style={k.codeBtnText}>{tr("Копіювати код")}</Text>
            </Tap>
          </View>
        </View>
      ) : null}

      <Segmented
        options={own
          ? [{ id: 'over', label: tr("Календар") }, { id: 'log', label: tr("Усі тренування") }, { id: 'prs', label: tr("Рекорди") }]
          : [{ id: 'over', label: tr("Календар") }, { id: 'log', label: tr("Усі тренування") }, { id: 'prs', label: tr("Рекорди") }, { id: 'program', label: tr("Програма") }]}
        value={tab}
        onChange={setTab}
      />

      {!data && tab !== 'over' && tab !== 'program' ? <Text style={k.small}>{own ? tr("Тренувань ще нема. Натисни «Записати тренування».") : tr("Учень ще не синхронізував записи.")}</Text> : null}

      {tab === 'over' ? (
        <>
          <View style={k.panel}>
            <View style={k.calHead}>
              <Text style={k.panelTitle}>{monthNames[month.getMonth()]} {month.getFullYear()}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Tap onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={k.iconBtn} accessibilityLabel={tr("Попередній місяць")}><Icon name="left" size={16} color={colors.ink} /></Tap>
                <Tap onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={k.iconBtn} accessibilityLabel={tr("Наступний місяць")}><Icon name="right" size={16} color={colors.ink} /></Tap>
              </View>
            </View>
            <View style={k.calRow}>{weekLetters.map((l) => <Text key={l} style={k.calL}>{l}</Text>)}</View>
            <View style={k.calGrid}>
              {(() => {
                const y = month.getFullYear();
                const m = month.getMonth();
                const lead = (new Date(y, m, 1).getDay() + 6) % 7;
                const n = new Date(y, m + 1, 0).getDate();
                const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => toDateKey(new Date(y, m, i + 1)))];
                return cells.map((d, i) => {
                  if (!d) return <View key={`e${i}`} style={k.calCell} />;
                  const w = byDate.get(d);
                  const t = w ? tplOf(data, w.typeId) : null;
                  const on = d === (day ?? g.last?.date);
                  return (
                    <Tap key={d} onPress={() => setDay(d)} style={k.calCell} accessibilityLabel={`${Number(d.slice(8))}${t ? `: ${t.name}` : ''}`}>
                      <View style={[k.calDay, t && { backgroundColor: alpha(t.color, 0.16), borderColor: alpha(t.color, 0.45) }, on && { borderColor: colors.ink, borderWidth: 1.5 }]}>
                        <Text style={[k.calNum, d === today && { color: colors.accent }, d > today && { color: colors.faint }]}>{Number(d.slice(8))}</Text>
                        {t ? <View style={[k.calDot, { backgroundColor: t.color }]} /> : null}
                      </View>
                    </Tap>
                  );
                });
              })()}
            </View>
          </View>
          {(() => {
            const d = day ?? g.last?.date;
            if (!d) return <Text style={k.small}>{own ? tr("Тренувань ще нема. Натисни «Записати тренування» вгорі.") : tr("Учень ще не записав жодного тренування.")}</Text>;
            if (byDate.has(d)) return <Workout key={d} date={d} />;
            return (
              <View style={k.panel}>
                <Text style={k.exName}>{formatDayShort(d)}{tr(": тренування не було.")}</Text>
                {own ? <Text style={k.small}>{tr("Щоб записати тренування на цей день, натисни «Записати тренування» і обери дату в календарі учня.")}</Text> : null}
              </View>
            );
          })()}
          <View style={[{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }, phone && { flexDirection: 'column', alignItems: 'stretch' }]}>
            <View style={[{ flex: 1.3, minWidth: 0, gap: 12 }, phone && kq.auto]}>
              <Text style={k.secTitle}>{tr("Останні тренування")}</Text>
              {g.workouts.slice(0, 2).map((w) => <Workout key={w.date} date={w.date} compact />)}
              {!g.workouts.length ? <Text style={k.small}>{tr("Записів ще нема.")}</Text> : null}
            </View>
            <View style={[k.panel, { flex: 1, minWidth: 0 }, phone && kq.auto]}>
              <Text style={k.panelTitle}>{tr("Найкращі ваги")}</Text>
              {g.bestPRs.slice(0, 6).map((p) => (
                <View key={p.exerciseId} style={k.prRow}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={k.exName} numberOfLines={1}>{exById(p.exerciseId)?.name ?? p.exerciseId}</Text>
                    <Text style={k.exSets}>{relativeDay(p.date)}</Text>
                  </View>
                  <Text style={k.prVal}>{fmtW(Math.round(p.value * 2) / 2)}{' '}{tr("кг")}</Text>
                </View>
              ))}
              {!g.bestPRs.length ? <Text style={k.small}>{tr("Рекордів ще нема.")}</Text> : null}
            </View>
          </View>
        </>
      ) : null}

      {data && tab === 'log' ? (
        <View style={{ gap: 12 }}>
          {g.workouts.slice(0, 30).map((w) => <Workout key={w.date} date={w.date} />)}
          {!g.workouts.length ? <Text style={k.small}>{tr("Записів ще нема.")}</Text> : null}
        </View>
      ) : null}

      {data && tab === 'prs' ? (
        <View style={k.panel}>
          {g.bestPRs.map((p) => (
            <View key={p.exerciseId} style={k.prRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={k.exName} numberOfLines={1}>{exById(p.exerciseId)?.name ?? p.exerciseId}</Text>
                <Text style={k.exSets}>{relativeDay(p.date)}{p.kind === '1rm' ? tr(", розрахунковий максимум") : ''}</Text>
              </View>
              <Text style={k.prVal}>{fmtW(Math.round(p.value * 2) / 2)}{' '}{tr("кг")}</Text>
            </View>
          ))}
          {!g.bestPRs.length ? <Text style={k.small}>{tr("Рекордів ще нема.")}</Text> : null}
        </View>
      ) : null}

      {tab === 'program' && !own ? (
        <View style={k.panel}>
          <Text style={k.panelTitle}>{tr("Програма учня")}</Text>
          <ProgramEditor athleteId={it.id} customExercises={data?.customExercises ?? []} />
        </View>
      ) : null}

      <View style={k.manage}>
        {confirm ? (
          <>
            <Text style={[k.small, { flex: 1 }]}>{own ? tr("Учня і всі його записи буде видалено назавжди.") : tr("Учень перестане бути твоїм. Його записи залишаться в нього.")}</Text>
            <Tap onPress={async () => { const e = own ? await acc.deleteClient(it.id) : await acc.removeAthlete(it.id); if (e) setErr(e); else onRemoved(); }} style={[k.mBtn, { borderColor: colors.down }]}><Text style={[k.mBtnText, { color: colors.down }]}>{own ? tr("Видалити") : tr("Відключити")}</Text></Tap>
            <Tap onPress={() => setConfirm(false)} style={k.mBtn}><Text style={k.mBtnText}>{tr("Скасувати")}</Text></Tap>
          </>
        ) : (
          <Tap onPress={() => setConfirm(true)} style={k.mBtn}><Text style={[k.mBtnText, { color: colors.muted }]}>{own ? tr("Видалити учня") : tr("Відключити учня")}</Text></Tap>
        )}
      </View>
      {err ? <Text style={k.err}>{err}</Text> : null}
    </View>
  );
}

const k = StyleSheet.create({
  hero: { borderRadius: 32, padding: 40, overflow: 'hidden', backgroundColor: '#121218', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  cap: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  heroTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 44, lineHeight: 50, letterSpacing: 0.3, marginTop: 8 },
  heroText: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 12, maxWidth: 620 },
  feats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 28 },
  feat: { flexBasis: '23%', flexGrow: 1, minWidth: 200, padding: 18, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.045)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  featIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
  featTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginTop: 14 },
  featText: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  cta: { alignSelf: 'flex-start', height: 54, paddingHorizontal: 30, borderRadius: 27, overflow: 'hidden', justifyContent: 'center', marginTop: 28 },
  ctaText: { color: '#000', fontFamily: fonts.displaySemi, fontSize: 16 },
  small: { color: colors.faint, fontSize: 13, lineHeight: 19, marginTop: 12 },
  err: { color: colors.down, fontSize: 14, marginTop: 12 },

  head: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 40, lineHeight: 46, letterSpacing: 0.3 },
  lead: { color: colors.muted, fontSize: 15, marginTop: 6 },
  codeBox: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, paddingLeft: 18, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  codeCap: { color: colors.faint, fontSize: 11, fontWeight: '700' },
  code: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 22, letterSpacing: 0.3 },
  codeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: colors.surfaceHi },
  codeBtnText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  kpis: { flexDirection: 'row', gap: 12, marginTop: 22 },
  kpi: { flex: 1, paddingVertical: 4 },
  kpiN: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 28, lineHeight: 34, letterSpacing: 0.3 },
  kpiL: { color: colors.muted, fontSize: 13, fontWeight: '500', marginTop: 2 },

  cols: { flexDirection: 'row', gap: 20, marginTop: 20, alignItems: 'flex-start' },
  list: { width: 330, gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  itemOn: { backgroundColor: colors.surfaceHi, borderColor: colors.line },
  itemName: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  itemMeta: { color: colors.muted, fontSize: 12, fontWeight: '600', marginTop: 2 },
  warn: { color: colors.down, fontSize: 12, fontWeight: '700', marginTop: 3 },
  goldText: { color: colors.gold, fontSize: 12, fontWeight: '700', marginTop: 3 },
  wdN: { color: colors.ink, fontFamily: fonts.display, fontSize: 16 },
  wdOf: { color: colors.faint, fontSize: 12 },
  wd: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)' },

  panel: { padding: 22, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  panelTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 20, letterSpacing: 0.3, marginBottom: 12 },
  pHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pName: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 28, lineHeight: 34, letterSpacing: 0.3 },
  pMail: { color: colors.faint, fontSize: 13, fontWeight: '600' },
  badge: { justifyContent: 'center' },
  badgeText: { fontSize: 14, fontWeight: '800' },
  pKpis: { flexDirection: 'row', gap: 10, marginTop: 20 },
  week: { flexDirection: 'row' },
  wkDay: { flex: 1, alignItems: 'center', gap: 6 },
  wkL: { color: colors.faint, fontSize: 11, fontWeight: '700' },
  wkDot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  wkEmpty: { borderWidth: 1, borderColor: colors.hair, backgroundColor: 'rgba(255,255,255,0.03)' },
  wkNum: { color: colors.ink, fontFamily: fonts.displaySemi, fontSize: 14 },
  wkName: { color: colors.muted, fontSize: 11, fontWeight: '600', height: 14 },
  secTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 20, letterSpacing: 0.3 },
  wCard: { padding: 18, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  wBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  wHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wDate: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  wType: { fontSize: 13, fontWeight: '800' },
  wTons: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  wName: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 4, marginBottom: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  exDot: { width: 7, height: 7, borderRadius: 4 },
  exName: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1 },
  exSets: { color: colors.faint, fontSize: 13 },
  exMore: { color: colors.faint, fontSize: 12, marginTop: 4 },
  note: { color: colors.muted, fontSize: 13, fontStyle: 'italic', marginTop: 8 },
  cBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surfaceHi, marginTop: 12 },
  cBtnText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  prRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  prIcon: { width: 24, alignItems: 'center', justifyContent: 'center' },
  prVal: { color: colors.ink, fontFamily: fonts.display, fontSize: 16 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  stepN: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
  stepNText: { color: colors.ink, fontWeight: '800', fontSize: 13 },
  stepText: { color: colors.ink, fontSize: 15 },
  me: { width: 64, height: 64 },
  gridTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 24, letterSpacing: 0.3, marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  sCard: { width: '32%', flexGrow: 0, minHeight: 210, padding: 20, borderRadius: 26, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  sName: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 20, letterSpacing: 0.3 },
  sStats: { flexDirection: 'row', gap: 8, marginVertical: 16, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.hair },
  sN: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', letterSpacing: 0.3, fontSize: 20 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: colors.surfaceHi },
  backText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  invite: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 22, backgroundColor: alpha(colors.accent, 0.08), borderWidth: 1, borderColor: alpha(colors.accent, 0.3) },
  inviteCode: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 28, letterSpacing: 0.3 },
  meEdit: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.bg },
  meHint: { color: colors.faint, fontSize: 12, fontWeight: '600', marginTop: 4 },
  input: { flex: 1, height: 44, borderRadius: 14, paddingHorizontal: 14, color: colors.ink, fontSize: 15, backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.hair },
  addItem: { borderStyle: 'dashed', borderColor: colors.line, backgroundColor: 'transparent' },
  addIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
  ownTag: { justifyContent: 'center' },
  ownTagText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 46, paddingHorizontal: 20, borderRadius: 23, overflow: 'hidden' },
  recText: { color: '#000', fontSize: 14, fontWeight: '800' },
  calHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calRow: { flexDirection: 'row' },
  calL: { width: `${100 / 7}%`, textAlign: 'center', color: colors.faint, fontSize: 11, fontWeight: '700', paddingBottom: 6 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, padding: 3 },
  calDay: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.025)' },
  calNum: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  calDot: { width: 6, height: 6, borderRadius: 3 },
  manage: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-end' },
  mBtn: { height: 36, paddingHorizontal: 16, borderRadius: 18, justifyContent: 'center', borderWidth: 1, borderColor: colors.hair },
  mBtnText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
});

/** Кабінет тренера на телефоні */
const kq = StyleSheet.create({
  auto: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  hero: { padding: 22, borderRadius: 26 },
  heroTitle: { fontSize: 32, lineHeight: 37 },
  feats: { flexDirection: 'column' },
  feat: { flexBasis: 'auto', minWidth: 0 },
  head: { flexDirection: 'column', alignItems: 'flex-start', gap: 14 },
  title: { fontSize: 30, lineHeight: 36 },
  codeBox: { alignSelf: 'stretch' },
  kpis: { flexWrap: 'wrap', rowGap: 14, marginTop: 16 },
  kpi: { flexGrow: 0, flexShrink: 0, flexBasis: '46%' },
  cols: { flexDirection: 'column', alignItems: 'stretch' },
  grid: { flexDirection: 'column' },
  sCard: { width: '100%', minHeight: 0 },
  pHead: { flexWrap: 'wrap' },
  pName: { fontSize: 24, lineHeight: 29 },
  pKpis: { flexWrap: 'wrap', rowGap: 14 },
  invite: { flexDirection: 'column', alignItems: 'stretch' },
  rec: { width: '100%', justifyContent: 'center', marginTop: 4 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line },
  addPlus: { color: colors.accent, fontFamily: fonts.display, textTransform: 'uppercase', letterSpacing: 0.3, fontSize: 30, lineHeight: 32, width: 28, textAlign: 'center' },
});
