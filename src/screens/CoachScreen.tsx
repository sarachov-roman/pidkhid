// Кабінет тренера: тонка оболонка. Самі екрани лежать у ./coach.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useClientMode } from '../clientMode';
import { ClientPage } from './coach/ClientPage';
import { CoachHome } from './coach/CoachHome';
import { CoachPromo } from './coach/CoachPromo';
import { useCoachData } from './coach/useCoachData';

export function CoachScreen({ onAccount }: { onAccount: () => void }) {
  const coach = useCoachData();
  const mode = useClientMode();
  const [sel, setSel] = useState<{ id: string; day?: string } | null>(null);
  const root = useRef<any>(null);
  /** Коли відкрили журнал паперового клієнта (він лягає поверх цього екрана); 0 — не відкрито */
  const away = useRef(0);

  // Повернулись із журналу клієнта: перечитуємо список, бо там могли з'явитись тренування.
  // Другий раз трохи згодом: останнє збереження журналу може ще летіти на сервер.
  const { reload } = coach;
  const cameBack = useCallback(() => {
    if (!away.current || Date.now() - away.current < 800) return;
    away.current = 0;
    void reload();
    setTimeout(() => void reload(), 2500);
  }, [reload]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const t = setInterval(() => {
      if (!away.current) return;
      const el = root.current as any;
      if (!el?.getBoundingClientRect) return;
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 240));
      if (top && el.contains(top)) cameBack();
    }, 500);
    return () => clearInterval(t);
  }, [cameBack]);

  const cur = sel ? coach.entries?.find((x) => x.it.id === sel.id) : undefined;

  return (
    // на телефоні без вебу журнал закрито, щойно цей екран знову отримує дотик
    <View ref={root} style={{ flex: 1 }} onStartShouldSetResponderCapture={() => { cameBack(); return false; }}>
      {!coach.isCoach ? (
        <CoachPromo coach={coach} onAccount={onAccount} />
      ) : cur ? (
        <ClientPage
          key={cur.it.id + (sel?.day ?? '')}
          e={cur}
          coach={coach}
          focusDay={sel?.day}
          onBack={() => { coach.markSeen(cur.it.id); setSel(null); }}
          onRecord={() => {
            if (!cur.it.c) return;
            away.current = Date.now();
            mode.open({ ...cur.it.c });
          }}
        />
      ) : (
        <CoachHome coach={coach} onOpen={(id, day) => setSel({ id, day })} />
      )}
    </View>
  );
}
