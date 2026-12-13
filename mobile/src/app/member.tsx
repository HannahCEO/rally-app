// Approved members land here. Plan choice and profile setup arrive in Phase 3.
import { Body, Button, Eyebrow, H2, Note, Screen } from '../components/ui.tsx';
import { useSession } from '../lib/session.tsx';

export default function Member() {
  const s = useSession();
  return (
    <Screen style={{ justifyContent: 'center' }}>
      <Eyebrow>Welcome to Rally</Eyebrow>
      <H2>{s.firstName ? `You’re in, ${s.firstName}.` : 'You’re in.'}</H2>
      <Body style={{ marginTop: 14, marginBottom: 30 }}>
        Your application was approved. Choosing your membership and setting up your profile come next.
      </Body>
      <Button ghost title="Sign out" onPress={s.signOut} />
      <Note>Phase 3 adds the plan and profile screens here.</Note>
    </Screen>
  );
}
