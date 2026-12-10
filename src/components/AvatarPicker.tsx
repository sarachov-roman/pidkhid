import React, { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { AVATARS } from '../data/avatars';
import { tr } from '../i18n';
import { colors } from '../theme';
import { pickPhoto } from './Avatar';
import { Tap } from './ui';

/** Картинку із застосунку перетворюємо на такий самий data URL, як своє фото: тоді вона зберігається й синхронізується однаково */
function toDataUrl(mod: any): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(null);
  const src = typeof mod === 'string' ? mod : mod?.uri ?? mod?.default;
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      c.getContext('2d')!.drawImage(img, 0, 0, 256, 256);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Вибір аватара: своє фото або тематичний персонаж */
export function AvatarPicker({ current, onPick }: { current?: string | null; onPick: (img: string | null) => Promise<string | null | void> | void }) {
  const [err, setErr] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const set = async (img: string | null) => setErr((await onPick(img)) || null);
  return (
    <View style={{ gap: 12 }}>
      <View style={st.grid}>
        {AVATARS.map((a) => (
          <Tap key={a.id} onPress={async () => { const img = await toDataUrl(a.src); if (img) { setChosen(a.id); await set(img); } }}
            style={[st.cell, chosen === a.id && !!current && st.on]} accessibilityRole="button" accessibilityLabel={a.name}>
            <Image source={a.src} style={st.img} />
          </Tap>
        ))}
      </View>
      <View style={st.actions}>
        <Tap onPress={async () => { const img = await pickPhoto(); if (img) { setChosen(null); await set(img); } }} style={st.btn} accessibilityRole="button">
          <Text style={st.btnText}>{tr("Своє фото")}</Text>
        </Tap>
        {current ? (
          <Tap onPress={() => { setChosen(null); void set(null); }} style={st.btn} accessibilityRole="button">
            <Text style={[st.btnText, { color: colors.muted }]}>{tr("Прибрати")}</Text>
          </Tap>
        ) : null}
      </View>
      {err ? <Text style={st.err}>{err}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 62, height: 62, borderRadius: 31, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  on: { borderColor: colors.accent },
  img: { width: '100%', height: '100%' },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { paddingHorizontal: 16, height: 38, borderRadius: 19, backgroundColor: colors.surfaceHi, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  err: { color: colors.down, fontSize: 13 },
});
