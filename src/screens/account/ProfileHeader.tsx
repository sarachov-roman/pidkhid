// Шапка профілю: велике фото в золотому кільці, імʼя з редагуванням, пошта, стан синхронізації.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND } from '../../components/Glow';
import { Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { useAcc } from './demo';
import { SyncCard } from './SyncCard';
import { a, Face, Field, GhostButton, GoldButton, Note, Panel } from './ui';

export function ProfileHeader() {
  const acc = useAcc();
  const p = acc.profile;
  const shown = p?.display_name || '';
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const open = () => { setName(shown); setErr(null); setEdit(true); };
  const clean = name.trim();
  const save = async () => {
    if (!clean || busy) return;
    if (clean === shown) { setEdit(false); return; }
    setBusy(true);
    const e = await acc.setName(clean);
    setBusy(false);
    setErr(e);
    if (!e) setEdit(false);
  };

  return (
    <Panel style={st.root}>
      <Face name={shown || acc.user?.email || tr("Я")} uri={p?.avatar} size={104} ring />
      {edit ? (
        <View style={st.edit}>
          <Field label={tr("Ім’я")} value={name} onChangeText={setName} autoFocus maxLength={40} autoComplete="name" onSubmitEditing={() => void save()} />
          {err ? <Note text={err} /> : null}
          <View style={a.btns}>
            <GoldButton label={busy ? tr("Зберігаю…") : tr("Зберегти")} onPress={() => void save()} disabled={!clean || busy} style={a.btnHalf} />
            <GhostButton label={tr("Скасувати")} onPress={() => setEdit(false)} style={a.btnHalf} />
          </View>
        </View>
      ) : (
        <View style={st.who}>
          <Text style={st.name}>{shown || tr("Без імені")}</Text>
          <Text style={st.mail} selectable numberOfLines={1}>{acc.user?.email}</Text>
          <Tap onPress={open} style={st.change} accessibilityRole="button">
            <Text style={st.changeText}>{tr("Змінити ім’я")}</Text>
          </Tap>
        </View>
      )}
      <View style={st.sync}>
        <SyncCard />
      </View>
    </Panel>
  );
}

const st = StyleSheet.create({
  root: { alignItems: 'center', paddingTop: 24 },
  who: { alignItems: 'center', alignSelf: 'stretch', marginTop: 14 },
  name: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colors.ink, textAlign: 'center' },
  mail: { fontSize: 14, color: colors.muted, marginTop: 4, maxWidth: '100%' },
  change: {
    minHeight: 48, justifyContent: 'center', paddingHorizontal: 14,
  },
  changeText: {
    fontSize: 13, fontWeight: '700', color: BRAND[1], paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16,
    borderWidth: 1, borderColor: alpha(colors.accent, 0.45), overflow: 'hidden',
  },
  edit: { alignSelf: 'stretch', gap: 12, marginTop: 16, marginBottom: 14 },
  sync: { alignSelf: 'stretch', paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.hair },
});
