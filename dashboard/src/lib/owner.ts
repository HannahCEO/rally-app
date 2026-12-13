import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';

export type Owner = { id: string; name: string };

/** The signed-in owner, or a redirect to sign in / the "owners only" page. */
export async function requireOwner() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect('/login');
  const { data: me } = await supabase.from('profiles').select('first_name, last_name, is_owner').eq('id', id).maybeSingle();
  if (!me?.is_owner) redirect('/login?denied=1');
  return { supabase, owner: { id, name: `${me.first_name} ${me.last_name}`.trim() } as Owner };
}
