import React, { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, TextInput, View, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { AvatarPicker } from '../components/AvatarPicker';
import { Button, Card, Header, SectionTitle, Tap } from '../components/ui';
import { templateById } from '../data/templates';
import { useStore } from '../store';
import { useSync } from '../sync';
import { useAccount } from '../cloud/account';
import { colors, fonts } from '../theme';
import { fmtClock, parseNum, toDateKey } from '../utils';
import { fmtW, fromL, fromW, getStepKg, isIn, isLb, lUnit, locale, num, prefs, setPrefs, toL, toWd, tr, wUnit } from '../i18n';
import type { Lang, LengthUnit, WeightUnit } from '../i18n';
import { APP_VERSION, FEEDBACK_EMAIL, PRIVACY_URL } from '../cloud/config';
import { notify, ReminderCard, reminderText } from '../reminder';
import { dayTemplates } from '../data/templates';

const restOptions = [60, 90, 120, 150, 180, 240];
const goalOptions = [2, 3, 4, 5, 6];

const LANGS: { key: Lang; label: string }[] = [{ key: 'uk', label: 'Українська' }, { key: 'en', label: 'English' }];

/** Налаштування: акаунт, тренування, мова й одиниці, про тебе */
export function SettingsScreen({ onBack, onAccount, onData, onCatalog }: { onBack?: () => void; onAccount: () => void; onData: () => void; onCatalog: () => void }) {
  const acc = useAccount();
  const { settings, setSettings, bodyweight, exercises } = useStore();
  const insets = useSafeAreaInsets();
  const steps = isLb() ? [2.5, 5, 10] : [1.25, 2.5, 5];
  const curStep = Math.round(toWd(getStepKg()) * 4) / 4;
  const [h, setH] = useState(settings.heightCm ? num(toL(settings.heightCm)) : '');
  const saveH = (t: string) => {
    setH(t);
    const v = parseNum(t);
    if (v === null || t.trim() === '') return setSettings({ heightCm: null });
    const cm = fromL(v);
    if (cm > 80 && cm < 260) setSettings({ heightCm: Math.round(cm * 10) / 10 });
  };
  const [noteMsg, setNoteMsg] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const flip = (k: string) => setOpen((x) => (x === k ? null : k));
  const bw = bodyweight[0]?.kg;
  const bmi = bw && settings.heightCm ? bw / Math.pow(settings.heightCm / 100, 2) : null;

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      {onBack ? <Header onBack={onBack} title={tr("Налаштування")} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: onBack ? 0 : 16, paddingBottom: insets.bottom + 40, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={st.title}>{tr("Налаштування")}</Text>
        </View>

        <SectionTitle hint={acc.user ? tr("увійшов") : tr("для синхронізації й тренера")}>{tr("Акаунт")}</SectionTitle>
        <Tap onPress={onAccount} style={st.accRow} accessibilityRole="button">
          <Avatar name={acc.profile?.display_name || acc.user?.email || '?'} uri={acc.profile?.avatar ?? settings.avatar} seed={acc.user?.id ?? 'me'} size={48} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.accName} numberOfLines={acc.user ? 1 : 2}>
              {acc.user ? acc.profile?.display_name || acc.user.email : tr("Увійти або створити акаунт")}
            </Text>
            <Text style={st.accMeta} numberOfLines={1}>
              {acc.user
                ? [acc.profile?.is_coach ? tr("тренер") : null, acc.coach ? tr("тренер: {0}", acc.coach.display_name || acc.coach.email) : null, acc.status.state === 'error' ? tr("помилка синхронізації") : tr("записи на сервері")]
                    .filter(Boolean)
                    .join(', ')
                : tr("Записи на всіх пристроях, програма й коментарі від тренера")}
            </Text>
          </View>
          <Icon name="right" size={18} color={colors.faint} />
        </Tap>

        <SectionTitle>{tr("Тренування")}</SectionTitle>
        <View style={st.list}>
          <Row icon="dumbbell" label={tr("Каталог вправ")} value={String(exercises.length)} onPress={onCatalog} go />
          <Row icon="timer" label={tr("Відпочинок між підходами")} value={fmtClock(settings.restSec) + (settings.autoRest === false ? ' · ' + tr("вручну") : '')} open={open === 'rest'} onPress={() => flip('rest')}>
            <Seg items={restOptions.map((x) => ({ key: x, label: fmtClock(x) }))} value={settings.restSec} onPick={(x) => setSettings({ restSec: x })} />
            <Toggle label={tr("Запускати відпочинок після підходу")} hint={tr("Таймер стартує, щойно відмічаєш підхід")} on={settings.autoRest !== false} onChange={(v) => setSettings({ autoRest: v })} />
            <Toggle label={tr("Звук і вібрація в кінці відпочинку")} on={settings.restSound !== false} onChange={(v) => setSettings({ restSound: v })} />
          </Row>
          <Row icon="flame" label={tr("Тренувань на тиждень")} value={String(settings.weeklyGoal)} open={open === 'goal'} onPress={() => flip('goal')}>
            <Text style={st.sub}>{tr("Ціль для тижня на головній і в прогресі")}</Text>
            <Seg items={goalOptions.map((x) => ({ key: x, label: String(x) }))} value={settings.weeklyGoal} onPick={(x) => setSettings({ weeklyGoal: x })} />
          </Row>
          <Row icon="zap" label={tr("Крок ваги")} value={`${num(curStep)} ${wUnit()}`} open={open === 'step'} onPress={() => flip('step')}>
            <Text style={st.sub}>{tr("На скільки радити додати, коли всі підходи даються легко")}</Text>
            <Seg items={steps.map((x) => ({ key: x, label: `${num(x)} ${wUnit()}` }))} value={curStep} onPick={(x) => setSettings({ stepKg: fromW(x) })} />
          </Row>
          <Row icon="dumbbell" label={tr("Вага грифа")} value={`${fmtW(settings.barKg ?? 20)} ${wUnit()}`} open={open === 'bar'} onPress={() => flip('bar')}>
            <Text style={st.sub}>{tr("Для підказки, які млинці вішати")}</Text>
            <Seg items={[20, 15, 10].map((x) => ({ key: x, label: `${fmtW(x)} ${wUnit()}` }))} value={settings.barKg ?? 20} onPick={(x) => setSettings({ barKg: x })} />
          </Row>
          <Row icon="star" label={tr("Не гасити екран")} last right={<Switch on={settings.keepAwake !== false} />} onPress={() => setSettings({ keepAwake: settings.keepAwake === false })} role="switch" checked={settings.keepAwake !== false} />
        </View>

        <SectionTitle>{tr("Застосунок")}</SectionTitle>
        <View style={st.list}>
          <Row icon="message" label={tr("Нагадування")} value={settings.remind ? `${settings.remindHour ?? 18}:00` : tr("вимкнено")} open={open === 'remind'} onPress={() => flip('remind')}>
            <Toggle
              label={tr("Нагадувати про тренування")}
              hint={tr("Якщо кілька днів не тренувався, Virtus нагадає, який день наступний")}
              on={!!settings.remind}
              onChange={async (v) => {
                setSettings({ remind: v });
                if (v) { const r = await notify(tr("Нагадування увімкнено"), tr("Нагадаю, коли пора на тренування.")); setNoteMsg(r === 'ok' ? null : r === 'denied' ? tr("Сповіщення заборонені в налаштуваннях системи. Картка на головній однаково показуватиметься.") : tr("Тут системні сповіщення недоступні. Картка на головній однаково показуватиметься.")); }
              }}
            />
            {settings.remind ? (
              <>
                <Text style={[st.label, { marginTop: 14 }]}>{tr("О котрій")}</Text>
                <Seg items={[8, 12, 17, 19, 21].map((x) => ({ key: x, label: `${x}:00` }))} value={settings.remindHour ?? 18} onPick={(x) => setSettings({ remindHour: x })} />
                <Text style={[st.label, { marginTop: 14 }]}>{tr("Після скількох днів без тренування")}</Text>
                <Seg items={[1, 2, 3, 4].map((x) => ({ key: x, label: String(x) }))} value={settings.remindAfter ?? 2} onPick={(x) => setSettings({ remindAfter: x })} />
              </>
            ) : null}
            {noteMsg ? <Text style={[st.sub, { color: noteMsg === tr("Пробне сповіщення надіслано.") ? colors.up : colors.gold, marginTop: 10 }]}>{noteMsg}</Text> : null}
            <View style={{ marginTop: 16 }}><ReminderCard example /></View>
            <Tap
              onPress={async () => {
                const t = dayTemplates[1] ?? dayTemplates[0];
                const x = reminderText(`${t.short}: ${t.name}`, 3);
                const r = await notify(x.title, x.body);
                setNoteMsg(r === 'ok' ? tr("Пробне сповіщення надіслано.") : r === 'denied' ? tr("Сповіщення заборонені в налаштуваннях системи.") : tr("Тут системні сповіщення недоступні."));
              }}
              style={st.testBtn}
              accessibilityRole="button"
            >
              <Text style={st.testText}>{tr("Надіслати пробне сповіщення")}</Text>
            </Tap>
          </Row>
          <Row icon="note" label={tr("Мова")} value={LANGS.find((x) => x.key === prefs.lang)?.label} open={open === 'lang'} onPress={() => flip('lang')}>
            <SegS items={LANGS} value={prefs.lang} onPick={(x) => x !== prefs.lang && setPrefs({ lang: x })} />
          </Row>
          <Row icon="scale" label={tr("Одиниці")} value={`${wUnit()} · ${lUnit()}`} last open={open === 'units'} onPress={() => flip('units')}>
            <Text style={st.label}>{tr("Вага")}</Text>
            <SegS items={[{ key: 'kg' as WeightUnit, label: tr("Кілограми") }, { key: 'lb' as WeightUnit, label: tr("Фунти") }]} value={prefs.weight} onPick={(x) => x !== prefs.weight && setPrefs({ weight: x })} />
            <Text style={[st.label, { marginTop: 14 }]}>{tr("Довжина")}</Text>
            <SegS items={[{ key: 'cm' as LengthUnit, label: tr("Сантиметри") }, { key: 'in' as LengthUnit, label: tr("Дюйми") }]} value={prefs.length} onPick={(x) => x !== prefs.length && setPrefs({ length: x })} />
            <Text style={[st.sub, { marginTop: 12, marginBottom: 0 }]}>{tr("Записи зберігаються в кілограмах і сантиметрах, тож перемикати можна будь-коли.")}</Text>
          </Row>
        </View>

        <SectionTitle>{tr("Про тебе")}</SectionTitle>
        <View style={st.list}>
          <Row icon="user" label={tr("Аватар")} right={<Avatar name={acc.profile?.display_name || tr("Я")} uri={acc.profile?.avatar ?? settings.avatar} seed={acc.user?.id ?? 'me'} size={28} />} open={open === 'avatar'} onPress={() => flip('avatar')}>
            <AvatarPicker
              current={acc.profile?.avatar ?? settings.avatar}
              onPick={async (img) => {
                setSettings({ avatar: img ?? undefined });
                return acc.user ? await acc.setAvatar(img) : null;
              }}
            />
          </Row>
          <Row icon="user" label={tr("Зріст")} value={settings.heightCm ? `${num(toL(settings.heightCm))} ${lUnit()}` : tr("не вказано")} open={open === 'height'} onPress={() => flip('height')}>
            <View style={st.inRow}>
              <TextInput
                value={h}
                onChangeText={saveH}
                placeholder={isIn() ? '70' : '180'}
                placeholderTextColor={colors.faint}
                keyboardType="decimal-pad"
                style={st.inField}
                accessibilityLabel={tr("Зріст")}
              />
              <Text style={st.inUnit}>{lUnit()}</Text>
            </View>
            {bmi ? (
              <Text style={[st.sub, { marginBottom: 0 }]}>{tr("Індекс маси тіла {0} за останньою вагою {1} {2}", num(Math.round(bmi * 10) / 10), fmtW(bw!), wUnit())}</Text>
            ) : (
              <Text style={[st.sub, { marginBottom: 0 }]}>{tr("Разом з вагою тіла з розділу «Прогрес» покаже індекс маси тіла.")}</Text>
            )}
          </Row>
          <Row icon="users" label={tr("Стать")} value={settings.sex === 'f' ? tr("Жінка") : tr("Чоловік")} last open={open === 'sex'} onPress={() => flip('sex')}>
            <Text style={st.sub}>{tr("Потрібна для рівнів сили в «Прогресі»")}</Text>
            <SegS items={[{ key: 'm' as const, label: tr("Чоловік") }, { key: 'f' as const, label: tr("Жінка") }]} value={settings.sex ?? 'm'} onPick={(x) => setSettings({ sex: x })} />
          </Row>
        </View>

        <SectionTitle>{tr("Дані й допомога")}</SectionTitle>
        <View style={st.list}>
          <Row icon="download" label={tr("Дані й копії")} value={tr("копія, Excel")} onPress={onData} go />
          <Row icon="send" label={tr("Написати розробнику")} onPress={() => void writeToDev(acc.user?.email ?? null)} go />
          <Row icon="check" label={tr("Політика конфіденційності")} last onPress={() => void Linking.openURL(PRIVACY_URL)} go />
        </View>
        <Text style={st.version}>Virtus {APP_VERSION} · {tr("Анімації вправ:")} <Text style={{ textDecorationLine: 'underline' }} onPress={() => void Linking.openURL('https://gymvisual.com/')} accessibilityRole="link">© Gym visual</Text> · {tr("Малюнки аватарів:")} <Text style={{ textDecorationLine: 'underline' }} onPress={() => void Linking.openURL('https://game-icons.net/')} accessibilityRole="link">game-icons.net, CC BY 3.0</Text></Text>
      </ScrollView>
    </View>
  );
}

/** Лист розробнику: відкриває пошту з темою і технічними подробицями */
async function writeToDev(email: string | null) {
  const nav: any = (globalThis as any).navigator ?? {};
  const scr: any = (globalThis as any).screen ?? {};
  const standalone = (globalThis as any).matchMedia?.('(display-mode: standalone)')?.matches || nav.standalone;
  const info = [
    `Virtus ${APP_VERSION} · ${Platform.OS}${standalone ? ' · app' : ''}`,
    `${nav.userAgent ?? ''}`,
    `screen ${scr.width ?? '?'}×${scr.height ?? '?'} · ${prefs.lang} · ${prefs.weight} · ${prefs.length}`,
    email ? `account: ${email}` : 'no account',
  ].join('\n');
  const subject = tr("Virtus: відгук");
  const body = `${tr("Що сталося або що хочеш запропонувати:")}\n\n\n\n${tr("Як повторити (якщо це помилка):")}\n1.\n2.\n\n— — —\n${info}`;
  const url = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  try {
    await Linking.openURL(url);
  } catch {
    try { await nav.clipboard?.writeText(FEEDBACK_EMAIL); } catch { /* нема буфера */ }
  }
}

/** Кружок перемикача без власного натискання: тисне весь рядок */
function Switch({ on }: { on: boolean }) {
  return (
    <View style={[st.sw, on && st.swOn]}>
      <View style={[st.knob, on && st.knobOn]} />
    </View>
  );
}

/** Рядок налаштування: значок, назва, поточне значення; розкривається на місці */
function Row({ icon, label, value, open, onPress, right, last, go, role, checked, children }: {
  icon: React.ComponentProps<typeof Icon>['name']; label: string; value?: string; open?: boolean; onPress: () => void;
  right?: React.ReactNode; last?: boolean; go?: boolean; role?: 'switch'; checked?: boolean; children?: React.ReactNode;
}) {
  return (
    <View style={!last ? st.rowWrap : null}>
      <Tap onPress={onPress} style={st.row} accessibilityRole={role ?? 'button'} accessibilityState={role ? { checked } : { expanded: !!open }} accessibilityLabel={value ? `${label}: ${value}` : label}>
        <View style={[st.rowIcon, open && { backgroundColor: colors.accent }]}>
          <Icon name={icon} size={17} color={open ? colors.onAccent : colors.ink} />
        </View>
        <Text style={st.rowLabel} numberOfLines={2}>{label}</Text>
        {value ? <Text style={[st.rowValue, open && { color: colors.accent }]} numberOfLines={1}>{value}</Text> : null}
        {right ?? (
          <View style={{ transform: [{ rotate: go ? '0deg' : open ? '-90deg' : '90deg' }] }}>
            <Icon name="right" size={16} color={colors.faint} />
          </View>
        )}
      </Tap>
      {open && children ? <View style={st.rowBody}>{children}</View> : null}
    </View>
  );
}

/** Перемикач увімкнено/вимкнено */
function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Tap onPress={() => onChange(!on)} style={st.toggleRow} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.toggleLabel}>{label}</Text>
        {hint ? <Text style={st.sub}>{hint}</Text> : null}
      </View>
      <View style={[st.sw, on && st.swOn]}>
        <View style={[st.knob, on && st.knobOn]} />
      </View>
    </Tap>
  );
}

/** Те саме, що Seg, для текстових значень */
function SegS<T extends string>({ items, value, onPick }: { items: { key: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={[st.seg, { marginHorizontal: 0 }]}>
      {items.map((x) => {
        const on = x.key === value;
        return (
          <Tap key={x.key} onPress={() => onPick(x.key)} style={[st.segItem, on && st.segOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[st.segText, on && { color: colors.bg }]} numberOfLines={1}>{x.label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Дані: копія, відновлення, старий GitHub і стирання */
export function DataScreen({ onBack }: { onBack: () => void }) {
  const acc = useAccount();
  const { exportJson, importJson, resetAll, workouts, sessions, exerciseById, activities, bodyweight } = useStore();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pasted, setPasted] = useState('');
  const [confirmImport, setConfirmImport] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const demo = process.env.EXPO_PUBLIC_DEMO === '1';
  const sync = useSync();
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [busyConnect, setBusyConnect] = useState(false);
  const connect = async () => {
    setBusyConnect(true);
    setSyncMsg(null);
    const r = await sync.connect(repo, token);
    setBusyConnect(false);
    if (r.ok) { setToken(''); setSyncMsg(null); } else setSyncMsg(r.message ?? tr("Не вийшло підключити."));
  };
  const st0 = sync.status;
  const statusText =
    st0.state === 'syncing' ? tr("Синхронізую…")
    : st0.state === 'ok' ? tr("Усе збережено на GitHub о {0}", new Date(st0.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }))
    : st0.state === 'error' ? st0.message
    : tr("Підключено. Чекаю першої синхронізації.");

  const say = (text: string, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 4000);
  };

  // таблиця для Excel чи Google Sheets: один рядок на підхід, далі кардіо й вага тіла
  const saveCsv = () => {
    const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows: string[] = [[tr("Дата"), tr("Тренування"), tr("Вправа"), tr("Підхід"), tr("Вага, кг"), tr("Повтори"), tr("Тип"), tr("Як далося")].map(q).join(';')];
    const typeOf = new Map(workouts.map((w) => [w.date, templateById(w.typeId)?.name ?? '']));
    for (const x of [...sessions].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
      const name = exerciseById(x.exerciseId)?.name ?? x.exerciseId;
      x.sets.forEach((st0, i) => {
        const kind = st0.warm ? tr("розминка") : st0.kind === 'drop' ? tr("дроп-сет") : st0.kind === 'fail' ? tr("до відмови") : '';
        const feel = st0.feel === 1 ? tr("легко") : st0.feel === 2 ? tr("норм") : st0.feel === 3 ? tr("на межі") : '';
        rows.push([x.date, typeOf.get(x.date) ?? '', name, i + 1, String(st0.weight).replace('.', ','), st0.reps, kind, feel].map(q).join(';'));
      });
    }
    for (const a of activities) rows.push([a.date, tr("Кардіо"), a.kind, '', a.km ? String(a.km).replace('.', ',') + ' km' : '', a.minutes + ' min', '', ''].map(q).join(';'));
    for (const b of bodyweight) rows.push([b.date, tr("Вага тіла"), '', '', String(b.kg).replace('.', ','), '', '', ''].map(q).join(';'));
    try {
      // мітка на початку, щоб Excel прочитав кирилицю
      const blob = new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `virtus-${toDateKey()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      say(tr("Таблицю збережено. Шукай її в «Завантаженнях»."));
    } catch {
      say(tr("Не вдалося зберегти таблицю."), false);
    }
  };
  const saveFile = async () => {
    const json = exportJson();
    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `virtus-${toDateKey()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        say(tr("Файл копії збережено. Шукай його в «Завантаженнях»."));
      } else {
        await Share.share({ message: json });
      }
    } catch {
      say(tr("Не вдалося зберегти файл. Спробуй скопіювати текстом."), false);
    }
  };

  const copyText = async () => {
    try {
      if (Platform.OS === 'web') await (navigator as any).clipboard.writeText(exportJson());
      else await Share.share({ message: exportJson() });
      say(tr("Копію скопійовано. Встав її кудись у безпечне місце."));
    } catch {
      say(tr("Не вдалося скопіювати."), false);
    }
  };

  const pickFile = () => {
    if (Platform.OS !== 'web') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      try {
        setConfirmImport(await f.text());
      } catch {
        say(tr("Не вдалося прочитати файл."), false);
      }
    };
    input.click();
  };

  const doImport = () => {
    if (confirmImport === null) return;
    const ok = importJson(confirmImport);
    setConfirmImport(null);
    setPasted('');
    say(ok ? tr("Записи відновлено з копії.") : tr("Цей файл не схожий на копію Virtus."), ok);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Header onBack={onBack} title={tr("Дані й копії")} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Text style={st.title}>{tr("Дані й копії")}</Text>
        </View>

        <SectionTitle hint={tr("{0} тренувань, {1} записів вправ", workouts.length, sessions.length)}>{tr("Копія даних")}</SectionTitle>
        <Card style={st.card}>
          <Text style={st.p}>
            {acc.user ? tr("Записи вже зберігаються на сервері. Файл копії — запасний варіант про всяк випадок.") : tr("Без акаунта записи лежать лише на цьому пристрої. Раз на кілька тижнів зберігай копію, щоб нічого не втратити.")}
          </Text>
          <View style={st.btns}>
            <Button kind="ghost" icon="download" label={tr("Зберегти файл")} onPress={saveFile} style={st.btn} />
            <Button kind="ghost" icon="copy" label={tr("Скопіювати текстом")} onPress={copyText} style={st.btn} />
            {Platform.OS === 'web' ? <Button kind="ghost" icon="download" label={tr("Таблиця для Excel")} onPress={saveCsv} style={st.btn} /> : null}
          </View>
          {msg && (
            <View style={st.msg}>
              <Icon name={msg.ok ? 'check' : 'x'} size={16} color={msg.ok ? colors.up : colors.down} />
              <Text style={[st.msgText, { color: msg.ok ? colors.up : colors.down }]}>{msg.text}</Text>
            </View>
          )}
        </Card>

        <SectionTitle>{tr("Відновити з копії")}</SectionTitle>
        <Card style={st.card}>
          {confirmImport === null ? (
            <>
              {Platform.OS === 'web' && <Button kind="ghost" icon="upload" label={tr("Вибрати файл копії")} onPress={pickFile} />}
              <TextInput
                value={pasted}
                onChangeText={setPasted}
                placeholder={tr("Або встав сюди текст копії")}
                placeholderTextColor={colors.faint}
                multiline
                style={st.paste}
                accessibilityLabel={tr("Текст копії")}
              />
              <Button label={tr("Відновити з тексту")} onPress={() => setConfirmImport(pasted)} disabled={!pasted.trim()} style={{ marginTop: 10, height: 48 }} />
            </>
          ) : (
            <>
              <Text style={st.p}>{tr("Усі теперішні записи буде замінено даними з копії. Продовжити?")}</Text>
              <View style={st.btns}>
                <Button kind="danger" label={tr("Замінити записи")} onPress={doImport} style={st.btn} />
                <Button kind="ghost" label={tr("Скасувати")} onPress={() => setConfirmImport(null)} style={st.btn} />
              </View>
            </>
          )}
        </Card>

        {sync.connected ? (<>
        <SectionTitle hint={sync.connected ? tr("увімкнено") : tr("старий спосіб")}>{tr("Синхронізація з GitHub")}</SectionTitle>
        <Card style={st.card}>
          {sync.connected ? (
            <>
              <Text style={st.p}>{tr("Репозиторій:")}{' '}{sync.repo}</Text>
              <View style={st.msg}>
                <Icon name={st0.state === 'error' ? 'x' : 'check'} size={16} color={st0.state === 'error' ? colors.down : colors.up} />
                <Text style={[st.msgText, { color: st0.state === 'error' ? colors.down : colors.up }]}>{statusText}</Text>
              </View>
              <View style={st.btns}>
                <Button kind="ghost" icon="repeat" label={tr("Синхронізувати зараз")} onPress={() => void sync.syncNow()} style={st.btn} />
                <Button kind="ghost" label={tr("Відключити")} onPress={sync.disconnect} style={st.btn} />
              </View>
            </>
          ) : (
            <>
              <Text style={st.p}>
                
                {tr("Записи зберігаються в твоєму приватному репозиторії й однакові на всіх пристроях. Токен лишається лише на цьому пристрої.")}
              </Text>
              <TextInput value={repo} onChangeText={setRepo} placeholder={tr("логін/pidkhid-data")} placeholderTextColor={colors.faint} autoCapitalize="none" autoCorrect={false} style={st.field} accessibilityLabel={tr("Репозиторій")} />
              <TextInput value={token} onChangeText={setToken} placeholder={tr("Токен доступу")} placeholderTextColor={colors.faint} autoCapitalize="none" autoCorrect={false} secureTextEntry style={st.field} accessibilityLabel={tr("Токен")} />
              {syncMsg && (
                <View style={st.msg}>
                  <Icon name="x" size={16} color={colors.down} />
                  <Text style={[st.msgText, { color: colors.down }]}>{syncMsg}</Text>
                </View>
              )}
              <Button label={busyConnect ? tr("Перевіряю…") : tr("Підключити")} onPress={connect} disabled={busyConnect || !repo.trim() || !token.trim()} style={{ marginTop: 12, height: 48 }} />
            </>
          )}
        </Card>
        </>) : null}

        {!demo && (
          <View style={{ paddingHorizontal: 20, marginTop: 34 }}>
            {!confirmErase ? (
              <Tap onPress={() => setConfirmErase(true)} hitSlop={8}>
                <Text style={st.erase}>{tr("Стерти всі записи")}</Text>
              </Tap>
            ) : (
              <>
                <Text style={st.p}>{tr("Зникнуть усі тренування, вправи й вага тіла. Спершу збережи копію. Стерти?")}</Text>
                <View style={st.btns}>
                  <Button kind="danger" label={tr("Стерти все")} onPress={() => { resetAll(); setConfirmErase(false); say(tr("Усе стерто.")); }} style={st.btn} />
                  <Button kind="ghost" label={tr("Скасувати")} onPress={() => setConfirmErase(false)} style={st.btn} />
                </View>
              </>
            )}
          </View>
        )}

      </ScrollView>
    </View>
  );
}

/** Вибір одного значення: суцільний ряд без окремих пігулок */
function Seg<T extends number>({ items, value, onPick }: { items: { key: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={[st.seg, { marginHorizontal: 0 }]}>
      {items.map((x) => {
        const on = x.key === value;
        return (
          <Tap key={x.key} onPress={() => onPick(x.key)} style={[st.segItem, on && st.segOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[st.segText, on && { color: colors.bg }]}>{x.label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  testBtn: { height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi, marginTop: 10 },
  testText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  group: { marginHorizontal: 16, padding: 16, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  label: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 10 },
  sub: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: -4, marginBottom: 10 },
  sep: { height: 1, backgroundColor: colors.line, marginVertical: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 14 },
  list: { marginHorizontal: 16, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair, overflow: 'hidden' },
  rowWrap: { borderBottomWidth: 1, borderBottomColor: colors.hair },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingHorizontal: 14, paddingVertical: 10 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surfaceHi, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, minWidth: 0, color: colors.ink, fontSize: 15, fontWeight: '700' },
  rowValue: { color: colors.muted, fontSize: 15, fontWeight: '700', maxWidth: '42%' },
  rowBody: { paddingHorizontal: 14, paddingBottom: 16, paddingTop: 2 },
  toggleLabel: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  sw: { width: 50, height: 30, borderRadius: 15, backgroundColor: colors.surfaceHi, padding: 3, justifyContent: 'center' },
  swOn: { backgroundColor: colors.up },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.muted },
  knobOn: { backgroundColor: '#fff', alignSelf: 'flex-end' },
  inRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  inField: { flex: 1, height: 48, borderRadius: 14, backgroundColor: colors.surfaceHi, color: colors.ink, paddingHorizontal: 14, fontSize: 17, fontWeight: '700' },
  inUnit: { color: colors.muted, fontSize: 16, fontWeight: '700', width: 36 },
  seg: { flexDirection: 'row', marginHorizontal: 16, padding: 4, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  segItem: { flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.ink },
  segText: { color: colors.muted, fontSize: 15, fontWeight: '800' },
  title: { color: colors.ink, fontFamily: fonts.display, textTransform: 'uppercase', fontSize: 32, letterSpacing: 0.3, lineHeight: 36 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  card: { marginHorizontal: 16, padding: 16 },
  p: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  btn: { flexGrow: 1, flexBasis: 180, height: 50 },
  msg: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  msgText: { fontSize: 14, fontWeight: '600', flex: 1 },
  paste: {
    minHeight: 70, maxHeight: 140, marginTop: 12, borderRadius: 12, backgroundColor: colors.surfaceHi, color: colors.ink,
    padding: 12, fontSize: 13, textAlignVertical: 'top',
  },
  field: { height: 46, borderRadius: 12, backgroundColor: colors.surfaceHi, color: colors.ink, paddingHorizontal: 14, fontSize: 15, marginTop: 10 },
  erase: { color: colors.down, fontSize: 14 },
  version: { color: colors.faint, fontSize: 12, paddingHorizontal: 20, marginTop: 22, textAlign: 'center' },
  accRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 16, padding: 16, borderRadius: 22,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair,
  },
  accIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(236,234,228,0.1)', alignItems: 'center', justifyContent: 'center' },
  accName: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  accMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
