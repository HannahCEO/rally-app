import { requireOwner } from '@/lib/owner';
import { eur, when } from '@/lib/format';
import { isFree, loadPrices, monthlyRevenue } from '@/lib/revenue';

export default async function Revenue() {
  const { supabase } = await requireOwner();
  const [{ data }, prices] = await Promise.all([
    supabase.from('profiles').select('id, first_name, last_name, title, plan, free_until, status').in('status', ['member', 'warned']),
    loadPrices(supabase),
  ]);
  const members = data ?? [];
  const rev = monthlyRevenue(members, prices);
  const paying = rev.annual + rev.monthly;
  const free = members.filter((m) => isFree(m));
  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Business</span>
          <h1 className="title">Revenue</h1>
          <p className="sub">Prices: {eur(prices.monthly)} a month or {eur(prices.annual)} a year. Change them in Settings.</p>
        </div>
      </div>
      <p className="note" style={{ margin: '-14px 0 22px' }}>
        Estimated from members’ plans and today’s prices. Real payment figures from the App Store and Google Play arrive with subscriptions (Phase 8).
      </p>
      <div className="grid kpis">
        <Kpi n={eur(rev.total)} l="Monthly recurring revenue" />
        <Kpi n={eur(rev.total * 12)} l="Yearly run rate" />
        <Kpi n={`${rev.annual} / ${rev.monthly}`} l="Annual / monthly members" />
        <Kpi n={paying ? eur(rev.total / paying) : '—'} l="Average per paying member each month" />
        <Kpi n={String(rev.free)} l="Free memberships" />
        <Kpi n={String(rev.noPlan)} l="Approved, plan not chosen yet" />
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Free memberships</h3>
        <p className="note">Tracked separately from paying members. Granting them from the dashboard arrives with subscriptions (Phase 8).</p>
        {free.length ? (
          <table><thead><tr><th>Member</th><th>Free until</th></tr></thead><tbody>
            {free.map((m) => <tr key={m.id}><td>{m.first_name} {m.last_name}<div className="note">{m.title}</div></td><td>{m.free_until ? when(m.free_until) : 'No end date'}</td></tr>)}
          </tbody></table>
        ) : <p className="note">None yet.</p>}
      </div>
      <p className="note" style={{ marginTop: 12 }}>App Store and Google Play fees aren’t taken off these figures. They usually keep 15% for small businesses.</p>
    </>
  );
}

function Kpi({ n, l }: { n: string; l: string }) {
  return <div className="kpi"><div className="n">{n}</div><div className="l">{l}</div></div>;
}
