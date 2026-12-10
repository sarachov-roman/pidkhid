// Улюблені вправи: зберігаються на цьому пристрої
import { useEffect, useState } from 'react';
import { kv, onKvReady } from './kv';

const KEY = 'forma-fav';
function load(): string[] {
  try {
    const v = JSON.parse(kv.get(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
let favs: string[] = load();
const subs = new Set<() => void>();
onKvReady(() => { favs = load(); subs.forEach((f) => f()); });

export const isFav = (id: string) => favs.includes(id);
export function toggleFav(id: string) {
  favs = isFav(id) ? favs.filter((x) => x !== id) : [id, ...favs];
  kv.set(KEY, JSON.stringify(favs));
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
