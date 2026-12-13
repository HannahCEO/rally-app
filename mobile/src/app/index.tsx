// Welcome screen.
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Eyebrow, H1, LinkText, Note, Screen } from '../components/ui.tsx';
import { TAP, colors, fonts } from '../lib/theme.ts';

export default function Welcome() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient
        colors={['transparent', 'rgba(74,21,25,0.55)', colors.wine]}
        locations={[0.45, 0.85, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Screen style={{ backgroundColor: 'transparent' }}>
        <View style={st.top}>
          <View>
            <Eyebrow style={{ marginTop: 6 }}>Rally</Eyebrow>
            <View style={{ width: 34, height: 1, backgroundColor: colors.gold }} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign in" onPress={() => router.push('/sign-in')} style={st.signin}>
            <Text style={st.signinText}>Sign in</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1, minHeight: 80 }} />
        <H1>Good company, on the calendar.</H1>
        <Body style={{ marginTop: 18, marginBottom: 30, maxWidth: 300 }}>
          A private club for those who would rather show up. Lounges, courts, and the right table.
        </Body>
        <Button title="Apply for membership" onPress={() => router.push('/apply')} />
        <Button ghost title="I have an invite code" onPress={() => router.push('/invite')} style={{ marginTop: 10 }} />
        <Note style={{ marginTop: 16 }}>
          Already a member? <LinkText title="Sign in" onPress={() => router.push('/sign-in')} />
        </Note>
        <Eyebrow style={{ textAlign: 'center', color: colors.mute, marginTop: 10, fontSize: 10 }}>
          Invitation and review only
        </Eyebrow>
      </Screen>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  signin: { borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, minHeight: TAP, minWidth: TAP, justifyContent: 'center' },
  signinText: { fontFamily: fonts.body, color: colors.ink, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase' },
});
