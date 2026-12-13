// Invite codes are not in scope yet (CLAUDE.md): the owner will decide the rules.
import { useRouter } from 'expo-router';
import { Sheet } from '../components/Sheet.tsx';
import { Body, Button, Eyebrow, H2 } from '../components/ui.tsx';
import { useSession } from '../lib/session.tsx';

export default function Invite() {
  const router = useRouter();
  const { session } = useSession();
  return (
    <Sheet onClose={() => router.back()}>
      <Eyebrow>Invite code</Eyebrow>
      <H2 style={{ fontSize: 30 }}>Invite codes are coming soon</H2>
      <Body style={{ marginTop: 10, marginBottom: 18 }}>
        For now, apply and put the name or code of the member who invited you in your application. We will see it.
      </Body>
      {session ? (
        <Button title="Close" onPress={() => router.back()} />
      ) : (
        <>
          <Button title="Apply for membership" onPress={() => router.replace('/apply')} />
          <Button ghost title="Close" onPress={() => router.back()} style={{ marginTop: 10 }} />
        </>
      )}
    </Sheet>
  );
}
