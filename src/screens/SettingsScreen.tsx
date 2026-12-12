import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { Header, Tap } from '../components/ui';
import { colors } from '../theme';
import { tr } from '../i18n';
import { AboutGroup, DataGroup, GoalsGroup, GroupKey, GROUPS, LoadGroup, TrainGroup, UnitsGroup } from './settings/groups';
import { ProfileCard } from './settings/ProfileCard';
import { SURFACE, SURFACE_HI, useWide } from './settings/parts';

export { DataScreen } from './settings/DataScreen';

/** Налаштування: профіль зверху, далі групи; на широкому екрані — дві колонки */
export function SettingsScreen({ onBack, onAccount, onData, onCatalog }: { onBack?: () => void; onAccount: () => void; onData: () => void; onCatalog: () => void }) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const scroller = useRef<any>(null);
  const ys = useRef<Partial<Record<GroupKey, number>>>({});
  const [at, setAt] = useState<GroupKey>('train');
  const mark = (k: GroupKey) => (y: number) => { ys.current[k] = y; };
  const lock = useRef(0);
  const jump = (k: GroupKey) => {
    setAt(k);
    lock.current = Date.now() + 700;
    scroller.current?.scrollTo({ y: Math.max(0, (ys.current[k] ?? 0) - 2), animated: true });
  };
  const onScroll = (y: number) => {
    if (Date.now() < lock.current) return;
    let cur: GroupKey = 'train';
    for (const x of GROUPS) if ((ys.current[x.key] ?? Infinity) <= y + 80) cur = x.key;
    if (cur !== at) setAt(cur);
  };

  const groups = (
    <>
      <TrainGroup onLayout={mark('train')} />
      <LoadGroup onLayout={mark('load')} onCatalog={onCatalog} />
      <GoalsGroup onLayout={mark('goals')} />
      <UnitsGroup onLayout={mark('units')} />
      <DataGroup onLayout={mark('data')} onData={onData} />
      <AboutGroup onLayout={mark('about')} />
    </>
  );
  const head = (
    <>
      <Text style={[st.h1, wide && { fontSize: 38, lineHeight: 44 }]} accessibilityRole="header">{tr("Налаштування")}</Text>
      <Text style={st.sub}>{tr("Зміни зберігаються одразу")}</Text>
      <View style={{ marginTop: 18 }}><ProfileCard onAccount={onAccount} wide={wide} /></View>
    </>
  );

  if (wide) {
    return (
      <View style={st.wide}>
        <ScrollView style={st.left} contentContainerStyle={{ paddingTop: 30, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
          {head}
          <View style={st.nav} accessibilityRole="menu">
            {GROUPS.map((x) => {
              const on = x.key === at;
              return (
                <Tap key={x.key} onPress={() => jump(x.key)} style={[st.navRow, on && st.navOn]} accessibilityRole="menuitem" accessibilityState={{ selected: on }}>
                  <Icon name={x.icon} size={16} color={on ? colors.accent : colors.muted} />
                  <Text style={[st.navText, on && { color: colors.ink }]}>{tr(x.title)}</Text>
                </Tap>
              );
            })}
          </View>
        </ScrollView>
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)}
          contentContainerStyle={{ paddingTop: 6, paddingBottom: 240, paddingLeft: 44, paddingRight: 4, width: '100%', maxWidth: 824 }}
        >
          {groups}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      {onBack ? <Header onBack={onBack} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: onBack ? 0 : 16, paddingBottom: insets.bottom + 40, paddingHorizontal: 16, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        {head}
        {groups}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  h1: { color: colors.ink, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  sub: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  wide: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: 1236, alignSelf: 'center', paddingHorizontal: 28 },
  left: { width: 340, flexGrow: 0 },
  nav: { marginTop: 14, padding: 8, borderRadius: 22, backgroundColor: SURFACE, borderWidth: 1, borderColor: colors.hair, gap: 2 },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 40, paddingHorizontal: 12, borderRadius: 12 },
  navOn: { backgroundColor: SURFACE_HI },
  navText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
});
