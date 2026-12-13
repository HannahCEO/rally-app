import { requireOwner } from '@/lib/owner';
import { when } from '@/lib/format';

export default async function Activity() {
  const { supabase } = await requireOwner();
  const { data } = await supabase.from('owner_log')
    .select('id, action, note, created_at, owner:profiles!owner_log_owner_fkey(first_name, last_name)')
    .order('created_at', { ascending: false }).limit(300);
  const rows = data ?? [];
  return (
    <>
      <div className="top">
        <div>
          <span className="eb">Owners</span>
          <h1 className="title">Activity log</h1>
          <p className="sub">Every owner decision, so you can all see who did what and why. It can’t be edited or deleted from the dashboard.</p>
        </div>
      </div>
      <div className="card">
        {rows.length ? (
          <ul className="log">
            {rows.map((l) => {
              const o = l.owner as unknown as { first_name: string; last_name: string } | null;
              return (
                <li key={l.id}>
                  <b>{o ? `${o.first_name} ${o.last_name}` : 'An owner'}</b> {l.action}
                  {l.note ? <div className="note">“{l.note}”</div> : null}
                  <time>{when(l.created_at)}</time>
                </li>
              );
            })}
          </ul>
        ) : <p className="note">No owner decisions yet.</p>}
      </div>
    </>
  );
}
