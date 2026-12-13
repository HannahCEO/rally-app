import Link from 'next/link';
import { requireOwner } from '@/lib/owner';
import { ago, daysSince, eur, greeting, hoursSince, nowMs, plural, when } from '@/lib/format';
import { loadPrices, monthlyRevenue } from '@/lib/revenue';

export default async function Overview() {
  const { supabase } = await requireOwner();
  const weekAhead = new Date(nowMs() + 7 * 86_400_000).toISOString();
  const now = new Date().toISOString();
  const [members, apps, reports, upcoming, done, log, prices] = await Promise.all([
    supabase.from('profiles').select('id, first_name, last_name, status, plan, free_until, no_shows, created_at').in('status', ['member', 'warned']),
    supabase.from('applications').select('created_at').eq('status', 'pending').order('created_at'),
    supabase.from('reports').select('id, reason, created_at').eq('status', 'open').order('created_at'),
    supabase.from('gatherings').select('id, title, starts_at, seats, seats_rel:seats(status)').eq('status', 'live').gte('starts_at', now).lte('starts_at', weekAhead).order('starts_at'),
    supabase.from('seats').select('attended, gatherings!inner(status, starts_at)').eq('status', 'confirmed').lt('gatherings.starts_at', now).not('attended', 'is', null),
    supabase.from('owner_log').select('id, action, note, created_at, owner:profiles!owner_log_owner_fkey(first_name, last_name)').order('created_at', { ascending: false }).limit(6),
    loadPrices(supabase),
  ]);

  const active = members.data ?? [];
  const pending = apps.data ?? [];
  const open = reports.data ?? [];
  const week = upcoming.data ?? [];
  const attendedRows = done.data ?? [];
  const showRate = attendedRows.length ? Math.round((100 * attendedRows.filter((s) => s.attended).length) / attendedRows.length) : null;
  const taken = week.reduce((n, g) => n + (g.seats_rel ?? []).filter((s: { status: string }) => s.status === 'confirmed').length, 0);
  const newThisMonth = active.filter((m) => daysSince(m.created_at) <= 30).length;
  const rev = monthlyRevenue(active, prices);

  const attention: { key: string; title: string; detail: string; bad?: boolean }[] = [
    ...open.map((r) => {
      const h = hoursSince(r.created_at);
      return { key: r.id, title: r.reason, detail: h >= 20 ? (h >= 24 ? `Overdue by ${h - 24} hours` : `Due in ${24 - h} hours`) : ago(r.created_at), bad: h >= 20 };
    }),
    ...active.filter((m) => m.no_shows >= 3).map((m) => ({ key: m.id, title: `${m.first_name} ${m.last_name} has ${m.no_shows} no-shows`, detail: 'Consider a warning' })),
    ...week.filter((g) => (g.seats_rel ?? []).filter((s: { status: string }) => s.status === 'confirmed').length / g.seats < 0.5)
      .map((g) => ({ key: g.id, title: `${g.title} is under half full`, detail: when(g.starts_at) })),
  ];

  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Milan · this week</span>
          <h1 className="title">{greeting()}</h1>
          <p className="sub">{plural(pending.length, 'application')} and {plural(open.length, 'report')} are waiting for an owner.</p>
        </div>
        <div className="row">
          <Link className="btn" href="/applications">Review applications</Link>
          <Link className="btn ghost" href="/reports">Open reports</Link>
        </div>
      </div>
      <div className="grid kpis">
        <Kpi n={String(active.length)} l="Active members" d={newThisMonth ? `+${newThisMonth} this month` : 'None new this month'} c={newThisMonth ? 'up' : ''} />
        <Kpi n={eur(rev.total)} l="Monthly recurring revenue" d="Estimate until subscriptions go live" />
        <Kpi n={String(week.length)} l="Gatherings this week" d={`${plural(taken, 'seat')} taken`} />
        <Kpi n={showRate === null ? '—' : `${showRate}%`} l="Show-up rate" d={showRate === null ? 'No past gatherings yet' : 'Past gatherings'} />
        <Kpi n={String(pending.length)} l="Applications waiting" d={pending.length ? `Oldest: ${plural(daysSince(pending[0].created_at), 'day')}` : 'All caught up'} c={pending.length ? 'dn' : ''} />
        <Kpi n={String(open.length)} l="Open safety reports" d="Reply within 24 hours" c={open.length ? 'dn' : ''} />
      </div>
      <div className="grid halves" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Needs attention</h3>
          {attention.length ? (
            <ul className="log">
              {attention.map((a) => (
                <li key={a.key}><b>{a.title}</b><time className={a.bad ? 'dn' : ''}>{a.detail}</time></li>
              ))}
            </ul>
          ) : <p className="note">Nothing needs you right now.</p>}
        </div>
        <div className="card">
          <h3>Recent activity</h3>
          {(log.data ?? []).length ? (
            <ul className="log">
              {(log.data ?? []).map((l) => {
                const o = l.owner as unknown as { first_name: string; last_name: string } | null;
                return <li key={l.id}><b>{o ? `${o.first_name} ${o.last_name}` : 'An owner'}</b> {l.action}<time>{when(l.created_at)}</time></li>;
              })}
            </ul>
          ) : <p className="note">No owner decisions yet.</p>}
          <Link className="note" href="/activity">See the full activity log ›</Link>
        </div>
      </div>
    </>
  );
}

function Kpi({ n, l, d, c = '' }: { n: string; l: string; d: string; c?: string }) {
  return <div className="kpi"><div className="n">{n}</div><div className="l">{l}</div><div className={`d ${c}`}>{d}</div></div>;
}
