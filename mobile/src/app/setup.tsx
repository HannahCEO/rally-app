// Shown only while the Supabase keys are missing from .env, so the owner knows what to do.
import { Body, Eyebrow, H2, Screen } from '../components/ui.tsx';

export default function Setup() {
  return (
    <Screen style={{ justifyContent: 'center' }}>
      <Eyebrow>Almost there</Eyebrow>
      <H2>Connect the database</H2>
      <Body style={{ marginTop: 14 }}>
        The app can’t find its Supabase keys. In the “mobile” folder, copy “.env.example” to a new file named “.env”,
        paste in your Supabase URL and anon key, then stop and restart “npx expo start”.
      </Body>
    </Screen>
  );
}
