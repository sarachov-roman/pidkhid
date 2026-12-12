// «Режим тренера»: увімкнути, показати код для учнів, вимкнути з підтвердженням.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND } from '../../components/Glow';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { useAcc } from './demo';
import { a, GhostButton, MONO, Note, Panel, PanelHead, Toggle } from './ui';

/** true лише тоді, коли текст справді потрапив у буфер */
async function copyText(text: string): Promise<boolean> {
  try {
    const clip = typeof navigator !== 'undefined' ? (navigator as any).clipboard : null;
    if (!clip || typeof clip.writeText !== 'function') return false;
    await clip.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function CoachModeCard({ onAthletes }: { onAthletes: () => void }) {
  const acc = useAcc();
  const p = acc.profile;
  const on = !!p?.is_coach;
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);

  useEffect(() => {
    if (copied !== 'yes') return;
    const t = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  const start = async () => {
    setBusy(true);
    setErr(await acc.becomeCoach());
    setBusy(false);
  };
  const stop = async () => {
    setBusy(true);
    const e = await acc.stopCoach();
    setBusy(false);
    setConfirm(false);
    setCopied(null);
    setErr(e);
  };
  const flip = () => {
    if (busy) return;
    setErr(null);
    if (on) setConfirm((v) => !v);
    else void start();
  };

  return (
    <Panel style={{ gap: 14 }}>
      <PanelHead
        icon="users"
        title={tr("Режим тренера")}
        sub={tr("Код для учнів і кабінет, де видно їхні тренування")}
        right={<Toggle on={on} onPress={flip} disabled={busy} label={tr("Режим тренера")} />}
      />
      {on && p?.coach_code ? (
        <>
          <View style={st.codeBox}>
            <View style={a.headBody}>
              <Text style={st.codeLabel}>{tr("Код для учнів")}</Text>
              <Text style={st.code} selectable>{p.coach_code}</Text>
            </View>
            <GhostButton
              icon={copied === 'yes' ? 'check' : 'copy'}
              label={copied === 'yes' ? tr("Скопійовано") : tr("Скопіювати")}
              onPress={async () => setCopied((await copyText(p.coach_code ?? '')) ? 'yes' : 'no')}
              style={st.copy}
            />
          </View>
          {copied === 'no' ? <Text style={a.sub}>{tr("Скопіювати не вдалося. Виділи код і скопіюй вручну.")}</Text> : null}
          <GhostButton icon="users" label={tr("Мої учні")} onPress={onAthletes} />
        </>
      ) : null}
      {confirm && on ? (
        <View style={st.confirm}>
          <Text style={[a.p, { color: '#F4B5A5' }]}>{tr("Вимкнути режим тренера? Усі учні відключаться від тебе.")}</Text>
          <View style={a.btns}>
            <GhostButton danger label={busy ? tr("Зачекай…") : tr("Вимкнути")} onPress={() => void stop()} disabled={busy} style={a.btnHalf} />
            <GhostButton label={tr("Скасувати")} onPress={() => setConfirm(false)} style={a.btnHalf} />
          </View>
        </View>
      ) : null}
      {err ? <Note text={err} /> : null}
    </Panel>
  );
}

const st = StyleSheet.create({
  codeBox: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16,
    borderWidth: 1, borderColor: alpha(colors.accent, 0.45), backgroundColor: alpha(BRAND[1], 0.07),
  },
  codeLabel: { fontSize: 12, fontWeight: '700', color: colors.muted },
  code: { fontFamily: MONO, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 5, color: BRAND[1] },
  copy: { height: 48, paddingHorizontal: 14 },
  confirm: { gap: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.hair },
});
