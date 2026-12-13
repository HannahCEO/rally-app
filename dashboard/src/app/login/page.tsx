import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { signOut } from '../(owner)/actions';
import { createClient } from '@/lib/supabase/server';

async function sendLink(form: FormData) {
  'use server';
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect('/login?e=email');
  const h = await headers();
  const origin = h.get('origin') ?? `http://${h.get('host')}`;
  const supabase = await createClient();
  // Only existing accounts can get a link: owners are people who already exist in Rally.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: false },
  });
  redirect(error && /rate|seconds/i.test(error.message) ? '/login?e=wait' : '/login?sent=1');
}

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  if (signedIn && !sp.denied) redirect('/');

  return (
    <div className="center">
      <div className="box">
        <div className="brand" style={{ padding: '0 0 22px' }}>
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
            <p className="note">If this email belongs to a Rally account, a sign-in link is on its way. Open it on this computer. It expires in one hour.</p>
            <a className="btn ghost" href="/login">Use a different email</a>
          </div>
        ) : (
          <form className="card" action={sendLink}>
            <h3>Sign in</h3>
            <label className="eb" htmlFor="email" style={{ marginTop: 8 }}>Email</label>
            <input className="f" id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
            <button className="btn" style={{ marginTop: 14, width: '100%' }}>Email me a sign-in link</button>
            {sp.e === 'email' ? <p className="dn note">Enter a valid email.</p> : null}
            {sp.e === 'wait' ? <p className="dn note">Please wait a minute before asking for another link.</p> : null}
            {sp.e === 'link' ? <p className="dn note">That link has expired or was already used. Ask for a new one.</p> : null}
            <p className="note" style={{ marginTop: 14 }}>No password needed. For Rally owners only.</p>
          </form>
        )}
      </div>
    </div>
  );
}
