import { Nav } from '@/components/Nav';
import { Toast } from '@/components/Toast';
import { readFlash } from '@/lib/flash';
import { requireOwner } from '@/lib/owner';
import { signOut } from './actions';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const { supabase, owner } = await requireOwner();
  await supabase.rpc('expire_suspensions');
  const [{ count: pendingApps }, { count: openReports }, flash] = await Promise.all([
    supabase.from('applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    readFlash(),
  ]);
  return (
    <div className="app">
      <nav className="side" aria-label="Sections">
        <div className="brand"><b>RALLY</b><span>Owners</span></div>
        <Nav pendingApps={pendingApps ?? 0} openReports={openReports ?? 0} />
        <div className="who">
          Signed in as<b>{owner.name}</b>
          <form action={signOut}><button className="btn ghost small" style={{ marginTop: 10 }}>Sign out</button></form>
        </div>
      </nav>
      <main>{children}</main>
      <Toast flash={flash} />
    </div>
  );
}
