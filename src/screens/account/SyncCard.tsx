// Стан синхронізації й кнопка «Синхронізувати зараз».
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { locale, tr } from '../../i18n';
import { colors } from '../../theme';
import { useAcc } from './demo';
import { GhostButton } from './ui';

export function SyncCard() {
  const acc = useAcc();
  const s = acc.status;
  const bad = s.state === 'error';
  const text =
    s.state === 'syncing' ? tr("Синхронізую…")
    : s.state === 'ok' ? tr("Збережено на сервері о {0}", new Date(s.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }))
    : s.state === 'error' ? s.message
    : tr("Чекаю першої синхронізації.");
  return (
    <View style={st.root}>
      <View style={st.line}>
        <View style={[st.dot, { backgroundColor: bad ? colors.down : s.state === 'ok' ? '#7FBF6A' : colors.accent }]} />
        <Text style={[st.text, bad && { color: '#F4B5A5' }]}>{text}</Text>
      </View>
      <GhostButton icon="repeat" label={tr("Синхронізувати зараз")} onPress={() => void acc.syncNow()} disabled={s.state === 'syncing'} />
    </View>
  );
}

const st = StyleSheet.create({
  root: { gap: 12, alignSelf: 'stretch' },
  line: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  text: { flexShrink: 1, fontSize: 13, lineHeight: 20, color: colors.muted },
});
