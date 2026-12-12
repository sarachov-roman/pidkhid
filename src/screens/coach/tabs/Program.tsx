// Вкладка «Програма»: для клієнта з акаунтом — редактор, для паперового — що в програмі зараз.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DEMO_COACH } from '../../../cloud/demoCoach';
import { dayMark, Mark } from '../../../components/Mark';
import { defaultTemplates, focusOf } from '../../../data/templates';
import { tr } from '../../../i18n';
import { colors } from '../../../theme';
import { countOf } from '../../../utils';
import { ProgramEditor } from '../../ProgramEditor';
import { Entry } from '../digest';
import { GhostButton, p, Panel } from '../parts';
import { useExercises } from '../WorkoutCard';

export function Program({ e, onRecord }: { e: Entry; onRecord: () => void }) {
  const { it } = e;
  const exById = useExercises(it);
  if (it.kind === 'app') {
    return (
      <Panel style={{ width: '100%', maxWidth: 900 }}>
        <Text style={p.h2}>{tr("Програма клієнта")}</Text>
        <Text style={[p.sub, { marginTop: 4, marginBottom: 6, fontSize: 13 }]}>{tr("Після збереження клієнт побачить її у себе в «Моїх днях».")}</Text>
        {DEMO_COACH ? (
          // приклад: редактор працює на місці й нікуди не зберігає
          <ProgramEditor
            customExercises={it.data?.customExercises ?? []}
            self={{ program: it.data?.program ?? null, name: it.data?.programName ?? null, setProgram: () => {}, addExercise: (name, group) => ({ id: `demo-${name}`, name, group }) as any }}
          />
        ) : (
          <ProgramEditor athleteId={it.id} customExercises={it.data?.customExercises ?? []} />
        )}
      </Panel>
    );
  }
  const custom = !!it.data?.program?.length;
  const days = custom ? it.data!.program! : defaultTemplates;
  return (
    <View style={{ gap: 12, width: '100%', maxWidth: 760 }}>
      <Panel>
        <Text style={p.h2}>{it.data?.programName?.trim() || (custom ? tr("Своя програма") : tr("Стандартна програма"))}</Text>
        <Text style={[p.sub, { marginTop: 4, fontSize: 13 }]}>
          {countOf(days.length, 'день', 'дні', 'днів')} · {tr("змінюється в журналі клієнта, у «Моїх днях»")}
        </Text>
        <GhostButton label={tr("Відкрити журнал клієнта")} icon="list" onPress={onRecord} style={{ alignSelf: 'flex-start', marginTop: 14 }} />
      </Panel>
      {days.map((d) => {
        const ids = [...new Set(d.blocks.flatMap((b) => b.ids))];
        const names = ids.slice(0, 6).map((id) => exById(id)?.name).filter(Boolean);
        return (
          <Panel key={d.id} style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Mark color={d.color} label={dayMark(d)} size={36} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.name} numberOfLines={1}>{d.name || d.short}</Text>
                <Text style={s.meta} numberOfLines={1}>{focusOf(d)}</Text>
              </View>
            </View>
            {names.length ? <Text style={s.list}>{names.join(' · ')}{ids.length > names.length ? ` · ${tr("і ще {0}", ids.length - names.length)}` : ''}</Text> : null}
          </Panel>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  name: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 12.5, lineHeight: 17 },
  list: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 10 },
});
