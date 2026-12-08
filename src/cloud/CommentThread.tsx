import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Tap } from '../components/ui';
import { colors, fonts } from '../theme';
import { Comment, useAccount } from './account';
import { locale, tr } from '../i18n';

/** Розмова тренера й учня про конкретний день тренування */
export function CommentThread({ athleteId, day, compact }: { athleteId: string; day: string; compact?: boolean }) {
  const acc = useAccount();
  const [items, setItems] = useState<Comment[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await acc.listComments(athleteId, day));
      setErr(null);
    } catch {
      setErr(tr("Не вдалося завантажити коментарі."));
      setItems([]);
    }
  }, [acc.listComments, athleteId, day]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const e = await acc.addComment(athleteId, day, text);
    setBusy(false);
    if (e) setErr(e);
    else {
      setText('');
      void load();
    }
  };

  const me = acc.user?.id;
  return (
    <View style={[st.wrap, compact && { padding: 0, borderWidth: 0, backgroundColor: 'transparent' }]}>
      {items === null ? (
        <ActivityIndicator color={colors.muted} style={{ marginVertical: 8 }} />
      ) : items.length === 0 ? (
        <Text style={st.empty}>{tr("Коментарів ще нема.")}</Text>
      ) : (
        items.map((c) => {
          const mine = c.author_id === me;
          return (
            <View key={c.id} style={[st.msg, mine ? st.mine : st.theirs]}>
              <View style={st.msgHead}>
                <Text style={[st.author, !mine && { color: colors.accent }]}>{acc.nameOf(c.author_id)}</Text>
                <Text style={st.time}>
                  {new Date(c.created_at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
                {mine ? (
                  <Tap
                    onPress={async () => {
                      const e = await acc.deleteComment(c.id);
                      if (e) setErr(e);
                      else void load();
                    }}
                    hitSlop={8}
                    accessibilityLabel={tr("Видалити коментар")}
                  >
                    <Icon name="x" size={14} color={colors.faint} />
                  </Tap>
                ) : null}
              </View>
              <Text style={st.body}>{c.body}</Text>
            </View>
          );
        })
      )}
      {err ? <Text style={st.err}>{err}</Text> : null}
      <View style={st.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={tr("Написати коментар")}
          placeholderTextColor={colors.faint}
          multiline
          style={st.input}
          accessibilityLabel={tr("Коментар")}
        />
        <Tap onPress={send} disabled={!text.trim() || busy} style={[st.send, (!text.trim() || busy) && { opacity: 0.4 }]} accessibilityLabel={tr("Надіслати")}>
          <Icon name="send" size={18} color={colors.bg} />
        </Tap>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 14, gap: 8, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.hair },
  empty: { color: colors.faint, fontSize: 14 },
  msg: { padding: 12, borderRadius: 14, gap: 4 },
  mine: { backgroundColor: colors.surfaceHi, marginLeft: 32 },
  theirs: { backgroundColor: 'rgba(236,234,228,0.07)', marginRight: 32 },
  msgHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  author: { color: colors.ink, fontFamily: fonts.displaySemi, fontSize: 13 },
  time: { color: colors.faint, fontSize: 12, flex: 1 },
  body: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  err: { color: colors.down, fontSize: 13 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 4 },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 14, backgroundColor: colors.surfaceHi, color: colors.ink,
    paddingHorizontal: 14, paddingVertical: 11, fontSize: 15,
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
