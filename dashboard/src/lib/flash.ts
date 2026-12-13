import { cookies } from 'next/headers';

// A short-lived message shown after an owner action ("Anna Rossi approved."). Kept in a private cookie,
// never in the page address, and it expires after a few seconds.
const NAME = 'rally_flash';
export type Flash = { id: string; ok: boolean; message: string };

export async function setFlash(ok: boolean, message: string) {
  const store = await cookies();
  const value: Flash = { id: crypto.randomUUID(), ok, message };
  store.set(NAME, encodeURIComponent(JSON.stringify(value)), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 15 });
}

export async function readFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(NAME)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw)) as Flash;
  } catch {
    return null;
  }
}
