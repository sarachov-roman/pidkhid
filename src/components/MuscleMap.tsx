import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { alpha, colors, GroupId } from '../theme';
import { tr } from '../i18n';

export type Muscle =
  | 'chest' | 'delts' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'traps' | 'lats' | 'midBack' | 'lowerBack'
  | 'glutes' | 'quads' | 'hamstrings' | 'adductors' | 'abductors' | 'calves' | 'neck';

export const muscleName = (m: Muscle): string =>
  ({
    chest: tr("груди"), delts: tr("дельти"), biceps: tr("біцепси"), triceps: tr("трицепси"), forearms: tr("передпліччя"),
    abs: tr("прес"), traps: tr("трапеції"), lats: tr("широчайші"), midBack: tr("середина спини"), lowerBack: tr("поперек"),
    glutes: tr("сідниці"), quads: tr("квадрицепси"), hamstrings: tr("задня поверхня стегна"), adductors: tr("привідні"),
    abductors: tr("відвідні"), calves: tr("литки"), neck: tr("шия"),
  })[m];

/** Для своїх вправ: м'язи за групою */
export const musclesOfGroup = (g: GroupId): { p: Muscle[]; s: Muscle[] } =>
  ({
    legs: { p: ['quads', 'glutes'], s: ['hamstrings', 'calves'] },
    back: { p: ['lats', 'midBack'], s: ['traps', 'biceps'] },
    chest: { p: ['chest'], s: ['delts', 'triceps'] },
    shoulders: { p: ['delts'], s: ['traps'] },
    arms: { p: ['biceps', 'triceps'], s: ['forearms'] },
    core: { p: ['abs'], s: [] },
    neck: { p: ['neck'], s: ['traps'] },
  } as Record<GroupId, { p: Muscle[]; s: Muscle[] }>)[g];

type Part = { m?: Muscle; d?: string; e?: [number, number, number, number] };

// Ліва половина фігури (x < 50); права дзеркалиться
const FRONT: Part[] = [
  { e: [50, 13, 8.5, 10.5] },
  { m: 'neck', d: 'M45,22 L55,22 L56.5,31 L43.5,31 Z' },
  { m: 'traps', d: 'M43.5,29 L35,33.5 L44,34 Z' },
  { m: 'delts', d: 'M36,33 Q27,33 25,43 Q25,48.5 27.5,51 Q31,43.5 37.5,39 Z' },
  { m: 'chest', d: 'M50,35 L50,52.5 Q44,55.5 37.5,51.5 Q34.5,46 36.5,38.5 Q42,35 50,35 Z' },
  { m: 'biceps', e: [28.2, 57, 4.6, 9.3] },
  { m: 'forearms', d: 'M24,66.5 Q21.5,76 22.5,86.5 L27,87 Q30,77 29.5,67 Z' },
  { e: [24.8, 91.5, 3.3, 4.3] },
  { m: 'abs', d: 'M44,55 L50,55 L50,87 Q46,86.5 44.5,83 Z' },
  { m: 'abs', d: 'M37.5,54 L42.5,56 L43,83.5 L38.5,79.5 Q35.5,67 37.5,54 Z' },
  { m: 'abductors', d: 'M36.5,82 Q33.5,92 35.5,104 L38.5,95 Z' },
  { d: 'M38.5,84 Q44,90 50,91 L50,97 L38.5,97 Z' },
  { m: 'quads', d: 'M37.5,97 Q34.5,113 37.5,131 Q41.5,137 46,131 Q48.5,114 47,98 Z' },
  { m: 'adductors', d: 'M47.5,98 L50,99 L49.5,104 Q48.5,114 46.8,121 Q48.5,108 47.5,98 Z' },
  { e: [42, 137.5, 4.3, 3.8] },
  { m: 'calves', d: 'M38.2,142 Q36.8,158 40,174 L44.5,174 Q47.5,158 46.2,142 Z' },
  { e: [42, 179.5, 4.8, 3.2] },
];

const BACK: Part[] = [
  { e: [50, 13, 8.5, 10.5] },
  { m: 'neck', d: 'M45,21 L55,21 L55.5,27 L44.5,27 Z' },
  { m: 'midBack', d: 'M45,40 L50,40 L50,63 L44.5,63 Z' },
  { m: 'traps', d: 'M50,26 L44,27.5 L35.5,33.5 L44,37.5 L50,51 Z' },
  { m: 'delts', d: 'M36,33 Q27,33 25,43 Q25,48.5 27.5,51 Q31,43.5 37.5,39 Z' },
  { m: 'lats', d: 'M38,40 Q34,51 37.3,67 L43.8,72 L43.8,52 L42,40 Z' },
  { m: 'lowerBack', d: 'M45,65 L50,65 L50,85 L44.5,85 Z' },
  { m: 'triceps', e: [28.2, 56, 4.6, 9.3] },
  { m: 'forearms', d: 'M24,66.5 Q21.5,76 22.5,86.5 L27,87 Q30,77 29.5,67 Z' },
  { e: [24.8, 91.5, 3.3, 4.3] },
  { d: 'M37.5,72 L43.5,74 L43.5,85 L38.5,84 Q37,78 37.5,72 Z' },
  { m: 'glutes', d: 'M38,86 Q35.5,97 40.5,103.5 Q46.5,105.5 50,99.5 L50,87 Z' },
  { m: 'abductors', d: 'M36.2,84 Q34,90 35.6,96 L37.6,88 Z' },
  { m: 'hamstrings', d: 'M38,106 Q35.5,119 38.5,133 L46.8,133 Q48.8,119 48,106 Z' },
  { e: [42.5, 137.5, 4.3, 3.6] },
  { m: 'calves', d: 'M38.3,141.5 Q36,152 38.8,162 Q42.5,166.5 46.6,160 Q48.2,150.5 46.6,141.5 Z' },
  { d: 'M39.5,163.5 L45.8,163.5 L44.7,175 L40.6,175 Z' },
  { e: [42.5, 179.5, 4.8, 3.2] },
];

const BASE = 'rgba(255,255,255,0.10)';

function Figure({ parts, fill, onPick, selected }: { parts: Part[]; fill: (m?: Muscle) => string; onPick?: (m: Muscle) => void; selected?: Muscle | null }) {
  const draw = (mirror: boolean) =>
    parts.map((p, i) => {
      const f = fill(p.m);
      const hit = p.m && onPick ? { onPress: () => onPick(p.m!) } : {};
      const sel = p.m && selected === p.m ? { stroke: '#FFFFFF', strokeWidth: 1.3 } : {};
      if (p.e) {
        const [cx, cy, rx, ry] = p.e;
        if (mirror && cx === 50) return null;
        return <Ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={f} {...hit} {...sel} />;
      }
      return <Path key={i} d={p.d!} fill={f} {...hit} {...sel} />;
    });
  return (
    <G>
      {draw(false)}
      <G transform="translate(100,0) scale(-1,1)">{draw(true)}</G>
    </G>
  );
}

/** Схема тіла спереду й ззаду: основні м'язи кольором групи, допоміжні блідіше */
export function MuscleMap({
  primary, secondary = [], color, height = 220, side, legend = true, light, onPick, selected,
}: { primary: Muscle[]; secondary?: Muscle[]; color: string; height?: number; side?: 'front' | 'back'; legend?: boolean; light?: boolean; onPick?: (m: Muscle) => void; selected?: Muscle | null }) {
  const base = light ? '#E4E4EA' : BASE;
  const fill = (m?: Muscle) => (!m ? base : primary.includes(m) ? color : secondary.includes(m) ? alpha(color, 0.42) : base);
  const w = (height * 100) / 190;
  const fig = (parts: Part[], label: string) => (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Svg width={w} height={height} viewBox="0 0 100 190">
        <Figure parts={parts} fill={fill} onPick={onPick} selected={selected} />
      </Svg>
      {legend ? <Text style={st.side}>{label}</Text> : null}
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      <View style={[st.row, !legend && { gap: height / 8 }]}>
        {side !== 'back' ? fig(FRONT, tr("спереду")) : null}
        {side !== 'front' ? fig(BACK, tr("ззаду")) : null}
      </View>
      {legend ? (
        <View style={{ gap: 6 }}>
          {primary.length ? (
            <View style={st.leg}>
              <View style={[st.sw, { backgroundColor: color }]} />
              <Text style={st.legText}><Text style={st.legHead}>{tr("Основні:")}</Text> {primary.map(muscleName).join(', ')}</Text>
            </View>
          ) : null}
          {secondary.length ? (
            <View style={st.leg}>
              <View style={[st.sw, { backgroundColor: alpha(color, 0.42) }]} />
              <Text style={st.legText}><Text style={st.legHead}>{tr("Допоміжні:")}</Text> {secondary.map(muscleName).join(', ')}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Яка сторона показовіша для маленької картинки */
export const bestSide = (primary: Muscle[]): 'front' | 'back' => {
  const back: Muscle[] = ['triceps', 'traps', 'lats', 'midBack', 'lowerBack', 'glutes', 'hamstrings'];
  const front: Muscle[] = ['chest', 'biceps', 'abs', 'quads', 'adductors', 'forearms'];
  const b = primary.filter((m) => back.includes(m)).length;
  const f = primary.filter((m) => front.includes(m)).length;
  return b > f ? 'back' : 'front';
};

const st = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  side: { color: colors.faint, fontSize: 12, fontWeight: '700' },
  leg: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sw: { width: 12, height: 12, borderRadius: 4, marginTop: 4 },
  legText: { color: colors.muted, fontSize: 14, lineHeight: 20, flex: 1 },
  legHead: { color: colors.ink, fontWeight: '700' },
});
