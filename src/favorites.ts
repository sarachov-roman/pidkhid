// Улюблені вправи: зберігаються на цьому пристрої
import { useEffect, useState } from 'react';

const KEY = 'forma-fav';
function load(): string[] {
  try {
    const v = JSON.parse((globalThis as any).localStorage?.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
let favs: string[] = load();
const subs = new Set<() => void>();

export const isFav = (id: string) => favs.includes(id);
export function toggleFav(id: string) {
  favs = isFav(id) ? favs.filter((x) => x !== id) : [id, ...favs];
  try { (globalThis as any).localStorage?.setItem(KEY, JSON.stringify(favs)); } catch { /* без сховища — лише до перезапуску */ }
  subs.forEach((f) => f());
}
/** Список улюблених; компонент перемальовується, коли список змінюється */
export function useFavs(): string[] {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    subs.add(f);
    return () => { subs.delete(f); };
  }, []);
  return favs;
}
