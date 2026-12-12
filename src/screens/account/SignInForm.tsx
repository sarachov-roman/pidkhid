// Вхід, новий акаунт і лист для нового пароля: одна вузька картка по центру.
import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { PRIVACY_URL } from '../../cloud/config';
import { BRAND } from '../../components/Glow';
import { Icon } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { useAcc } from './demo';
import { a, Field, GoldButton, Note, ON_GOLD, Panel, SURFACE_HI } from './ui';

type Mode = 'in' | 'up';
type Role = 'athlete' | 'coach';

export function SignInForm() {
  const acc = useAcc();
  const [mode, setMode] = useState<Mode>('in');
  const [role, setRole] = useState<Role>('athlete');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const mailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const can = mailOk && password.length >= 6 && (mode === 'in' || name.trim().length > 0);

  const submit = async () => {
    if (!can || busy) return;
    setBusy(true);
    setMsg(null);
    if (mode === 'in') {
      const e = await acc.signIn(email.trim(), password);
      if (e) setMsg({ text: e });
    } else {
      const r = await acc.signUp(email.trim(), password, name.trim(), role);
      if (r.error) setMsg({ text: r.error });
      else if (r.needsConfirm) {
        setMsg({ text: tr("Готово. Відкрий лист на пошті й підтверди адресу, потім увійди тут."), ok: true });
        setMode('in');
      }
    }
    setBusy(false);
  };

  const reset = async () => {
    if (busy) return;
    if (!mailOk) {
      setMsg({ text: tr("Впиши свою пошту вище, і надішлемо лист для нового пароля.") });
      return;
    }
    setBusy(true);
    const e = await acc.resetPassword(email.trim());
    setBusy(false);
    setMsg(e ? { text: e } : { text: tr("Лист надіслано на {0}. Відкрий його й перейди за посиланням.", email.trim()), ok: true });
  };

  const tab = (id: Mode, label: string) => (
    <Tap
      onPress={() => { setMode(id); setMsg(null); }}
      style={[st.tab, mode === id && st.tabOn]}
      accessibilityRole="tab"
      accessibilityState={{ selected: mode === id }}
    >
      <Text style={[st.tabText, mode === id && st.tabTextOn]} numberOfLines={1}>{label}</Text>
    </Tap>
  );

  const roleCard = (id: Role, label: string) => (
    <Tap
      onPress={() => setRole(id)}
      style={[st.role, role === id && st.roleOn]}
      accessibilityRole="radio"
      accessibilityState={{ checked: role === id }}
    >
      <View style={[st.dot, role === id && st.dotOn]}>{role === id ? <View style={st.dotIn} /> : null}</View>
      <Text style={[st.roleText, role === id && { color: colors.ink }]} numberOfLines={1}>{label}</Text>
    </Tap>
  );

  return (
    <Panel style={st.card}>
      <View style={st.top}>
        <View style={st.badge}>
          <Icon name="user" size={22} color={BRAND[1]} />
        </View>
        <Text style={st.title}>{tr("Акаунт Virtus")}</Text>
        <Text style={st.lead}>{tr("Записи з телефона й компʼютера в одному місці")}</Text>
      </View>

      <View style={st.tabs} accessibilityRole="tablist">
        {tab('in', tr("Увійти"))}
        {tab('up', tr("Створити акаунт"))}
      </View>

      <View style={st.form}>
        {mode === 'up' ? (
          <>
            <View style={a.fieldWrap}>
              <Text style={a.label}>{tr("Хто ти?")}</Text>
              <View style={st.roles} accessibilityRole="radiogroup">
                {roleCard('athlete', tr("Я тренуюсь"))}
                {roleCard('coach', tr("Я тренер"))}
              </View>
              <Text style={[a.sub, { paddingHorizontal: 2 }]}>
                {role === 'coach'
                  ? tr("Додаєш учнів і бачиш їхні тренування. Свої теж можна вести.")
                  : tr("Ведеш свої тренування. Тренера можна підключити кодом.")}
              </Text>
            </View>
            <Field label={tr("Ім’я")} value={name} onChangeText={setName} autoComplete="name" returnKeyType="next" />
          </>
        ) : null}
        <Field
          label={tr("Пошта")}
          value={email}
          onChangeText={setEmail}
          placeholder="name@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
        />
        <Field
          label={mode === 'up' ? tr("Пароль, від 6 символів") : tr("Пароль")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={mode === 'up' ? 'new-password' : 'current-password'}
          onSubmitEditing={() => void submit()}
          right={
            <Tap onPress={() => setShow((v) => !v)} style={st.show} accessibilityRole="button">
              <Text style={st.showText}>{show ? tr("Сховати") : tr("Показати")}</Text>
            </Tap>
          }
        />

        {msg ? <Note text={msg.text} ok={msg.ok} /> : null}

        <GoldButton
          label={busy ? tr("Зачекай…") : mode === 'in' ? tr("Увійти") : tr("Створити акаунт")}
          onPress={() => void submit()}
          disabled={!can || busy}
        />

        {mode === 'in' ? (
          <Tap onPress={() => void reset()} style={st.forgot} accessibilityRole="button">
            <Text style={st.forgotText}>{tr("Не памʼятаю пароль")}</Text>
          </Tap>
        ) : (
          <Text style={st.legal}>
            {tr("Створюючи акаунт, ти погоджуєшся з")}{' '}
            <Text style={st.link} onPress={() => void Linking.openURL(PRIVACY_URL)} accessibilityRole="link">{tr("політикою конфіденційності")}</Text>.
          </Text>
        )}
      </View>
    </Panel>
  );
}

const st = StyleSheet.create({
  card: { width: '100%', maxWidth: 420, alignSelf: 'center', padding: 22, marginTop: 12 },
  top: { alignItems: 'center', gap: 6, marginBottom: 20 },
  badge: {
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 6,
    backgroundColor: '#17140D', borderWidth: 1, borderColor: alpha(colors.accent, 0.5),
  },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, color: colors.ink, textAlign: 'center' },
  lead: { fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },

  tabs: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: SURFACE_HI, gap: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  tabOn: { backgroundColor: colors.accent },
  tabText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  tabTextOn: { color: ON_GOLD, fontWeight: '800' },

  form: { gap: 14, marginTop: 18 },
  roles: { flexDirection: 'row', gap: 8 },
  role: {
    flex: 1, minHeight: 48, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: colors.hair, backgroundColor: SURFACE_HI,
  },
  roleOn: { borderColor: alpha(colors.accent, 0.8), backgroundColor: alpha(BRAND[1], 0.1) },
  roleText: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: colors.muted },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  dotOn: { borderColor: colors.accent },
  dotIn: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },

  show: { minHeight: 48, paddingHorizontal: 14, justifyContent: 'center' },
  showText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  forgot: { alignSelf: 'center', minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', marginTop: -6, marginBottom: -8 },
  forgotText: { fontSize: 14, fontWeight: '700', color: BRAND[1] },
  legal: { color: colors.faint, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  link: { color: colors.muted, textDecorationLine: 'underline', fontWeight: '700' },
});
