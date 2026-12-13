import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { requireOwner } from '@/lib/owner';
import { ago, hoursSince, monthYear, when } from '@/lib/format';
import { resolveReport } from '../actions';

type Report = {
  id: string; reason: string; details: string | null; status: 'open' | 'resolved'; outcome: string | null;
  created_at: string; resolved_at: string | null; reporter_name: string | null; subject_user: string | null;
  subject_name: string | null; subject_status: string | null; subject_gathering: string | null;
  gathering_title: string | null; gathering_host_name: string | null; resolved_by_name: string | null;
};

const dueTag = (r: Report) => {
  if (r.status === 'resolved') return <span className="tag green">Done</span>;
  const h = hoursSince(r.created_at);
  if (h >= 24) return <span className="tag red">Overdue</span>;
  return <span className={`tag ${h >= 20 ? 'red' : 'gold'}`}>{h >= 20 ? 'Due soon' : `${h}h`}</span>;
};

export default async function Reports({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { supabase } = await requireOwner();
  const sp = await searchParams;
  const { data } = await supabase.rpc('owner_reports');
  const list = (data ?? []) as Report[];
  const r = list.find((x) => x.id === sp.id) ?? list[0];

  let history: string | null = null;
  if (r?.subject_user) {
    const [{ data: p }, { count: went }, { count: reports }] = await Promise.all([
      supabase.from('profiles').select('created_at, no_shows, status').eq('id', r.subject_user).maybeSingle(),
      supabase.from('seats').select('user_id', { count: 'exact', head: true }).eq('user_id', r.subject_user).eq('attended', true),
      supabase.from('reports').select('id', { count: 'exact', head: true }).eq('subject_user', r.subject_user),
    ]);
    if (p) history = `${r.subject_name} · joined ${monthYear(p.created_at)} · ${went ?? 0} gatherings · ${p.no_shows} no-shows · ${reports ?? 0} report${reports === 1 ? '' : 's'} · status ${p.status}`;
  }

  const about = r ? r.subject_name ?? (r.gathering_title ? `“${r.gathering_title}”` : 'A general problem') : '';
  const where = r ? (r.subject_gathering ? `Gathering · hosted by ${r.gathering_host_name ?? 'a member'}` : r.subject_user ? 'Member' : 'General') : '';

  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Trust and safety</span>
          <h1 className="title">Safety reports</h1>
          <p className="sub">Promise to members: a person reviews every report within 24 hours.</p>
        </div>
      </div>
      {list.length === 0 ? (
        <div className="card empty">No reports yet. When a member reports someone or something, it appears here.</div>
      ) : (
        <div className="split">
          <div className="list">
            {list.map((x) => (
              <Link key={x.id} href={`/reports?id=${x.id}`} className={`item ${x === r ? 'on' : ''}`}>
                <span style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>{x.reason}</b>
                  <small>{x.subject_name ?? x.gathering_title ?? 'General'} · {ago(x.created_at)}</small></span>
                {dueTag(x)}
              </Link>
            ))}
          </div>
          {r ? (
            <div className="card" key={r.id}>
              <div className="row wrap" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{r.reason}</h3>
                {r.status === 'open'
                  ? <span className={`tag ${hoursSince(r.created_at) >= 20 ? 'red' : 'gold'}`}>{hoursSince(r.created_at) >= 24 ? 'Overdue' : `${24 - hoursSince(r.created_at)} hours left`}</span>
                  : <span className="tag green">Resolved{r.resolved_by_name ? ` · ${r.resolved_by_name}` : ''}</span>}
              </div>
              <div className="kv">
                <span>About</span><b style={{ fontWeight: 500 }}>{about}</b>
                <span>Where</span><div>{where}</div>
                <span>Reported by</span><div>{r.reporter_name ?? 'A deleted account'}</div>
                <span>Received</span><div>{when(r.created_at)}</div>
              </div>
              {r.details ? (<><span className="eb">What they said</span><p style={{ color: 'var(--soft)', margin: '0 0 18px', whiteSpace: 'pre-wrap' }}>“{r.details}”</p></>) : null}
              {history ? (<><span className="eb">Member history</span><p className="note" style={{ margin: '0 0 18px' }}>{history}</p></>) : null}
              {r.status === 'open' ? (
                <ActionForm action={resolveReport}>
                  <input type="hidden" name="id" value={r.id} />
                  <label className="eb" htmlFor="rnote">Decision note</label>
                  <textarea id="rnote" name="note" maxLength={1000} placeholder="What you checked and why you decided" />
                  <div className="row wrap" style={{ marginTop: 14 }}>
                    {r.subject_user ? (
                      <>
                        <button className="btn ghost" name="action" value="warn">Send warning</button>
                        <button className="btn ghost" name="action" value="suspend">Suspend 30 days</button>
                        <button className="btn red" name="action" value="remove">Remove from Rally</button>
                      </>
                    ) : null}
                    {r.subject_gathering ? <button className="btn red" name="action" value="hide">Hide gathering</button> : null}
                    <button className="btn ghost" name="action" value="dismiss">No action needed</button>
                  </div>
                  <p className="note" style={{ marginTop: 10 }}>The person who reported gets a short update. The reported member is never told who reported them.</p>
                </ActionForm>
              ) : (
                <p className="note">Outcome: <b style={{ color: 'var(--ink)', fontWeight: 500 }}>{r.outcome}</b>{r.resolved_at ? ` · ${when(r.resolved_at)}` : ''}</p>
              )}
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
