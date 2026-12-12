// Рядок клієнта у списку тренера.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { colors } from '../../theme';
import { agoLabel, Entry } from './digest';
import { StatusChip, statusColor, WeekDots } from './parts';

export function ClientRow({ e, onPress, line }: { e: Entry; onPress: () => void; line?: boolean }) {
  const { it, g } = e;
  const prog = it.data?.programName?.trim();
  const last = g.daysSince === null || g.trainedToday ? null : agoLabel(g.daysSince);
  const meta = [it.kind === 'own' ? tr("паперовий") : null, g.daysSince === null ? tr("тренувань ще не було") : null, prog || null, g.newPRs.length ? tr("рекордів за тиждень: {0}", g.newPRs.length) : null].filter(Boolean).join(' · ');
  return (
    <Tap onPress={onPress} style={[s.row, line && s.line]} accessibilityRole="button" accessibilityLabel={tr("Відкрити: {0}", it.name)}>
      <View>
        <Avatar name={it.name} uri={it.avatar} seed={it.id} size={46} />
        {g.trainedToday ? <View style={s.live} /> : null}
      </View>
      <View style={s.body}>
        <Text style={s.name} numberOfLines={1}>{it.name}</Text>
        <View style={s.top}>
          <StatusChip status={g.status} today={g.trainedToday} />
          {e.unread ? <View style={s.unread}><Text style={s.unreadText}>{tr("відповів: {0}", e.unread)}</Text></View> : null}
          {last ? <Text style={[s.last, (g.status === 'quiet' || g.status === 'skipping') && { color: statusColor(g.status) }]} numberOfLines={1}>{last}</Text> : null}
        </View>
        {meta ? <Text style={s.meta} numberOfLines={1}>{meta}</Text> : null}
      </View>
      <View style={s.right}>
        <Text style={s.week}>{g.week}<Text style={s.of}>/{g.goal}</Text></Text>
        <WeekDots n={g.week} goal={g.goal} size={7} />
      </View>
      <Icon name="right" size={16} color={colors.faint} />
    </Tap>
  );
}

const s = StyleSheet.create({
  unread: { height: 22, paddingHorizontal: 8, borderRadius: 11, justifyContent: 'center', backgroundColor: '#E2B55A' },
  unreadText: { fontSize: 11, fontWeight: '800', color: '#1A1408' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16 },
  line: { borderTopWidth: 1, borderTopColor: colors.hair },
  live: { position: 'absolute', right: -1, bottom: -1, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.accent, borderWidth: 2, borderColor: '#14130F' },
  body: { flex: 1, minWidth: 0, gap: 3 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.ink, fontSize: 15.5, lineHeight: 20, fontWeight: '800', flexShrink: 1 },
  last: { color: colors.muted, fontSize: 12.5, lineHeight: 17, fontWeight: '600', flexShrink: 1 },
  meta: { color: colors.faint, fontSize: 12, lineHeight: 16 },
  right: { alignItems: 'flex-end', gap: 5, flexShrink: 0 },
  week: { color: colors.ink, fontSize: 16, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  of: { color: colors.faint, fontSize: 12, fontWeight: '700' },
});
