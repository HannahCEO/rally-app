import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { signOut } from '../(owner)/actions';
import { createClient } from '@/lib/supabase/server';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Supabase's reasons, in plain words. Shown only on this owners-only page.
function explain(message: string) {
  if (/rate|seconds|too many/i.test(message)) return 'Supabase’s free email service has hit its limit of a few emails per hour. Use your password below, or try the link again in an hour.';
  if (/signups not allowed|not found|user/i.test(message)) return 'There is no Rally account with this email. Use the same email you applied with in the app.';
  if (/redirect/i.test(message)) return 'Supabase doesn’t allow this address yet. In Supabase, add http://localhost:3000/** under Authentication → URL Configuration → Redirect URLs.';
  return `Supabase said: ${message}`;
}

async function sendLink(form: FormData) {
  'use server';
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) redirect('/login?e=email');
  const h = await headers();
  const origin = h.get('origin') ?? `http://${h.get('host')}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: false },
  });
  if (error) redirect(`/login?why=${encodeURIComponent(explain(error.message))}`);
  redirect('/login?sent=1');
}

async function signInWithPassword(form: FormData) {
  'use server';
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!EMAIL_RE.test(email) || !password) redirect('/login?e=password');
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect(/rate|too many/i.test(error.message) ? '/login?e=wait' : '/login?e=password');
  }
  redirect('/');
}

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub && !sp.denied) redirect('/');

  return (
    <div className="center">
      <div className="box">
        <div style={{ padding: '0 0 22px' }}>
          <b style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 500, letterSpacing: '.08em', display: 'block' }}>RALLY</b>
          <span className="eb">Owners</span>
        </div>
        {sp.denied ? (
          <div className="card">
            <h3>Owners only</h3>
            <p className="note">This dashboard is only for Rally owners. Your account is not an owner account.</p>
            <form action={signOut}><button className="btn ghost">Sign out</button></form>
          </div>
        ) : sp.sent ? (
          <div className="card">
            <span className="eb">Check your inbox</span>
            <h3>We sent you a link</h3>
            <p className="note">Supabase accepted it and is sending the email. Check Spam and Promotions too. Open it on this computer. It expires in one hour.</p>
            <a className="btn ghost" href="/login">Back</a>
          </div>
        ) : (
          <>
            <form className="card" action={signInWithPassword}>
              <h3>Sign in</h3>
              <label className="eb" htmlFor="pw-email" style={{ marginTop: 8 }}>Email</label>
              <input className="f" id="pw-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
              <label className="eb" htmlFor="pw" style={{ marginTop: 12 }}>Password</label>
              <input className="f" id="pw" name="password" type="password" autoComplete="current-password" required />
              <button className="btn" style={{ marginTop: 14, width: '100%' }}>Sign in</button>
              {sp.e === 'password' ? <p className="dn note">That email and password don’t match. Check both, or set your password again in Supabase (see the guide).</p> : null}
              {sp.e === 'wait' ? <p className="dn note">Too many tries. Wait a few minutes and try again.</p> : null}
            </form>

            <form className="card" action={sendLink} style={{ marginTop: 16 }}>
              <span className="eb">Or get a link by email</span>
              <label className="eb" htmlFor="email" style={{ marginTop: 8, color: 'var(--mute)' }}>Email</label>
              <input className="f" id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
              <button className="btn ghost" style={{ marginTop: 14, width: '100%' }}>Email me a sign-in link</button>
              {sp.e === 'email' ? <p className="dn note">Enter a valid email.</p> : null}
              {sp.e === 'link' ? <p className="dn note">That link has expired or was already used. Ask for a new one.</p> : null}
              {sp.why ? <p className="dn note">{sp.why}</p> : null}
            </form>
            <p className="note" style={{ marginTop: 14 }}>For Rally owners only.</p>
          </>
        )}
      </div>
    </div>
  );
}
