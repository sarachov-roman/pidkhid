// Знак легіону: збирається з досягнень — кожні кілька нових досягнень додають до нього деталь
import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '../theme';
import { tr } from '../i18n';

const GOLD = '#D8B25A';

/** Що відкривається і скільки досягнень на це треба */
/** Пороги рангів у тижнях служби: тиждень, де виконано свою тижневу ціль. Вони не згорають */
export const UNLOCKS: { at: number; name: string }[] = [
  { at: 1, name: 'Печатка легіону' },
  { at: 4, name: 'Лаврова гілка' },
  { at: 8, name: 'Стрічка' },
  { at: 13, name: 'Повний вінок' },
  { at: 26, name: 'Гладіуси' },
  { at: 39, name: 'Заклепки щита' },
  { at: 52, name: 'Крила орла' },
  { at: 78, name: 'Золотий вінок' },
  { at: 104, name: 'Промені' },
  { at: 156, name: 'Сяйво' },
];

/** Римські ранги за рівнем: від новобранця до Цезаря */
export const RANKS = ['Рекрут', 'Легіонер', 'Декан', 'Опціон', 'Центуріон', 'Примипіл', 'Трибун', 'Легат', 'Консул', 'Цезар'];
export const rankOf = (n: number) => tr(RANKS[Math.max(0, Math.min(RANKS.length - 1, n - 1))]);

/** Рівень = скільки речей уже відкрито */
export const levelOf = (k: number) => {
  const n = UNLOCKS.filter((u) => k >= u.at).length;
  const next = UNLOCKS.find((u) => u.at > k) ?? null;
  const prevAt = [...UNLOCKS].reverse().find((u) => u.at <= k)?.at ?? 0;
  return { n, next, prevAt };
};
void tr;

const IVORY = '#EFE4CC';
const DARK = '#17120A';
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** Знак легіону замість маскота: медальйон, що обростає з кожним рангом */
export function Mascot({ k, size = 200 }: { k: number; size?: number }) {
  const n = UNLOCKS.filter((u) => k >= u.at).length;
  const h = size * 1.1;
  const cx = 100, cy = 112;
  const leaves = n >= 4 ? 7 : n >= 2 ? 3 : 0;
  const leafFill = n >= 8 ? GOLD : IVORY;
  const leaf = (side: 1 | -1, i: number) => {
    const t = ((112 + i * 22) * Math.PI) / 180;
    const x = cx + side * -70 * Math.cos(t) * -1, y = cy + 70 * Math.sin(t);
    const rot = side * ((112 + i * 22) + 20);
    return <Ellipse key={`${side}${i}`} cx={x} cy={y} rx="6.5" ry="15" fill={leafFill} opacity={0.96} transform={`rotate(${rot} ${x} ${y})`} />;
  };
  return (
    <Svg width={size} height={h} viewBox="0 0 200 220">
      {n >= 10 ? (
        <>
          <Defs>
            <RadialGradient id="aura" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={GOLD} stopOpacity="0.5" />
              <Stop offset="1" stopColor={GOLD} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={cx} cy={cy} r="108" fill="url(#aura)" />
        </>
      ) : null}
      <Ellipse cx="100" cy="208" rx="44" ry="6" fill="rgba(0,0,0,0.4)" />
      {n >= 9 ? Array.from({ length: 16 }, (_, i) => {
        const t = (i * 22.5 * Math.PI) / 180;
        return <Line key={i} x1={cx + 62 * Math.cos(t)} y1={cy + 62 * Math.sin(t)} x2={cx + 98 * Math.cos(t)} y2={cy + 98 * Math.sin(t)} stroke={GOLD} strokeWidth="3" strokeLinecap="round" opacity={0.75} />;
      }) : null}
      {n >= 5 ? (
        <G>
          {[1, -1].map((d) => (
            <G key={d} transform={`rotate(${d * 40} ${cx} ${cy})`}>
              <Path d={`M${cx - 5} ${cy - 92} L ${cx} ${cy - 104} L ${cx + 5} ${cy - 92} L ${cx + 5} ${cy + 62} L ${cx - 5} ${cy + 62} Z`} fill={IVORY} />
              <Rect x={cx - 15} y={cy + 62} width="30" height="6" rx="2" fill={GOLD} />
              <Rect x={cx - 4} y={cy + 68} width="8" height="20" rx="2" fill="#8A6A2A" />
              <Circle cx={cx} cy={cy + 92} r="6" fill={GOLD} />
            </G>
          ))}
        </G>
      ) : null}
      {n >= 7 ? (
        <G>
          {[1, -1].map((d) => (
            <G key={d} transform={`translate(${cx} ${cy - 50}) scale(${d} 1)`}>
              <Path d="M6 0 C 30 -34 62 -38 92 -30 C 76 -22 70 -14 62 -6 C 74 -8 80 -6 86 -2 C 66 2 58 8 48 14 C 56 14 60 16 64 20 C 40 22 20 16 6 6 Z" fill={GOLD} />
            </G>
          ))}
        </G>
      ) : null}
      <Circle cx={cx} cy={cy} r="54" fill={DARK} stroke={n >= 1 ? GOLD : '#4A4232'} strokeWidth="5" />
      <Circle cx={cx} cy={cy} r="45" fill="none" stroke={n >= 1 ? GOLD : '#4A4232'} strokeWidth="1.5" opacity={0.6} />
      {n >= 6 ? Array.from({ length: 12 }, (_, i) => {
        const t = (i * 30 * Math.PI) / 180;
        return <Circle key={i} cx={cx + 49.5 * Math.cos(t)} cy={cy + 49.5 * Math.sin(t)} r="2.6" fill={GOLD} />;
      }) : null}
      {Array.from({ length: leaves }, (_, i) => leaf(1, i))}
      {Array.from({ length: leaves }, (_, i) => leaf(-1, i))}
      {n >= 3 ? (
        <G>
          <Path d={`M${cx} ${cy + 66} L ${cx - 22} ${cy + 94} L ${cx - 10} ${cy + 90} L ${cx - 6} ${cy + 100} Z`} fill="#B3402B" />
          <Path d={`M${cx} ${cy + 66} L ${cx + 22} ${cy + 94} L ${cx + 10} ${cy + 90} L ${cx + 6} ${cy + 100} Z`} fill="#B3402B" />
          <Circle cx={cx} cy={cy + 67} r="6" fill={GOLD} />
        </G>
      ) : null}
      {n >= 1 ? (
        <SvgText x={cx} y={cy + 13} textAnchor="middle" fontSize={ROMAN[n].length > 3 ? 30 : 38} fontFamily={fonts.display} fill={n >= 8 ? GOLD : IVORY}>{ROMAN[n]}</SvgText>
      ) : null}
    </Svg>
  );
}
