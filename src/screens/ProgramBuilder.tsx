import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ExerciseArt, ExerciseHowTo, ExerciseMuscles, ExerciseThumb } from '../components/ExerciseArt';
import { Equip, equipList, equipName, equipOf } from '../data/exerciseInfo';
import { TargetEdit } from '../components/TargetEdit';
import { Icon } from '../components/Icon';
import { Tap } from '../components/ui';
import { BRAND, Grad } from '../components/Glow';
import { Exercise, presetExercises } from '../data/exercises';
import { DayTemplate, programColors } from '../data/templates';
import { alpha, colors, fonts, GroupId, groupById, groups } from '../theme';
import { tr } from '../i18n';
import { useFavs } from '../favorites';

const clone = (d: DayTemplate[]): DayTemplate[] => JSON.parse(JSON.stringify(d));
const uid = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
const emptyDay = (i: number): DayTemplate => ({ id: uid() + i, short: tr("День {0}", i + 1), name: '', color: programColors[i % programColors.length], blocks: [] });

/** Своя програма: крок 1 — назва й кількість днів, крок 2 — вправи по днях */
export function ProgramBuilder({
  start, startName, blank, customExercises, addExercise, onSave, onCancel, onReset, phone,
}: {
  start: DayTemplate[];
  startName: string;
  blank: boolean;
  customExercises: Exercise[];
  addExercise: (name: string, group: GroupId) => Exercise;
  onSave: (days: DayTemplate[], name: string | null) => void;
  onCancel: () => void;
  onReset?: () => void;
  phone: boolean;
}) {
  const [step, setStep] = useState<'setup' | 'days'>(blank ? 'setup' : 'days');
  const [name, setName] = useState(blank ? '' : startName);
  const [count, setCount] = useState(3);
  const [days, setDays] = useState<DayTemplate[]>(() => (blank ? [] : clone(start)));
  const [openEx, setOpenEx] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [cur, setCur] = useState(0);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<GroupId | null>(null);
  const [eq, setEq] = useState<Equip | null>(null);
  const favs = useFavs();
  const [newGroup, setNewGroup] = useState<GroupId | null>(null);
  const [made, setMade] = useState<Exercise[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [making, setMaking] = useState(false);

  const all = useMemo(() => [...presetExercises, ...customExercises, ...made], [customExercises, made]);
  const byId = (id: string) => all.find((e) => e.id === id);

  const edit = (f: (d: DayTemplate[]) => void) => {
    const next = clone(days);
    f(next);
    setDays(next);
    setErr(null);
  };

  // ── Крок 1 ──
  if (step === 'setup') {
    return (
      <View style={[b.wrap, phone && b.wrapPhone]}>
        <Text style={b.kicker}>{tr("Нова програма · крок 1 з 2")}</Text>
        <Text style={[b.h1, phone && b.h1Phone]}>{tr("Як назвеш програму?")}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={tr("Напр. Мій спліт")}
          placeholderTextColor={colors.faint}
          maxLength={40}
          autoFocus={!phone}
          style={b.bigInput}
          accessibilityLabel={tr("Назва програми")}
        />

        <Text style={[b.label, { marginTop: 28 }]}>{tr("Скільки тренувань на тиждень?")}</Text>
        <View style={b.counts}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => {
            const on = n === count;
            return (
              <Tap key={n} onPress={() => setCount(n)} style={[b.count, on && b.countOn]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={String(n)}>
                {on ? <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} /> : null}
                <Text style={[b.countText, on && { color: '#000' }]}>{n}</Text>
              </Tap>
            );
          })}
        </View>
        <Text style={b.hint}>
          {tr("Буде {0}. Назви й вправи для кожного додаси далі, кількість потім теж можна змінити.", countDays(count))}
        </Text>

        <View style={[b.actions, { marginTop: 30 }]}>
          <Tap onPress={onCancel} style={b.ghost} accessibilityRole="button">
            <Text style={b.ghostText}>{tr("Скасувати")}</Text>
          </Tap>
          <Tap
            onPress={() => {
              setDays(Array.from({ length: count }, (_, i) => emptyDay(i)));
              setCur(0);
              setPicking(true);
              setStep('days');
            }}
            style={b.primary}
            accessibilityRole="button"
          >
            <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
            <Text style={b.primaryText}>{tr("Далі: вправи")}</Text>
            <Icon name="right" size={16} color="#fff" />
          </Tap>
        </View>
      </View>
    );
  }

  // ── Крок 2 ──
  const day = days[Math.min(cur, days.length - 1)];
  const di = days.indexOf(day);
  const inDay = new Set(day.blocks.flatMap((x) => x.ids));
  const query = q.trim().toLowerCase();
  const passEq = (e: Exercise) => !eq || equipOf(e.id) === eq;
  const results0 = query.length >= 2
    ? all.filter((e) => e.name.toLowerCase().includes(query) && (!filter || e.group === filter) && passEq(e)).slice(0, 40)
    : filter || eq ? all.filter((e) => (!filter || e.group === filter) && passEq(e)) : [];
  const results = [...results0].sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)));
  const exact = all.some((e) => e.name.toLowerCase() === query);

  const toggle = (id: string) =>
    edit((x) => {
      const d = x[di];
      const at = d.blocks.findIndex((bl) => bl.ids[0] === id);
      if (at >= 0) d.blocks.splice(at, 1);
      else if (!d.blocks.some((bl) => bl.ids.includes(id))) {
        const ex = byId(id);
        d.blocks.push({ title: ex ? groupById(ex.group).name : tr("Вправи"), ids: [id] });
      }
    });

  const create = () => {
    const g = newGroup ?? filter;
    if (!g || query.length < 2) return;
    const ex = addExercise(q.trim(), g);
    setMade((m) => [...m, ex]);
    edit((x) => { x[di].blocks.push({ title: groupById(g).name, ids: [ex.id] }); });
    setQ('');
    setNewGroup(null);
    setMaking(false);
  };

  const save = () => {
    const clean = days
      .map((d, i) => ({ ...d, short: tr("День {0}", i + 1), name: d.name.trim() || tr("День {0}", i + 1), blocks: d.blocks.filter((bl) => bl.ids.length) }))
      .filter((d) => d.blocks.length);
    if (!clean.length) {
      setErr(tr("Додай хоча б одну вправу, щоб зберегти програму."));
      return;
    }
    const empty = days.filter((d) => !d.blocks.length).length;
    if (empty && !err) {
      setErr(tr("{0} без вправ. Збережу без них — натисни ще раз або додай вправи.", countDays(empty)));
      return;
    }
    onSave(clean.map((d, i) => ({ ...d, short: tr("День {0}", i + 1) })), name.trim() || null);
  };

  return (
    <View style={[b.wrap, phone && b.wrapPhone]}>
      {blank ? <Text style={b.kicker}>{tr("Нова програма · крок 2 з 2")}</Text> : <Text style={b.kicker}>{tr("Редагування програми")}</Text>}
      <TextInput
        value={name}
        onChangeText={(t) => { setName(t); setErr(null); }}
        placeholder={tr("Назва програми")}
        placeholderTextColor={colors.faint}
        maxLength={40}
        style={[b.titleInput, phone && { fontSize: 26 }]}
        accessibilityLabel={tr("Назва програми")}
      />

      {/* Дні */}
      <View style={b.tabs}>
        {days.map((d, i) => {
          const on = i === di;
          return (
            <Tap key={d.id} onPress={() => { setCur(i); setQ(''); setFilter(null); }} style={[b.tab, on && { backgroundColor: colors.surfaceHi, borderColor: alpha(d.color, 0.7) }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[b.tabNum, { color: d.color }]}>{i + 1}</Text>
              <Text style={[b.tabName, !on && { color: colors.muted }]} numberOfLines={1}>{d.name.trim() || tr("День {0}", i + 1)}</Text>
            </Tap>
          );
        })}
        {days.length < 7 ? (
          <Tap onPress={() => { edit((x) => { x.push(emptyDay(x.length)); }); setCur(days.length); setPicking(true); }} style={b.tabAdd} accessibilityRole="button" accessibilityLabel={tr("Додати день")}>
            <Icon name="plus" size={16} color={colors.muted} />
            <Text style={b.tabAddText}>{tr("день")}</Text>
          </Tap>
        ) : null}
      </View>

      {/* Вибраний день */}
      <View style={[b.panel, phone && b.panelPhone]}>
        <View style={b.dayHead}>
          <TextInput
            value={day.name}
            onChangeText={(t) => edit((x) => { x[di].name = t; })}
            placeholder={tr("Назва дня, напр. Груди + спина")}
            placeholderTextColor={colors.faint}
            maxLength={40}
            style={b.dayInput}
            accessibilityLabel={tr("Назва дня")}
          />
          <View style={b.swatches}>
            {programColors.map((c) => (
              <Tap key={c} onPress={() => edit((x) => { x[di].color = c; })} style={[b.swatch, { backgroundColor: c }, day.color === c && b.swatchOn]} accessibilityLabel={tr("Колір дня")} accessibilityState={{ selected: day.color === c }} />
            ))}
          </View>
        </View>

        {day.blocks.length ? (
          <View style={b.list}>
            {day.blocks.map((bl, i) => {
              const ex = byId(bl.ids[0]);
              const more = bl.ids.length - 1;
              return (
                <View key={bl.ids[0] + i} style={[i > 0 && b.rowLine]}>
                <View style={[b.row, phone && b.rowPhone]}>
                  <Text style={[b.rowNum, phone && { width: 16 }, { color: day.color }]}>{i + 1}</Text>
                  <Tap onPress={() => ex && setOpenEx(openEx === bl.ids[0] ? null : bl.ids[0])} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityRole="button" accessibilityLabel={tr("Як виконувати: {0}", ex?.name ?? bl.ids[0])}>
                  {ex ? <ExerciseThumb ex={ex} width={phone ? 42 : 52} animated={openEx !== bl.ids[0]} /> : null}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={b.rowName} numberOfLines={2}>{ex?.name ?? bl.ids[0]}</Text>
                    <Text style={b.rowMeta} numberOfLines={1}>
                      {ex ? groupById(ex.group).name : bl.title}
                      {more > 0 ? tr(" · або ще {0}", more) : ''}
                      {ex?.custom ? tr(" · своя") : ''}
                    </Text>
                  </View>
                  </Tap>
                  {i > 0 ? (
                    <Tap onPress={() => edit((x) => { const arr = x[di].blocks; [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; })} hitSlop={8} style={b.rowBtn} accessibilityLabel={tr("Вище")}>
                      <Text style={b.arrow}>↑</Text>
                    </Tap>
                  ) : <View style={b.rowBtn} />}
                  <Tap onPress={() => edit((x) => { x[di].blocks.splice(i, 1); })} hitSlop={8} style={b.rowBtn} accessibilityLabel={tr("Прибрати вправу")}>
                    <Icon name="x" size={16} color={colors.faint} />
                  </Tap>
                </View>
                {ex ? (
                  <View style={{ paddingLeft: phone ? 28 : 40, paddingBottom: 12 }}>
                    <TargetEdit
                      value={day.targets?.[ex.id]}
                      color={day.color}
                      onChange={(t) => edit((x) => { const tg = { ...(x[di].targets ?? {}) }; if (t) tg[ex.id] = t; else delete tg[ex.id]; x[di].targets = tg; })}
                    />
                  </View>
                ) : null}
                {ex && openEx === bl.ids[0] ? (
                  <View style={{ gap: 10, paddingBottom: 12, paddingHorizontal: 4 }}>
                    <ExerciseArt ex={ex} radius={16} />
                    <ExerciseHowTo ex={ex} />
                    <ExerciseMuscles ex={ex} />
                  </View>
                ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={b.empty}>{tr("Тут поки порожньо. Додай вправи — вони підставляться, коли почнеш цей день.")}</Text>
        )}

        {picking ? (
          <View style={b.picker}>
            <View style={b.search}>
              <TextInput
                value={q}
                onChangeText={(t) => { setQ(t); setNewGroup(null); setMaking(false); }}
                placeholder={tr("Пошук вправи")}
                placeholderTextColor={colors.faint}
                autoFocus={!phone}
                style={b.searchInput}
                accessibilityLabel={tr("Пошук вправи")}
              />
              <Tap onPress={() => { setPicking(false); setQ(''); setFilter(null); }} style={b.done} accessibilityRole="button">
                <Text style={b.doneText}>{tr("Готово")}</Text>
              </Tap>
            </View>
            <View style={b.filters}>
              {groups.map((g) => {
                const on = filter === g.id;
                return (
                  <Tap key={g.id} onPress={() => setFilter(on ? null : g.id)} style={[b.filter, on && { backgroundColor: alpha(g.color, 0.18), borderColor: alpha(g.color, 0.6) }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={[b.filterText, on && { color: colors.ink }]}>{g.name}</Text>
                  </Tap>
                );
              })}
            </View>
            <View style={b.filters}>
              {equipList.map((q2) => {
                const on = eq === q2.id;
                return (
                  <Tap key={q2.id} onPress={() => setEq(on ? null : q2.id)} style={[b.filter, on && { backgroundColor: colors.surfaceHi, borderColor: colors.ink }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={[b.filterText, on && { color: colors.ink }]}>{equipName(q2.id)}</Text>
                  </Tap>
                );
              })}
            </View>

            {results.length ? (
              <View style={b.results}>
                {results.map((e) => {
                  const has = inDay.has(e.id);
                  return (
                    <View key={e.id}>
                    <View style={b.result}>
                      {/* натиснув на вправу — бачиш, як її робити; «+» — додає в день */}
                      <Tap onPress={() => setPeek(peek === e.id ? null : e.id)} style={b.resultMain} accessibilityRole="button" accessibilityLabel={tr("Як виконувати: {0}", e.name)}>
                        <ExerciseThumb ex={e} width={48} animated={peek === e.id} />
                        <Text style={[b.resultText, has && { color: colors.muted }]} numberOfLines={2}>{e.name}</Text>
                      </Tap>
                      <Tap onPress={() => toggle(e.id)} hitSlop={6} style={[b.addBtn, has && b.addBtnOn]} accessibilityRole="button" accessibilityLabel={has ? tr("Прибрати вправу") : tr("Додати вправу")} accessibilityState={{ selected: has }}>
                        {has ? <Icon name="check" size={18} color={colors.up} /> : <Icon name="plus" size={18} color={colors.ink} />}
                      </Tap>
                    </View>
                    {peek === e.id ? (
                      <View style={b.peek}>
                        <ExerciseArt ex={e} radius={16} />
                        <ExerciseHowTo ex={e} />
                        <ExerciseMuscles ex={e} />
                      </View>
                    ) : null}
                    </View>
                  );
                })}
              </View>
            ) : query.length < 2 ? (
              <Text style={b.hint}>{tr("Почни писати назву або обери групу м’язів.")}</Text>
            ) : null}

            {query.length >= 2 && !exact && results.length && !making ? (
              <Tap onPress={() => setMaking(true)} style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityRole="button">
                <Text style={b.remove}>{tr("Нема потрібної? Створи свою «{0}»", q.trim())}</Text>
              </Tap>
            ) : query.length >= 2 && !exact ? (
              <View style={b.create}>
                <Text style={b.createTitle}>{results.length ? tr("Нова вправа «{0}»", q.trim()) : tr("Такої вправи ще нема. Створи «{0}»", q.trim())}</Text>
                <Text style={b.hint}>{tr("Яка група м’язів?")}</Text>
                <View style={b.filters}>
                  {groups.map((g) => {
                    const on = (newGroup ?? filter) === g.id;
                    return (
                      <Tap key={g.id} onPress={() => setNewGroup(g.id)} style={[b.filter, on && { backgroundColor: alpha(g.color, 0.18), borderColor: alpha(g.color, 0.6) }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                        <Text style={[b.filterText, on && { color: colors.ink }]}>{g.name}</Text>
                      </Tap>
                    );
                  })}
                </View>
                <Tap onPress={create} disabled={!(newGroup ?? filter)} style={[b.createBtn, !(newGroup ?? filter) && { opacity: 0.4 }]} accessibilityRole="button">
                  <Icon name="plus" size={16} color={colors.ink} />
                  <Text style={b.createBtnText}>{tr("Створити й додати")}</Text>
                </Tap>
              </View>
            ) : null}
          </View>
        ) : (
          <Tap onPress={() => setPicking(true)} style={b.addEx} accessibilityRole="button">
            <Icon name="plus" size={17} color={colors.ink} />
            <Text style={b.addExText}>{tr("Додати вправу")}</Text>
          </Tap>
        )}

        {days.length > 1 ? (
          <Tap onPress={() => { edit((x) => { x.splice(di, 1); }); setCur(Math.max(0, di - 1)); }} style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityRole="button">
            <Text style={b.remove}>{tr("Прибрати цей день")}</Text>
          </Tap>
        ) : null}
      </View>

      {err ? <Text style={b.err}>{err}</Text> : null}
      <View style={b.actions}>
        <Tap onPress={onCancel} style={b.ghost} accessibilityRole="button">
          <Text style={b.ghostText}>{tr("Скасувати")}</Text>
        </Tap>
        <Tap onPress={save} style={b.primary} accessibilityRole="button">
          <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
          <Icon name="check" size={16} color="#fff" />
          <Text style={b.primaryText}>{tr("Зберегти програму")}</Text>
        </Tap>
      </View>
      {onReset ? (
        <Tap onPress={onReset} style={{ alignSelf: 'center', marginTop: 4 }} hitSlop={8} accessibilityRole="button">
          <Text style={b.remove}>{tr("Повернути стандартну програму")}</Text>
        </Tap>
      ) : null}
    </View>
  );
}

const countDays = (n: number) => {
  const m10 = n % 10, m100 = n % 100;
  const w = m10 === 1 && m100 !== 11 ? tr("день") : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? tr("дні") : tr("днів");
  return `${n} ${w}`;
};

const b = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0, gap: 14, padding: 28, borderRadius: 28, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  wrapPhone: { padding: 14, borderRadius: 22, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  kicker: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  h1: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 34, letterSpacing: 0.3, marginTop: -4 },
  h1Phone: { fontSize: 27 },
  bigInput: {
    height: 64, borderRadius: 18, backgroundColor: colors.surfaceHi, color: colors.ink, paddingHorizontal: 18,
    fontFamily: fonts.display, fontSize: 22, flexGrow: 0, flexShrink: 0, flexBasis: 'auto',
  },
  label: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  counts: { flexDirection: 'row', gap: 8 },
  count: { flex: 1, height: 58, maxWidth: 72, borderRadius: 16, backgroundColor: colors.surfaceHi, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
  countOn: { borderColor: 'transparent' },
  countText: { color: colors.ink, fontFamily: fonts.display, fontSize: 22 },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, paddingHorizontal: 22, borderRadius: 25, overflow: 'hidden', flexGrow: 1, maxWidth: 320 },
  primaryText: { color: '#000', fontSize: 15, fontWeight: '800' },
  ghost: { height: 50, paddingHorizontal: 18, justifyContent: 'center' },
  ghostText: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  titleInput: {
    color: colors.ink, fontFamily: fonts.display, fontSize: 32, letterSpacing: -0.6, height: 50, paddingHorizontal: 0,
    borderBottomWidth: 1, borderBottomColor: colors.line, flexGrow: 0, flexShrink: 0, flexBasis: 'auto',
  },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.line, maxWidth: 220 },
  tabNum: { fontFamily: fonts.display, fontSize: 18 },
  tabName: { color: colors.ink, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  tabAdd: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 14, borderRadius: 14 },
  tabAddText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  panelPhone: { padding: 8, borderRadius: 16 },
  panel: { gap: 14, padding: 18, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.22)', borderWidth: 1, borderColor: colors.line },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  dayInput: {
    flexGrow: 1, flexShrink: 1, flexBasis: 220, height: 48, borderRadius: 14, backgroundColor: colors.surfaceHi, color: colors.ink,
    paddingHorizontal: 14, fontFamily: fonts.display, fontSize: 17,
  },
  swatches: { flexDirection: 'row', gap: 7 },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
  list: { borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, paddingHorizontal: 12 },
  rowPhone: { gap: 8, paddingHorizontal: 8 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  rowNum: { width: 22, fontFamily: fonts.display, fontSize: 17, textAlign: 'center' },
  rowName: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 19 },
  rowMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  rowBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  arrow: { color: colors.faint, fontSize: 17, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: 14, lineHeight: 20, paddingVertical: 6 },
  addEx: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 16, backgroundColor: colors.surfaceHi },
  addExText: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  picker: { gap: 12 },
  search: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInput: { flex: 1, minWidth: 0, height: 48, borderRadius: 14, backgroundColor: colors.surfaceHi, color: colors.ink, paddingHorizontal: 14, fontSize: 15 },
  done: { height: 48, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 14, backgroundColor: colors.surfaceHi },
  doneText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { height: 34, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  filterText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  results: { borderRadius: 16, backgroundColor: colors.surface, overflow: 'hidden' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultText: { color: colors.ink, fontSize: 15, flex: 1 },
  resultMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.hair },
  addBtnOn: { borderColor: alpha(colors.up, 0.5) },
  peek: { gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  create: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.surface },
  createTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  createBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 14, backgroundColor: colors.surfaceHi },
  createBtnText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  remove: { color: colors.muted, fontSize: 14, fontWeight: '700', textDecorationLine: 'underline' },
  err: { color: colors.down, fontSize: 14, lineHeight: 20 },
});
