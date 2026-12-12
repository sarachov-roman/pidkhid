// Дані кабінету тренера: список клієнтів, помилка завантаження, дії. У прикладі (DEMO_COACH) до акаунта не звертається.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Client, Profile, useAccount } from '../../cloud/account';
import { DEMO_COACH, demoAthletes, demoClients, demoCoachMode, demoCoachProfile } from '../../cloud/demoCoach';
import { tr } from '../../i18n';
import type { Data } from '../../store';
import { digest, Entry, fromAthlete, fromClient, Item } from './digest';

export type ClientPatch = { name?: string; avatar?: string | null; note?: string | null; data?: Data };

export type CoachData = {
  demo: boolean;
  signedIn: boolean;
  isCoach: boolean;
  profile: Profile | null;
  /** null — ще вантажиться вперше */
  entries: Entry[] | null;
  /** Не вдалося завантажити список */
  error: string | null;
  loading: boolean;
  reload: () => Promise<void>;
  addClient: (name: string, avatar?: string | null) => Promise<{ error: string | null; id?: string }>;
  updateClient: (id: string, patch: ClientPatch) => Promise<string | null>;
  deleteClient: (id: string) => Promise<string | null>;
  removeAthlete: (id: string) => Promise<string | null>;
  becomeCoach: () => Promise<string | null>;
  setAvatar: (img: string | null) => Promise<string | null>;
};

export function useCoachData(): CoachData {
  const acc = useAccount();
  const mode = useMemo(() => (DEMO_COACH ? demoCoachMode() : 'full'), []);
  const [list, setList] = useState<Item[] | null>(() =>
    DEMO_COACH ? (mode === 'full' ? [...demoAthletes().map(fromAthlete), ...demoClients().map(fromClient)] : []) : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoProfile, setDemoProfile] = useState<Profile>(demoCoachProfile);
  const seq = useRef(0);

  const signedIn = DEMO_COACH ? mode !== 'promo' : !!acc.user;
  const isCoach = DEMO_COACH ? mode !== 'promo' : !!acc.user && !!acc.profile?.is_coach;

  const reload = useCallback(async () => {
    if (DEMO_COACH) return;
    const n = ++seq.current;
    setLoading(true);
    try {
      const [ath, cl] = await Promise.all([acc.listAthletes(), acc.listClients()]);
      if (n !== seq.current) return;
      setList([...ath.map(fromAthlete), ...cl.map(fromClient)]);
      setError(null);
    } catch {
      if (n !== seq.current) return;
      setError(tr("Не вдалося завантажити клієнтів. Перевір інтернет."));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [acc.listAthletes, acc.listClients]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!DEMO_COACH && isCoach) void reload();
  }, [isCoach, reload]);

  const entries = useMemo(() => (list ? list.map((it) => ({ it, g: digest(it.data) })) : null), [list]);

  const api = useMemo(() => {
    if (!DEMO_COACH) {
      return {
        addClient: async (name: string, avatar?: string | null) => {
          const r = await acc.addClient(name, avatar);
          return { error: r.error, id: r.client?.id };
        },
        updateClient: acc.updateClient,
        deleteClient: acc.deleteClient,
        removeAthlete: acc.removeAthlete,
        becomeCoach: acc.becomeCoach,
        setAvatar: acc.setAvatar,
      };
    }
    // приклад: зміни живуть лише на екрані до перезавантаження
    const drop = async (id: string) => { setList((l) => (l ?? []).filter((x) => x.id !== id)); return null; };
    return {
      addClient: async (name: string, avatar?: string | null) => {
        const c: Client = { id: `demo-n${Date.now()}`, name: name.trim(), avatar: avatar ?? null, note: null, data: null, updated_at: new Date().toISOString(), invite_code: 'INV-0000', claimed_by: null };
        setList((l) => [...(l ?? []), fromClient(c)]);
        return { error: null, id: c.id };
      },
      updateClient: async (id: string, patch: ClientPatch) => {
        setList((l) => (l ?? []).map((x) => (x.id === id && x.c ? fromClient({ ...x.c, ...patch, name: patch.name?.trim() || x.c.name }) : x)));
        return null;
      },
      deleteClient: drop,
      removeAthlete: drop,
      becomeCoach: async () => null,
      setAvatar: async (img: string | null) => { setDemoProfile((p) => ({ ...p, avatar: img })); return null; },
    };
  }, [acc.addClient, acc.updateClient, acc.deleteClient, acc.removeAthlete, acc.becomeCoach, acc.setAvatar]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    demo: DEMO_COACH,
    signedIn,
    isCoach,
    profile: DEMO_COACH ? (mode === 'promo' ? null : demoProfile) : acc.profile,
    entries: isCoach ? entries : null,
    error,
    loading,
    reload,
    ...api,
  };
}
