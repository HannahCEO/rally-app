// Plain-language summary from the prototype. A lawyer must write the real Terms and Privacy Policy before launch.
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { BackButton, Body, Eyebrow, H2, Note, Screen } from '../components/ui.tsx';
import { colors } from '../lib/theme.ts';

const POINTS = [
  'Rally is a platform. Members create and run their own gatherings; Rally does not organize, host or supervise them.',
  'You must be 21 or older to join.',
  'Zero tolerance: harassment, threats, discrimination or abuse get you removed.',
  'Hosts are responsible for their own events, venues and guests.',
  'You take part in gatherings at your own risk.',
  'Show up when you say you will. Repeated no-shows can lose you your membership.',
  'We use your profile to review your application and show it to members. We never sell your data, and you can delete your account at any time.',
];

export default function Terms() {
  const router = useRouter();
  return (
    <Screen>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Eyebrow>Legal</Eyebrow>
      <H2>Terms and privacy</H2>
      <Note style={{ textAlign: 'left' }}>Plain-language summary. The full Terms of Service and Privacy Policy will be published before launch.</Note>
      <View style={{ marginTop: 8 }}>
        {POINTS.map((t) => (
          <Body key={t} style={{ fontSize: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>{t}</Body>
        ))}
      </View>
    </Screen>
  );
}
