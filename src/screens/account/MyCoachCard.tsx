// «Мій тренер»: підключитися за кодом або відключитися (з підтвердженням).
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { useAcc } from './demo';
import { a, Face, Field, GhostButton, GoldButton, MONO, Note, Panel, PanelHead, SURFACE_HI } from './ui';

export function MyCoachCard() {
  const acc = useAcc();
  const c = acc.coach;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const join = async () => {
    if (code.trim().length < 6 || busy) return;
    setBusy(true);
    const e = await acc.joinCoach(code.trim());
    setBusy(false);
    setMsg(e ? { text: e } : { text: tr("Тренера підключено."), ok: true });
    if (!e) setCode('');
  };

  const leave = async () => {
    setBusy(true);
    const e = await acc.leaveCoach();
    setBusy(false);
    setConfirm(false);
    setMsg(e ? { text: e } : null);
  };

  return (
    <Panel style={{ gap: 14 }}>
      <PanelHead
        icon="user"
        title={tr("Мій тренер")}
        sub={c ? tr("Бачить твої тренування, складає програму й пише коментарі") : tr("Тренер побачить твої тренування й складе програму")}
        right={c ? <Text style={st.badge}>{tr("підключено")}</Text> : null}
      />
      {c ? (
        <>
          <View style={st.coach}>
            <Face name={c.display_name || c.email || tr("Т")} uri={c.avatar} size={48} />
            <View style={a.headBody}>
              <Text style={st.coachName} numberOfLines={1}>{c.display_name || c.email}</Text>
              {c.display_name && c.email ? <Text style={a.sub} numberOfLines={1}>{c.email}</Text> : null}
            </View>
          </View>
          {confirm ? (
            <View style={{ gap: 12 }}>
              <Text style={a.p}>{tr("Відключитися від тренера? Тренер більше не бачитиме твоїх тренувань.")}</Text>
              <View style={a.btns}>
                <GhostButton danger label={busy ? tr("Зачекай…") : tr("Відключитися")} onPress={() => void leave()} disabled={busy} style={a.btnHalf} />
                <GhostButton label={tr("Скасувати")} onPress={() => setConfirm(false)} style={a.btnHalf} />
              </View>
            </View>
          ) : (
            <GhostButton label={tr("Відключитися від тренера")} onPress={() => { setMsg(null); setConfirm(true); }} />
          )}
        </>
      ) : (
        <>
          <Field
            label={tr("Код від тренера, 6 символів")}
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            placeholder="······"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            onSubmitEditing={() => void join()}
            style={st.code}
          />
          <GoldButton label={busy ? tr("Перевіряю…") : tr("Підключити тренера")} onPress={() => void join()} disabled={code.trim().length < 6 || busy} />
          <Text style={a.sub}>{tr("Якщо тренер уже вів твої записи, вони зʼявляться в тебе.")}</Text>
        </>
      )}
      {msg ? <Note text={msg.text} ok={msg.ok} /> : null}
    </Panel>
  );
}

const st = StyleSheet.create({
  badge: {
    fontSize: 11, fontWeight: '800', letterSpacing: 0.3, color: colors.accent, paddingHorizontal: 9, paddingVertical: 4,
    borderRadius: 11, borderWidth: 1, borderColor: alpha(colors.accent, 0.6), overflow: 'hidden',
  },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: SURFACE_HI },
  coachName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  code: { fontFamily: MONO, fontSize: 20, letterSpacing: 6, textAlign: 'center', fontWeight: '700' },
});
