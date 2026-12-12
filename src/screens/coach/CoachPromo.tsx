// Екран для того, хто ще не тренер: коротко що це дає і одна кнопка.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SoftGlow } from '../../components/Glow';
import { Icon, IconName } from '../../components/Icon';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { GoldButton, p, usePhone } from './parts';
import type { CoachData } from './useCoachData';

export function CoachPromo({ coach, onAccount }: { coach: CoachData; onAccount: () => void }) {
  const phone = usePhone();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const feats: [IconName, string, string][] = [
    ['users', tr("Видно, кому ти зараз потрібен"), tr("Хто тренувався сьогодні, хто затих і хто пропускає.")],
    ['list', tr("Програма для кожного"), tr("Складаєш дні й вправи, клієнт бачить їх у своєму застосунку.")],
    ['message', tr("Коментарі до тренувань"), tr("Пишеш під конкретним днем, клієнт бачить це на головній.")],
    ['note', tr("Клієнти без застосунку"), tr("Записуєш тренування за них сам, прямо в залі.")],
  ];
  const turnOn = async () => {
    setBusy(true);
    const e = await coach.becomeCoach();
    setBusy(false);
    setErr(e);
  };
  return (
    <ScrollView contentContainerStyle={phone ? { paddingTop: insets.top + 16, paddingBottom: 32, paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 30, paddingBottom: 56, paddingHorizontal: 28 }}>
      <View style={[s.hero, phone && s.heroPhone]}>
        <SoftGlow color={colors.accent} cx="92%" cy="-10%" r="90%" opacity={0.5} />
        <Text style={s.eyebrow}>{tr("Режим тренера")}</Text>
        <Text style={[p.h1, { marginTop: 8, maxWidth: 640 }, phone && p.h1Phone]}>{tr("Усі твої клієнти в одному місці")}</Text>
        <Text style={[p.sub, { marginTop: 10, maxWidth: 560, fontSize: 15, lineHeight: 22 }]}>
          {tr("Клієнти тренуються у своєму Virtus, а ти бачиш їхні тренування, складаєш програми й пишеш коментарі.")}
        </Text>
        <View style={[s.feats, phone && { flexDirection: 'column' }]}>
          {feats.map(([ic, t, d]) => (
            <View key={t} style={phone ? s.featPhone : s.feat}>
              <View style={s.featIcon}><Icon name={ic} size={18} color={colors.accent} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.featTitle}>{t}</Text>
                <Text style={s.featText}>{d}</Text>
              </View>
            </View>
          ))}
        </View>
        <GoldButton
          big
          label={!coach.signedIn ? tr("Увійти в акаунт") : busy ? tr("Вмикаю…") : tr("Увімкнути режим тренера")}
          onPress={coach.signedIn ? turnOn : onAccount}
          disabled={busy}
          style={[{ marginTop: 26 }, phone ? { alignSelf: 'stretch' } : { alignSelf: 'flex-start' }]}
        />
        {err ? <Text style={[p.err, { marginTop: 12 }]}>{err}</Text> : null}
        <Text style={[p.small, { marginTop: 14 }]}>
          {coach.signedIn ? tr("Твої власні тренування лишаються як були. Вимкнути можна будь-коли.") : tr("Потрібен акаунт: так клієнти зможуть знайти тебе за кодом.")}
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 28, paddingVertical: 40, paddingHorizontal: 40, overflow: 'hidden', backgroundColor: '#17130B', borderWidth: 1, borderColor: alpha(colors.accent, 0.45) },
  heroPhone: { borderRadius: 24, paddingVertical: 24, paddingHorizontal: 18 },
  eyebrow: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, textTransform: 'uppercase' },
  feats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  feat: { flexBasis: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: colors.hair },
  featPhone: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: colors.hair },
  featIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.accent, 0.12) },
  featTitle: { color: colors.ink, fontSize: 14.5, lineHeight: 19, fontWeight: '800' },
  featText: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
});
