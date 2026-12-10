import React, { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PRIVACY_URL } from '../cloud/config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '../cloud/account';
import { Icon } from '../components/Icon';
import { Button, Card, Header, SectionTitle, Segmented, Tap } from '../components/ui';
import { Avatar, pickPhoto } from '../components/Avatar';
import { AvatarPicker } from '../components/AvatarPicker';
import { useStore } from '../store';
import { colors, fonts } from '../theme';
import { locale, tr } from '../i18n';

/** Акаунт: вхід, синхронізація, тренер */
export function AccountScreen({ onBack, onAthletes }: { onBack?: () => void; onAthletes: () => void }) {
  const acc = useAccount();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Акаунт")} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 16 }}>
        {!acc.configured ? (
          <Card style={st.card}>
            <Text style={st.p}>{tr("Сервер ще не налаштовано. Додай адресу й ключ Supabase у src/cloud/config.ts.")}</Text>
          </Card>
        ) : !acc.ready ? null : acc.user ? (
          <SignedIn onAthletes={onAthletes} />
        ) : (
          <SignInForm />
        )}
      </ScrollView>
    </View>
  );
}

function Msg({ text, ok }: { text: string; ok?: boolean }) {
  return (
    <View style={st.msg}>
      <Icon name={ok ? 'check' : 'x'} size={16} color={ok ? colors.up : colors.down} />
      <Text style={[st.msgText, { color: ok ? colors.up : colors.down }]}>{text}</Text>
    </View>
  );
}

function SignInForm() {
  const acc = useAccount();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [role, setRole] = useState<'athlete' | 'coach'>('athlete');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    if (mode === 'in') {
      const e = await acc.signIn(email, password);
      if (e) setMsg({ text: e });
    } else {
      const r = await acc.signUp(email, password, name, role);
      if (r.error) setMsg({ text: r.error });
      else if (r.needsConfirm) {
        setMsg({ text: tr("Готово. Відкрий лист на пошті й підтверди адресу, потім увійди тут."), ok: true });
        setMode('in');
      }
    }
    setBusy(false);
  };

  const can = email.includes('@') && password.length >= 6 && (mode === 'in' || name.trim().length > 0);
  return (
    <>
      <Text style={st.title}>{mode === 'in' ? tr("Вхід") : tr("Новий акаунт")}</Text>
      <Text style={st.lead}>
        
        {tr("З акаунтом записи зберігаються на сервері й однакові на всіх пристроях. Тренер бачить твої тренування, а ти його програму й коментарі.")}
      </Text>
      <Segmented
        options={[{ id: 'in', label: tr("Увійти") }, { id: 'up', label: tr("Створити акаунт") }]}
        value={mode}
        onChange={(v) => {
          setMode(v);
          setMsg(null);
        }}
      />
      <Card style={[st.card, { marginTop: 14 }]}>
        {mode === 'up' && (
          <View style={{ marginBottom: 12 }}>
            <Text style={[st.p, { marginBottom: 8 }]}>{tr("Хто ти?")}</Text>
            <Segmented
              options={[{ id: 'athlete', label: tr("Я тренуюсь") }, { id: 'coach', label: tr("Я тренер") }]}
              value={role}
              onChange={setRole}
            />
            <Text style={[st.p, { marginTop: 8, fontSize: 13 }]}>
              {role === 'coach'
                ? tr("Отримаєш кабінет «Тренер»: додаєш учнів, записуєш їхні тренування, складаєш програми. Свої тренування теж можна вести.")
                : tr("Записуєш свої тренування. Якщо в тебе є тренер, підключишся до нього за кодом.")}
            </Text>
          </View>
        )}
        {mode === 'up' && (
          <TextInput value={name} onChangeText={setName} placeholder={tr("Ім’я")} placeholderTextColor={colors.faint} style={st.field} accessibilityLabel={tr("Ім’я")} />
        )}
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder={tr("Пошта")}
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          style={st.field}
          accessibilityLabel={tr("Пошта")}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={tr("Пароль (мінімум 6 символів)")}
          placeholderTextColor={colors.faint}
          secureTextEntry
          autoCapitalize="none"
          style={st.field}
          accessibilityLabel={tr("Пароль")}
          onSubmitEditing={() => can && !busy && void submit()}
        />
        {msg && <Msg text={msg.text} ok={msg.ok} />}
        <Button label={busy ? tr("Зачекай…") : mode === 'in' ? tr("Увійти") : tr("Створити акаунт")} onPress={submit} disabled={!can || busy} style={{ marginTop: 14 }} />
        {mode === 'up' ? (
          <Text style={st.legal}>
            {tr("Створюючи акаунт, ти погоджуєшся з")}{' '}
            <Text style={st.link} onPress={() => void Linking.openURL(PRIVACY_URL)} accessibilityRole="link">{tr("політикою конфіденційності")}</Text>.
          </Text>
        ) : null}
        {mode === 'in' ? (
          <Tap
            onPress={async () => {
              if (!email.includes('@')) { setMsg({ text: tr("Впиши свою пошту вище, і надішлемо лист для нового пароля.") }); return; }
              setBusy(true);
              const e = await acc.resetPassword(email);
              setBusy(false);
              setMsg(e ? { text: e } : { text: tr("Лист надіслано на {0}. Відкрий його й перейди за посиланням.", email.trim()), ok: true });
            }}
            style={st.forgot}
            accessibilityRole="button"
          >
            <Text style={st.forgotText}>{tr("Забув пароль?")}</Text>
          </Tap>
        ) : null}
      </Card>
    </>
  );
}

function SignedIn({ onAthletes }: { onAthletes: () => void }) {
  const acc = useAccount();
  const { setSettings } = useStore();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [coachMsg, setCoachMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'leave' | 'stop' | null>(null);
  const p = acc.profile;
  const s = acc.status;
  const statusText =
    s.state === 'syncing' ? tr("Синхронізую…")
    : s.state === 'ok' ? tr("Усе збережено на сервері о {0}", new Date(s.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }))
    : s.state === 'error' ? s.message
    : tr("Чекаю першої синхронізації.");

  const doJoin = async () => {
    setBusy(true);
    const e = await acc.joinCoach(code);
    setBusy(false);
    setMsg(e ? { text: e } : { text: tr("Тренера підключено."), ok: true });
    if (!e) setCode('');
  };

  const copyCode = async () => {
    if (!p?.coach_code) return;
    try {
      if (Platform.OS === 'web') await (navigator as any).clipboard.writeText(p.coach_code);
      setCoachMsg({ text: tr("Код скопійовано."), ok: true });
    } catch {
      setCoachMsg({ text: tr("Не вдалося скопіювати.") });
    }
  };

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 }}>
        <Tap
          onPress={async () => {
            const img = await pickPhoto();
            if (!img) return;
            const e = await acc.setAvatar(img);
            setMsg(e ? { text: e } : { text: tr("Фото оновлено."), ok: true });
          }}
          accessibilityRole="button"
          accessibilityLabel={tr("Змінити фото")}
        >
          <Avatar name={p?.display_name || acc.user?.email || tr("Я")} uri={p?.avatar} seed={p?.id ?? 'me'} size={72} />
        </Tap>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[st.title, { marginTop: 0 }]}>{p?.display_name || tr("Акаунт")}</Text>
          <Text style={st.lead}>{acc.user?.email}</Text>
          <Text style={[st.lead, { fontSize: 12 }]}>{p?.avatar ? tr("Натисни на фото, щоб змінити. Його бачить тренер або учні.") : tr("Натисни на кружечок, щоб поставити фото.")}</Text>
        </View>
      </View>

      <Card style={st.card}>
        <Text style={[st.lead, { color: colors.ink, fontWeight: '800', marginBottom: 12 }]}>{tr("Обери персонажа або постав своє фото")}</Text>
        <AvatarPicker
          current={p?.avatar}
          onPick={async (img) => {
            setSettings({ avatar: img ?? undefined });
            const e = await acc.setAvatar(img);
            setMsg(e ? { text: e } : { text: img ? tr("Фото оновлено.") : tr("Фото прибрано."), ok: true });
          }}
        />
      </Card>

      <Card style={st.card}>
        <View style={st.msg}>
          <Icon name={s.state === 'error' ? 'x' : 'check'} size={16} color={s.state === 'error' ? colors.down : colors.up} />
          <Text style={[st.msgText, { color: s.state === 'error' ? colors.down : colors.up }]}>{statusText}</Text>
        </View>
        <View style={st.btns}>
          <Button kind="ghost" icon="repeat" label={tr("Синхронізувати")} onPress={() => void acc.syncNow()} style={st.btn} />
          <Button kind="ghost" icon="logout" label={tr("Вийти")} onPress={() => void acc.signOut()} style={st.btn} />
        </View>
      </Card>

      <SectionTitle style={{ paddingHorizontal: 4 }} hint={acc.coach ? tr("підключено") : undefined}>{tr("Мій тренер")}</SectionTitle>
      <Card style={st.card}>
        {acc.coach ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={acc.coach.display_name || acc.coach.email || tr("Т")} uri={acc.coach.avatar} seed={acc.coach.id} size={48} />
              <Text style={[st.big, { flex: 1 }]}>{acc.coach.display_name || acc.coach.email}</Text>
            </View>
            <Text style={st.p}>{tr("Тренер бачить твої тренування, складає програму й пише коментарі до днів.")}</Text>
            {confirm === 'leave' ? (
              <View style={st.btns}>
                <Button kind="danger" label={tr("Відключити")} onPress={async () => { setConfirm(null); const e = await acc.leaveCoach(); setMsg(e ? { text: e } : null); }} style={st.btn} />
                <Button kind="ghost" label={tr("Скасувати")} onPress={() => setConfirm(null)} style={st.btn} />
              </View>
            ) : (
              <Button kind="ghost" label={tr("Відключитися від тренера")} onPress={() => setConfirm('leave')} style={{ marginTop: 12 }} />
            )}
          </>
        ) : (
          <>
            <Text style={st.p}>{tr("Введи код від тренера. Якщо тренер уже записував твої тренування, вони з’являться в тебе, і далі можна тренуватись і з тренером, і самому.")}</Text>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder={tr("Код від тренера")}
              placeholderTextColor={colors.faint}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              style={[st.field, st.codeField]}
              accessibilityLabel={tr("Код тренера")}
            />
            <Button label={busy ? tr("Перевіряю…") : tr("Підключити тренера")} onPress={doJoin} disabled={code.trim().length < 6 || busy} style={{ marginTop: 12 }} />
          </>
        )}
        {msg && <Msg text={msg.text} ok={msg.ok} />}
      </Card>

      <SectionTitle style={{ paddingHorizontal: 4 }}>{tr("Режим тренера")}</SectionTitle>
      <Card style={st.card}>
        {p?.is_coach ? (
          <>
            <Text style={st.p}>{tr("Код для учнів:")}</Text>
            <Text style={st.code}>{p.coach_code}</Text>
            <View style={st.btns}>
              <Button icon="copy" kind="ghost" label={tr("Скопіювати код")} onPress={copyCode} style={st.btn} />
              <Button icon="users" label={tr("Мої учні")} onPress={onAthletes} style={st.btn} />
            </View>
            {confirm === 'stop' ? (
              <View style={st.btns}>
                <Button kind="danger" label={tr("Вимкнути")} onPress={async () => { setConfirm(null); const e = await acc.stopCoach(); setCoachMsg(e ? { text: e } : null); }} style={st.btn} />
                <Button kind="ghost" label={tr("Скасувати")} onPress={() => setConfirm(null)} style={st.btn} />
              </View>
            ) : (
              <Button kind="ghost" label={tr("Вимкнути режим тренера")} onPress={() => setConfirm('stop')} style={{ marginTop: 10 }} />
            )}
            {confirm === 'stop' && <Text style={[st.p, { color: colors.down }]}>{tr("Усі учні відключаться від тебе.")}</Text>}
          </>
        ) : (
          <>
            <Text style={st.p}>{tr("Тренуєш інших? Увімкни режим тренера: отримаєш код, учні підключаться ним, і ти бачитимеш їхні тренування.")}</Text>
            <Button
              icon="users"
              label={tr("Я тренер")}
              onPress={async () => {
                const e = await acc.becomeCoach();
                setCoachMsg(e ? { text: e } : null);
              }}
              style={{ marginTop: 12 }}
            />
          </>
        )}
        {coachMsg && <Msg text={coachMsg.text} ok={coachMsg.ok} />}
      </Card>

      <SectionTitle style={{ paddingHorizontal: 4 }}>{tr("Приватність")}</SectionTitle>
      <Card style={st.card}>
        <Tap onPress={() => void Linking.openURL(PRIVACY_URL)} style={st.row} accessibilityRole="link">
          <Text style={[st.big, { marginBottom: 0 }]}>{tr("Політика конфіденційності")}</Text>
          <Icon name="right" size={18} color={colors.faint} />
        </Tap>
        <DeleteAccount />
      </Card>
    </>
  );
}

/** Видалення акаунта: з підтвердженням, бо назад не повернути */
function DeleteAccount() {
  const acc = useAccount();
  const [open, setOpen] = useState(false);
  const [wipe, setWipe] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const word = tr("ВИДАЛИТИ");
  if (!open) {
    return (
      <Tap onPress={() => setOpen(true)} style={[st.row, { borderTopWidth: 1, borderTopColor: colors.line }]} accessibilityRole="button">
        <Text style={[st.big, { color: colors.down, marginBottom: 0 }]}>{tr("Видалити акаунт")}</Text>
        <Icon name="right" size={18} color={colors.faint} />
      </Tap>
    );
  }
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, marginTop: 4 }}>
      <Text style={[st.big, { color: colors.down }]}>{tr("Видалити акаунт назавжди?")}</Text>
      <Text style={st.p}>{tr("З сервера зникнуть усі твої тренування, вага, фото, профіль, а якщо ти тренер — і твої учні та їхні записи. Відновити це не вийде.")}</Text>
      <Tap onPress={() => setWipe((v) => !v)} style={st.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked: wipe }}>
        <View style={[st.box, wipe && { backgroundColor: colors.down, borderColor: colors.down }]}>{wipe ? <Icon name="check" size={14} color="#fff" stroke={3} /> : null}</View>
        <Text style={[st.p, { marginTop: 0, flex: 1 }]}>{tr("Також стерти записи з цього пристрою")}</Text>
      </Tap>
      <Text style={[st.p, { marginTop: 10 }]}>{tr("Щоб підтвердити, впиши {0}", word)}</Text>
      <TextInput value={typed} onChangeText={(t) => setTyped(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} style={st.field} placeholder={word} placeholderTextColor={colors.faint} accessibilityLabel={tr("Підтвердження видалення")} />
      {err ? <Msg text={err} /> : null}
      <View style={st.btns}>
        <Button
          kind="danger"
          label={busy ? tr("Видаляю…") : tr("Видалити")}
          disabled={typed.trim() !== word || busy}
          onPress={async () => { setBusy(true); const e = await acc.deleteAccount(wipe); setBusy(false); setErr(e); }}
          style={st.btn}
        />
        <Button kind="ghost" label={tr("Скасувати")} onPress={() => { setOpen(false); setTyped(''); setErr(null); }} style={st.btn} />
      </View>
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
    return (
      <View style={[StyleSheet.absoluteFill, st.overlay, { paddingTop: insets.top + 40 }]}>
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 20 }}>
          <Text style={st.title}>{tr("Новий пароль")}</Text>
          <Text style={st.lead}>{tr("Придумай новий пароль для {0}.", acc.user?.email ?? '')}</Text>
          <TextInput value={pw} onChangeText={setPw} placeholder={tr("Пароль (мінімум 6 символів)")} placeholderTextColor={colors.faint} secureTextEntry autoCapitalize="none" style={st.field} accessibilityLabel={tr("Новий пароль")} />
          {err ? <Msg text={err} /> : null}
          <Button
            label={busy ? tr("Зачекай…") : tr("Зберегти пароль")}
            disabled={pw.length < 6 || busy}
            onPress={async () => { setBusy(true); setErr(await acc.setNewPassword(pw)); setBusy(false); }}
            style={{ marginTop: 14 }}
          />
        </View>
      </View>
    );
  }
  if (!acc.authNotice) return null;
  return (
    <Tap onPress={acc.clearNotice} style={[st.notice, { top: insets.top + 12 }]} accessibilityRole="alert">
      <Icon name={acc.authNotice.ok ? 'check' : 'x'} size={16} color={acc.authNotice.ok ? colors.up : colors.down} />
      <Text style={[st.msgText, { color: colors.ink }]}>{acc.authNotice.text}</Text>
    </Tap>
  );
}

const st = StyleSheet.create({
  legal: { color: colors.faint, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 12 },
  link: { color: colors.muted, textDecorationLine: 'underline', fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  forgot: { alignSelf: 'center', paddingVertical: 12, marginTop: 4 },
  forgotText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  overlay: { backgroundColor: colors.bg, zIndex: 50 },
  notice: { position: 'absolute', alignSelf: 'center', zIndex: 50, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.line, maxWidth: 440 },
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 29, letterSpacing: 0.3, lineHeight: 32, marginTop: 8, paddingHorizontal: 4 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 6, marginBottom: 18, paddingHorizontal: 4 },
  card: { padding: 16 },
  p: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  big: { color: colors.ink, fontFamily: fonts.display, fontSize: 17, marginBottom: 6 },
  field: { height: 48, borderRadius: 14, backgroundColor: colors.surfaceHi, color: colors.ink, paddingHorizontal: 14, fontSize: 16, marginTop: 10 },
  codeField: { fontFamily: fonts.display, fontSize: 16, textAlign: 'center' },
  code: { color: colors.accent, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 35, letterSpacing: 0.3, marginVertical: 6 },
  msg: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  msgText: { fontSize: 14, flex: 1, lineHeight: 20 },
  btns: { flexDirection: 'row', gap: 10, marginTop: 12, flexWrap: 'wrap' },
  btn: { flex: 1, minWidth: 150, height: 48 },
});
