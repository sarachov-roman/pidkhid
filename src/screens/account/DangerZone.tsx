// Небезпечна зона: видалення акаунта з окремим кроком підтвердження.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { colors } from '../../theme';
import { useAcc } from './demo';
import { a, Field, GhostButton, Note, Panel, RowLink } from './ui';

export function DangerZone() {
  const acc = useAcc();
  const [open, setOpen] = useState(false);
  const [wipe, setWipe] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const word = tr("ВИДАЛИТИ");

  const close = () => { setOpen(false); setTyped(''); setWipe(false); setErr(null); };
  const remove = async () => {
    if (typed.trim() !== word || busy) return;
    setBusy(true);
    const e = await acc.deleteAccount(wipe);
    setBusy(false);
    setErr(e);
  };

  return (
    <View>
      <Text style={[a.section, { color: '#F08A72' }]}>{tr("Небезпечна зона")}</Text>
      <Panel danger style={open ? { gap: 14 } : { padding: 0 }}>
        {!open ? (
          <RowLink first danger icon="trash" label={tr("Видалити акаунт")} sub={tr("Назавжди, разом із записами на сервері")} onPress={() => setOpen(true)} />
        ) : (
          <>
            <Text style={st.title}>{tr("Видалити акаунт назавжди?")}</Text>
            <Text style={a.p}>{tr("З сервера зникнуть усі твої тренування, вага, фото, профіль, а якщо ти тренер — і твої учні та їхні записи. Відновити це не вийде.")}</Text>
            <Tap onPress={() => setWipe((v) => !v)} style={st.check} accessibilityRole="checkbox" accessibilityState={{ checked: wipe }}>
              <View style={[st.box, wipe && { backgroundColor: colors.down, borderColor: colors.down }]}>{wipe ? <Icon name="check" size={14} color="#fff" stroke={3} /> : null}</View>
              <Text style={[a.p, { flex: 1, color: colors.ink }]}>{tr("Також стерти записи з цього пристрою")}</Text>
            </Tap>
            <Field
              label={tr("Щоб підтвердити, впиши {0}", word)}
              value={typed}
              onChangeText={(t) => setTyped(t.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder={word}
            />
            {err ? <Note text={err} /> : null}
            <View style={a.btns}>
              <GhostButton danger icon="trash" label={busy ? tr("Видаляю…") : tr("Видалити")} onPress={() => void remove()} disabled={typed.trim() !== word || busy} style={a.btnHalf} />
              <GhostButton label={tr("Скасувати")} onPress={close} style={a.btnHalf} />
            </View>
          </>
        )}
      </Panel>
    </View>
  );
}

const st = StyleSheet.create({
  title: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2, color: '#F08A72' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
});
