'use client';
// Search and filter happen here in the browser, so names never go into the page address.
import { useState } from 'react';
import { ActionForm } from '@/components/ActionForm';
import { avatarColor, initials, when } from '@/lib/format';
import { memberAction } from '../actions';

export type MemberRow = {
  id: string; name: string; title: string; plan: string; joined: string; attended: number; noShows: number; hosted: number;
  status: 'Active' | 'Warned' | 'Suspended' | 'Removed'; suspendedUntil: string | null; isOwner: boolean;
};

const STATUSES = ['All', 'Active', 'Warned', 'Suspended', 'Removed'] as const;

export function MembersTable({ rows }: { rows: MemberRow[] }) {
  const [q, setQ] = useState('');
  const [st, setSt] = useState<(typeof STATUSES)[number]>('All');
  const ql = q.trim().toLowerCase();
  const list = rows.filter((m) => (st === 'All' || m.status === st) && (!ql || `${m.name} ${m.title}`.toLowerCase().includes(ql)));

  return (
    <>
      <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <input className="f" style={{ maxWidth: 420 }} placeholder="Search members by name or role" value={q}
          onChange={(e) => setQ(e.target.value)} aria-label="Search members" autoComplete="off" />
        <div className="chips">
          {STATUSES.map((s) => (
            <button key={s} type="button" className={`chip ${st === s ? 'on' : ''}`} onClick={() => setSt(s)} aria-pressed={st === s}>{s}</button>
          ))}
        </div>
      </div>
      <div className="card scroll" style={{ padding: '4px 8px' }}>
        <table>
          <thead><tr><th>Member</th><th>Plan</th><th>Joined</th><th>Went</th><th>No-shows</th><th>Hosted</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map((m) => (
              <tr key={m.id}>
                <td>
                  <div className="row">
                    <div className="av" style={{ background: avatarColor(m.id) }} aria-hidden="true">{initials(m.name)}</div>
                    <div><b style={{ fontWeight: 500 }}>{m.name}</b>{m.isOwner ? <span className="tag gold" style={{ marginLeft: 8 }}>Owner</span> : null}<div className="note">{m.title}</div></div>
                  </div>
                </td>
                <td>{m.plan}</td>
                <td>{m.joined}</td>
                <td>{m.attended}</td>
                <td className={m.noShows >= 3 ? 'dn' : ''}>{m.noShows}</td>
                <td>{m.hosted}</td>
                <td>
                  <span className={`tag ${m.status === 'Active' ? 'green' : m.status === 'Removed' ? 'red' : 'gold'}`}>{m.status}</span>
                  {m.status === 'Suspended' && m.suspendedUntil ? <div className="note">until {when(m.suspendedUntil)}</div> : null}
                </td>
                <td>{m.isOwner ? null : <MemberActions m={m} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length ? null : <div className="empty">{rows.length ? 'No members match.' : 'No members yet. Approved applicants appear here.'}</div>}
      </div>
    </>
  );
}

function MemberActions({ m }: { m: MemberRow }) {
  const [action, setAction] = useState('');
  const confirmText: Record<string, string> = {
    warn: `Send ${m.name} a warning? They will see a note from the Rally team.`,
    suspend: `Suspend ${m.name} for 30 days? They lose access until then.`,
    remove: `Remove ${m.name} from Rally? They lose access. You can restore them later.`,
    restore: `Restore ${m.name}’s membership?`,
  };
  return (
    <ActionForm action={memberAction} confirm={action ? confirmText[action] : undefined}>
      <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
      <input type="hidden" name="id" value={m.id} />
      <input type="hidden" name="name" value={m.name} />
      <select className="f" style={{ width: 'auto', padding: 6 }} name="action" value={action}
        onChange={(e) => setAction(e.target.value)} aria-label={`Action for ${m.name}`}>
        <option value="">Action</option>
        {m.status !== 'Removed' ? <option value="warn">Send warning</option> : null}
        {m.status !== 'Removed' && m.status !== 'Suspended' ? <option value="suspend">Suspend 30 days</option> : null}
        {m.status !== 'Active' ? <option value="restore">Restore</option> : null}
        {m.status !== 'Removed' ? <option value="remove">Remove</option> : null}
      </select>
      <button className="btn ghost small" disabled={!action}>Apply</button>
      </div>
    </ActionForm>
  );
}
