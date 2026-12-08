import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Exercise } from '../data/exercises';
import { colors, fonts, groupById } from '../theme';
import { ExerciseThumb } from './ExerciseArt';
import { Icon } from './Icon';
import { Tap } from './ui';

/** Рядок вправи з кольоровою плиткою групи м'язів зліва */
export function ExerciseRow({
  exercise,
  meta,
  detail,
  right,
  onPress,
  last,
  active,
}: {
  exercise: Exercise;
  meta?: string;
  detail?: string;
  right?: React.ReactNode;
  onPress: () => void;
  last?: boolean;
  active?: boolean;
}) {
  const g = groupById(exercise.group);
  return (
    <Tap onPress={onPress} style={[st.row, !last && st.divider, active && st.active]} accessibilityRole="button" accessibilityLabel={exercise.name}>
      <View style={{ marginRight: 14 }}><ExerciseThumb ex={exercise} width={54} /></View>
      <View style={st.body}>
        <Text style={st.name} numberOfLines={2}>{exercise.name}</Text>
        {detail ? <Text style={st.detail} numberOfLines={1}>{detail}</Text> : null}
        <Text style={st.meta} numberOfLines={1}><Text style={{ color: g.color, fontWeight: '700' }}>{g.name}</Text>{meta ? `, ${meta}` : ''}</Text>
      </View>
      <View style={st.right}>{right ?? <Icon name="right" size={20} color={colors.faint} />}</View>
    </Tap>
  );
}

export function RowGroup({ children }: { children: React.ReactNode }) {
  return <View style={st.group}>{children}</View>;
}

const st = StyleSheet.create({
  group: { marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.hair },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, minHeight: 64 },
  active: { backgroundColor: colors.surfaceHi },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  mark: { marginLeft: 14, marginRight: 14 },
  body: { flex: 1, minWidth: 0 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '600', lineHeight: 20 },
  detail: { color: colors.ink, opacity: 0.85, fontFamily: fonts.displayMedium, fontSize: 13, marginTop: 3, letterSpacing: 0.3 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  right: { marginLeft: 10, alignItems: 'flex-end' },
  chev: { color: colors.faint, fontSize: 26, lineHeight: 26 },
});
