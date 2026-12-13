// The 4-step membership application.
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import {
  BackButton, Body, Button, Chip, ErrorText, Eyebrow, Field, H2, KV, LinkText, Note, Progress, Screen, ToggleRow,
} from '../components/ui.tsx';
import { Draft, INTERESTS, checkDob, emptyDraft, stepValid } from '../lib/application.ts';
import { formatDobInput } from '../lib/age.ts';
import { loadDraft, saveDraft } from '../lib/draft.ts';
import { useSession } from '../lib/session.tsx';
import { colors, fonts } from '../lib/theme.ts';

export default function Apply() {
  const router = useRouter();
  const session = useSession();
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(1);
  const [d, setD] = useState<Draft>(emptyDraft);
  const firstLoad = useRef(true);

  useEffect(() => {
    loadDraft().then((v) => {
      setD(v.draft);
      setStep(session.submitError ? 4 : v.step);
      setLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save as they type, so leaving the app to open the email doesn't lose anything.
  useEffect(() => {
    if (!loaded) return;
    if (firstLoad.current) { firstLoad.current = false; return; }
    saveDraft({ draft: d, step, readyToSubmit: false });
  }, [d, step, loaded]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const ok = stepValid(step, d);

  const back = () => {
    if (step > 1) setStep(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const next = async () => {
    if (step < 4) { setStep(step + 1); return; }
    session.clearSubmitError();
    if (session.session) {
      await saveDraft({ draft: d, step, readyToSubmit: false });
      await session.submit();
    } else {
      // Not signed in yet: keep the application on the phone, confirm their email, then send it.
      await saveDraft({ draft: d, step, readyToSubmit: true });
      router.push({ pathname: '/sign-in', params: { reason: 'submit' } });
    }
  };

  if (!loaded) return <Screen><View /></Screen>;

  const dob = checkDob(d.dob);

  return (
    <Screen
      bottom={
        <>
          <Button title={step === 4 ? 'Submit application' : 'Continue'} onPress={next} disabled={!ok} loading={session.submitting} />
          <Note>Every application is reviewed by a person.</Note>
        </>
      }
    >
      <BackButton onPress={back} />
      <Eyebrow>Application · Step {step} of 4</Eyebrow>
      <Progress step={step} of={4} />

      {step === 1 && (
        <>
          <H2>Tell us who you are</H2>
          <Field label="First name" placeholder="First name" value={d.first} onChangeText={(v) => set('first', v)} autoComplete="given-name" textContentType="givenName" maxLength={60} />
          <Field label="Last name" placeholder="Last name" value={d.last} onChangeText={(v) => set('last', v)} autoComplete="family-name" textContentType="familyName" maxLength={60} />
          <Field label="What do you do" placeholder="Role and company" value={d.role} onChangeText={(v) => set('role', v)} maxLength={120} />
          <Field label="Where are you based" placeholder="City" value={d.city} onChangeText={(v) => set('city', v)} autoComplete="postal-address-locality" maxLength={80} />
          <Field
            label="Date of birth"
            placeholder="DD/MM/YYYY"
            keyboardType="number-pad"
            value={d.dob}
            onChangeText={(v) => set('dob', formatDobInput(v))}
            maxLength={10}
            error={dob.ok ? null : dob.error}
            accessibilityHint="Day, month and year. Rally members must be 21 or older."
          />
          <Field label="LinkedIn handle" placeholder="linkedin.com/in/handle" value={d.li} onChangeText={(v) => set('li', v)} autoCapitalize="none" autoCorrect={false} maxLength={120} />
          <Field label="Instagram handle (optional)" placeholder="@handle" value={d.ig} onChangeText={(v) => set('ig', v)} autoCapitalize="none" autoCorrect={false} maxLength={60} />
          <Field label="Who invited you (member name or code)" placeholder="Name or code" value={d.by} onChangeText={(v) => set('by', v)} maxLength={120} />
        </>
      )}

      {step === 2 && (
        <>
          <H2>What would you show up for?</H2>
          <Body style={{ marginTop: 10, marginBottom: 18 }}>Pick at least two. Hosts see these on your profile.</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {INTERESTS.map((i) => {
              const on = d.interests.includes(i);
              return (
                <Chip key={i} label={i} on={on}
                  onPress={() => set('interests', on ? d.interests.filter((x) => x !== i) : [...d.interests, i])} />
              );
            })}
          </View>
        </>
      )}

      {step === 3 && (
        <>
          <H2>In your own words</H2>
          <Field
            label="Why Rally, and what would you bring to a table?"
            placeholder="Two or three sentences"
            multiline
            value={d.note}
            onChangeText={(v) => set('note', v)}
            maxLength={1500}
          />
          <Note style={{ textAlign: 'left' }}>Read by a person, not a filter.</Note>
        </>
      )}

      {step === 4 && (
        <>
          <H2>Before you send</H2>
          <View style={{ marginTop: 14 }}>
            <KV k="Name" v={`${d.first.trim()} ${d.last.trim()}`} />
            <KV k="Role" v={d.role} />
            <KV k="City" v={d.city} />
            <KV k="Age" v={dob.ok ? String(dob.age) : '—'} />
            <KV k="LinkedIn" v={d.li} />
            <KV k="Invited by" v={d.by || 'None'} />
            <KV k="Interests" v={d.interests.join(', ')} />
          </View>
          <View style={{ marginTop: 6 }}>
            <ToggleRow label="I agree to the club rules" on={d.agreeRules} onChange={(v) => set('agreeRules', v)}>
              <Body style={{ fontSize: 14 }}>
                I agree to the club rules: show up when you say you will, and treat every table with discretion.
              </Body>
            </ToggleRow>
            <ToggleRow label="I accept the Terms of Service and Privacy Policy" on={d.agreeTerms} onChange={(v) => set('agreeTerms', v)}>
              <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.soft }}>
                I accept the <LinkText title="Terms of Service" onPress={() => router.push('/terms')} /> and{' '}
                <LinkText title="Privacy Policy" onPress={() => router.push('/terms')} />, including zero tolerance for harassment and abuse.
              </Text>
            </ToggleRow>
          </View>
          {session.submitError ? <ErrorText>{session.submitError}</ErrorText> : null}
        </>
      )}
    </Screen>
  );
}
