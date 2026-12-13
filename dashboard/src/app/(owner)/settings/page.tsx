import { ActionForm } from '@/components/ActionForm';
import { Avatar } from '@/components/Avatar';
import { requireOwner } from '@/lib/owner';
import { loadPrices } from '@/lib/revenue';
import { setPrices } from '../actions';

const RULES = [
  'Real, checkable profession (LinkedIn or a member referral)',
  '21 or older',
  'Lives or works in a Rally city',
  'Wants to meet people, not sell to them',
  'Same standard for every applicant, whoever they are',
];

export default async function Settings() {
  const { supabase } = await requireOwner();
  const [prices, { data: owners }, { data: cityRow }] = await Promise.all([
    loadPrices(supabase),
    supabase.from('profiles').select('id, first_name, last_name').eq('is_owner', true).order('first_name'),
    supabase.from('settings').select('value').eq('key', 'cities').maybeSingle(),
  ]);
  const cities = (cityRow?.value ?? []) as { name: string; status: string }[];
  const cityLabel: Record<string, [string, string]> = { live: ['Live', 'green'], soon: ['Opening soon', 'gold'], planned: ['Planned', ''] };
  return (
    <>
      <div className="top"><div><span className="eb">Owners</span><h1 className="title">Settings</h1></div></div>
      <div className="grid halves">
        <div className="card">
          <h3>Membership prices</h3>
          <ActionForm action={setPrices} confirm="Save the new prices? They show in the app for new members.">
            <div className="row wrap" style={{ alignItems: 'flex-end' }}>
              <label style={{ flex: 1 }}><span className="eb">Monthly (€)</span>
                <input className="f" name="monthly" inputMode="numeric" defaultValue={prices.monthly} required /></label>
              <label style={{ flex: 1 }}><span className="eb">Annual (€)</span>
                <input className="f" name="annual" inputMode="numeric" defaultValue={prices.annual} required /></label>
              <button className="btn">Save</button>
            </div>
          </ActionForm>
          <p className="note" style={{ marginTop: 10 }}>New prices apply to new members. The store prices must match: when subscriptions go live (Phase 8), you also change them in App Store Connect and Google Play.</p>
        </div>
        <div className="card">
          <h3>Owners</h3>
          {(owners ?? []).map((o) => (
            <div key={o.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <Avatar id={o.id} name={`${o.first_name} ${o.last_name}`} />
              <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>{o.first_name} {o.last_name}</b><div className="note">Full access</div></div>
            </div>
          ))}
          <p className="note" style={{ marginTop: 14 }}>To add an owner: they apply in the app first, then you set them as an owner by hand in Supabase (see the guide). Owners can never be made from the app.</p>
        </div>
        <div className="card">
          <h3>Review rules</h3>
          <p className="note">Shown on every application so all owners judge the same way.</p>
          <ul style={{ color: 'var(--soft)', paddingLeft: 18, margin: '10px 0 0', fontSize: 14 }}>
            {RULES.map((t) => <li key={t} style={{ marginBottom: 6 }}>{t}</li>)}
          </ul>
        </div>
        <div className="card">
          <h3>Cities</h3>
          {cities.map((c) => {
            const [l, cls] = cityLabel[c.status] ?? [c.status, ''];
            return (
              <div key={c.name} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <span>{c.name}</span><span className={`tag ${cls}`}>{l}</span>
              </div>
            );
          })}
          <p className="note" style={{ marginTop: 10 }}>Applicants from live and opening-soon cities pass the city check.</p>
        </div>
      </div>
    </>
  );
}
