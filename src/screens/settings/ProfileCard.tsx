import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { AvatarPicker } from '../../components/AvatarPicker';
import { Icon } from '../../components/Icon';
import { BRAND, Grad } from '../../components/Glow';
import { rankN } from '../../components/Legion';
import { levelOf, rankOf } from '../../components/Mascot';
import { Tap } from '../../components/ui';
import { useAccount } from '../../cloud/account';
import { useService } from '../../service';
import { useStore } from '../../store';
import { alpha, colors } from '../../theme';
import { locale, num, toT, tr, tUnit } from '../../i18n';
import { workSets } from '../../utils';
import { Sheet, SURFACE_HI } from './parts';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const SERIF = 'Georgia, "Times New Roman", serif';

/** Картка профілю: аватар, ім'я, ранг, де лежать записи. Веде в акаунт. */
export function ProfileCard({ onAccount, wide }: { onAccount: () => void; wide: boolean }) {
  const acc = useAccount();
  const { settings, setSettings, sessions } = useStore();
  const service = useService();
  const [pick, setPick] = useState(false);

  const k = service.hits;
  const n = rankN(k);
  const lv = levelOf(k);
  const share = lv.next ? Math.max(0.04, (k - lv.prevAt) / (lv.next.at - lv.prevAt)) : 1;
  const stats = useMemo(() => {
    const days = new Set<string>();
    let kg = 0;
    for (const s of sessions) {
      const ws = workSets(s.sets);
      if (!ws.length) continue;
      days.add(s.date);
      for (const x of ws) kg += (x.weight || 0) * (x.reps || 0);
    }
    return { days: days.size, tons: Math.round(kg / 100) / 10 };
  }, [sessions]);

  const name = acc.user ? acc.profile?.display_name || acc.user.email || '' : tr("Увійти або створити акаунт");
  const uri = acc.profile?.avatar ?? settings.avatar;
  const s = acc.status;
  const where = !acc.user
    ? { text: tr("Записи лише на цьому пристрої"), color: colors.muted }
    : s.state === 'error' ? { text: tr("Помилка синхронізації"), color: colors.down }
    : s.state === 'syncing' ? { text: tr("Синхронізую…"), color: colors.muted }
    : s.state === 'ok' ? { text: tr("Збережено на сервері о {0}", new Date(s.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })), color: '#8FCF8A' }
    : { text: tr("Записи на сервері"), color: '#8FCF8A' };

  return (
    <View style={c.card}>
      {n ? <Text style={c.water} accessibilityElementsHidden importantForAccessibility="no">{ROMAN[n]}</Text> : null}
      <View style={c.top}>
        <Tap onPress={() => setPick(true)} style={c.avatar} accessibilityRole="button" accessibilityLabel={tr("Змінити аватар")}>
          <Avatar name={acc.profile?.display_name || acc.user?.email || tr("Я")} uri={uri} seed={acc.user?.id ?? 'me'} size={58} />
          <View style={c.edit}><Icon name="plus" size={11} color={colors.onAccent} stroke={3} /></View>
        </Tap>
        <Tap onPress={onAccount} style={c.who} accessibilityRole="button" accessibilityLabel={name}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={c.name} numberOfLines={2}>{name}</Text>
            <Text style={c.rank} numberOfLines={1}>
              {n ? `${rankOf(n)} · ${tr("ранг {0}", ROMAN[n])}` : tr("Новобранець")}
            </Text>
          </View>
          <Icon name="right" size={18} color={colors.faint} />
        </Tap>
      </View>

      <Tap onPress={onAccount} accessibilityRole="button" accessibilityLabel={tr("Профіль і акаунт")}>
        <View style={c.bar}><View style={[c.barFill, { width: `${Math.round(share * 100)}%` }]} /></View>
        <Text style={c.next}>
          {lv.next ? tr("До рангу «{0}»: ще {1} тиж. з виконаною ціллю", rankOf(n + 1), lv.next.at - k) : tr("Найвищий ранг")}
        </Text>
        <View style={c.stats}>
          <Stat n={String(stats.days)} label={tr("тренувань")} />
          <Stat n={String(service.streak)} label={tr("тижнів поспіль")} />
          <Stat n={`${num(toT(stats.tons))} ${tUnit()}`} label={tr("піднято")} />
        </View>
        <View style={c.where}>
          <View style={[c.dot, { backgroundColor: where.color }]} />
          <Text style={[c.whereText, { color: where.color }]} numberOfLines={2}>{where.text}</Text>
        </View>
        {acc.user ? (
          wide ? (
            <View style={c.btn}>
              <Text style={c.btnText}>{tr("Профіль і акаунт")}</Text>
              <Icon name="right" size={15} color={colors.ink} />
            </View>
          ) : null
        ) : (
          <Grad colors={BRAND} style={c.cta}>
            <Text style={c.ctaText}>{tr("Увійти")}</Text>
          </Grad>
        )}
      </Tap>

      {pick ? (
        <Sheet title={tr("Аватар")} onClose={() => setPick(false)}>
          <AvatarPicker
            current={uri}
            onPick={async (img) => {
              setSettings({ avatar: img ?? undefined });
              return acc.user ? await acc.setAvatar(img) : null;
            }}
          />
        </Sheet>
      ) : null}
    </View>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={c.statN} numberOfLines={1}>{n}</Text>
      <Text style={c.statL} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const c = StyleSheet.create({
  card: { padding: 18, borderRadius: 24, backgroundColor: '#17130B', borderWidth: 1, borderColor: alpha(colors.accent, 0.45), overflow: 'hidden' },
  water: { position: 'absolute', right: 14, top: -18, fontFamily: SERIF, fontSize: 120, lineHeight: 130, color: alpha(colors.accent, 0.08) },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: alpha(colors.accent, 0.7) },
  edit: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: BRAND[0], alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#17130B' },
  who: { flex: 1, minWidth: 0, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.3 },
  rank: { color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase', marginTop: 4 },
  bar: { height: 4, borderRadius: 2, backgroundColor: SURFACE_HI, marginTop: 16, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2, backgroundColor: BRAND[0] },
  next: { color: colors.muted, fontSize: 12.5, lineHeight: 17, marginTop: 8 },
  stats: { flexDirection: 'row', gap: 12, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.hair },
  statN: { color: colors.ink, fontSize: 20, lineHeight: 26, fontWeight: '800', letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  statL: { color: colors.muted, fontSize: 12, lineHeight: 16, marginTop: 1 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  whereText: { flex: 1, fontSize: 12.5, lineHeight: 17, fontWeight: '600' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 21, backgroundColor: SURFACE_HI, marginTop: 14 },
  btnText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  cta: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  ctaText: { color: colors.onAccent, fontSize: 15, fontWeight: '800' },
});
