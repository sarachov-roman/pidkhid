import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseThumb } from '../components/ExerciseArt';
import { Icon } from '../components/Icon';
import { Card, Header, SectionTitle, Tap } from '../components/ui';
import { DayTemplate, dayTemplates, freeDay } from '../data/templates';
import { presetExercises } from '../data/exercises';
import { ProgramBuilder } from './ProgramBuilder';
import { useAccount } from '../cloud/account';
import { programOf, programs } from '../data/programs';
import { Session, useStore } from '../store';
import { alpha, colors, fonts, groupById, textOn } from '../theme';
import { BRAND, Grad, gradOf, SoftGlow } from '../components/Glow';
import { countOf, fmtNum, fmtSets, formatDay, relativeDay, suggestNext, toDateKey, topWeight, volume, workSets } from '../utils';
import { fmtW, toT, tr } from '../i18n';
import { equipOf } from '../data/exerciseInfo';

type Sugg = { text: string; up: boolean };
const presetIds = new Set(presetExercises.map((e) => e.id));

/** Що спробувати наступного разу, з того, як пройшов минулий */
export function suggest(s: Session, timed = false, dumbbell = false): Sugg {
  // те саме правило, що й «Ціль» у тренуванні
  const n = suggestNext(s.sets, timed, dumbbell);
  if (!n) return { text: '', up: false };
  const top = topWeight(s.sets);
  if (timed) return { text: tr("{0} с: на 5 секунд довше", n.reps), up: false };
  if (n.weight <= 0) return { text: tr("{0} повторів: +1 до рекорду", n.reps), up: false };
  if (n.weight > top) return { text: tr("{0} кг × {1}: додай {2} кг", fmtW(n.weight), n.reps, fmtNum(Math.round((n.weight - top) * 10) / 10)), up: true };
  const ws = workSets(s.sets).filter((x) => x.weight === top);
  const min = Math.min(...ws.map((x) => x.reps));
  if (n.reps > min) return { text: tr("{0} кг × {1}: та сама вага, +1 повтор", fmtW(top), n.reps), up: false };
  return { text: tr("{0} кг × {1}: закріпи ту саму вагу", fmtW(top), n.reps), up: false };
}

/** Мої дні: кожен день програми з цифрами, минулим разом і планом на наступний */
export function ProgramScreen({
  onBack, onOpenDay, onOpenExercise, startCreate = false,
}: { onBack?: () => void; onOpenDay: (date: string) => void; onOpenExercise: (id: string) => void; startCreate?: boolean }) {
  const { exerciseById, workouts, sessions, startWorkout, program, programName, setProgram, exercises, addExercise } = useStore();
  // з головної «Створити програму» — одразу відкриваємо порожній конструктор
  const [blank, setBlank] = useState(startCreate);
  const acc = useAccount();
  const fromCoach = !!acc.coach && !programName && !programOf(program ?? []);
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 1000;
  const phone = !wide;
  const [opened, setOpened] = useState(startCreate);
  const open = () => setOpened(true);
  const scroller = useRef<any>(null);
  useEffect(() => { scroller.current?.scrollTo({ y: 0, animated: false }); }, [opened]);
  // на телефоні список завжди відкриває свіжий стан, без залишків попереднього режиму
  useEffect(() => { if (!opened) { setMode('day'); setBlank(false); } }, [opened]);
  const today = toDateKey();
  const todayW = workouts.find((w) => w.date === today);
  const [openAll, setOpenAll] = useState<Record<string, boolean>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<'day' | 'catalog' | 'edit'>(startCreate ? 'edit' : 'day');
  const editing = mode === 'edit';

  const days = useMemo(
    () =>
      dayTemplates.map((t) => {
        const ws = workouts.filter((w) => w.typeId === t.id).sort((a, b) => (a.date < b.date ? 1 : -1));
        const tonsOf = (date: string) => sessions.filter((s) => s.date === date).reduce((n, s) => n + volume(s.sets), 0) / 1000;
        const mins = ws
          .map((w) => (w.startedAt && w.endedAt ? (w.endedAt - w.startedAt) / 60000 : 0))
          .filter((m) => m >= 10 && m <= 240);
        const last = ws[0];
        const prev = ws[1];
        const lastSessions = last ? sessions.filter((s) => s.date === last.date && workSets(s.sets).length) : [];
        // скільки разів робив кожну вправу дня
        const doneCount = new Map<string, number>();
        for (const w of ws) for (const s of sessions) if (s.date === w.date) doneCount.set(s.exerciseId, (doneCount.get(s.exerciseId) ?? 0) + 1);
        return {
          t,
          count: ws.length,
          last,
          lastTons: last ? tonsOf(last.date) : 0,
          prevTons: prev ? tonsOf(prev.date) : null,
          avgMin: mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : null,
          lastSessions,
          doneCount,
        };
      }),
    [workouts, sessions, program], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const start = (t: DayTemplate) => {
    if (!todayW) startWorkout(today, t.id);
    onOpenDay(today);
  };

  // наступний за колом: той, що найдовше не робив
  const nextId = [...days].sort((a, b) => (a.last?.date ?? '') < (b.last?.date ?? '') ? -1 : 1)[0]?.t.id;

  if (wide || phone) {
    const d = days.find((x) => x.t.id === (sel ?? nextId)) ?? days[0];
    if (!d) return null;
    const { t } = d;
    const dT = d.prevTons !== null ? Math.round((d.lastTons - d.prevTons) * 10) / 10 : null;
    const planned = t.blocks.flatMap((b) => b.ids);
    const tried = planned.filter((id) => d.doneCount.has(id)).length;
    const btnFg = textOn(gradOf(t.color)[0]);
    const curProg = programOf(dayTemplates);
    return (
      <ScrollView ref={scroller} contentContainerStyle={phone ? { paddingTop: insets.top + 16, paddingBottom: 28, paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 30, paddingBottom: 56, paddingHorizontal: 28 }}>
        {phone && opened ? (
          <Tap onPress={() => { setOpened(false); if (mode !== 'day') setMode('day'); }} hitSlop={10} style={q.back} accessibilityRole="button">
            <Icon name="left" size={18} color={colors.ink} />
            <Text style={q.backText}>{tr("Мої дні")}</Text>
          </Tap>
        ) : (<>
        <Text style={[p2.title, phone && q.title]}>{tr("Мої дні")}</Text>
        <Text style={[p2.lead, phone && q.lead]}>{program && fromCoach ? tr("Програма від тренера. ") : ''}{tr("Обери день: побачиш, як пройшов минулий раз і що робити наступного.")}</Text>
        </>)}
        <View style={[p2.cols, phone && q.cols]}>
          {/* Список днів */}
          {(!phone || !opened) && <View style={[p2.list, phone && q.list]}>
            <View style={[p2.prog, (mode === 'catalog' || editing) && { borderColor: colors.line }]}>
              <Text style={p2.listCap}>{tr("Програма")}</Text>
              <Text style={p2.progName}>{curProg ? curProg.name : programName || tr("Моя програма")}</Text>
              <Text style={p2.progTag}>{curProg ? curProg.tagline : tr("{0}, складена під себе", countOf(dayTemplates.length, 'день', 'дні', 'днів'))}</Text>
              <View style={p2.progBtns}>
                <Tap onPress={() => { setBlank(false); setMode('catalog'); if (phone) open(); }} style={[p2.progBtn, mode === 'catalog' && p2.progBtnOn]} accessibilityRole="button" accessibilityState={{ selected: mode === 'catalog' }}>
                  <Icon name="layers" size={15} color={colors.ink} />
                  <Text style={p2.progBtnText}>{tr("Змінити програму")}</Text>
                </Tap>
                <Tap onPress={() => { setBlank(false); setMode('edit'); if (phone) open(); }} style={[p2.progBtn, editing && !blank && p2.progBtnOn]} accessibilityRole="button" accessibilityState={{ selected: editing && !blank }}>
                  <Icon name="sliders" size={15} color={colors.ink} />
                  <Text style={p2.progBtnText}>{tr("Редагувати")}</Text>
                </Tap>
              </View>
            </View>
            <Text style={[p2.listCap, { marginTop: 8 }]}>{tr("Дні програми")}</Text>
            {days.map((x) => {
              const on = mode === 'day' && x.t.id === t.id;
              return (
                <Tap key={x.t.id} onPress={() => { setMode('day'); setSel(x.t.id); if (phone) open(); }} style={[p2.item, on && { backgroundColor: colors.surfaceHi, borderColor: alpha(x.t.color, 0.6) }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <Text style={[p2.bigNum, { color: x.t.color }]}>{x.t.short.replace(/\D+/g, '') || '•'}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={p2.itemTop}>
                      <Text style={p2.itemName} numberOfLines={2}>{x.t.name}</Text>
                      {x.t.id === nextId ? <View style={p2.next}><Text style={p2.nextText}>{tr("далі")}</Text></View> : null}
                    </View>
                    <Text style={p2.itemMeta} numberOfLines={1}>
                      {x.count ? tr("{0}, востаннє {1}", countOf(x.count, 'раз', 'рази', 'разів'), relativeDay(x.last!.date)) : tr("ще не було")}
                    </Text>
                  </View>
                </Tap>
              );
            })}

            <Text style={[p2.listCap, { marginTop: 14 }]}>{tr("Інші варіанти")}</Text>
            <Tap onPress={() => start(freeDay)} style={p2.item} accessibilityRole="button">
              <Text style={[p2.bigNum, { color: colors.muted }]}>+</Text>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={p2.itemName}>{tr("Вільне тренування")}</Text>
                <Text style={p2.itemFocus} numberOfLines={1}>{tr("Без плану: вправи вибираєш сам")}</Text>
              </View>
            </Tap>
          </View>}

          {/* Вибраний день */}
          {phone && !opened ? null : mode === 'catalog' ? (
            <View style={[{ flex: 1, minWidth: 0, gap: 14 }, phone && q.auto]}>
              <Tap onPress={() => { setBlank(true); setMode('edit'); }} style={[p2.own, phone && q.own]} accessibilityRole="button">
                <SoftGlow color={colors.accent} cx="90%" cy="0%" r="90%" opacity={0.35} />
                <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <Text style={[p2.ownTitle, phone && { fontSize: 24 }]}>{tr("Скласти свою програму")}</Text>
                  <Text style={p2.ownText}>{tr("Своя назва, від 1 до 7 днів і будь-які вправи, навіть яких нема в списку. Бачиш її лише ти.")}</Text>
                </View>
                <View style={[p2.ownBtn, phone && { alignSelf: 'stretch' }]}>
                  <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
                  <Icon name="plus" size={17} color="#fff" />
                  <Text style={p2.ownBtnText}>{tr("Створити")}</Text>
                </View>
              </Tap>
              <Text style={[p2.listCap, { marginTop: 10, marginLeft: 4 }]}>{tr("Або візьми готову")}</Text>
              <View style={[p2.progGrid, phone && q.progGrid]}>
                {programs.map((pr) => {
                  const cur = curProg?.id === pr.id;
                  return (
                    <View key={pr.id} style={[p2.card, phone && q.card, p2.progCard, phone && q.progCard, cur && { borderColor: alpha(colors.accent, 0.6) }]}>
                      <View style={p2.progCardHead}>
                        <Text style={p2.progCardName}>{pr.name}</Text>
                        <Text style={p2.perWeekText}>{pr.days.length}{tr("× на тиждень")}</Text>
                      </View>
                      <Text style={p2.progAbout}>{pr.about}</Text>
                      <View style={{ gap: 8, marginTop: 14 }}>
                        {pr.days.map((dd, n) => (
                          <View key={dd.id} style={p2.progDay}>
                            <Text style={[p2.progDayNum, { color: dd.color }]}>{n + 1}</Text>
                            <Text style={p2.progDayName} numberOfLines={1}>{dd.name}</Text>
                          </View>
                        ))}
                      </View>
                      <View style={phone ? { height: 18 } : { flex: 1 }} />
                      {cur ? (
                        <View style={[p2.choose, { backgroundColor: colors.surfaceHi }]}><Icon name="check" size={16} color={colors.up} /><Text style={[p2.chooseText, { color: colors.ink }]}>{tr("Твоя програма зараз")}</Text></View>
                      ) : (
                        <Tap
                          onPress={() => {
                            setProgram(pr.id === 'antag' ? null : pr.days, null);
                            setSel(null);
                            setMode('day');
                            setOpened(false);
                          }}
                          style={p2.choose}
                          accessibilityRole="button"
                        >
                          <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
                          <Text style={p2.chooseText}>{tr("Обрати")}{' '}{pr.name.toLowerCase()}</Text>
                        </Tap>
                      )}
                    </View>
                  );
                })}
              </View>
              {!curProg && program ? (
                <Text style={p2.note}>{tr("Зараз у тебе своя програма. Якщо обереш готову, свою можна буде скласти знову.")}</Text>
              ) : null}
            </View>
          ) : editing ? (
            <ProgramBuilder
              key={blank ? 'blank' : 'cur:' + (programName ?? '') + dayTemplates.length}
              blank={blank}
              start={dayTemplates}
              startName={programName || curProg?.name || ''}
              customExercises={exercises.filter((e) => !presetIds.has(e.id))}
              addExercise={addExercise}
              phone={phone}
              onCancel={() => { setBlank(false); setMode(blank ? 'catalog' : 'day'); if (!blank) setOpened(false); }}
              onSave={(ds, nm) => { setProgram(ds, nm); setBlank(false); setSel(null); setMode('day'); setOpened(false); }}
              onReset={!blank && program && !curProg ? () => { setProgram(null, null); setSel(null); setMode('day'); setOpened(false); } : undefined}
            />
          ) : (
          <View style={[{ flex: 1, minWidth: 0, gap: 16 }, phone && q.auto]}>
            <View style={[p2.head, phone && q.head]}>
              <SoftGlow color={t.color} cx="85%" cy="-20%" r="100%" opacity={0.4} />
              <View style={[p2.headTop, phone && q.headTop]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={p2.kicker}>{t.id === nextId ? tr("{0}, наступний за колом", t.short) : t.short}</Text>
                  <Text style={[p2.name, phone && q.name]}>{t.name}</Text>
                  <Text style={[p2.focus, phone && q.focus]}>{[...new Set(t.blocks.map((b) => b.title))].join(', ')}</Text>
                </View>
                <Tap onPress={() => start(t)} style={[p2.start, phone && q.start]} accessibilityRole="button">
                  <Grad colors={gradOf(t.color)} angle="right" style={StyleSheet.absoluteFill} />
                  <Text style={[p2.startText, { color: btnFg }]}>{todayW ? tr("Відкрити сьогодні") : tr("Почати цей день")}</Text>
                  <Icon name="right" size={17} color={btnFg} />
                </Tap>
              </View>
              <View style={[p2.kpis, phone && q.kpis]}>
                <Kpi n={String(d.count)} l={d.count ? tr("{0} зроблено", countOf(d.count, 'раз', 'рази', 'разів').replace(/^\d+\s/, '')) : tr("ще не було")} />
                <Kpi n={d.last ? relativeDay(d.last.date) : '—'} l={tr("востаннє")} />
                <Kpi n={d.avgMin ? tr("{0} хв", d.avgMin) : '—'} l={tr("триває в середньому")} />
                <Kpi
                  n={d.last ? tr("{0} т", fmtNum(toT(Math.round(d.lastTons * 10) / 10))) : '—'}
                  l={tr("піднято минулого разу")}
                  sub={dT !== null && dT !== 0 ? { text: tr("{0}{1} т до попереднього", dT > 0 ? '▲ +' : '▼ ', fmtNum(toT(dT))), color: dT > 0 ? colors.up : colors.down } : undefined}
                />
              </View>
            </View>

            <View style={[p2.card, phone && q.card]}>
              <View style={[p2.cardHead, phone && q.cardHead]}>
                <Text style={p2.cardTitle}>{tr("План на наступний раз")}</Text>
                {d.last ? <Text style={p2.cardHint}>{tr("за тренуванням")}{' '}{formatDay(d.last.date)}</Text> : null}
              </View>
              {d.lastSessions.length ? (
                <>
                  <View style={[p2.thead, phone && q.thead]}>
                    <Text style={[p2.th, { flex: 1.4 }]}>{tr("Вправа")}</Text>
                    <Text style={[p2.th, { flex: 1 }]}>{tr("Минулого разу")}</Text>
                    <Text style={[p2.th, { flex: 1.1 }]}>{tr("Наступного разу")}</Text>
                  </View>
                  {d.lastSessions.map((x, i) => {
                    const ex = exerciseById(x.exerciseId);
                    const sg = suggest(x, ex?.timed, equipOf(x.exerciseId) === 'dumbbell');
                    return (
                      <Tap key={x.id} onPress={() => onOpenExercise(x.exerciseId)} style={[p2.tr, phone && q.tr, i % 2 === 0 && p2.trAlt]} accessibilityRole="button">
                        <View style={[{ flex: 1.4, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }, phone && q.auto]}>
                          <Text style={p2.exName} numberOfLines={1}>{ex?.name ?? x.exerciseId}</Text>
                        </View>
                        <Text style={[p2.cell, { flex: 1 }, phone && q.auto, phone && { fontSize: 12, color: colors.faint }]} numberOfLines={1}>{phone ? tr("було {0}", fmtSets(x.sets, ex?.timed)) : fmtSets(x.sets, ex?.timed)}</Text>
                        <View style={[{ flex: 1.1, flexDirection: 'row', alignItems: 'center', gap: 8 }, phone && q.auto]}>
                          <View style={p2.tag}>
                            <Text style={[p2.tagText, { color: sg.up ? colors.up : colors.muted }]}>{sg.up ? tr("+2,5 кг") : tr("+1 повтор")}</Text>
                          </View>
                          <Text style={p2.cell} numberOfLines={1}>{sg.text.split(':')[0]}</Text>
                        </View>
                      </Tap>
                    );
                  })}
                  <Text style={p2.note}>{tr("Якщо всі робочі підходи вийшли по 10 повторів і більше, додай 2,5 кг. Якщо ні, тримай вагу й добирай повтори.")}</Text>
                </>
              ) : (
                <Text style={p2.note}>{tr("Цей день ще не робив. Після першого разу тут з'явиться план.")}</Text>
              )}
            </View>

            <View style={[p2.card, phone && q.card]}>
              <View style={[p2.cardHead, phone && q.cardHead]}>
                <Text style={p2.cardTitle}>{tr("Вправи дня")}</Text>
                <Text style={p2.cardHint}>{tr("спробував")}{' '}{tried}{' '}{tr("з")}{' '}{planned.length}</Text>
              </View>
              {t.blocks.every((b) => b.ids.length === 1) ? (
                <View style={p2.flat}>
                  {t.blocks.map((b, i) => {
                    const id = b.ids[0];
                    const ex = exerciseById(id);
                    if (!ex) return null;
                    const n = d.doneCount.get(id) ?? 0;
                    return (
                      <Tap key={id + i} onPress={() => onOpenExercise(id)} style={[p2.flatRow, i > 0 && p2.flatLine]} accessibilityRole="button">
                        <Text style={[p2.flatNum, { color: t.color }]}>{i + 1}</Text>
                        <ExerciseThumb ex={ex} width={60} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={p2.flatName} numberOfLines={1}>{ex.name}</Text>
                          <Text style={p2.flatMeta}>{groupById(ex.group).name}</Text>
                        </View>
                        <Text style={[p2.exRowN, !n && { color: colors.faint, fontWeight: '600' }]}>{n ? `${n}×` : tr("ні разу")}</Text>
                      </Tap>
                    );
                  })}
                </View>
              ) : <>
              <View style={[p2.blocks, phone && q.blocks]}>
                {t.blocks.map((b, bi) => {
                  const ids = openAll[t.id] ? b.ids : b.ids.filter((id) => d.doneCount.has(id));
                  return (
                    <View key={b.title + bi} style={[p2.block, phone && q.block]}>
                      <Text style={p2.blockTitle}>{b.title}</Text>
                      {ids.length ? ids.map((id) => {
                        const n = d.doneCount.get(id) ?? 0;
                        const ex = exerciseById(id);
                        if (!ex) return null;
                        return (
                          <Tap key={id} onPress={() => onOpenExercise(id)} style={p2.exRow} accessibilityRole="button">
                            <Text style={[p2.exRowName, !n && { color: colors.faint }]} numberOfLines={1}>{ex.name}</Text>
                            <Text style={[p2.exRowN, !n && { color: colors.faint, fontWeight: '600' }]}>{n ? `${n}×` : tr("ні разу")}</Text>
                          </Tap>
                        );
                      }) : <Text style={p2.blockEmpty}>{tr("Жодної ще не пробував")}</Text>}
                    </View>
                  );
                })}
              </View>
              {planned.length > tried && (
                <Tap onPress={() => setOpenAll((o) => ({ ...o, [t.id]: !o[t.id] }))} style={p2.toggle} accessibilityRole="button">
                  <Text style={p2.toggleText}>{openAll[t.id] ? tr("Показати лише зроблені") : tr("Показати всі {0}, разом з непробуваними", planned.length)}</Text>
                </Tap>
              )}
              </>}
            </View>
          </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Мої дні")} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: wide ? 28 : 20 }}>
          <Text style={st.title}>{tr("Мої дні")}</Text>
          <Text style={st.lead}>
            {program && fromCoach ? tr("Програма від тренера. ") : ''}{tr("Кожен день: скільки разів зроблено, як пройшов минулий раз і що спробувати наступного.")}
          </Text>
        </View>

        <View style={[st.grid, wide && st.gridWide]}>
          {days.map((d) => {
            const { t } = d;
            const isNext = t.id === nextId;
            const dT = d.prevTons !== null ? Math.round((d.lastTons - d.prevTons) * 10) / 10 : null;
            const planned = t.blocks.flatMap((b) => b.ids);
            const tried = planned.filter((id) => d.doneCount.has(id)).length;
            return (
              <Card key={t.id} style={[st.day, wide && st.dayWide]}>
                <Grad colors={gradOf(t.color)} style={st.dayTop}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[st.kicker, { color: 'rgba(255,255,255,0.8)' }]}>{isNext ? tr("{0}, наступний за колом", t.short) : t.short}</Text>
                    <Text style={[st.name, { color: colors.ink }]}>{t.name}</Text>
                  </View>
                  <Tap onPress={() => start(t)} style={st.startBtn} accessibilityRole="button">
                    <Text style={[st.startText, { color: '#0B0B10' }]}>{todayW ? tr("Сьогодні") : tr("Почати")}</Text>
                    <Icon name="right" size={16} color="#0B0B10" />
                  </Tap>
                </Grad>

                <View style={st.stats}>
                  <Stat n={String(d.count)} label={d.count ? countOf(d.count, 'раз', 'рази', 'разів').replace(/^\d+\s/, '') : tr("ще не було")} />
                  <Stat n={d.last ? relativeDay(d.last.date) : '—'} label={tr("востаннє")} small />
                  <Stat n={d.avgMin ? tr("{0} хв", d.avgMin) : '—'} label={tr("в середньому")} small />
                  <Stat
                    n={d.last ? tr("{0} т", fmtNum(toT(Math.round(d.lastTons * 10) / 10))) : '—'}
                    label={tr("піднято минулого разу")}
                    small
                    sub={dT !== null ? { text: dT > 0 ? tr("▲ +{0} т", fmtNum(toT(dT))) : dT < 0 ? tr("▼ {0} т", fmtNum(toT(dT))) : tr("як перед тим"), color: dT > 0 ? colors.up : dT < 0 ? colors.down : colors.faint } : undefined}
                  />
                </View>

                {d.lastSessions.length > 0 ? (
                  <>
                    <Text style={st.part}>{tr("Минулого разу (")}{formatDay(d.last!.date)}{tr(") → наступного разу")}</Text>
                    {d.lastSessions.map((s) => {
                      const ex = exerciseById(s.exerciseId);
                      const sg = suggest(s, ex?.timed, equipOf(s.exerciseId) === 'dumbbell');
                      return (
                        <Tap key={s.id} onPress={() => onOpenExercise(s.exerciseId)} style={st.exRow} accessibilityRole="button">
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={st.exName} numberOfLines={1}>{ex?.name ?? s.exerciseId}</Text>
                            <Text style={st.exSets}>{fmtSets(s.sets, ex?.timed)}</Text>
                          </View>
                          <View style={[st.sugg, sg.up && { backgroundColor: alpha(colors.up, 0.12) }]}>
                            <Text style={[st.suggText, sg.up && { color: colors.up }]}>{sg.text}</Text>
                          </View>
                        </Tap>
                      );
                    })}
                  </>
                ) : (
                  <Text style={st.empty}>{tr("Цей день ще не робив. Після першого разу тут з'являться ваги й план на наступний.")}</Text>
                )}

                <Text style={st.part}>{tr("У програмі дня, спробував")}{' '}{tried}{' '}{tr("з")}{' '}{planned.length}</Text>
                {t.blocks.map((b) => {
                  const ids = openAll[t.id] ? b.ids : b.ids.filter((id) => d.doneCount.has(id));
                  if (!ids.length) return null;
                  return (
                  <View key={b.title} style={st.block}>
                    <Text style={st.blockTitle}>{b.title}</Text>
                    <View style={st.chips}>
                      {ids.map((id) => {
                        const n = d.doneCount.get(id) ?? 0;
                        const ex = exerciseById(id);
                        if (!ex) return null;
                        return (
                          <Tap key={id} onPress={() => onOpenExercise(id)} style={[st.chip, !n && st.chipOff]}>
                            <Text style={[st.chipText, !n && { color: colors.faint }]} numberOfLines={1}>{ex.name}</Text>
                            {n > 0 && <Text style={st.chipN}>×{n}</Text>}
                          </Tap>
                        );
                      })}
                    </View>
                  </View>
                  );
                })}
                {planned.length > tried && (
                  <Tap onPress={() => setOpenAll((o) => ({ ...o, [t.id]: !o[t.id] }))} style={st.more} accessibilityRole="button">
                    <Text style={st.moreText}>{openAll[t.id] ? tr("Сховати непробувані") : tr("Показати ще {0} вправ, які не пробував", planned.length - tried)}</Text>
                  </Tap>
                )}
                <View style={{ height: 8 }} />
              </Card>
            );
          })}
        </View>
        <Text style={st.legend}>
          
          {tr("Підказки: якщо всі підходи на робочій вазі вийшли по 10 і більше, час додати 2,5 кг. Якщо ні, тримай вагу й добирай повтори. Сірі вправи ще не пробував.")}
        </Text>
      </ScrollView>
    </View>
  );
}

function Stat({ n, label, small, sub }: { n: string; label: string; small?: boolean; sub?: { text: string; color: string } }) {
  return (
    <View style={st.stat}>
      <Text style={[st.statN, small && { fontSize: 15, lineHeight: 19 }]} numberOfLines={1}>{n}</Text>
      <Text style={st.statL}>{label}</Text>
      {sub && <Text style={[st.statSub, { color: sub.color }]}>{sub.text}</Text>}
    </View>
  );
}

const st = StyleSheet.create({
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 32, letterSpacing: 0.3, lineHeight: 36 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 4, maxWidth: 620 },
  grid: { gap: 16, marginTop: 18, paddingHorizontal: 16 },
  gridWide: { flexDirection: 'row', paddingHorizontal: 28, alignItems: 'flex-start' },
  day: { overflow: 'hidden', borderRadius: 24 },
  dayWide: { flex: 1, minWidth: 0 },
  more: { marginHorizontal: 16, marginTop: 4, paddingVertical: 8 },
  moreText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  dayTop: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 22 },
  kicker: { color: colors.muted, fontSize: 13 },
  name: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 24, letterSpacing: 0.3, lineHeight: 24, marginTop: 2 },
  startBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: colors.ink },
  startText: { fontFamily: fonts.display, fontSize: 14 },
  stats: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', paddingVertical: 14, paddingHorizontal: 20, borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.hair },
  statN: { color: colors.ink, fontFamily: fonts.display, fontSize: 19, lineHeight: 22 },
  statL: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 2 },
  statSub: { fontSize: 11, fontWeight: '800', marginTop: 4 },
  part: { color: colors.muted, fontFamily: fonts.displaySemi, fontSize: 13, paddingHorizontal: 16, marginTop: 16, marginBottom: 6 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  exName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  exSets: { color: colors.muted, fontSize: 13, marginTop: 1 },
  sugg: { maxWidth: '48%', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: colors.surfaceHi },
  suggText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  empty: { color: colors.faint, fontSize: 14, lineHeight: 20, padding: 16 },
  block: { paddingHorizontal: 16, marginBottom: 10 },
  blockTitle: { color: colors.ink, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: colors.surfaceHi, maxWidth: 260 },
  chipOff: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  chipText: { color: colors.ink, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  chipN: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  legend: { color: colors.faint, fontSize: 12, lineHeight: 18, paddingHorizontal: 28, marginTop: 18, maxWidth: 820 },
});

function Kpi({ n, l, sub }: { n: string; l: string; sub?: { text: string; color: string } }) {
  const phone = useWindowDimensions().width < 1000;
  return (
    <View style={[p2.kpi, phone && q.kpi]}>
      <Text style={[p2.kpiN, n.length > 8 && { fontSize: 17, lineHeight: 22 }]} numberOfLines={2}>{n}</Text>
      <Text style={p2.kpiL}>{l}</Text>
      {sub ? <Text style={[p2.kpiSub, { color: sub.color }]}>{sub.text}</Text> : null}
    </View>
  );
}

const p2 = StyleSheet.create({
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 40, lineHeight: 46, letterSpacing: 0.3 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 6, maxWidth: 640 },
  cols: { flexDirection: 'row', gap: 20, marginTop: 24, alignItems: 'flex-start' },
  list: { width: 320, gap: 10 },
  prog: { padding: 18, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair, marginBottom: 6 },
  progName: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 26, lineHeight: 32, letterSpacing: 0.3, marginTop: 6, marginLeft: 6 },
  progTag: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2, marginLeft: 6 },
  flat: { borderRadius: 18, backgroundColor: colors.surface, overflow: 'hidden' },
  flatRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, paddingHorizontal: 14 },
  flatLine: { borderTopWidth: 1, borderTopColor: colors.line },
  flatNum: { width: 22, textAlign: 'center', fontFamily: fonts.display, fontSize: 18 },
  flatName: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  flatMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  progBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  progBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 14, borderRadius: 13, backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: 'transparent' },
  progBtnOn: { borderColor: 'rgba(255,255,255,0.35)' },
  own: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 26, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: alpha(colors.accent, 0.45) },
  ownTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 28, letterSpacing: 0.3 },
  ownText: { color: colors.muted, fontSize: 15, lineHeight: 21, maxWidth: 460 },
  ownBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, paddingHorizontal: 24, borderRadius: 25, overflow: 'hidden' },
  ownBtnText: { color: '#000', fontSize: 15, fontWeight: '800' },
  progBtnText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  progGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  progCard: { flexBasis: '47%', flexGrow: 1, minHeight: 320 },
  progCardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  progCardName: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 24, letterSpacing: 0.3, flexShrink: 1 },
  perWeek: { height: 24, paddingHorizontal: 10, borderRadius: 12, justifyContent: 'center', backgroundColor: colors.surfaceHi },
  perWeekText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  progAbout: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 10 },
  progDay: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ownCard: { width: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto', borderStyle: 'dashed' as any, gap: 8 },
  ownGo: { color: colors.accent, fontSize: 15, fontWeight: '800', marginTop: 4 },
  progDayNum: { fontFamily: fonts.display, fontSize: 17, width: 16, textAlign: 'center' },
  progDayName: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1 },
  choose: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, overflow: 'hidden', marginTop: 18 },
  chooseText: { color: '#000', fontSize: 14, fontWeight: '800' },
  listCap: { color: colors.faint, fontSize: 12, fontWeight: '700', marginLeft: 6 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemFocus: { color: colors.muted, fontSize: 13, fontWeight: '500', marginTop: 2 },
  numGhost: { backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.hair },
  focus: { color: colors.muted, fontSize: 15, fontWeight: '600', marginTop: 6 },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 22,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair,
  },
  num: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigNum: { width: 34, textAlign: 'center', fontFamily: fonts.display, fontSize: 30, letterSpacing: -1 },
  numText: { fontFamily: fonts.display, fontSize: 18 },
  itemName: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  itemMeta: { color: colors.faint, fontSize: 12, fontWeight: '600', marginTop: 3 },
  next: { justifyContent: 'center' },
  nextText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  head: {
    borderRadius: 28, padding: 28, overflow: 'hidden', backgroundColor: '#121218', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)',
  },
  headTop: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  kicker: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  name: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 36, lineHeight: 42, letterSpacing: 0.3, marginTop: 6 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 24, borderRadius: 26, overflow: 'hidden' },
  startText: { fontFamily: fonts.displaySemi, fontSize: 15, letterSpacing: -0.2 },
  kpis: { flexDirection: 'row', gap: 10, marginTop: 24 },
  kpi: { flex: 1, paddingVertical: 4 },
  kpiN: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 22, lineHeight: 28, letterSpacing: 0.3 },
  kpiL: { color: colors.muted, fontSize: 13, fontWeight: '500', marginTop: 2 },
  kpiSub: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  card: { borderRadius: 28, padding: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  cardHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 },
  cardTitle: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 22, letterSpacing: 0.3 },
  cardHint: { color: colors.faint, fontSize: 13, fontWeight: '600' },
  thead: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingBottom: 10 },
  th: { color: colors.faint, fontSize: 12, fontWeight: '700' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, height: 52, borderRadius: 14 },
  trAlt: { backgroundColor: 'rgba(255,255,255,0.03)' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  exName: { color: colors.ink, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  cell: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  tag: { justifyContent: 'center' },
  tagText: { fontSize: 12, fontWeight: '800' },
  note: { color: colors.faint, fontSize: 13, lineHeight: 19, marginTop: 14 },
  blocks: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  block: { flexBasis: '48%', flexGrow: 1, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.03)' },
  blockTitle: { color: colors.muted, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  blockEmpty: { color: colors.faint, fontSize: 13, paddingVertical: 6 },
  exRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 7 },
  exRowName: { color: colors.ink, fontSize: 14, fontWeight: '600', flex: 1 },
  exRowN: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  toggle: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 16, borderRadius: 18, justifyContent: 'center', backgroundColor: colors.surfaceHi, marginTop: 14 },
  toggleText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
});

/** «Мої дні» на телефоні: одна колонка */
const q = StyleSheet.create({
  auto: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  title: { fontSize: 30, lineHeight: 36, letterSpacing: -1.1 },
  lead: { fontSize: 14, lineHeight: 20 },
  cols: { flexDirection: 'column', alignItems: 'stretch', gap: 16, marginTop: 18 },
  list: { width: '100%' },
  head: { padding: 20, borderRadius: 24 },
  headTop: { flexDirection: 'column', alignItems: 'stretch', gap: 16 },
  name: { fontSize: 26, lineHeight: 31 },
  focus: { fontSize: 14 },
  start: { justifyContent: 'center' },
  kpis: { flexWrap: 'wrap', rowGap: 14, marginTop: 18 },
  kpi: { flexGrow: 0, flexShrink: 0, flexBasis: '46%' },
  card: { padding: 18, borderRadius: 22 },
  cardHead: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  thead: { display: 'none' },
  tr: { flexDirection: 'column', alignItems: 'flex-start', height: undefined, paddingVertical: 12, gap: 4, paddingHorizontal: 10 },
  blocks: { flexDirection: 'column' },
  block: { flexBasis: 'auto', width: '100%' },
  progGrid: { flexDirection: 'column' },
  own: { flexDirection: 'column', alignItems: 'stretch', padding: 20, borderRadius: 22, gap: 16 },
  progCard: { flexBasis: 'auto', width: '100%', minHeight: 0 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 36 },
  backText: { color: colors.ink, fontSize: 16, fontWeight: '800' },
});
