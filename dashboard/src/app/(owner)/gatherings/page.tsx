import { ActionForm } from '@/components/ActionForm';
import { requireOwner } from '@/lib/owner';
import { nowMs, when } from '@/lib/format';
import { setGatheringHidden } from '../actions';

type Seat = { status: string; attended: boolean | null };

export default async function Gatherings() {
  const { supabase } = await requireOwner();
  const [{ data }, { data: reported }] = await Promise.all([
    supabase.from('gatherings')
      .select('id, title, type, starts_at, seats, status, host:profiles!gatherings_host_fkey(first_name, last_name), seat_rows:seats(status, attended)')
      .order('starts_at', { ascending: false }).limit(200),
    supabase.from('reports').select('subject_gathering').eq('status', 'open').not('subject_gathering', 'is', null),
  ]);
  const flagged = new Set((reported ?? []).map((r) => r.subject_gathering));
  const rows = data ?? [];
  const label = { live: 'Live', hidden: 'Hidden', cancelled: 'Cancelled', done: 'Done' } as const;

  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Club</span>
          <h1 className="title">Gatherings</h1>
          <p className="sub">Organized by members. Owners only step in for safety.</p>
        </div>
      </div>
      <div className="card scroll" style={{ padding: '4px 8px' }}>
        <table>
          <thead><tr><th>Gathering</th><th>Host</th><th>When</th><th>Seats</th><th>Requests</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((g) => {
              const seats = (g.seat_rows ?? []) as Seat[];
              const taken = seats.filter((s) => s.status === 'confirmed').length;
              const requests = seats.filter((s) => s.status === 'requested').length;
              const past = new Date(g.starts_at).getTime() < nowMs();
              const came = seats.filter((s) => s.attended).length;
              const host = g.host as unknown as { first_name: string; last_name: string } | null;
              const pct = past && taken ? came / taken : taken / g.seats;
              return (
                <tr key={g.id}>
                  <td><b style={{ fontWeight: 500 }}>{g.title}</b>{flagged.has(g.id) ? <span className="tag red" style={{ marginLeft: 8 }}>Reported</span> : null}<div className="note">{g.type}</div></td>
                  <td>{host ? `${host.first_name} ${host.last_name}` : '—'}</td>
                  <td>{when(g.starts_at)}</td>
                  <td>{past ? `${came} of ${taken} came` : `${taken} of ${g.seats}`}<div className="bar"><i style={{ width: `${Math.min(100, pct * 100)}%` }} /></div></td>
                  <td>{requests || '—'}</td>
                  <td><span className={`tag ${g.status === 'live' ? 'green' : g.status === 'hidden' ? 'red' : ''}`}>{label[g.status as keyof typeof label]}</span></td>
                  <td>
                    {g.status === 'live' || g.status === 'hidden' ? (
                      <ActionForm action={setGatheringHidden} confirm={g.status === 'live' ? `Hide “${g.title}” from members?` : undefined}>
                        <input type="hidden" name="id" value={g.id} />
                        <input type="hidden" name="hidden" value={g.status === 'live' ? 'true' : 'false'} />
                        {g.status === 'live'
                          ? <button className="btn red small">Hide</button>
                          : <button className="btn ghost small">Restore</button>}
                      </ActionForm>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length ? null : <div className="empty">No gatherings yet. Members start hosting in Phase 4.</div>}
      </div>
    </>
  );
}
