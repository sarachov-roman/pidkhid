import { Exercise } from './data/exercises';
import { templateById } from './data/templates';
import { Session, Workout, workoutMs } from './store';
import { computePRs, fromDateKey, volume, workSets } from './utils';
import { fmtW, locale, num, prefs, toT, tr, tUnit, wUnit, pluralTr } from './i18n';

export type MonthStats = {
  ym: string; // 2026-11
  year: number;
  month: number; // 0..11
  workouts: number;
  sets: number;
  tons: number;
  prevTons: number;
  minutes: number;
  days: { date: string; color: string }[];
  records: { name: string; value: number }[];
  prCount: number;
  topExercise: string | null;
};

export const ymOf = (date: string) => date.slice(0, 7);

/** Підсумки місяця з записів */
export function monthStats(ym: string, workouts: Workout[], sessions: Session[], exerciseById: (id: string) => Exercise | undefined): MonthStats {
  const [y, m] = ym.split('-').map(Number);
  const prevYm = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  const inM = sessions.filter((s) => ymOf(s.date) === ym);
  const trained = new Set(inM.map((s) => s.date));
  const ws = workouts.filter((w) => trained.has(w.date));
  const tons = inM.reduce((n, s) => n + volume(s.sets), 0) / 1000;
  const prevTons = sessions.filter((s) => ymOf(s.date) === prevYm).reduce((n, s) => n + volume(s.sets), 0) / 1000;
  const prs = computePRs(sessions).filter((p) => ymOf(p.date) === ym);
  const best = new Map<string, number>();
  for (const p of prs) if (p.kind === 'weight') best.set(p.exerciseId, Math.max(best.get(p.exerciseId) ?? 0, p.value));
  const records = [...best.entries()]
    .map(([id, value]) => ({ name: exerciseById(id)?.name ?? id, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const freq = new Map<string, number>();
  for (const s of inM) freq.set(s.exerciseId, (freq.get(s.exerciseId) ?? 0) + 1);
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1])[0];
  const minutes = ws.reduce((n, w) => n + workoutMs(w) / 60000, 0);
  return {
    ym, year: y, month: m - 1,
    workouts: ws.length,
    sets: inM.reduce((n, s) => n + workSets(s.sets).length, 0),
    tons, prevTons, minutes,
    days: ws.map((w) => ({ date: w.date, color: templateById(w.typeId).color })),
    records,
    prCount: prs.length,
    topExercise: top ? exerciseById(top[0])?.name ?? null : null,
  };
}

export function monthName(year: number, month: number) {
  const s = new Date(year, month, 1).toLocaleString(locale(), { month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const W = 1080;
const H = 1920;
const BG = '#07070B';
const INK = '#F5F5F7';
const MUTED = '#A1A1AA';
const FAINT = '#55555F';

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('rgb(', 'rgba(').replace(')', `,${a})`));
  g.addColorStop(1, color.replace('rgb(', 'rgba(').replace(')', ',0)'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

const hexRgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`;
};
const withA = (h: string, a: number) => hexRgb(h).replace('rgb(', 'rgba(').replace(')', `,${a})`);

/** Малює картинку для сторіс 1080×1920 і повертає canvas */
/** Напис NEXTSET картинкою: той самий, що в шапці застосунку */
async function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const m: any = require('../assets/wordmark.png');
    const src = typeof m === 'string' ? m : m?.uri ?? m?.default ?? '';
    const img = new Image();
    await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(); img.src = src; });
    ctx.drawImage(img, x, y, (h * img.width) / img.height, h);
  } catch {
    ctx.fillStyle = '#F4F4F2';
    ctx.fillText('CAESAR GYM', x, y + h);
  }
}

export async function drawMonthCard(s: MonthStats, who?: string): Promise<HTMLCanvasElement> {
  try {
    await Promise.all(['800 100px PDisplay', '700 40px PDisplaySemi', '700 40px PBody', '500 40px PBody'].map((f) => (document as any).fonts?.load(f, 'Аа0')));
  } catch { /* без шрифту теж намалюємо */ }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const D = (w: number, px: number) => `${w} ${px}px PDisplay, -apple-system, system-ui, sans-serif`;
  const B = (w: number, px: number) => `${w} ${px}px PBody, -apple-system, system-ui, sans-serif`;
  const X = 90;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 980, 120, 900, hexRgb('#D8B25A'), 0.16);
  glow(ctx, 60, 1500, 900, hexRgb('#FFFFFF'), 0.05);
  
  ctx.textBaseline = 'alphabetic';

  // Шапка
  ctx.font = D(800, 54);
  await drawWordmark(ctx, X, 106, 48);
  ctx.font = B(700, 32);
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText(who ? fit(ctx, who, 460) : tr("Підсумок місяця"), W - X, 148);
  ctx.textAlign = 'left';

  // Місяць
  ctx.font = D(800, 150);
  ctx.fillStyle = INK;
  ctx.fillText(fit(ctx, monthName(s.year, s.month), W - 2 * X), X - 6, 380);
  ctx.font = D(800, 64);
  ctx.fillStyle = FAINT;
  ctx.fillText(String(s.year), X, 460);

  // Тоннаж
  const tons = num(Math.round(toT(s.tons) * 10) / 10);
  ctx.font = D(800, 290);
  const g = ctx.createLinearGradient(X, 560, X + 760, 820);
  g.addColorStop(0, '#D8B25A');
  g.addColorStop(1, '#B8F000');
  ctx.fillStyle = g;
  ctx.fillText(tons, X - 10, 800);
  const tw = ctx.measureText(tons).width;
  ctx.font = D(800, 72);
  ctx.fillStyle = INK;
  ctx.fillText(tUnit(), X + tw + 14, 800);
  ctx.font = B(700, 38);
  ctx.fillStyle = MUTED;
  ctx.fillText(tr("піднято за місяць"), X, 866);
  if (s.prevTons > 0) {
    const d = Math.round(((s.tons - s.prevTons) / s.prevTons) * 100);
    ctx.font = B(800, 38);
    ctx.fillStyle = d >= 0 ? '#D8B25A' : '#FF453A';
    ctx.fillText(tr("{0}{1}% проти минулого місяця", d >= 0 ? '+' : '−', Math.abs(d)), X, 922);
  }

  // Ліворуч: цифри, праворуч: календар
  const top = 1030;
  const stats: [string, string][] = [
    [String(s.workouts), pluralTr(s.workouts, 'тренування', 'тренування', 'тренувань')],
    [String(s.sets), pluralTr(s.sets, 'підхід', 'підходи', 'підходів')],
    [String(s.prCount), pluralTr(s.prCount, 'рекорд', 'рекорди', 'рекордів')],
  ];
  stats.forEach(([n, l], i) => {
    const y = top + 90 + i * 150;
    ctx.font = D(800, 96);
    ctx.fillStyle = i === 2 ? '#D8B25A' : INK;
    ctx.fillText(n, X, y);
    ctx.font = B(700, 32);
    ctx.fillStyle = MUTED;
    ctx.fillText(tr(l), X, y + 46);
  });

  const cell = 62;
  const gap = 10;
  const gx = W - X - (7 * cell + 6 * gap);
  const first = new Date(s.year, s.month, 1);
  const lead = (first.getDay() + 6) % 7;
  const nDays = new Date(s.year, s.month + 1, 0).getDate();
  const colorOf = new Map(s.days.map((d) => [d.date, d.color]));
  const wk = prefs.lang === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['П', 'В', 'С', 'Ч', 'П', 'С', 'Н'];
  ctx.font = B(700, 26);
  ctx.textAlign = 'center';
  wk.forEach((l, i) => { ctx.fillStyle = FAINT; ctx.fillText(l, gx + i * (cell + gap) + cell / 2, top + 30); });
  for (let d = 1; d <= nDays; d++) {
    const idx = lead + d - 1;
    const x = gx + (idx % 7) * (cell + gap);
    const y = top + 56 + Math.floor(idx / 7) * (cell + gap);
    const key = `${s.ym}-${String(d).padStart(2, '0')}`;
    const col = colorOf.get(key);
    rr(ctx, x, y, cell, cell, 16);
    if (col) {
      ctx.fillStyle = col.startsWith('#') ? col : '#888';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
    }
    ctx.font = D(800, 24);
    ctx.fillStyle = col ? '#0B0B10' : FAINT;
    ctx.fillText(String(d), x + cell / 2, y + cell / 2 + 9);
  }
  ctx.textAlign = 'left';

  // Рекорди
  let y = 1560;
  if (s.records.length) {
    ctx.font = D(800, 44);
    ctx.fillStyle = INK;
    ctx.fillText(tr("Найважчі рекорди"), X, y);
    y += 30;
    for (const r of s.records) {
      y += 70;
      ctx.font = B(700, 36);
      ctx.fillStyle = MUTED;
      const val = `${fmtW(r.value)} ${wUnit()}`;
      ctx.font = D(800, 44);
      const vw = ctx.measureText(val).width;
      ctx.fillStyle = '#D8B25A';
      ctx.textAlign = 'right';
      ctx.fillText(val, W - X, y);
      ctx.textAlign = 'left';
      ctx.font = B(700, 36);
      ctx.fillStyle = INK;
      ctx.fillText(fit(ctx, r.name, W - 2 * X - vw - 40), X, y);
    }
  } else if (s.topExercise) {
    ctx.font = B(700, 34);
    ctx.fillStyle = MUTED;
    ctx.fillText(tr("Найчастіше: {0}", fit(ctx, s.topExercise, 700)), X, y);
  }
  return c;
}

export type WorkoutCardData = {
  kicker: string;
  title: string;
  date: string;
  color: string;
  duration: string | null;
  sets: number;
  kg: number;
  records: number;
  items: { name: string; sets: string; pr: boolean }[];
  /** Жартівливе порівняння тоннажу: «Це як підняти слона» */
  like?: string | null;
  /** Без тла: щоб накласти на своє фото в сторіс */
  transparent?: boolean;
};

/** Картинка підсумку тренування для сторіс 1080×1920 */
export async function drawWorkoutCard(d: WorkoutCardData, who?: string): Promise<HTMLCanvasElement> {
  try {
    await Promise.all(['800 100px PDisplay', '700 40px PBody', '500 40px PBody'].map((f) => (document as any).fonts?.load(f, 'Аа0')));
  } catch { /* без шрифту теж намалюємо */ }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const D = (w: number, px: number) => `${w} ${px}px PDisplay, -apple-system, system-ui, sans-serif`;
  const B = (w: number, px: number) => `${w} ${px}px PBody, -apple-system, system-ui, sans-serif`;
  const X = 90;
  const col = d.color.startsWith('#') ? d.color : '#FF8A3D';

  if (!d.transparent) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 980, 140, 900, hexRgb(col), 0.36);
    glow(ctx, 60, 1600, 900, hexRgb('#FFFFFF'), 0.05);
  } else {
    // на чужому фото текст має читатися: легка тінь під усім написаним
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 2;
  }
  ctx.textBaseline = 'alphabetic';

  ctx.font = D(800, 54);
  await drawWordmark(ctx, X, 106, 48);
  ctx.font = B(700, 32);
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'right';
  ctx.fillText(who ? fit(ctx, who, 460) : d.date, W - X, 148);
  ctx.textAlign = 'left';

  ctx.font = B(800, 40);
  ctx.fillStyle = col;
  ctx.fillText(fit(ctx, d.kicker, W - 2 * X), X, 300);
  ctx.font = D(800, 92);
  ctx.fillStyle = INK;
  // назва в 1-2 рядки
  const words = d.title.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > W - 2 * X && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(fit(ctx, l, W - 2 * X), X - 4, 400 + i * 100));
  let y = 400 + Math.min(2, lines.length) * 100 - 20;
  if (who) {
    ctx.font = B(700, 34);
    ctx.fillStyle = MUTED;
    ctx.fillText(d.date, X, y + 10);
    y += 40;
  }

  // тоннаж
  y += 230;
  const tons = num(Math.round(toT(d.kg / 1000) * 10) / 10);
  ctx.font = D(800, 230);
  const g = ctx.createLinearGradient(X, y - 200, X + 700, y);
  g.addColorStop(0, '#D8B25A');
  g.addColorStop(1, '#B8F000');
  ctx.fillStyle = g;
  ctx.fillText(tons, X - 8, y);
  const tw = ctx.measureText(tons).width;
  ctx.font = D(800, 64);
  ctx.fillStyle = INK;
  ctx.fillText(tUnit(), X + tw + 14, y);
  ctx.font = B(700, 36);
  ctx.fillStyle = MUTED;
  ctx.fillText(fit(ctx, d.like ? `${tr("піднято за тренування")} · ${d.like}` : tr("піднято за тренування"), W - 2 * X), X, y + 56);

  // цифри
  y += 190;
  const stats: [string, string, string][] = [
    ...(d.duration ? [[d.duration, tr("тривалість"), INK] as [string, string, string]] : []),
    [String(d.sets), pluralTr(d.sets, 'підхід', 'підходи', 'підходів'), INK],
    [String(d.records), pluralTr(d.records, 'рекорд', 'рекорди', 'рекордів'), '#D8B25A'],
  ];
  const cw = (W - 2 * X) / stats.length;
  stats.forEach(([n, l, cl], i) => {
    ctx.font = D(800, 74);
    ctx.fillStyle = cl;
    ctx.fillText(fit(ctx, n, cw - 20), X + i * cw, y);
    ctx.font = B(700, 30);
    ctx.fillStyle = MUTED;
    ctx.fillText(tr(l), X + i * cw, y + 44);
  });

  // вправи
  y += 120;
  const maxItems = Math.max(1, Math.floor((H - 90 - y) / 108));
  const shown = d.items.slice(0, maxItems);
  shown.forEach((it) => {
    rr(ctx, X - 20, y, W - 2 * X + 40, 92, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.font = B(700, 34);
    ctx.fillStyle = INK;
    const star = it.pr ? '★ ' : '';
    ctx.fillText(fit(ctx, star + it.name, W - 2 * X - 20), X + 6, y + 42);
    ctx.font = B(500, 28);
    ctx.fillStyle = it.pr ? '#D8B25A' : MUTED;
    ctx.fillText(fit(ctx, it.sets, W - 2 * X - 20), X + 6, y + 78);
    y += 108;
  });
  if (d.items.length > shown.length) {
    ctx.font = B(700, 30);
    ctx.fillStyle = MUTED;
    ctx.fillText(tr("і ще {0}", d.items.length - shown.length), X, y + 20);
  }
  return c;
}

export async function shareCanvas(c: HTMLCanvasElement, name: string): Promise<'shared' | 'saved' | 'failed'> {
  const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png'));
  if (!blob) return 'failed';
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as any;
  try {
    if (nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file] });
      return 'shared';
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') return 'shared';
  }
  return saveCanvas(c, name, blob);
}

export function saveCanvas(c: HTMLCanvasElement, name: string, blob?: Blob): 'saved' {
  const url = blob ? URL.createObjectURL(blob) : c.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (blob) setTimeout(() => URL.revokeObjectURL(url), 3000);
  return 'saved';
}

export { fromDateKey };
