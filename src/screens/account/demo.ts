// Перегляд екрана без входу, лише для перевірки вигляду: EXPO_PUBLIC_DEMO_ACCOUNT=1.
// Без цієї змінної useAcc() віддає справжній акаунт як є.
import { useSyncExternalStore } from 'react';
import { Profile, useAccount } from '../../cloud/account';

export const DEMO_ACCOUNT = process.env.EXPO_PUBLIC_DEMO_ACCOUNT === '1';

type Acc = ReturnType<typeof useAccount>;
type Fake = { profile: Profile; coach: Profile | null; at: number };

const FAKE_COACH: Profile = { id: 'demo-coach', email: 'olena@virtus.app', display_name: 'Олена Мельник', is_coach: true, coach_code: 'K7M2QX', avatar: null };
let fake: Fake = {
  profile: { id: 'demo-me', email: 'demo@virtus.app', display_name: 'Роман Коваль', is_coach: true, coach_code: 'A1B2C3', avatar: null },
  coach: FAKE_COACH,
  at: Date.now(),
};
const subs = new Set<() => void>();
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const get = () => fake;
const set = (p: Partial<Fake>): Promise<string | null> => { fake = { ...fake, ...p }; subs.forEach((f) => f()); return Promise.resolve(null); };
const me = (p: Partial<Profile>) => set({ profile: { ...fake.profile, ...p } });

export function useAcc(): Acc {
  const real = useAccount();
  const f = useSyncExternalStore(sub, get, get);
  if (!DEMO_ACCOUNT) return real;
  return {
    ...real,
    configured: true,
    ready: true,
    user: { id: f.profile.id, email: f.profile.email ?? undefined },
    profile: f.profile,
    coach: f.coach,
    status: { state: 'ok', at: f.at },
    signOut: async () => {},
    deleteAccount: async () => null,
    syncNow: async () => { void set({ at: Date.now() }); },
    setName: (name) => me({ display_name: name }),
    setAvatar: (img) => me({ avatar: img }),
    becomeCoach: () => me({ is_coach: true, coach_code: 'A1B2C3' }),
    stopCoach: () => me({ is_coach: false, coach_code: null }),
    joinCoach: () => set({ coach: FAKE_COACH }),
    leaveCoach: () => set({ coach: null }),
  };
}
