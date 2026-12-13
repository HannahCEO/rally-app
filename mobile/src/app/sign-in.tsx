// Sign-in sheet: Sign in with Apple (iPhone) or an email link. No passwords.
import * as AppleAuthentication from 'expo-apple-authentication';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Sheet } from '../components/Sheet.tsx';
import { Body, Button, ErrorText, Eyebrow, Field, H2, LinkText, Note } from '../components/ui.tsx';
import { EMAIL_RE, sendMagicLink, signInWithApple } from '../lib/auth.ts';
import { loadDraft, saveDraft } from '../lib/draft.ts';
import { colors, fonts } from '../lib/theme.ts';

export default function SignIn() {
  const router = useRouter();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const forSubmit = reason === 'submit';
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appleOk, setAppleOk] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleOk).catch(() => {});
  }, []);

  const close = async () => {
    if (forSubmit) {
      // They backed out: don't send the application automatically later.
      const stored = await loadDraft();
      await saveDraft({ ...stored, readyToSubmit: false });
    }
    router.back();
  };

  const send = async () => {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) { setError('Enter a valid email'); return; }
    setBusy(true);
    const err = await sendMagicLink(email);
    setBusy(false);
    if (err) setError(err);
    else setSentTo(email.trim());
  };

  const apple = async () => {
    setError(null);
    setBusy(true);
    const res = await signInWithApple();
    setBusy(false);
    if (res.error) { setError(res.error); return; }
    if (res.name) {
      const stored = await loadDraft();
      if (!stored.draft.first) {
        await saveDraft({ ...stored, draft: { ...stored.draft, first: res.name.first, last: res.name.last } });
      }
    }
    // The app moves on by itself once Supabase confirms the sign-in.
  };

  if (sentTo) {
    return (
      <Sheet onClose={close}>
        <Eyebrow>Check your inbox</Eyebrow>
        <H2 style={{ fontSize: 30 }}>We sent you a link</H2>
        <Body style={{ marginTop: 10, marginBottom: 18 }}>
          Tap the link we sent to <Text style={{ color: colors.ink, fontFamily: fonts.medium }}>{sentTo}</Text>
          {forSubmit ? ' and your application is sent.' : ' to sign in.'} Open it on this phone. It expires in one hour.
        </Body>
        <Button ghost title="Use a different email" onPress={() => setSentTo(null)} />
      </Sheet>
    );
  }

  return (
    <Sheet onClose={close}>
      <Eyebrow>{forSubmit ? 'One last step' : 'Welcome back'}</Eyebrow>
      <H2 style={{ fontSize: 30, marginBottom: forSubmit ? 8 : 16 }}>{forSubmit ? 'Confirm your email' : 'Sign in to Rally'}</H2>
      {forSubmit ? (
        <Body style={{ marginBottom: 16 }}>We send your application as soon as you are signed in. This is how we reach you with our answer.</Body>
      ) : null}
      {appleOk ? (
        <>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={0}
            style={{ height: 50, width: '100%' }}
            onPress={apple}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
            <Text style={{ color: colors.mute, fontSize: 12, fontFamily: fonts.body }}>or</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          </View>
        </>
      ) : null}
      <Field
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
      />
      <Button ghost title="Email me a sign-in link" onPress={send} loading={busy} style={{ marginTop: 12 }} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      {forSubmit ? (
        <Note>No password needed.</Note>
      ) : (
        <Note>
          No password needed. Not a member yet? <LinkText title="Apply" onPress={() => router.replace('/apply')} />
        </Note>
      )}
    </Sheet>
  );
}
