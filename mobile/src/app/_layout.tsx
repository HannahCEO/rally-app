import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Area, SessionProvider, areaFor, useSession } from '../lib/session.tsx';
import { colors } from '../lib/theme.ts';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Which screens each kind of visitor may be on, and where to send them otherwise.
const ALLOWED: Record<Exclude<Area, 'loading'>, string[]> = {
  setup: ['setup'],
  public: ['', 'apply', 'sign-in', 'invite', 'terms', 'auth'],
  apply: ['apply', 'terms'],
  status: ['status', 'terms', 'invite'],
  member: ['member', 'terms'],
};
const HOME: Record<Exclude<Area, 'loading'>, '/setup' | '/' | '/apply' | '/status' | '/member'> = {
  setup: '/setup', public: '/', apply: '/apply', status: '/status', member: '/member',
};

function Guard() {
  const session = useSession();
  const area = areaFor(session);
  const segments = useSegments();
  const router = useRouter();
  const first = (segments[0] as string | undefined) ?? '';

  useEffect(() => {
    if (area === 'loading') return;
    if (!ALLOWED[area].includes(first)) router.replace(HOME[area]);
  }, [area, first, router]);

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="sign-in" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="invite" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="terms" options={{ animation: 'slide_from_right' }} />
      </Stack>
      {area === 'loading' ? (
        <View style={[StyleSheet.absoluteFill, styles.loading]} accessibilityLabel="Loading">
          <ActivityIndicator color={colors.gold} />
        </View>
      ) : null}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    CormorantGaramond_500Medium, Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
  });
  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SessionProvider>
        <Guard />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
});
