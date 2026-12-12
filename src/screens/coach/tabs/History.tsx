// Вкладка «Тренування»: історія клієнта з розмовами під кожним днем.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { tr } from '../../../i18n';
import { Entry } from '../digest';
import { Caps, GhostButton, p, Panel } from '../parts';
import { WorkoutCard } from '../WorkoutCard';

const STEP = 12;

export function History({ e, focusDay }: { e: Entry; focusDay?: string | null }) {
  const { it, g } = e;
  const [n, setN] = useState(STEP);
  const focus = focusDay && g.workouts.some((w) => w.date === focusDay) ? focusDay : null;
  const rest = g.workouts.filter((w) => w.date !== focus);
  if (!g.workouts.length) {
    return (
      <Panel>
        <Text style={[p.h2, { fontSize: 16 }]}>{tr("Тренувань ще нема")}</Text>
        <Text style={[p.small, { marginTop: 4 }]}>
          {it.kind === 'own' ? tr("Натисни «Записати тренування» вгорі, щоб додати перше.") : tr("Щойно клієнт запише перше тренування, воно з’явиться тут.")}
        </Text>
      </Panel>
    );
  }
  return (
    <View style={{ gap: 12, width: '100%', maxWidth: 760 }}>
      {focus ? (
        <>
          <Caps>{tr("Вибране тренування")}</Caps>
          <WorkoutCard key={`f${focus}`} it={it} date={focus} gold startOpen={it.kind === 'app'} />
          {rest.length ? <Caps style={{ marginTop: 8 }}>{tr("Інші тренування")}</Caps> : null}
        </>
      ) : null}
      {rest.slice(0, n).map((w) => <WorkoutCard key={w.date} it={it} date={w.date} />)}
      {rest.length > n ? <GhostButton label={tr("Показати ще")} onPress={() => setN(n + STEP)} style={{ alignSelf: 'center' }} /> : null}
    </View>
  );
}
