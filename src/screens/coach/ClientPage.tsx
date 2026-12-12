// Сторінка клієнта: шапка зі статусом, головна дія, вкладки і керування внизу.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, avColor, pickPhoto } from '../../components/Avatar';
import { SoftGlow } from '../../components/Glow';
import { Icon } from '../../components/Icon';
import { Segmented, Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { countOf } from '../../utils';
import { agoLabel, Entry, syncLabel } from './digest';
import { Caps, CopyButton, GhostButton, GoldButton, p, Panel, StatusChip, SURFACE, usePhone, WeekDots } from './parts';
import { History } from './tabs/History';
import { Overview } from './tabs/Overview';
import { Program } from './tabs/Program';
import { Progress } from './tabs/Progress';
import type { CoachData } from './useCoachData';

export type ClientTab = 'over' | 'log' | 'program' | 'progress';

export function ClientPage({
  e, coach, onBack, onRecord, focusDay,
}: { e: Entry; coach: CoachData; onBack: () => void; onRecord: () => void; focusDay?: string | null }) {
  const phone = usePhone();
  const insets = useSafeAreaInsets();
  const { it, g } = e;
  const own = it.kind === 'own';
  const [tab, setTab] = useState<ClientTab>(focusDay ? 'log' : 'over');
  const [day, setDay] = useState<string | null>(focusDay ?? null);
  const [err, setErr] = useState<string | null>(null);
  const [demoNote, setDemoNote] = useState(false);
  const prog = it.data?.programName?.trim();
  const sync = syncLabel(it.syncedAt);

  const record = () => {
    if (coach.demo) return setDemoNote(true);
    onRecord();
  };
  const changePhoto = async () => {
    const img = await pickPhoto();
    if (!img) return;
    const er = await coach.updateClient(it.id, { avatar: img });
    setErr(er);
    if (!er) void coach.reload();
  };
  const facts = [
    own ? tr("паперовий: записуєш ти") : it.email,
    prog ? tr("програма «{0}»", prog) : null,
    g.streak > 1 ? tr("{0} поспіль", countOf(g.streak, 'тиждень', 'тижні', 'тижнів')) : null,
    sync ? (own ? tr("змінено {0}", sync) : tr("синхронізація {0}", sync)) : null,
  ].filter(Boolean) as string[];

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={phone ? { paddingTop: insets.top + 10, paddingBottom: 32, paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' } : { paddingTop: 24, paddingBottom: 56, paddingHorizontal: 28, gap: 16 }}
    >
      <Tap onPress={onBack} style={p.back} accessibilityRole="button">
        <Icon name="left" size={18} color={colors.ink} />
        <Text style={p.backText}>{tr("Усі клієнти")}</Text>
      </Tap>

      <View style={[s.hero, phone && s.heroPhone]}>
        <SoftGlow color={avColor(it.id)} cx="100%" cy="-20%" r="80%" opacity={0.35} />
        <View style={s.heroTop}>
          <Tap disabled={!own} onPress={changePhoto} accessibilityLabel={own ? tr("Змінити фото клієнта") : undefined}>
            <Avatar name={it.name} uri={it.avatar} seed={it.id} size={phone ? 58 : 72} />
          </Tap>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text style={[s.name, phone && s.namePhone]} numberOfLines={2}>{it.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <StatusChip status={g.status} today={g.trainedToday} />
              {g.trainedToday ? null : <Text style={s.last}>{g.daysSince === null ? tr("тренувань ще не було") : tr("останнє тренування {0}", agoLabel(g.daysSince))}</Text>}
            </View>
          </View>
          {phone ? null : (
            <View style={{ alignItems: 'flex-end', gap: 6, marginRight: 8 }}>
              <Text style={s.week}>{g.week}<Text style={s.weekOf}> / {g.goal}</Text></Text>
              <WeekDots n={g.week} goal={g.goal} />
              <Caps>{tr("цього тижня")}</Caps>
            </View>
          )}
          {phone ? null : own
            ? <GoldButton big label={tr("Записати тренування")} icon="plus" onPress={record} />
            : <GoldButton big label={tr("Змінити програму")} icon="list" onPress={() => setTab('program')} />}
        </View>
        <View style={s.facts}>
          {facts.map((f) => (
            <View key={f} style={s.fact}><Text style={s.factText} numberOfLines={1}>{f}</Text></View>
          ))}
        </View>
        {phone ? (
          own
            ? <GoldButton big label={tr("Записати тренування")} icon="plus" onPress={record} style={{ marginTop: 16 }} />
            : <GoldButton big label={tr("Змінити програму")} icon="list" onPress={() => setTab('program')} style={{ marginTop: 16 }} />
        ) : null}
        {demoNote ? <Text style={[p.small, { marginTop: 10 }]}>{tr("У прикладі журнал клієнта не відкривається.")}</Text> : null}
        {err ? <Text style={[p.err, { marginTop: 10 }]}>{err}</Text> : null}
      </View>

      <View style={phone ? undefined : { width: 520 }}>
        <Segmented<ClientTab>
          options={[{ id: 'over', label: tr("Огляд") }, { id: 'log', label: tr("Тренування") }, { id: 'program', label: tr("Програма") }, { id: 'progress', label: tr("Прогрес") }]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'over' ? <Overview e={e} coach={coach} onDay={(d) => { setDay(d); setTab('log'); }} onAll={() => { setDay(null); setTab('log'); }} /> : null}
      {tab === 'log' ? <History key={day ?? 'all'} e={e} focusDay={day} /> : null}
      {tab === 'program' ? <Program e={e} onRecord={record} /> : null}
      {tab === 'progress' ? <Progress e={e} /> : null}

      {tab === 'over' ? <Manage e={e} coach={coach} onRemoved={onBack} /> : null}
    </ScrollView>
  );
}

/** Внизу «Огляду»: код для підключення і перейменування (паперовий клієнт), видалення чи відключення */
function Manage({ e, coach, onRemoved }: { e: Entry; coach: CoachData; onRemoved: () => void }) {
  const phone = usePhone();
  const { it } = e;
  const own = it.kind === 'own';
  const [name, setName] = useState(it.name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const code = it.c?.invite_code ?? '';
  const rename = async () => {
    setBusy(true);
    const er = await coach.updateClient(it.id, { name: name.trim() });
    setBusy(false);
    setMsg(er ? { ok: false, text: er } : { ok: true, text: tr("Збережено") });
    if (!er) void coach.reload();
  };
  const remove = async () => {
    setBusy(true);
    const er = own ? await coach.deleteClient(it.id) : await coach.removeAthlete(it.id);
    setBusy(false);
    if (er) return setMsg({ ok: false, text: er });
    await coach.reload();
    onRemoved();
  };
  return (
    <View style={{ gap: 14, marginTop: 10 }}>
      {own ? (
        <View style={[{ flexDirection: 'row', gap: 16, alignItems: 'stretch' }, phone && { flexDirection: 'column', gap: 14 }]}>
          {code ? (
            <Panel style={phone ? undefined : { flex: 1.25, minWidth: 0 }}>
              <Caps>{tr("Підключити до застосунку")}</Caps>
              <Text style={[p.sub, { marginTop: 6, fontSize: 13, lineHeight: 19 }]}>
                {tr("Клієнт ставить Virtus, створює акаунт і в «Акаунт → Мій тренер» вводить цей код. Усе, що ти записав, перейде до нього.")}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
                <Text style={s.code} selectable>{code}</Text>
                <CopyButton text={code} label={tr("Копіювати код")} />
              </View>
            </Panel>
          ) : null}
          <Panel style={phone ? undefined : { flex: 1, minWidth: 0 }}>
            <Caps>{tr("Ім’я клієнта")}</Caps>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <TextInput value={name} onChangeText={(v) => { setName(v); setMsg(null); }} style={[p.input, { flex: 1, minWidth: 0 }]} maxLength={60} onSubmitEditing={rename} accessibilityLabel={tr("Ім’я клієнта")} />
              {name.trim() && name.trim() !== it.name ? <GhostButton small label={busy ? tr("Зберігаю…") : tr("Зберегти")} onPress={rename} disabled={busy} /> : null}
            </View>
            <Text style={[p.small, { marginTop: 8 }]}>{tr("Фото міняється натиском на кружечок угорі.")}</Text>
          </Panel>
        </View>
      ) : null}
      {msg ? <Text style={msg.ok ? [p.small, { color: colors.accent }] : p.err}>{msg.text}</Text> : null}
      <View style={[s.danger, confirm && s.dangerOn]}>
        {confirm ? (
          <>
            <Text style={[p.sub, { flex: 1, minWidth: 180, fontSize: 13.5 }]}>
              {own ? tr("Клієнта і всі його записи буде видалено назавжди.") : tr("Клієнт зникне з твого списку. Його записи залишаться в нього.")}
            </Text>
            <GhostButton small danger label={own ? tr("Видалити") : tr("Відключити")} onPress={remove} disabled={busy} />
            <GhostButton small label={tr("Скасувати")} onPress={() => setConfirm(false)} />
          </>
        ) : (
          <Tap onPress={() => setConfirm(true)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 36 }}>
            <Icon name="trash" size={15} color={colors.faint} />
            <Text style={s.dangerText}>{own ? tr("Видалити клієнта") : tr("Відключити клієнта")}</Text>
          </Tap>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 26, padding: 26, overflow: 'hidden', backgroundColor: SURFACE, borderWidth: 1, borderColor: alpha(colors.accent, 0.3) },
  heroPhone: { borderRadius: 22, padding: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  name: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8 },
  namePhone: { fontSize: 22, lineHeight: 27, letterSpacing: -0.4 },
  last: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  week: { color: colors.ink, fontSize: 26, lineHeight: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  weekOf: { color: colors.faint, fontSize: 16 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  fact: { maxWidth: '100%', height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', backgroundColor: 'rgba(243,232,210,0.07)', borderWidth: 1, borderColor: colors.hair },
  factText: { color: colors.ink, fontSize: 12.5, fontWeight: '700' },
  code: { color: colors.accent, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: 1.5 },
  danger: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.hair },
  dangerOn: { padding: 14, borderWidth: 1, borderColor: alpha(colors.down, 0.4), borderRadius: 16, backgroundColor: alpha(colors.down, 0.08) },
  dangerText: { color: colors.faint, fontSize: 13, fontWeight: '700' },
});
