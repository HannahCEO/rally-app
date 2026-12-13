// Rally is in Milan: show times in Milan time. Dates are stored in UTC.
export const CLUB_TZ = 'Europe/Rome';

export const eur = (n: number) => '€' + Math.round(n).toLocaleString('en-US');

export function initials(name: string | null | undefined) {
  return (name ?? '?').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

export function when(iso: string | null | undefined) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: CLUB_TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

export function monthYear(iso: string | null | undefined) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', { timeZone: CLUB_TZ, month: 'short', year: 'numeric' }).format(new Date(iso));
}

export function hoursSince(iso: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 3_600_000));
}

export function daysSince(iso: string, now = Date.now()) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
}

export function ago(iso: string, now = Date.now()) {
  const h = hoursSince(iso, now);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: CLUB_TZ, hour: 'numeric', hour12: false }).format(now));
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

const COL = ['#5A1A1E', '#3B2A1A', '#1F3328', '#2A2440', '#40301C', '#33201F', '#24323A'];
export function avatarColor(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COL[h % COL.length];
}

/** The current time. Pages are built fresh for each request, so this is the time of the request. */
export const nowMs = () => Date.now();

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
