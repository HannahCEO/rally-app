// The membership application: shape, choices and validation rules for each step.
import { MIN_AGE, ageOn, parseDob } from './age.ts';

export const INTERESTS = [
  'Lounge evenings', 'Whisky tasting', 'Padel', 'Tennis', 'Golf', 'Supper clubs', 'Wine',
  'Classic cars', 'Art and galleries', 'Running', 'Boxing', 'Mentorship',
  'Business breakfasts', 'Sailing', 'Watches', 'Travel',
] as const;

export type Draft = {
  first: string;
  last: string;
  role: string;
  city: string;
  dob: string; // as typed: DD/MM/YYYY
  li: string;
  ig: string;
  by: string;
  interests: string[];
  note: string;
  agreeRules: boolean;
  agreeTerms: boolean;
};

export const emptyDraft: Draft = {
  first: '', last: '', role: '', city: '', dob: '', li: '', ig: '', by: '',
  interests: [], note: '', agreeRules: false, agreeTerms: false,
};

export const NOTE_MIN = 11;

export type DobCheck = { ok: true; iso: string; age: number } | { ok: false; error: string | null };

export function checkDob(dob: string, today: Date = new Date()): DobCheck {
  if (dob.replace(/\D/g, '').length < 8) return { ok: false, error: null };
  const iso = parseDob(dob);
  if (!iso) return { ok: false, error: 'Enter a real date as DD/MM/YYYY.' };
  const age = ageOn(iso, today);
  if (age < 0 || age > 120) return { ok: false, error: 'Enter a real date as DD/MM/YYYY.' };
  if (age < MIN_AGE) return { ok: false, error: 'Rally members must be 21 or older.' };
  return { ok: true, iso, age };
}

export function stepValid(step: number, d: Draft, today: Date = new Date()): boolean {
  switch (step) {
    case 1:
      return Boolean(
        d.first.trim() && d.last.trim() && d.role.trim() && d.city.trim() &&
        d.li.trim() && checkDob(d.dob, today).ok,
      );
    case 2:
      return d.interests.length >= 2;
    case 3:
      return d.note.trim().length >= NOTE_MIN;
    case 4:
      return d.agreeRules && d.agreeTerms && [1, 2, 3].every((s) => stepValid(s, d, today));
    default:
      return false;
  }
}

/** Keep LinkedIn as a handle, not a full URL with tracking bits. */
export function cleanHandle(v: string): string {
  return v.trim()
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/^linkedin\.com\/in\//i, '')
    .replace(/^instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
}
