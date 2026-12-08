import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { mix } from '../theme';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

let n = 0;

/** Заливка градієнтом під вмістом: кути беруться з style.borderRadius */
export function Grad({
  colors: [a, b],
  angle = 'diag',
  style,
  children,
}: {
  colors: [string, string];
  angle?: 'diag' | 'down' | 'right';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const id = React.useMemo(() => `g${++n}`, []);
  const [x2, y2] = angle === 'down' ? ['0', '1'] : angle === 'right' ? ['1', '0'] : ['1', '1'];
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

/** М'яке кольорове сяйво на фоні екрана */
export function BackGlow() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="bg1" cx="18%" cy="0%" rx="60%" ry="45%">
            <Stop offset="0" stopColor="#D8B25A" stopOpacity="0.07" />
            <Stop offset="1" stopColor="#D8B25A" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="bg2" cx="88%" cy="8%" rx="55%" ry="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.03" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bg1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bg2)" />
      </Svg>
    </View>
  );
}

/** Градієнт для кольору: трохи світліше зверху, трохи темніше знизу */
export function gradOf(c: string): [string, string] {
  if (!c.startsWith('#')) return [c, c];
  return [c, mix('#000000', c, 0.1)];
}

/** Фірмовий перелив */
export const BRAND: [string, string] = ['#D8B25A', '#B8F000'];

let gn = 0;
/** М'яке кругле сяйво кольору (без різких країв), кладеться під вміст картки */
export function SoftGlow({ color, cx = '85%', cy = '0%', r = '75%', opacity = 0.55 }: { color: string; cx?: string; cy?: string; r?: string; opacity?: number }) {
  const id = React.useMemo(() => `sg${++gn}`, []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id={id} cx={cx} cy={cy} rx={r} ry={r} fx={cx} fy={cy}>
            <Stop offset="0" stopColor={color} stopOpacity={opacity * 0.35} />
            <Stop offset="0.55" stopColor={color} stopOpacity={opacity * 0.08} />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
