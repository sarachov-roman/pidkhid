// Маскот «Качок»: збирається з досягнень — кожні кілька нових досягнень дають йому нову річ
import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { tr } from '../i18n';

const BODY = '#D8B25A';
const SHADE = '#A8842F';
const BEAK = '#FF8A3D';
const GOLD = '#FFC233';

/** Що відкривається і скільки досягнень на це треба */
export const UNLOCKS: { at: number; name: string }[] = [
  { at: 1, name: 'Вилупився' },
  { at: 3, name: 'Пов’язка' },
  { at: 6, name: 'Напульсники' },
  { at: 10, name: 'Біцепси' },
  { at: 15, name: 'Пояс' },
  { at: 20, name: 'Гантеля' },
  { at: 27, name: 'Окуляри' },
  { at: 35, name: 'Ланцюг' },
  { at: 45, name: 'Корона' },
  { at: 60, name: 'Сяйво' },
];

/** Римські ранги за рівнем: від новобранця до Цезаря */
export const RANKS = ['Тирон', 'Легіонер', 'Декан', 'Опціон', 'Центуріон', 'Примипіл', 'Трибун', 'Легат', 'Консул', 'Цезар'];
export const rankOf = (n: number) => tr(RANKS[Math.max(0, Math.min(RANKS.length - 1, n - 1))]);

/** Рівень = скільки речей уже відкрито */
export const levelOf = (k: number) => {
  const n = UNLOCKS.filter((u) => k >= u.at).length;
  const next = UNLOCKS.find((u) => u.at > k) ?? null;
  const prevAt = [...UNLOCKS].reverse().find((u) => u.at <= k)?.at ?? 0;
  return { n, next, prevAt };
};
void tr;

export function Mascot({ k, size = 200 }: { k: number; size?: number }) {
  const OLD = [1, 2, 4, 6, 8, 11, 14, 18, 22, 28];
  const has = (n: number) => k >= UNLOCKS[OLD.indexOf(n)].at;
  const h = size * 1.1;
  if (!has(1)) {
    return (
      <Svg width={size} height={h} viewBox="0 0 200 220">
        <Ellipse cx="100" cy="205" rx="46" ry="7" fill="rgba(0,0,0,0.35)" />
        <Path d="M100 40 C 140 40 160 110 160 140 C 160 180 135 200 100 200 C 65 200 40 180 40 140 C 40 110 60 40 100 40 Z" fill="#F3EEDC" />
        <Path d="M60 120 L 78 108 L 92 124 L 108 106 L 124 122 L 140 110" stroke="#B9B29A" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="80" cy="80" r="6" fill="#E3DCC4" />
        <Circle cx="122" cy="160" r="8" fill="#E3DCC4" />
      </Svg>
    );
  }
  const buff = has(6);
  return (
    <Svg width={size} height={h} viewBox="0 0 200 220">
      {has(28) ? (
        <>
          <Defs>
            <RadialGradient id="aura" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={BODY} stopOpacity="0.45" />
              <Stop offset="1" stopColor={BODY} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="100" cy="115" r="100" fill="url(#aura)" />
        </>
      ) : null}
      {/* тінь і лапи */}
      <Ellipse cx="100" cy="207" rx="52" ry="7" fill="rgba(0,0,0,0.35)" />
      <Ellipse cx="80" cy="200" rx="15" ry="7" fill={BEAK} />
      <Ellipse cx="120" cy="200" rx="15" ry="7" fill={BEAK} />
      {/* тулуб */}
      <Ellipse cx="100" cy="150" rx="58" ry="52" fill={BODY} />
      <Ellipse cx="100" cy="162" rx="36" ry="30" fill="#E8FF85" opacity="0.6" />
      {/* пояс */}
      {has(8) ? (
        <G>
          <Rect x="44" y="160" width="112" height="15" rx="5" fill="#1A1A1A" />
          <Rect x="90" y="158" width="20" height="19" rx="3" fill={GOLD} />
          <Rect x="95" y="163" width="10" height="9" rx="1.5" fill="#1A1A1A" />
        </G>
      ) : null}
      {/* крила або руки з біцепсами */}
      {buff ? (
        <G>
          <Path d="M48 140 C 28 136 16 118 20 98 C 23 86 34 82 42 88 C 48 93 46 104 44 112 C 52 118 58 128 58 138 Z" fill={SHADE} />
          <Circle cx="30" cy="92" r="13" fill={BODY} />
          <Path d="M152 140 C 172 136 184 118 180 98 C 177 86 166 82 158 88 C 152 93 154 104 156 112 C 148 118 142 128 142 138 Z" fill={SHADE} />
          <Circle cx="170" cy="92" r="13" fill={BODY} />
        </G>
      ) : (
        <G>
          <Ellipse cx="46" cy="148" rx="14" ry="26" fill={SHADE} transform="rotate(18 46 148)" />
          <Ellipse cx="154" cy="148" rx="14" ry="26" fill={SHADE} transform="rotate(-18 154 148)" />
        </G>
      )}
      {/* напульсники */}
      {has(4) ? (
        buff ? (
          <G>
            <Rect x="20" y="102" width="18" height="8" rx="3" fill="#FFFFFF" transform="rotate(-20 29 106)" />
            <Rect x="162" y="102" width="18" height="8" rx="3" fill="#FFFFFF" transform="rotate(20 171 106)" />
          </G>
        ) : (
          <G>
            <Rect x="44" y="164" width="20" height="7" rx="3" fill="#FFFFFF" transform="rotate(18 54 167)" />
            <Rect x="136" y="164" width="20" height="7" rx="3" fill="#FFFFFF" transform="rotate(-18 146 167)" />
          </G>
        )
      ) : null}
      {/* гантеля в правій руці */}
      {has(11) ? (
        <G>
          <Line x1="160" y1="70" x2="186" y2="70" stroke="#9A9AA2" strokeWidth="5" strokeLinecap="round" />
          <Rect x="154" y="58" width="9" height="24" rx="2.5" fill="#2A2A2E" />
          <Rect x="183" y="58" width="9" height="24" rx="2.5" fill="#2A2A2E" />
        </G>
      ) : null}
      {/* ланцюг */}
      {has(18) ? (
        <G>
          <Path d="M70 108 Q 100 138 130 108" stroke={GOLD} strokeWidth="5" fill="none" strokeLinecap="round" />
          <Circle cx="100" cy="128" r="8" fill={GOLD} />
          <Circle cx="100" cy="128" r="3.5" fill="#B8860B" />
        </G>
      ) : null}
      {/* голова */}
      <Circle cx="100" cy="76" r="38" fill={BODY} />
      {/* дзьоб */}
      <Path d="M120 84 C 140 78 152 84 150 90 C 148 96 132 98 118 94 Z" fill={BEAK} />
      <Path d="M120 91 C 132 93 142 92 148 90" stroke="#D96A20" strokeWidth="2" fill="none" />
      {/* очі або окуляри */}
      {has(14) ? (
        <G>
          <Rect x="88" y="62" width="22" height="13" rx="5" fill="#0B0B0B" />
          <Rect x="113" y="62" width="18" height="13" rx="5" fill="#0B0B0B" />
          <Line x1="110" y1="67" x2="113" y2="67" stroke="#0B0B0B" strokeWidth="3" />
          <Line x1="70" y1="66" x2="88" y2="66" stroke="#0B0B0B" strokeWidth="3" />
          <Rect x="92" y="64" width="7" height="3" rx="1.5" fill="#FFFFFF" opacity="0.5" />
        </G>
      ) : (
        <G>
          <Circle cx="112" cy="68" r="6" fill="#0B0B0B" />
          <Circle cx="114" cy="66" r="2" fill="#FFFFFF" />
          {has(2) ? <Path d="M104 58 L 120 60" stroke="#0B0B0B" strokeWidth="3" strokeLinecap="round" /> : null}
        </G>
      )}
      {/* пов’язка */}
      {has(2) ? (
        <G>
          <Rect x="63" y="46" width="74" height="11" rx="5" fill="#FF4D3D" />
          <Path d="M66 52 L 50 46 L 52 58 Z" fill="#FF4D3D" />
          <Path d="M66 52 L 48 58 L 56 64 Z" fill="#E03A2B" />
        </G>
      ) : null}
      {/* корона */}
      {has(22) ? (
        <Path d="M78 40 L 84 20 L 94 32 L 100 14 L 106 32 L 116 20 L 122 40 Z" fill={GOLD} stroke="#B8860B" strokeWidth="2" strokeLinejoin="round" />
      ) : null}
    </Svg>
  );
}
