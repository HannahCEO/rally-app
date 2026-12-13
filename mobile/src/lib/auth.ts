import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { supabase } from './supabase.ts';

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Where the email link sends people back to. In Expo Go this is an exp:// address. */
export function redirectUrl(): string {
  return Linking.createURL('auth/callback');
}

export async function sendMagicLink(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: redirectUrl(), shouldCreateUser: true },
  });
  return error ? friendlyAuthError(error.message) : null;
}

/** Finish sign-in from the link in the email. Returns an error message or null. */
export async function completeFromUrl(url: string): Promise<string | null> {
  const parsed = Linking.parse(url);
  const q = parsed.queryParams ?? {};
  const hash = new URLSearchParams(url.split('#')[1] ?? '');
  const errorDesc = (q.error_description as string) || hash.get('error_description');
  if (errorDesc) return 'That link has expired or was already used. Ask for a new one.';

  const code = q.code as string | undefined;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? 'That link has expired or was already used. Ask for a new one.' : null;
  }
  const access_token = hash.get('access_token');
  const refresh_token = hash.get('refresh_token');
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    return error ? 'We could not sign you in. Ask for a new link.' : null;
  }
  return null;
}

export type AppleName = { first: string; last: string };

/** Sign in with Apple (iPhone only). Returns the name Apple shares the first time, if any. */
export async function signInWithApple(): Promise<{ error: string | null; name?: AppleName }> {
  try {
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!cred.identityToken) return { error: 'Apple did not return a sign-in token. Try again.' };
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: cred.identityToken,
      nonce: rawNonce,
    });
    if (error) return { error: 'Sign in with Apple is not set up yet. Use the email link for now.' };
    const name = cred.fullName?.givenName
      ? { first: cred.fullName.givenName ?? '', last: cred.fullName.familyName ?? '' }
      : undefined;
    return { error: null, name };
  } catch (e: unknown) {
    const code = (e as { code?: string })?.code;
    if (code === 'ERR_REQUEST_CANCELED') return { error: null };
    return { error: 'Sign in with Apple did not work. Use the email link instead.' };
  }
}

function friendlyAuthError(msg: string): string {
  if (/rate|seconds/i.test(msg)) return 'Please wait a minute before asking for another link.';
  return 'We could not send the link. Check the address and try again.';
}
