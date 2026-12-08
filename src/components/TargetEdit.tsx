// Ціль вправи в програмі: скільки підходів і в якому діапазоні повторів
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from './ui';
import { Target } from '../data/templates';
import { colors } from '../theme';
import { tr } from '../i18n';

const SETS = [1, 2, 3, 4, 5, 6];
const REPS = ['3–5', '5–8', '6–10', '8–12', '10–15', '12–20'];

export const targetText = (t: Target) => `${t.sets} × ${t.reps}`;

export function TargetEdit({ value, onChange, color = colors.accent }: { value?: Target; onChange: (t: Target | null) => void; color?: string }) {
  const [open, setOpen] = useState(false);
  const cur = value ?? { sets: 3, reps: '8–12' };
  if (!open) {
    return (
      <Tap onPress={() => { if (!value) onChange(cur); setOpen(true); }} hitSlop={6} style={[st.pill, value ? { borderColor: color } : null]} accessibilityRole="button" accessibilityLabel={value ? tr("Ціль: {0}. Змінити", targetText(value)) : tr("Задати ціль")}>
        <Text style={[st.pillText, value ? { color: colors.ink } : null]}>{value ? tr("{0} підх. × {1} повт.", value.sets, value.reps) : tr("+ підходи й повтори")}</Text>
      </Tap>
    );
  }
  const chip = (label: string, on: boolean, press: () => void) => (
    <Tap key={label} onPress={press} style={[st.chip, on && { backgroundColor: color, borderColor: color }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[st.chipText, on && { color: '#000' }]}>{label}</Text>
    </Tap>
  );
  return (
    <View style={st.box}>
      <View style={st.line}>
        <Text style={st.cap}>{tr("Підходів")}</Text>
        <View style={st.chips}>{SETS.map((n) => chip(String(n), cur.sets === n, () => onChange({ ...cur, sets: n })))}</View>
      </View>
      <View style={st.line}>
        <Text style={st.cap}>{tr("Повторів")}</Text>
        <View style={st.chips}>{REPS.map((r) => chip(r, cur.reps === r, () => onChange({ ...cur, reps: r })))}</View>
      </View>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Tap onPress={() => setOpen(false)} hitSlop={6}><Text style={[st.link, { color: colors.ink }]}>{tr("Готово")}</Text></Tap>
        <Tap onPress={() => { onChange(null); setOpen(false); }} hitSlop={6}><Text style={st.link}>{tr("Без цілі")}</Text></Tap>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  pill: { alignSelf: 'flex-start', height: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  pillText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  box: { gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.surfaceHi },
  line: { gap: 6 },
  cap: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minWidth: 40, height: 34, paddingHorizontal: 10, borderRadius: 17, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  chipText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  link: { color: colors.muted, fontSize: 13, fontWeight: '700' },
});
