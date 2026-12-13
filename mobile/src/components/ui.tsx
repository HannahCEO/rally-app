// Shared building blocks that match the prototype's look: square corners, gold and ghost buttons,
// uppercase letter-spaced labels, Cormorant headings.
import React from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TAP, colors, fonts } from '../lib/theme.ts';

export function Screen({ children, scroll = true, style, bottom }: {
  children: React.ReactNode; scroll?: boolean; style?: ViewStyle; bottom?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={[s.safe, style]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[s.scroll, { flex: 1 }]}>{children}</View>
        )}
        {bottom ? <View style={s.bottom}>{bottom}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function H1({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text accessibilityRole="header" style={[s.h, { fontSize: 52, lineHeight: 54 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text accessibilityRole="header" style={[s.h, { fontSize: 36, lineHeight: 39 }, style]}>{children}</Text>;
}
export function Eyebrow({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[s.eb, style]}>{children}</Text>;
}
export function Body({ children, style, muted }: { children: React.ReactNode; style?: TextStyle; muted?: boolean }) {
  return <Text style={[s.body, muted && { color: colors.mute, fontSize: 12 }, style]}>{children}</Text>;
}
export function Note({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[s.note, style]}>{children}</Text>;
}
export function ErrorText({ children }: { children: React.ReactNode }) {
  return <Text accessibilityLiveRegion="polite" style={s.err}>{children}</Text>;
}

export function Button({ title, onPress, ghost, disabled, loading, style, accessibilityLabel }: {
  title: string; onPress: () => void; ghost?: boolean; disabled?: boolean; loading?: boolean;
  style?: ViewStyle; accessibilityLabel?: string;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [s.btn, ghost && s.ghost, off && { opacity: 0.45 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={ghost ? colors.ink : colors.onGold} />
      ) : (
        <Text style={[s.btnText, ghost && { color: colors.ink }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function LinkText({ title, onPress, style }: { title: string; onPress: () => void; style?: TextStyle }) {
  return (
    <Text accessibilityRole="link" onPress={onPress} suppressHighlighting style={[s.link, style]}>{title}</Text>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View>
      <Text style={s.lbl}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.mute}
        selectionColor={colors.gold}
        {...props}
        style={[s.field, props.multiline && { minHeight: 110, textAlignVertical: 'top' }, props.style]}
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!on }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={3}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && { color: colors.onGold }]}>{label}</Text>
    </Pressable>
  );
}

/** A switch row: the whole row is tappable. */
export function ToggleRow({ on, onChange, children, label }: {
  on: boolean; onChange: (v: boolean) => void; children: React.ReactNode; label: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={() => onChange(!on)}
      style={s.toggleRow}
    >
      <View style={[s.tog, on && { backgroundColor: colors.gold }]}>
        <View style={[s.knob, on && { left: 22, backgroundColor: colors.onGold }]} />
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onPress} style={s.back} hitSlop={8}>
      <Text style={{ color: colors.soft, fontFamily: fonts.body, fontSize: 14 }}>‹ Back</Text>
    </Pressable>
  );
}

export function Progress({ step, of }: { step: number; of: number }) {
  return (
    <View style={s.prog} accessibilityLabel={`Step ${step} of ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={[s.progBar, i < step && { backgroundColor: colors.gold }]} />
      ))}
    </View>
  );
}

export function KV({ k, v }: { k: string; v: string }) {
  return (
    <View style={s.kv}>
      <Text style={[s.body, { color: colors.mute, fontSize: 14 }]}>{k}</Text>
      <Text style={[s.body, { fontFamily: fonts.medium, fontSize: 14, textAlign: 'right', maxWidth: '60%' }]}>{v}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  bottom: { paddingHorizontal: 22, paddingBottom: 12, paddingTop: 8, backgroundColor: colors.bg },
  h: { fontFamily: fonts.display, color: colors.ink },
  eb: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 2.4, textTransform: 'uppercase', color: colors.gold, marginBottom: 8 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.soft },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.mute, textAlign: 'center', marginTop: 12 },
  err: { fontFamily: fonts.body, color: colors.error, fontSize: 13, marginTop: 6 },
  lbl: { fontFamily: fonts.body, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.mute, marginTop: 18, marginBottom: 6 },
  field: {
    minHeight: 46, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 0,
    paddingHorizontal: 13, paddingVertical: 11, fontSize: 16, color: colors.ink, fontFamily: fonts.body,
  },
  btn: { minHeight: 50, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 0 },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  btnText: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.9, textTransform: 'uppercase', color: colors.onGold },
  link: { color: colors.soft, textDecorationLine: 'underline', fontFamily: fonts.body },
  chip: { borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, minHeight: TAP, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { fontFamily: fonts.body, fontSize: 13, color: colors.ink },
  toggleRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, minHeight: TAP },
  tog: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.line },
  knob: { position: 'absolute', top: 4, left: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.mute },
  back: { minHeight: TAP, justifyContent: 'center', alignSelf: 'flex-start', marginBottom: 4 },
  prog: { flexDirection: 'row', gap: 6, marginTop: 4, marginBottom: 18 },
  progBar: { flex: 1, height: 2, backgroundColor: colors.line },
  kv: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, gap: 12 },
});
