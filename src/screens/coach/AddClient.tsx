// «Додати клієнта»: два способи простими словами — дати свій код або додати самому.
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar, pickPhoto } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { tr } from '../../i18n';
import { alpha, colors } from '../../theme';
import { Caps, CopyButton, GoldButton, p, SURFACE, usePhone } from './parts';
import type { CoachData } from './useCoachData';

export function AddClient({ coach, onClose, onAdded }: { coach: CoachData; onClose?: () => void; onAdded: (id: string) => void }) {
  const phone = usePhone();
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const code = coach.profile?.coach_code ?? '';
  const add = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    const r = await coach.addClient(name.trim(), photo);
    setBusy(false);
    if (r.error) return setErr(r.error);
    setName('');
    setPhoto(null);
    setErr(null);
    await coach.reload();
    if (r.id) onAdded(r.id);
  };
  return (
    <View style={s.wrap}>
      <View style={s.head}>
        <Text style={[p.h2, { flex: 1 }]}>{tr("Додати клієнта")}</Text>
        {onClose ? (
          <Tap onPress={onClose} style={s.close} accessibilityRole="button" accessibilityLabel={tr("Закрити")}>
            <Icon name="x" size={16} color={colors.ink} />
          </Tap>
        ) : null}
      </View>
      <View style={[s.cols, phone && { flexDirection: 'column' }]}>
        <View style={phone ? s.wayPhone : s.way}>
          <Caps style={{ color: colors.accent }}>{tr("У клієнта є Virtus")}</Caps>
          <Text style={s.wayTitle}>{tr("Дай йому свій код")}</Text>
          <Text style={s.wayText}>{tr("Він відкриває «Акаунт», далі «Мій тренер» і вводить код. Після цього з’явиться в тебе сам.")}</Text>
          <View style={s.codeRow}>
            <Text style={s.code} selectable numberOfLines={1}>{code || '—'}</Text>
            {code ? <CopyButton text={code} /> : null}
          </View>
        </View>
        <View style={phone ? s.wayPhone : s.way}>
          <Caps style={{ color: colors.accent }}>{tr("Клієнт без застосунку")}</Caps>
          <Text style={s.wayTitle}>{tr("Додай його сам")}</Text>
          <Text style={s.wayText}>{tr("Тренування записуєш ти. Пізніше він зможе підключитись зі свого телефона, і записи перейдуть до нього.")}</Text>
          <View style={s.form}>
            <Tap onPress={async () => setPhoto((await pickPhoto()) ?? photo)} accessibilityRole="button" accessibilityLabel={tr("Фото клієнта")}>
              <Avatar name={name || '+'} uri={photo} seed={name || 'new'} size={46} />
            </Tap>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={tr("Ім’я клієнта")}
              placeholderTextColor={colors.faint}
              style={[p.input, { flex: 1, minWidth: 0 }]}
              onSubmitEditing={add}
              maxLength={60}
              accessibilityLabel={tr("Ім’я клієнта")}
            />
          </View>
          <GoldButton label={busy ? tr("Додаю…") : tr("Додати")} icon="plus" onPress={add} disabled={!name.trim() || busy} style={{ marginTop: 12, alignSelf: phone ? 'stretch' : 'flex-start' }} />
          {err ? <Text style={[p.err, { marginTop: 10 }]}>{err}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, borderRadius: 22, backgroundColor: SURFACE, borderWidth: 1, borderColor: alpha(colors.accent, 0.4) },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(243,232,210,0.08)' },
  cols: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },
  way: { flex: 1, minWidth: 0, padding: 16, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: colors.hair },
  wayPhone: { padding: 16, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: colors.hair },
  wayTitle: { color: colors.ink, fontSize: 17, lineHeight: 22, fontWeight: '800', marginTop: 6 },
  wayText: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  codeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  code: { color: colors.accent, fontSize: 26, lineHeight: 32, fontWeight: '800', letterSpacing: 2, fontVariant: ['tabular-nums'] },
  form: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
});
