// Кольори взято з олімпійських млинців: червоний 25 кг, синій 20, жовтий 15, зелений 10, білий 5.
// Найбільші групи м'язів отримують "найважчий" колір.

export const colors = {
  bg: '#0C0A07',
  surface: 'rgba(243,232,210,0.05)',
  surfaceHi: 'rgba(243,232,210,0.10)',
  line: 'rgba(216,178,90,0.22)',
  hair: 'rgba(216,178,90,0.14)',
  ink: '#F3EADB',
  muted: '#B5A98F',
  faint: '#6F6652',
  /** Ріст і «готово» — той самий неон, щоб не було строкатості */
  up: '#D8B25A',
  down: '#C8452F',
  /** Рекорди теж неоном */
  gold: '#D8B25A',
  /** Фірмовий акцент: неоновий салатовий */
  accent: '#D8B25A',
  /** Чорний текст на неоні */
  onAccent: '#1A1408',
};
import { tr } from './i18n';

export const radius = { s: 12, m: 14, l: 20, xl: 26 };

export type GroupId = 'legs' | 'back' | 'chest' | 'shoulders' | 'arms' | 'core' | 'neck';

export const groups: { id: GroupId; name: string; color: string; plate: string }[] = [
  { id: 'legs', name: tr("Ноги"), color: '#D8B25A', plate: '25' },
  { id: 'back', name: tr("Спина"), color: '#D8B25A', plate: '20' },
  { id: 'chest', name: tr("Груди"), color: '#D8B25A', plate: '15' },
  { id: 'shoulders', name: tr("Плечі"), color: '#D8B25A', plate: '10' },
  { id: 'arms', name: tr("Руки"), color: '#D8B25A', plate: '5' },
  { id: 'core', name: tr("Прес"), color: '#D8B25A', plate: '2.5' },
  { id: 'neck', name: tr("Шия"), color: '#D8B25A', plate: '1.25' },
];

export const groupById = (id: GroupId) => groups.find((g) => g.id === id) ?? groups[0];

/** У вебі й на Mac: Manrope (src/displayFont.ts); на телефоні запасний Fira Sans Condensed */
const web = typeof document !== 'undefined';
export const fonts = {
  display: web ? 'PDisplay' : 'FiraSansCondensed_700Bold',
  displaySemi: web ? 'PDisplaySemi' : 'FiraSansCondensed_600SemiBold',
  displayMedium: web ? 'PDisplaySemi' : 'FiraSansCondensed_500Medium',
};

const rgb = (c: string) => {
  if (c.startsWith('rgba')) return [24, 24, 30];
  if (c.startsWith('rgb(')) return c.slice(4, -1).split(',').map(Number); // скляні поверхні ≈ темно-сірий
  const n = parseInt(c.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Змішує колір a з b: t = частка a (0..1) */
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a);
  const B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v * t + B[i] * (1 - t))).join(',')})`;
}

export function alpha(c: string, a: number): string {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
}


/** Читабельний текст на кольоровій плашці: темний на світлих млинцях, крейда на темних */
export function textOn(c: string): string {
  const [r, g, b] = rgb(c);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.5 ? colors.onAccent : colors.ink;
}
