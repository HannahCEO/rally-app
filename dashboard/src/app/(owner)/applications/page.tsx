import Link from 'next/link';
import { Avatar } from '@/components/Avatar';
import { requireOwner } from '@/lib/owner';
import { ago, daysSince, when } from '@/lib/format';
import { Review } from './Review';

export type App = {
  id: string; user_id: string; email: string | null; first_name: string; last_name: string; title: string | null;
  city: string; age: number; linkedin: string | null; instagram: string | null; invited_by: string | null;
  interests: string[]; note: string; status: 'pending' | 'approved' | 'waitlisted' | 'declined';
  checklist: Record<string, boolean> | null; decided_by_name: string | null; decided_at: string | null; created_at: string;
};

const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Declined'], ['waitlisted', 'Waitlisted']] as const;

export default async function Applications({ searchParams }: { searchParams: Promise<{ tab?: string; id?: string }> }) {
  const { supabase } = await requireOwner();
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab! : 'pending';
  const [{ data }, { data: cityRow }] = await Promise.all([
    supabase.rpc('owner_applications'),
    supabase.from('settings').select('value').eq('key', 'cities').maybeSingle(),
  ]);
  const all = (data ?? []) as App[];
  const list = all.filter((a) => a.status === tab);
  if (tab !== 'pending') list.sort((a, b) => (b.decided_at ?? '').localeCompare(a.decided_at ?? ''));
  const a = list.find((x) => x.id === sp.id) ?? list[0];
  const cities = ((cityRow?.value ?? []) as { name: string; status: string }[])
    .filter((c) => c.status === 'live' || c.status === 'soon').map((c) => c.name.toLowerCase());

  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Membership</span>
          <h1 className="title">Applications</h1>
          <p className="sub">Same review standard for every applicant. Every owner can see every decision.</p>
        </div>
        <div className="chips">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`/applications?tab=${k}`} className={`chip ${tab === k ? 'on' : ''}`}>
              {label} ({all.filter((x) => x.status === k).length})
            </Link>
          ))}
        </div>
      </div>
      <div className="split">
        <div className="list">
          {list.length ? list.map((x) => (
            <Link key={x.id} href={`/applications?tab=${tab}&id=${x.id}`} className={`item ${x === a ? 'on' : ''}`}>
              <Avatar id={x.user_id} name={`${x.first_name} ${x.last_name}`} />
              <span style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>{x.first_name} {x.last_name}, {x.age}</b><small>{x.title}</small></span>
              <small>{daysSince(x.created_at)}d</small>
            </Link>
          )) : <div className="empty">Nothing here.</div>}
        </div>
        {a ? (
          <div className="card" key={a.id}>
            <div className="row wrap" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <Avatar id={a.user_id} name={`${a.first_name} ${a.last_name}`} />
                <div><h3 style={{ margin: 0 }}>{a.first_name} {a.last_name}, {a.age}</h3><small className="note">Applied {ago(a.created_at)}</small></div>
              </div>
              <span className={`tag ${a.status === 'approved' ? 'green' : a.status === 'declined' ? 'red' : 'gold'}`}>
                {a.status}{a.decided_by_name && a.status !== 'pending' ? ` · ${a.decided_by_name}` : ''}
              </span>
            </div>
            <div className="kv">
              <span>Role</span><b style={{ fontWeight: 500 }}>{a.title || '—'}</b>
              <span>City</span><div>{a.city}</div>
              <span>Email</span><div>{a.email ?? '—'}</div>
              <span>LinkedIn</span>
              <div>{a.linkedin ? <a href={`https://www.linkedin.com/in/${encodeURIComponent(a.linkedin)}`} target="_blank" rel="noopener noreferrer">linkedin.com/in/{a.linkedin} ↗</a> : <span className="dn">Not given</span>}</div>
              {a.instagram ? (<><span>Instagram</span><div><a href={`https://www.instagram.com/${encodeURIComponent(a.instagram)}`} target="_blank" rel="noopener noreferrer">@{a.instagram} ↗</a></div></>) : null}
              <span>Invited by</span><div>{a.invited_by || 'None'}</div>
              <span>Interests</span><div>{a.interests.map((i) => <span key={i} className="tag" style={{ margin: '0 6px 6px 0' }}>{i}</span>)}</div>
              {a.decided_at ? (<><span>Decided</span><div>{when(a.decided_at)}</div></>) : null}
            </div>
            <span className="eb" style={{ marginTop: 6 }}>In their own words</span>
            <p style={{ color: 'var(--soft)', margin: '0 0 18px', whiteSpace: 'pre-wrap' }}>“{a.note}”</p>
            <Review
              id={a.id}
              name={`${a.first_name} ${a.last_name}`}
              status={a.status}
              over21={a.age >= 21}
              hasLinkedin={Boolean(a.linkedin)}
              hasReferral={Boolean(a.invited_by)}
              inCity={cities.includes(a.city.trim().toLowerCase())}
              saved={a.checklist}
            />
          </div>
        ) : <div className="card empty">Pick an application.</div>}
      </div>
    </>
  );
}
