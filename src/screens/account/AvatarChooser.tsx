// Вибір аватара: мармурові голови, золоті медальйони, своє фото або без фото.
import React, { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { pickPhoto } from '../../components/Avatar';
import { Tap } from '../../components/ui';
import { AVATARS } from '../../data/avatars';
import { tr } from '../../i18n';
import { colors } from '../../theme';
import { a, GhostButton, Note, Panel, PanelHead } from './ui';

const MARBLE = AVATARS.filter((x) => !x.id.startsWith('m-'));
const GOLD = AVATARS.filter((x) => x.id.startsWith('m-'));
const cache = new Map<string, string>();

/** Картинку із застосунку перетворюємо на такий самий data URL, як своє фото */
function toDataUrl(id: string, mod: any): Promise<string | null> {
  const hit = cache.get(id);
  if (hit) return Promise.resolve(hit);
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(null);
  const src = typeof mod === 'string' ? mod : mod?.uri ?? mod?.default;
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        c.getContext('2d')!.drawImage(img, 0, 0, 256, 256);
        const url = c.toDataURL('image/jpeg', 0.85);
        cache.set(id, url);
        resolve(url);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function AvatarChooser({ current, cols, onPick }: { current?: string | null; cols: number; onPick: (img: string | null) => Promise<string | null> }) {
  const [err, setErr] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Позначаємо персонажа, який уже стоїть (якщо його ставили на цьому ж пристрої)
  useEffect(() => {
    if (!current) { setChosen(null); return; }
    let alive = true;
    (async () => {
      for (const x of AVATARS) {
        const url = await toDataUrl(x.id, x.src);
        if (!alive) return;
        if (url === current) { setChosen(x.id); return; }
      }
      setChosen(null);
    })();
    return () => { alive = false; };
  }, [current]);

  const set = async (img: string | null, id: string | null) => {
    if (busy) return;
    setBusy(true);
    const e = await onPick(img);
    setBusy(false);
    setErr(e);
    if (!e) setChosen(id);
  };

  const group = (title: string, list: typeof AVATARS) => (
    <View style={st.group}>
      <Text style={st.groupTitle}>{title}</Text>
      <View style={st.grid}>
        {list.map((x) => {
          const on = chosen === x.id && !!current;
          return (
            <View key={x.id} style={{ width: `${100 / cols}%`, padding: 5 }}>
              <Tap
                onPress={async () => { const img = await toDataUrl(x.id, x.src); if (img) await set(img, x.id); }}
                style={[st.cell, on && st.cellOn]}
                accessibilityRole="button"
                accessibilityLabel={x.name}
                accessibilityState={{ selected: on }}
              >
                <Image source={x.src} style={st.img} />
              </Tap>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <Panel style={{ gap: 14 }}>
      <PanelHead icon="star" title={tr("Аватар")} sub={tr("Його бачить тренер і учні")} />
      {group(tr("Мармур"), MARBLE)}
      {group(tr("Золото"), GOLD)}
      {err ? <Note text={err} /> : null}
      <View style={a.btns}>
        <GhostButton icon="upload" label={tr("Своє фото")} onPress={async () => { const img = await pickPhoto(); if (img) await set(img, null); }} style={a.btnHalf} />
        {current ? <GhostButton icon="x" label={tr("Прибрати")} onPress={() => void set(null, null)} style={a.btnHalf} /> : null}
      </View>
    </Panel>
  );
}

const st = StyleSheet.create({
  group: { gap: 6 },
  groupTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', color: colors.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  cell: { width: '100%', aspectRatio: 1, borderRadius: 999, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent', padding: 2 },
  cellOn: { borderColor: colors.accent },
  img: { width: '100%', height: '100%', borderRadius: 999 },
});
