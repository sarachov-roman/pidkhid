import React, { useMemo, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, Tap } from '../components/ui';
import { Grad, BRAND } from '../components/Glow';
import { pickImage } from '../components/Avatar';
import { Photo, useStore } from '../store';
import { colors, fonts } from '../theme';
import { formatDay, fromDateKey, toDateKey } from '../utils';
import { fmtW, locale, pluralTr, tr, wUnit } from '../i18n';

/** Приклад: умовні фігури-манекени, не фото людей */
export type ShownPhoto = Photo & { src?: any };
export const srcOf = (p: ShownPhoto) => p.src ?? { uri: p.uri };
export const DEMO: ShownPhoto[] = [
  { id: 'demo1', date: '2026-08-24', uri: '', src: require('../../assets/demo-photo-1.jpg') },
  { id: 'demo2', date: '2026-09-23', uri: '', src: require('../../assets/demo-photo-2.jpg') },
  { id: 'demo3', date: '2026-10-23', uri: '', src: require('../../assets/demo-photo-3.jpg') },
  { id: 'demo4', date: '2026-11-22', uri: '', src: require('../../assets/demo-photo-4.jpg') },
];
const DEMO_KG: Record<string, number> = { '2026-08-24': 84.6, '2026-11-22': 80.2 };

const daysBetween = (a: string, b: string) => Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86400000);

/** Фото прогресу: щомісячні фото і порівняння «було / стало» */
export function PhotosScreen({ onBack }: { onBack: () => void }) {
  const { photos, addPhoto, removePhoto, bodyweight } = useStore();
  const insets = useSafeAreaInsets();
  const demo = photos.length === 0;
  const list: ShownPhoto[] = demo ? DEMO : photos;
  const [aId, setA] = useState<string | null>(null);
  const [bId, setB] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const a = list.find((x) => x.id === aId) ?? list[0];
  const b = list.find((x) => x.id === bId) ?? list[list.length - 1];
  const today = toDateKey();
  const kgOn = (date: string) => (demo ? DEMO_KG[date] : bodyweight.find((x) => x.date <= date)?.kg);
  const last = photos[photos.length - 1];
  const nextIn = last ? 30 - daysBetween(last.date, today) : 0;

  const add = async () => {
    setBusy(true);
    const uri = await pickImage(900);
    setBusy(false);
    if (uri) addPhoto(today, uri);
  };

  const byMonth = useMemo(() => {
    const m = new Map<string, ShownPhoto[]>();
    for (const p of [...list].reverse()) m.set(p.date.slice(0, 7), [...(m.get(p.date.slice(0, 7)) ?? []), p]);
    return [...m.entries()];
  }, [list]);

  const ka = a ? kgOn(a.date) : undefined;
  const kb = b ? kgOn(b.date) : undefined;

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Фото прогресу")} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 20, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        <Text style={s.lead}>
          {demo
            ? tr("Приклад, як це виглядатиме. Фото бачиш лише ти і твій тренер. Додай перше, і приклад зникне.")
            : tr("Раз на місяць, в одному світлі й тій самій позі. Потягни повзунок, щоб порівняти.")}
        </Text>

        {a && b ? (
          <>
            <Compare before={srcOf(a)} after={srcOf(b)} />
            <View style={s.capRow}>
              <View>
                <Text style={s.capWhen}>{tr("Було")}</Text>
                <Text style={s.capDate}>{formatDay(a.date)}</Text>
                {ka ? <Text style={s.capKg}>{fmtW(ka)} {wUnit()}</Text> : null}
              </View>
              <View style={{ alignItems: 'center' }}>
                <Text style={s.capMid}>{daysBetween(a.date, b.date)}</Text>
                <Text style={s.capMidL}>{pluralTr(daysBetween(a.date, b.date), 'день', 'дні', 'днів')}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.capWhen}>{tr("Стало")}</Text>
                <Text style={s.capDate}>{formatDay(b.date)}</Text>
                {kb ? (
                  <Text style={s.capKg}>
                    {fmtW(kb)} {wUnit()}
                    {ka ? <Text style={{ color: kb <= ka ? colors.up : colors.gold }}>  {kb - ka > 0 ? '+' : '−'}{fmtW(Math.abs(kb - ka))}</Text> : null}
                  </Text>
                ) : null}
              </View>
            </View>
          </>
        ) : null}

        <Tap onPress={add} style={s.primary} accessibilityRole="button" disabled={busy}>
          <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
          <Text style={s.primaryText}>{busy ? tr("Додаю…") : demo ? tr("Додати перше фото") : tr("Додати фото за сьогодні")}</Text>
        </Tap>
        {!demo && nextIn > 0 ? <Text style={s.next}>{tr("Наступне фото радимо через {0} {1}", nextIn, pluralTr(nextIn, 'день', 'дні', 'днів'))}</Text> : null}

        <Text style={s.h2}>{demo ? tr("Приклад стрічки") : tr("Усі фото")}</Text>
        <Text style={s.sub}>{tr("Натисни на фото, щоб поставити його в «було» або «стало».")}</Text>
        {byMonth.map(([ym, ps]) => (
          <View key={ym} style={{ marginTop: 14 }}>
            <Text style={s.monthL}>{monthLabel(ym)}</Text>
            <View style={s.grid}>
              {ps.map((p) => (
                <Tap key={p.id} onPress={() => setSel(sel === p.id ? null : p.id)} style={[s.thumb, sel === p.id && s.thumbOn]} accessibilityRole="button" accessibilityLabel={formatDay(p.date)}>
                  <Image source={srcOf(p)} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
                  <View style={s.thumbCap}><Text style={s.thumbText}>{formatDay(p.date)}</Text></View>
                  {p.id === a?.id || p.id === b?.id ? <View style={s.tag}><Text style={s.tagText}>{p.id === a?.id ? tr("було") : tr("стало")}</Text></View> : null}
                </Tap>
              ))}
            </View>
            {ps.some((p) => p.id === sel) ? (
              <View style={s.actions}>
                <Tap onPress={() => { setA(sel); setSel(null); }} style={s.act}><Text style={s.actText}>{tr("Було")}</Text></Tap>
                <Tap onPress={() => { setB(sel); setSel(null); }} style={s.act}><Text style={s.actText}>{tr("Стало")}</Text></Tap>
                {!demo ? <Tap onPress={() => { removePhoto(sel!); setSel(null); }} style={s.act}><Text style={[s.actText, { color: colors.down }]}>{tr("Видалити")}</Text></Tap> : null}
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const t = new Date(y, m - 1, 1).toLocaleString(locale(), { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Два фото одне на одному і повзунок між ними */
function Compare({ before, after }: { before: any; after: any }) {
  const [pos, setPos] = useState(0.5);
  const [bw, setBw] = useState(0);
  const box = useRef<any>(null);
  const move = (e: any) => {
    const el = box.current as HTMLElement | null;
    const x = e.nativeEvent?.clientX ?? e.nativeEvent?.touches?.[0]?.clientX ?? e.nativeEvent?.pageX;
    if (!el?.getBoundingClientRect || typeof x !== 'number') return;
    const r = el.getBoundingClientRect();
    setPos(Math.min(1, Math.max(0, (x - r.left) / r.width)));
  };
  return (
    <View
      ref={box}
      style={s.cmp}
      onLayout={(e) => setBw(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={move}
      onResponderMove={move}
      accessibilityLabel={tr("Порівняння фото")}
    >
      <Image source={after} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
      <View style={[StyleSheet.absoluteFill, { width: `${pos * 100}%`, overflow: 'hidden' }]} pointerEvents="none">
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: bw || '100%' } as any}>
          <Image source={before} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
        </View>
      </View>
      <View pointerEvents="none" style={[s.handle, { left: `${pos * 100}%` }]}>
        <View style={s.knob}><Text style={s.knobText}>‹ ›</Text></View>
      </View>
      <Text style={[s.corner, { left: 12 }]} pointerEvents="none">{tr("було")}</Text>
      <Text style={[s.corner, { right: 12 }]} pointerEvents="none">{tr("стало")}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  lead: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 },
  cmp: { width: '100%', aspectRatio: 3 / 4, borderRadius: 24, overflow: 'hidden', backgroundColor: '#111116', cursor: 'ew-resize' as any, userSelect: 'none' as any },
  handle: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  knob: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  knobText: { color: '#0B0B10', fontSize: 16, fontWeight: '800' },
  corner: { position: 'absolute', top: 12, color: '#fff', fontSize: 13, fontWeight: '800', textShadowColor: 'rgba(0,0,0,.6)', textShadowRadius: 6 },
  capRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 14 },
  capWhen: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  capDate: { color: colors.muted, fontSize: 13, marginTop: 2 },
  capKg: { color: colors.ink, fontFamily: fonts.display, fontSize: 18, marginTop: 4 },
  capMid: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 26, letterSpacing: 0.3 },
  capMidL: { color: colors.muted, fontSize: 12 },
  primary: { height: 54, borderRadius: 27, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  primaryText: { color: '#000', fontSize: 16, fontWeight: '800' },
  next: { color: colors.faint, fontSize: 13, textAlign: 'center', marginTop: 10 },
  h2: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 22, letterSpacing: 0.3, marginTop: 30 },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4 },
  monthL: { color: colors.muted, fontSize: 13, fontWeight: '800', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: '31.5%', aspectRatio: 3 / 4, borderRadius: 16, overflow: 'hidden', backgroundColor: '#111116', borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.accent },
  thumbCap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: 'rgba(0,0,0,0.45)' },
  thumbText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  tag: { position: 'absolute', top: 6, left: 6, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: '#fff' },
  tagText: { color: '#0B0B10', fontSize: 11, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  act: { flex: 1, height: 44, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  actText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
});
