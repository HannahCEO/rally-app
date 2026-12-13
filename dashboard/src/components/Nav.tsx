'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS: [string, string][] = [
  ['/', 'Overview'], ['/applications', 'Applications'], ['/reports', 'Safety reports'], ['/members', 'Members'],
  ['/gatherings', 'Gatherings'], ['/revenue', 'Revenue'], ['/activity', 'Activity log'], ['/settings', 'Settings'],
];

export function Nav({ pendingApps, openReports }: { pendingApps: number; openReports: number }) {
  const path = usePathname();
  return (
    <>
      {ITEMS.map(([href, label]) => {
        const on = href === '/' ? path === '/' : path.startsWith(href);
        const n = href === '/applications' ? pendingApps : href === '/reports' ? openReports : 0;
        return (
          <Link key={href} href={href} className={`navlink ${on ? 'on' : ''}`} aria-current={on ? 'page' : undefined}>
            {label}
            {n ? <span className={`badge ${href === '/applications' ? 'gold' : ''}`}>{n}</span> : null}
          </Link>
        );
      })}
    </>
  );
}
