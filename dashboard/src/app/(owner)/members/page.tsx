import { requireOwner } from '@/lib/owner';
import { monthYear } from '@/lib/format';
import { isFree } from '@/lib/revenue';
import { MembersTable, type MemberRow } from './MembersTable';

export default async function Members() {
  const { supabase } = await requireOwner();
  const [{ data: people }, { data: attended }, { data: hosted }] = await Promise.all([
    supabase.from('profiles').select('id, first_name, last_name, title, plan, free_until, status, is_owner, no_shows, created_at, suspended_until')
      .neq('status', 'applicant').order('first_name'),
    supabase.from('seats').select('user_id').eq('attended', true),
    supabase.from('gatherings').select('host'),
  ]);
  const count = (rows: { [k: string]: string }[] | null, key: string) => {
    const m = new Map<string, number>();
    (rows ?? []).forEach((r) => m.set(r[key], (m.get(r[key]) ?? 0) + 1));
    return m;
  };
  const went = count(attended, 'user_id');
  const hostedBy = count(hosted, 'host');
  const rows: MemberRow[] = (people ?? []).map((p) => ({
    id: p.id,
    name: `${p.first_name} ${p.last_name}`,
    title: p.title ?? '',
    plan: isFree(p) ? 'Free' : p.plan === 'annual' ? 'Annual' : p.plan === 'monthly' ? 'Monthly' : 'Not chosen',
    joined: monthYear(p.created_at),
    attended: went.get(p.id) ?? 0,
    noShows: p.no_shows,
    hosted: hostedBy.get(p.id) ?? 0,
    status: p.status === 'member' ? 'Active' : p.status === 'warned' ? 'Warned' : p.status === 'suspended' ? 'Suspended' : 'Removed',
    suspendedUntil: p.suspended_until,
    isOwner: p.is_owner,
  }));
  const active = rows.filter((r) => r.status === 'Active' || r.status === 'Warned');
  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Club</span>
          <h1 className="title">Members</h1>
          <p className="sub">{active.length} active · {active.filter((r) => r.plan === 'Annual').length} on annual plans · {active.filter((r) => r.plan === 'Free').length} free</p>
        </div>
      </div>
      <MembersTable rows={rows} />
    </>
  );
}
