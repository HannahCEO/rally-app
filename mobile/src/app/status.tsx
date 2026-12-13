// What applicants (and paused members) see until an owner decides.
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Eyebrow, H2, LinkText, Note } from '../components/ui.tsx';
import { useSession } from '../lib/session.tsx';
import { colors, fonts } from '../lib/theme.ts';

const COPY = {
  pending: {
    eb: 'Application received',
    title: 'We will be in touch',
    body: 'Every application is read by a person. Most members hear back within five days.',
  },
  waitlisted: {
    eb: 'Application reviewed',
    title: 'You are on the waitlist',
    body: 'We keep tables small, so we open seats slowly. We will write to you as soon as there is room.',
  },
  declined: {
    eb: 'Application reviewed',
    title: 'Thank you for applying',
    body: 'We are not able to offer membership at this time. We appreciate your interest in Rally.',
  },
  suspended: {
    eb: 'Membership',
    title: 'Your membership is paused',
    body: 'Your membership is paused for now. If you have questions, write to us at the support address in our email.',
  },
  removed: {
    eb: 'Membership',
    title: 'Your membership has ended',
    body: 'Your Rally membership is no longer active.',
  },
} as const;

export default function Status() {
  const router = useRouter();
  const s = useSession();
  const [refreshing, setRefreshing] = useState(false);
  const key: keyof typeof COPY =
    s.profileStatus === 'suspended' || s.profileStatus === 'removed'
      ? s.profileStatus
      : s.applicationStatus === 'waitlisted' || s.applicationStatus === 'declined'
        ? s.applicationStatus
        : 'pending';
  const c = COPY[key];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await s.refresh();
    setRefreshing(false);
  }, [s]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={['transparent', colors.wine]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={st.wrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        >
          <View style={st.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text style={st.markText}>R</Text>
          </View>
          <Eyebrow style={{ textAlign: 'center' }}>{c.eb}</Eyebrow>
          <H2 style={{ fontSize: 40, lineHeight: 44, textAlign: 'center' }}>{c.title}</H2>
          <Body style={{ textAlign: 'center', marginTop: 14, marginBottom: 30 }}>{c.body}</Body>
          {key === 'pending' ? (
            <Button ghost title="I have an invite code" onPress={() => router.push('/invite')} />
          ) : null}
          <Note style={{ marginTop: 24 }}>
            Pull down to check again · <LinkText title="Sign out" onPress={s.signOut} />
          </Note>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 24 },
  mark: {
    width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderColor: colors.gold,
    alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: 18,
  },
  markText: { fontFamily: fonts.display, color: colors.gold, fontSize: 28 },
});
