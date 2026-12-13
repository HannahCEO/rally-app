// The email sign-in link opens the app here. We finish the sign-in, then the app moves on by itself.
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Body, Button, Eyebrow, H2, Screen } from '../../components/ui.tsx';
import { completeFromUrl } from '../../lib/auth.ts';
import { supabase } from '../../lib/supabase.ts';
import { colors } from '../../lib/theme.ts';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const url = Linking.useLinkingURL();
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    (async () => {
      if (params.error_description) {
        done.current = true;
        setError('That link has expired or was already used. Ask for a new one.');
        return;
      }
      if (params.code) {
        done.current = true;
        const { error: e } = await supabase.auth.exchangeCodeForSession(params.code);
        if (e) setError('That link has expired or was already used. Ask for a new one.');
        return;
      }
      if (url) {
        done.current = true;
        const e = await completeFromUrl(url);
        if (e) setError(e);
      }
    })();
  }, [params.code, params.error_description, url]);

  if (error) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <Eyebrow>Sign in</Eyebrow>
        <H2>That link didn’t work</H2>
        <Body style={{ marginTop: 12, marginBottom: 24 }}>{error}</Body>
        <Button title="Back to start" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.gold} accessibilityLabel="Signing you in" />
    </View>
  );
}
