// Спільні дрібниці екрана акаунта: панель, кнопки, поле, перемикач, рядок.
import React, { useState } from 'react';
import { Image, Platform, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { BRAND, Grad } from '../../components/Glow';
import { Icon, IconName } from '../../components/Icon';
import { Tap } from '../../components/ui';
import { alpha, colors } from '../../theme';

export const SURFACE = '#14130F';
export const SURFACE_HI = '#24211B';
export const ON_GOLD = '#1A1408';
export const MONO = Platform.select({ web: 'ui-monospace, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' });

export function Panel({ children, style, danger }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; danger?: boolean }) {
  return <View style={[a.panel, danger && a.panelDanger, style]}>{children}</View>;
}

/** Заголовок картки: значок у кружечку, назва, пояснення одним рядком */
export function PanelHead({ icon, title, sub, right }: { icon: IconName; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={a.head}>
      <View style={a.headIcon}>
        <Icon name={icon} size={18} color={BRAND[1]} />
      </View>
      <View style={a.headBody}>
        <Text style={a.headTitle}>{title}</Text>
        {sub ? <Text style={a.sub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function GoldButton({ label, onPress, disabled, icon, style }: { label: string; onPress: () => void; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap onPress={onPress} disabled={disabled} style={[a.btn, disabled && a.btnOff, style]} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}>
      <Grad colors={BRAND} angle="right" style={StyleSheet.absoluteFill} />
      {icon ? <Icon name={icon} size={18} color={ON_GOLD} /> : null}
      <Text style={a.btnText} numberOfLines={1}>{label}</Text>
    </Tap>
  );
}

export function GhostButton({ label, onPress, disabled, icon, danger, style }: { label: string; onPress: () => void; disabled?: boolean; icon?: IconName; danger?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = danger ? '#F08A72' : colors.ink;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={[a.btn, a.ghost, danger && a.ghostDanger, disabled && a.btnOff, style]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
    >
      {icon ? <Icon name={icon} size={18} color={c} /> : null}
      <Text style={[a.btnText, { color: c }]} numberOfLines={1}>{label}</Text>
    </Tap>
  );
}

/** Поле з підписом зверху; рамка золотіє, коли в полі курсор */
export function Field({ label, right, style, ...rest }: TextInputProps & { label?: string; right?: React.ReactNode }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={a.fieldWrap}>
      {label ? <Text style={a.label}>{label}</Text> : null}
      <View style={[a.field, focus && a.fieldFocus]}>
        <TextInput
          placeholderTextColor={colors.faint}
          accessibilityLabel={label}
          {...rest}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[a.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object), style]}
        />
        {right}
      </View>
    </View>
  );
}

/** Повідомлення під формою: помилка в червоній плашці, успіх у золотій */
export function Note({ text, ok }: { text: string; ok?: boolean }) {
  const c = ok ? colors.up : colors.down;
  return (
    <View style={[a.note, { borderColor: alpha(c, 0.45), backgroundColor: alpha(c, 0.1) }]} accessibilityRole="alert">
      <View style={{ marginTop: 2 }}>
        <Icon name={ok ? 'check' : 'x'} size={16} color={ok ? c : '#F08A72'} />
      </View>
      <Text style={[a.noteText, { color: ok ? colors.ink : '#F4B5A5' }]}>{text}</Text>
    </View>
  );
}

export function Toggle({ on, onPress, label, disabled }: { on: boolean; onPress: () => void; label: string; disabled?: boolean }) {
  return (
    <Tap onPress={onPress} disabled={disabled} hitSlop={10} style={a.toggleHit} accessibilityRole="switch" accessibilityState={{ checked: on, disabled: !!disabled }} accessibilityLabel={label}>
      <View style={[a.toggle, on && a.toggleOn, disabled && a.btnOff]}>
        <View style={[a.knob, on && a.knobOn]} />
      </View>
    </Tap>
  );
}

/** Простий рядок-дія зі значком і стрілкою */
export function RowLink({ icon, label, sub, onPress, danger, first, role = 'button' }: { icon: IconName; label: string; sub?: string; onPress: () => void; danger?: boolean; first?: boolean; role?: 'button' | 'link' }) {
  return (
    <Tap onPress={onPress} style={[a.row, !first && a.rowLine]} accessibilityRole={role}>
      <View style={[a.rowIcon, danger && { borderColor: alpha(colors.down, 0.5) }]}>
        <Icon name={icon} size={17} color={danger ? '#F08A72' : colors.muted} />
      </View>
      <View style={a.headBody}>
        <Text style={[a.rowLabel, danger && { color: '#F08A72' }]}>{label}</Text>
        {sub ? <Text style={a.sub}>{sub}</Text> : null}
      </View>
      <Icon name="right" size={18} color={colors.faint} />
    </Tap>
  );
}

/** Кругле обличчя: фото або перша літера на золоті */
export function Face({ name, uri, size, ring }: { name: string; uri?: string | null; size: number; ring?: boolean }) {
  const inner = uri ? (
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel={name} />
  ) : (
    <Grad colors={BRAND} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: ON_GOLD, fontWeight: '800', fontSize: size * 0.4 }}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
    </Grad>
  );
  if (!ring) return inner;
  return <View style={[a.ring, { borderRadius: size / 2 + 6 }]}>{inner}</View>;
}

export const a = StyleSheet.create({
  panel: { backgroundColor: SURFACE, borderRadius: 22, borderWidth: 1, borderColor: colors.hair, padding: 18, minWidth: 0 },
  panelDanger: { borderColor: alpha(colors.down, 0.6), backgroundColor: '#150E0B' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headIcon: {
    width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#17140D', borderWidth: 1, borderColor: alpha(colors.accent, 0.45),
  },
  headBody: { flex: 1, minWidth: 0, gap: 2 },
  headTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2, color: colors.ink },
  sub: { fontSize: 13, lineHeight: 18, color: colors.muted },
  p: { fontSize: 14, lineHeight: 20, color: colors.muted },
  section: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2, color: colors.ink, paddingHorizontal: 4, marginBottom: 10 },

  btn: {
    height: 50, borderRadius: 16, paddingHorizontal: 18, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  btnOff: { opacity: 0.38 },
  btnText: { fontSize: 15, fontWeight: '800', color: ON_GOLD },
  ghost: { backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: colors.hair },
  ghostDanger: { backgroundColor: alpha(colors.down, 0.12), borderColor: alpha(colors.down, 0.55) },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  btnHalf: { flexGrow: 1, flexBasis: 140 },

  fieldWrap: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, paddingHorizontal: 2 },
  field: {
    minHeight: 50, borderRadius: 14, backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: colors.hair,
    flexDirection: 'row', alignItems: 'center',
  },
  fieldFocus: { borderColor: alpha(colors.accent, 0.8) },
  input: { flex: 1, minWidth: 0, height: 48, paddingHorizontal: 14, fontSize: 16, color: colors.ink },

  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 14, borderWidth: 1 },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },

  toggleHit: { minHeight: 48, justifyContent: 'center' },
  toggle: { width: 52, height: 30, borderRadius: 15, padding: 3, backgroundColor: SURFACE_HI, borderWidth: 1, borderColor: colors.line },
  toggleOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.muted },
  knobOn: { backgroundColor: '#FFF7E0', marginLeft: 22 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 16, paddingVertical: 8 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.hair },
  rowIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.hair },
  rowLabel: { fontSize: 15, fontWeight: '700', color: colors.ink },

  ring: { padding: 4, borderWidth: 2, borderColor: colors.accent },
});
