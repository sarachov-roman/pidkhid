import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../cloud/account';
import { PRIVACY_URL } from '../cloud/config';
import { Icon } from '../components/Icon';
import { Tap } from '../components/ui';
import { tr } from '../i18n';
import { useStore } from '../store';
import { colors } from '../theme';
import { AvatarChooser } from './account/AvatarChooser';
import { CoachModeCard } from './account/CoachModeCard';
import { DangerZone } from './account/DangerZone';
import { DEMO_ACCOUNT, useAcc } from './account/demo';
import { MyCoachCard } from './account/MyCoachCard';
import { ProfileHeader } from './account/ProfileHeader';
import { SignInForm } from './account/SignInForm';
import { Field, GoldButton, Note, Panel, RowLink } from './account/ui';

/** Профіль і акаунт: вхід, фото й імʼя, синхронізація, тренер */
export function AccountScreen({ onBack, onAthletes }: { onBack?: () => void; onAthletes: () => void }) {
  const acc = useAcc();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions().width;
  const [w, setW] = useState(0);
  const width = w || win;
  const signedIn = acc.configured && acc.ready && !!acc.user;

  return (
    <View style={{ flex: 1, paddingTop: insets.top }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}>
        <View style={st.bar}>
          {onBack ? (
            <Tap onPress={onBack} style={st.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={tr("Назад")}>
              <Icon name="left" size={18} color={colors.muted} />
              <Text style={st.backText}>{tr("Назад")}</Text>
            </Tap>
          ) : null}
        </View>
        {signedIn ? <Text style={[st.title, width < 600 && { fontSize: 24 }]}>{tr("Профіль і акаунт")}</Text> : null}
        {!acc.configured ? (
          <Panel style={{ maxWidth: 420, width: '100%', alignSelf: 'center' }}>
            <Text style={st.p}>{tr("Сервер ще не налаштовано. Додай адресу й ключ Supabase у src/cloud/config.ts.")}</Text>
          </Panel>
        ) : !acc.ready ? null : acc.user ? (
          <SignedIn onAthletes={onAthletes} width={width} />
        ) : (
          <SignInForm />
        )}
      </ScrollView>
    </View>
  );
}

function SignedIn({ onAthletes, width }: { onAthletes: () => void; width: number }) {
  const acc = useAcc();
  const { setSettings } = useStore();
  const two = width >= 780;
  const cols = !two && width >= 600 ? 8 : 4;

  const pickAvatar = (img: string | null) => {
    if (!DEMO_ACCOUNT) setSettings({ avatar: img ?? undefined });
    return acc.setAvatar(img);
  };

  const left = (
    <>
      <ProfileHeader />
      <AvatarChooser current={acc.profile?.avatar} cols={cols} onPick={pickAvatar} />
    </>
  );
  const right = (
    <>
      <MyCoachCard />
      <CoachModeCard onAthletes={onAthletes} />
      <Panel style={{ padding: 0 }}>
        <RowLink first role="link" icon="note" label={tr("Політика конфіденційності")} onPress={() => void Linking.openURL(PRIVACY_URL)} />
        <RowLink icon="logout" label={tr("Вийти")} sub={tr("Записи лишаться на цьому пристрої й на сервері")} onPress={() => void acc.signOut()} />
      </Panel>
      <View style={{ marginTop: 10 }}>
        <DangerZone />
      </View>
    </>
  );

  if (!two) return <View style={st.col}>{left}{right}</View>;
  return (
    <View style={st.cols}>
      <View style={[st.col, { width: 320 }]}>{left}</View>
      <View style={[st.col, { flex: 1, minWidth: 0 }]}>{right}</View>
    </View>
  );
}

/** Поверх усього: новий пароль після листа або повідомлення після підтвердження пошти */
export function AuthOverlay() {
  const acc = useAccount();
  const insets = useSafeAreaInsets();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  React.useEffect(() => {
    if (!acc.authNotice) return;
    const t = setTimeout(acc.clearNotice, 6000);
    return () => clearTimeout(t);
  }, [acc.authNotice]); // eslint-disable-line react-hooks/exhaustive-deps
  if (acc.recovery) {
    const save = async () => {
      if (pw.length < 6 || busy) return;
      setBusy(true);
      setErr(await acc.setNewPassword(pw));
      setBusy(false);
    };
    return (
      <View style={[StyleSheet.absoluteFill, st.overlay, { paddingTop: insets.top + 40 }]}>
        <Panel style={{ width: '100%', maxWidth: 420, alignSelf: 'center', gap: 14, padding: 22 }}>
          <View style={{ gap: 6 }}>
            <Text style={[st.title, { fontSize: 24, marginBottom: 0, paddingHorizontal: 0 }]}>{tr("Новий пароль")}</Text>
            <Text style={st.p}>{tr("Придумай новий пароль для {0}.", acc.user?.email ?? '')}</Text>
          </View>
          <Field label={tr("Пароль, від 6 символів")} value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete="new-password" onSubmitEditing={() => void save()} />
          {err ? <Note text={err} /> : null}
          <GoldButton label={busy ? tr("Зачекай…") : tr("Зберегти пароль")} disabled={pw.length < 6 || busy} onPress={() => void save()} />
        </Panel>
      </View>
    );
  }
  if (!acc.authNotice) return null;
  return (
    <Tap onPress={acc.clearNotice} style={[st.notice, { top: insets.top + 12 }]} accessibilityRole="alert">
      <Icon name={acc.authNotice.ok ? 'check' : 'x'} size={16} color={acc.authNotice.ok ? colors.up : colors.down} />
      <Text style={st.noticeText}>{acc.authNotice.text}</Text>
    </Tap>
  );
}

const st = StyleSheet.create({
  bar: { minHeight: 48, justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, alignSelf: 'flex-start', paddingRight: 12 },
  backText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: colors.ink, paddingHorizontal: 4, marginBottom: 16 },
  p: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  cols: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  col: { gap: 14 },
  overlay: { backgroundColor: colors.bg, zIndex: 50, paddingHorizontal: 16 },
  notice: {
    position: 'absolute', alignSelf: 'center', zIndex: 50, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, backgroundColor: '#24211B', borderWidth: 1, borderColor: colors.line, maxWidth: 440,
  },
  noticeText: { fontSize: 14, flex: 1, lineHeight: 20, color: colors.ink },
});
