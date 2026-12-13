'use client';
// The review checklist and decision buttons. Approve stays locked until every checklist item is ticked.
import { useState } from 'react';
import { ActionForm } from '@/components/ActionForm';
import { decideApplication } from '../actions';

type Props = {
  id: string; name: string; status: string; over21: boolean; hasLinkedin: boolean; hasReferral: boolean; inCity: boolean;
  saved: Record<string, boolean> | null;
};

export function Review(p: Props) {
  const [c, setC] = useState({
    linkedin: p.saved?.linkedin ?? false,
    age: p.over21,
    referred: p.saved?.referred ?? false,
    city: p.saved?.city ?? p.inCity,
  });
  const all = c.linkedin && c.age && c.referred && c.city;
  const items: [keyof typeof c, string, string][] = [
    ['linkedin', 'LinkedIn checked', p.hasLinkedin ? 'Open their profile above and check it is real' : 'No LinkedIn given'],
    ['age', '21 or older', p.over21 ? 'From their date of birth' : 'Under 21: can’t be approved'],
    ['referred', 'Referred by a member', p.hasReferral ? 'Check the name above is a real member' : 'Nobody named'],
    ['city', 'Lives or works in a Rally city', p.inCity ? 'Their city is a Rally city' : 'Their city is not open yet'],
  ];
  const decided = p.status !== 'pending';

  return (
    <ActionForm action={decideApplication}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="name" value={p.name} />
      <span className="eb">Checklist</span>
      <div style={{ marginBottom: 16 }}>
        {items.map(([k, label, hint]) => (
          <label key={k} className="check">
            <input
              type="checkbox" name={k} checked={c[k]} disabled={k === 'age' || decided}
              onChange={(e) => setC({ ...c, [k]: e.target.checked })}
            />
            {k === 'age' && c.age ? <input type="hidden" name="age" value="on" /> : null}
            <span><span style={{ color: 'var(--ink)' }}>{label}</span> <span className="note">· {hint}</span></span>
          </label>
        ))}
      </div>
      <label className="eb" htmlFor="note">Note for other owners</label>
      <textarea id="note" name="note" maxLength={1000} placeholder="Why approve or decline? Other owners see this. The applicant never does." />
      {!decided ? (
        <>
          <div className="row wrap" style={{ marginTop: 14 }}>
            <button className="btn" name="decision" value="approved" disabled={!all} title={all ? '' : 'Tick every checklist item first'}>Approve</button>
            <button className="btn ghost" name="decision" value="waitlisted">Waitlist</button>
            <button className="btn red" name="decision" value="declined">Decline</button>
          </div>
          <p className="note" style={{ marginTop: 10 }}>
            {all ? '' : 'Approve unlocks when every checklist item is ticked. '}
            Approved applicants get an email with a link to join. Declined applicants get a polite note with no reason given.
          </p>
        </>
      ) : p.status !== 'approved' ? (
        <button className="btn ghost" style={{ marginTop: 14 }} name="decision" value="pending">Move back to pending</button>
      ) : (
        <p className="note" style={{ marginTop: 10 }}>Approved. To change their membership, use Members.</p>
      )}
    </ActionForm>
  );
}
