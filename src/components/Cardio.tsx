// Кардіо й інша активність дня: біг, велосипед, плавання, гра. Записується хвилинами і, за бажання, відстанню.
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Chip, Tap } from './ui';
import { Icon } from './Icon';
import { Activity, useStore } from '../store';
import { colors, fonts } from '../theme';
import { parseNum } from '../utils';
import { isIn, num, tr } from '../i18n';

export const CARDIO_KINDS: { id: string; name: string; distance: boolean }[] = [
  { id: 'run', name: "Біг", distance: true },
  { id: 'walk', name: "Ходьба", distance: true },
  { id: 'bike', name: "Вело", distance: true },
  { id: 'elliptical', name: "Орбітрек", distance: false },
  { id: 'row', name: "Гребля", distance: true },
  { id: 'stairs', name: "Степер", distance: false },
  { id: 'swim', name: "Плавання", distance: true },
  { id: 'rope', name: "Скакалка", distance: false },
  { id: 'game', name: "Ігровий спорт", distance: false },
  { id: 'other', name: "Інше", distance: false },
];

const MI = 0.621371;
const dUnit = () => (isIn() ? 'mi' : tr("км"));
const toD = (km: number) => Math.round((isIn() ? km * MI : km) * 10) / 10;
const fromD = (v: number) => (isIn() ? v / MI : v);

export const cardioName = (kind: string) => tr(CARDIO_KINDS.find((k) => k.id === kind)?.name ?? "Інше");

/** «Біг · 30 хв · 5 км» */
export function cardioLine(a: Activity): string {
  return [cardioName(a.kind), tr("{0} хв", num(a.minutes)), a.km ? `${num(toD(a.km))} ${dUnit()}` : null].filter(Boolean).join(' · ');
}

/** Хвилини кардіо за проміжок дат включно */
export const cardioMinutes = (list: Activity[], from: string, to: string) =>
  list.filter((a) => a.date >= from && a.date <= to).reduce((n, a) => n + a.minutes, 0);

export function CardioCard({ date, style }: { date: string; style?: any }) {
  const { activities, addActivity, removeActivity } = useStore();
  const mine = activities.filter((a) => a.date === date);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('run');
  const [min, setMin] = useState('');
  const [dist, setDist] = useState('');
  const k = CARDIO_KINDS.find((x) => x.id === kind)!;
  const minutes = parseNum(min);
  const ok = !!minutes && minutes > 0 && minutes <= 1440;

  const add = () => {
    if (!ok) return;
    const d = k.distance ? parseNum(dist) : null;
    addActivity(date, kind, Math.round(minutes!), d && d > 0 ? Math.round(fromD(d) * 100) / 100 : undefined);
    setMin('');
    setDist('');
    setOpen(false);
  };

  return (
    <View style={[st.card, style]}>
      {mine.map((a) => (
        <View key={a.id} style={st.row}>
          <Icon name="zap" size={16} color={colors.accent} />
          <Text style={st.rowText} numberOfLines={1}>{cardioLine(a)}</Text>
          <Tap onPress={() => removeActivity(a.id)} style={st.del} accessibilityRole="button" accessibilityLabel={tr("Прибрати: {0}", cardioLine(a))}>
            <Icon name="x" size={16} color={colors.faint} />
          </Tap>
        </View>
      ))}
      {open ? (
        <View style={{ gap: 12, marginTop: mine.length ? 12 : 0 }}>
          <View style={st.kinds}>
            {CARDIO_KINDS.map((x) => (
              <Chip key={x.id} label={tr(x.name)} on={x.id === kind} onPress={() => setKind(x.id)} color={colors.accent} />
            ))}
          </View>
          <View style={st.inputs}>
            <View style={st.field}>
              <TextInput
                value={min}
                onChangeText={setMin}
                keyboardType="decimal-pad"
                placeholder="30"
                placeholderTextColor={colors.faint}
                style={st.input}
                accessibilityLabel={tr("Скільки хвилин")}
                autoFocus
                onSubmitEditing={add}
              />
              <Text style={st.unit}>{tr("хв")}</Text>
            </View>
            {k.distance ? (
              <View style={st.field}>
                <TextInput
                  value={dist}
                  onChangeText={setDist}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={colors.faint}
                  style={st.input}
                  accessibilityLabel={tr("Відстань, необов'язково")}
                  onSubmitEditing={add}
                />
                <Text style={st.unit}>{dUnit()}</Text>
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button kind="ghost" label={tr("Скасувати")} onPress={() => setOpen(false)} style={{ flex: 1, height: 48 }} />
            <Button label={tr("Записати")} onPress={add} disabled={!ok} style={{ flex: 1, height: 48 }} />
          </View>
        </View>
      ) : (
        <Tap onPress={() => setOpen(true)} style={[st.addBtn, mine.length > 0 && { marginTop: 10 }]} accessibilityRole="button">
          <Icon name="plus" size={18} color={colors.ink} />
          <Text style={st.addText}>{mine.length ? tr("Додати ще") : tr("Записати кардіо")}</Text>
        </Tap>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  card: { marginHorizontal: 16, padding: 14, borderRadius: 18, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  rowText: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '600' },
  del: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputs: { flexDirection: 'row', gap: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 54, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surfaceHi },
  input: { flex: 1, minWidth: 0, color: colors.ink, fontFamily: fonts.display, fontSize: 22, padding: 0 },
  unit: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 14, backgroundColor: colors.surfaceHi },
  addText: { color: colors.ink, fontSize: 15, fontWeight: '700' },
});
