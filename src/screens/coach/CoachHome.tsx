// Головна тренера: хто тренувався сьогодні, кому потрібна увага, список клієнтів і стрічка тренувань.
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, pickPhoto } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { toT, tr, tUnit } from '../../i18n';
import { alpha, colors } from '../../theme';
import { countOf, fmtNum, relativeDay } from '../../utils';
import { AddClient } from './AddClient';
import { ClientRow } from './ClientRow';
import { buildFeed, Entry, FeedRow, needsAttention, sortEntries } from './digest';
import { Caps, CopyButton, GhostButton, GoldButton, p, SURFACE, SURFACE_HI, usePhone, WARN } from './parts';
import type { CoachData } from './useCoachData';

type Filter = 'all' | 'attention' | 'today' | 'own';

export function CoachHome({ coach, onOpen }: { coach: CoachData; onOpen: (id: string, day?: string) => void }) {
  const phone = usePhone();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);

  const all = useMemo(() => sortEntries(coach.entries ?? []), [coach.entries]);
  const feed = useMemo(() => buildFeed(all, 8), [all]);
  const n = {
    all: all.length,
    today: all.filter((e) => e.g.trainedToday).length,
    attention: all.filter((e) => needsAttention(e.g.status)).length,
    own: all.filter((e) => e.it.kind === 'own').length,
  };
  const shown = all.filter((e) => {
    if (filter === 'attention' && !needsAttention(e.g.status)) return false;
    if (filter === 'today' && !e.g.trainedToday) return false;
    if (filter === 'own' && e.it.kind !== 'own') return false;
    return !q.trim() || e.it.name.toLowerCase().includes(q.trim().toLowerCase());
  });
  const code = coach.profile?.coach_code ?? '';
  const empty = coach.entries !== null && all.length === 0;

  const changePhoto = async () => {
    const img = await pickPhoto();
    if (!img) return;
    setPhotoErr(await coach.setAvatar(img));
  };

  const me = (
    <Tap onPress={changePhoto} accessibilityRole="button" accessibilityLabel={tr("Змінити своє фото")}>
      <Avatar name={coach.profile?.display_name || tr("Я")} uri={coach.profile?.avatar} seed={coach.profile?.id ?? 'me'} size={phone ? 44 : 46} />
    </Tap>
  );
  const refresh = coach.demo ? null : (
    <Tap onPress={() => void coach.reload()} style={s.round} accessibilityRole="button" accessibilityLabel={tr("Оновити")} disabled={coach.loading}>
      {coach.loading ? <ActivityIndicator size="small" color={colors.muted} /> : <Icon name="repeat" size={17} color={colors.ink} />}
    </Tap>
  );
  const codeBox = code ? (
    <View style={[s.codeBox, phone && { alignSelf: 'stretch' }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Caps>{tr("Твій код для клієнтів")}</Caps>
        <Text style={s.code} selectable numberOfLines={1}>{code}</Text>
      </View>
      <CopyButton text={code} />
    </View>
  ) : null;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={phone ? { paddingTop: insets.top + 14, paddingBottom: 32, paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 30, paddingBottom: 56, paddingHorizontal: 28, gap: 18 }}
    >
      <View style={s.head}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[p.h1, phone && p.h1Phone]}>{tr("Тренер")}</Text>
          <Text style={[p.sub, { marginTop: 2 }]} numberOfLines={2}>
            {empty || coach.entries === null
              ? tr("Тут будуть твої клієнти")
              : `${countOf(n.all, 'клієнт', 'клієнти', 'клієнтів')} · ${n.attention ? tr("уваги потребують: {0}", n.attention) : tr("усі на ходу")}`}
          </Text>
        </View>
        {phone ? null : codeBox}
        {phone || empty ? null : <GoldButton label={tr("Додати клієнта")} icon="plus" onPress={() => setAdding((v) => !v)} />}
        {refresh}
        {me}
      </View>
      {photoErr ? <Text style={p.err}>{photoErr}</Text> : null}

      {phone ? codeBox : null}
      {phone && !empty && !adding && coach.entries !== null ? <GoldButton label={tr("Додати клієнта")} icon="plus" onPress={() => setAdding(true)} /> : null}

      {coach.error ? (
        <View style={s.errBox}>
          <Text style={[p.err, { flex: 1, minWidth: 0 }]}>{coach.error}</Text>
          <GhostButton small label={tr("Спробувати ще")} icon="repeat" onPress={() => void coach.reload()} disabled={coach.loading} />
        </View>
      ) : null}

      {coach.entries === null ? (
        coach.error ? null : <ActivityIndicator color={colors.muted} style={{ marginTop: 40 }} />
      ) : empty ? (
        <>
          <View style={[s.emptyHero, phone && { padding: 20 }]}>
            <Text style={s.eyebrow}>{tr("З чого почати")}</Text>
            <Text style={[p.h2, { fontSize: phone ? 22 : 26, lineHeight: phone ? 28 : 32, marginTop: 6 }]}>{tr("Додай першого клієнта")}</Text>
            <View style={[s.steps, phone && { flexDirection: 'column', gap: 12 }]}>
              {[
                [tr("Дай свій код або додай клієнта сам"), tr("Обидва способи нижче. Можна поєднувати.")],
                [tr("Дивись, хто як тренується"), tr("Після першого тренування тут з’явиться список і стрічка.")],
              ].map(([t, d], i) => (
                <View key={t} style={phone ? s.stepPhone : s.step}>
                  <View style={s.stepN}><Text style={s.stepNText}>{i + 1}</Text></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.stepTitle}>{t}</Text>
                    <Text style={s.stepText}>{d}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
          <AddClient coach={coach} onAdded={onOpen} />
        </>
      ) : (
        <>
          {adding ? <AddClient coach={coach} onClose={() => setAdding(false)} onAdded={(id) => { setAdding(false); onOpen(id); }} /> : null}

          <View style={s.counters}>
            <Counter n={n.today} label={tr("Тренувались сьогодні")} on={filter === 'today'} color={n.today ? colors.accent : undefined} onPress={() => setFilter(filter === 'today' ? 'all' : 'today')} phone={phone} />
            <Counter n={n.attention} label={tr("Потребують уваги")} on={filter === 'attention'} color={n.attention ? WARN : undefined} onPress={() => setFilter(filter === 'attention' ? 'all' : 'attention')} phone={phone} />
            <Counter n={n.all} label={tr("Усього клієнтів")} on={filter === 'all'} onPress={() => setFilter('all')} phone={phone} />
          </View>

          <View style={[s.cols, phone && { flexDirection: 'column', alignItems: 'stretch' }]}>
            <View style={phone ? { gap: 12 } : { flex: 1.7, minWidth: 0, gap: 12 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
                {([['all', tr("Усі"), n.all], ['attention', tr("Увага"), n.attention], ['today', tr("Сьогодні"), n.today], ['own', tr("Паперові"), n.own]] as [Filter, string, number][]).map(([id, label, cnt]) => {
                  const on = filter === id;
                  return (
                    <Tap key={id} onPress={() => setFilter(id)} style={[s.fchip, on && s.fchipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                      <Text style={[s.fchipText, on && { color: colors.onAccent }]}>{label}</Text>
                      <Text style={[s.fchipN, on && { color: alpha(colors.onAccent, 0.7) }]}>{cnt}</Text>
                    </Tap>
                  );
                })}
              </ScrollView>
              {all.length >= 6 ? (
                <View style={s.search}>
                  <TextInput value={q} onChangeText={setQ} placeholder={tr("Знайти клієнта")} placeholderTextColor={colors.faint} style={s.searchInput} accessibilityLabel={tr("Знайти клієнта")} />
                  {q ? <Tap onPress={() => setQ('')} hitSlop={8} accessibilityLabel={tr("Очистити")}><Icon name="x" size={15} color={colors.muted} /></Tap> : null}
                </View>
              ) : null}
              <View style={s.list}>
                {shown.map((e, i) => <ClientRow key={e.it.id} e={e} line={i > 0} onPress={() => onOpen(e.it.id)} />)}
                {!shown.length ? (
                  <View style={{ padding: 22, gap: 4 }}>
                    <Text style={s.noneTitle}>
                      {q.trim() ? tr("Нікого не знайдено") : filter === 'attention' ? tr("Усі на ходу") : filter === 'today' ? tr("Сьогодні ще ніхто не тренувався") : tr("Паперових клієнтів нема")}
                    </Text>
                    <Text style={p.small}>
                      {q.trim() ? tr("Перевір, як написано ім’я.") : filter === 'attention' ? tr("Ніхто не затих і не пропускає.") : filter === 'today' ? tr("Щойно хтось закінчить тренування, він буде тут.") : tr("Це ті, за кого тренування записуєш ти.")}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={p.small}>{tr("«Затих» — тиждень без тренувань. «Пропускає» — два тижні поспіль менше за свою ціль.")}</Text>
            </View>

            <View style={phone ? { gap: 12 } : { flex: 1, minWidth: 0, gap: 12 }}>
              <Text style={p.h2}>{tr("Останні тренування")}</Text>
              <View style={s.list}>
                {feed.map((f, i) => <FeedItem key={f.it.id + f.date} f={f} line={i > 0} onPress={() => onOpen(f.it.id, f.date)} />)}
                {!feed.length ? <Text style={[p.small, { padding: 20 }]}>{tr("Тренувань ще нема. Вони з’являться тут, щойно хтось із клієнтів позаймається.")}</Text> : null}
              </View>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Counter({ n, label, on, color, onPress, phone }: { n: number; label: string; on: boolean; color?: string; onPress: () => void; phone: boolean }) {
  return (
    <Tap onPress={onPress} style={[s.counter, phone && s.counterPhone, on && s.counterOn]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${label}: ${n}`}>
      <Text style={[s.counterN, phone && { fontSize: 28, lineHeight: 32 }, color ? { color } : null]}>{n}</Text>
      <Text style={[s.counterL, phone && { fontSize: 11.5, lineHeight: 15 }]} numberOfLines={2}>{label}</Text>
    </Tap>
  );
}

function FeedItem({ f, line, onPress }: { f: FeedRow; line: boolean; onPress: () => void }) {
  const tons = Math.round(f.tons * 10) / 10;
  return (
    <Tap onPress={onPress} style={[s.feed, line && { borderTopWidth: 1, borderTopColor: colors.hair }]} accessibilityRole="button" accessibilityLabel={`${f.it.name}, ${relativeDay(f.date)}`}>
      <Avatar name={f.it.name} uri={f.it.avatar} seed={f.it.id} size={36} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.feedName} numberOfLines={1}>{f.it.name}</Text>
        <Text style={s.feedMeta} numberOfLines={1}>
          {f.tpl.id === 'free' ? tr("Вільне тренування") : f.tpl.name || f.tpl.short}
        </Text>
        <Text style={s.feedNums} numberOfLines={1}>
          {countOf(f.exercises, 'вправа', 'вправи', 'вправ')}{tons ? ` · ${fmtNum(toT(tons))} ${tUnit()}` : ''}{f.prs ? ` · ${tr("рекордів: {0}", f.prs)}` : ''}
        </Text>
      </View>
      <Text style={s.feedWhen}>{relativeDay(f.date)}</Text>
    </Tap>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: colors.hair },
  codeBox: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, borderRadius: 18, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair, minWidth: 250 },
  code: { color: colors.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: 1.5 },
  errBox: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, padding: 14, borderRadius: 16, backgroundColor: alpha(colors.down, 0.1), borderWidth: 1, borderColor: alpha(colors.down, 0.4) },

  counters: { flexDirection: 'row', gap: 10 },
  counter: { flex: 1, minWidth: 0, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 20, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair },
  counterPhone: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 18 },
  counterOn: { borderColor: alpha(colors.accent, 0.7), backgroundColor: alpha(colors.accent, 0.07) },
  counterN: { color: colors.ink, fontSize: 36, lineHeight: 42, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  counterL: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '600', marginTop: 2 },

  cols: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  fchip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair },
  fchipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  fchipText: { color: colors.ink, fontSize: 13.5, fontWeight: '700' },
  fchipN: { color: colors.faint, fontSize: 12.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingHorizontal: 14, borderRadius: 14, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair },
  searchInput: { flex: 1, minWidth: 0, height: 42, color: colors.ink, fontSize: 15, outlineStyle: 'none' } as any,
  list: { borderRadius: 22, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair, overflow: 'hidden' },
  noneTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },

  feed: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16 },
  feedName: { color: colors.ink, fontSize: 14, lineHeight: 18, fontWeight: '800' },
  feedMeta: { color: colors.muted, fontSize: 12.5, lineHeight: 17 },
  feedNums: { color: colors.faint, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  feedWhen: { color: colors.accent, fontSize: 12, fontWeight: '800', flexShrink: 0 },

  emptyHero: { padding: 28, borderRadius: 24, backgroundColor: '#17130B', borderWidth: 1, borderColor: alpha(colors.accent, 0.45) },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, textTransform: 'uppercase' },
  steps: { flexDirection: 'row', gap: 20, marginTop: 18 },
  step: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepPhone: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepN: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  stepNText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  stepTitle: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  stepText: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
