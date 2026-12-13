'use server';
// Everything an owner can change. Each action calls one database function, which checks the caller is an owner
// and writes the Activity log in the same step.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { approvalEmail, declineEmail, sendEmail } from '@/lib/email';
import { setFlash } from '@/lib/flash';
import { requireOwner } from '@/lib/owner';
import { createClient } from '@/lib/supabase/server';

export type ActionResult = { ok: boolean; message: string } | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

/** Show the result to the owner and refresh every page with the new data. */
async function done(ok: boolean, message: string): Promise<ActionResult> {
  await setFlash(ok, message);
  revalidatePath('/', 'layout');
  return { ok, message };
}

function friendly(message: string) {
  // Database messages written for owners are passed on; anything technical is replaced.
  const known = ['checklist', 'Already', 'own account', 'Owners can', 'not a member', 'Enter both prices', 'not found', 'under 21', 'not hidden', 'Only live', 'not about'];
  return known.some((k) => message.includes(k)) ? message : 'That didn’t work. Refresh the page and try again.';
}

export async function decideApplication(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireOwner();
  const decision = str(form, 'decision');
  if (!['approved', 'waitlisted', 'declined', 'pending'].includes(decision)) return done(false, 'Unknown decision');
  const checklist = {
    linkedin: form.get('linkedin') === 'on',
    age: form.get('age') === 'on',
    referred: form.get('referred') === 'on',
    city: form.get('city') === 'on',
  };
  const { data, error } = await supabase.rpc('owner_decide_application', {
    p_application: str(form, 'id'), p_decision: decision, p_note: str(form, 'note'), p_checklist: checklist,
  });
  if (error) return done(false, friendly(error.message));

  const row = Array.isArray(data) ? data[0] : data;
  const name = str(form, 'name');
  const verb = { approved: 'approved', waitlisted: 'waitlisted', declined: 'declined', pending: 'moved back to pending' }[decision];
  if ((decision === 'approved' || decision === 'declined') && row?.email) {
    const mail = decision === 'approved' ? approvalEmail(row.first_name) : declineEmail(row.first_name);
    const res = await sendEmail(row.email, mail.subject, mail.text);
    return res.sent
      ? done(true, `${name} ${verb}. Email sent.`)
      : done(true, `${name} ${verb}. No email was sent because ${res.reason}. Write to them yourself at ${row.email}.`);
  }
  return done(true, `${name} ${verb}.`);
}

export async function memberAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireOwner();
  const action = str(form, 'action');
  if (!action) return null;
  const { error } = await supabase.rpc('owner_member_action', { p_user: str(form, 'id'), p_action: action, p_note: str(form, 'note') });
  if (error) return done(false, friendly(error.message));
  const label = { warn: 'warning sent', suspend: 'suspended for 30 days', remove: 'removed from Rally', restore: 'membership restored' }[action] ?? 'done';
  return done(true, `${str(form, 'name')}: ${label}.`);
}

export async function setGatheringHidden(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireOwner();
  const hidden = str(form, 'hidden') === 'true';
  const { error } = await supabase.rpc('owner_set_gathering_hidden', { p_gathering: str(form, 'id'), p_hidden: hidden, p_note: str(form, 'note') });
  if (error) return done(false, friendly(error.message));
  return done(true, hidden ? 'Gathering hidden from members.' : 'Gathering restored.');
}

export async function resolveReport(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireOwner();
  const { error } = await supabase.rpc('owner_resolve_report', { p_report: str(form, 'id'), p_action: str(form, 'action'), p_note: str(form, 'note') });
  if (error) return done(false, friendly(error.message));
  return done(true, 'Report resolved. The member who reported it has been told it was reviewed.');
}

export async function setPrices(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireOwner();
  const monthly = parseInt(str(form, 'monthly'), 10);
  const annual = parseInt(str(form, 'annual'), 10);
  if (!(monthly > 0 && annual > 0)) return done(false, 'Enter both prices.');
  const { error } = await supabase.rpc('owner_set_prices', { p_monthly: monthly, p_annual: annual });
  if (error) return done(false, friendly(error.message));
  return done(true, 'Prices saved.');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
