import type { SupabaseClient } from '@supabase/supabase-js';

export type Prices = { monthly: number; annual: number; currency: string };

export async function loadPrices(supabase: SupabaseClient): Promise<Prices> {
  const { data } = await supabase.from('settings').select('value').eq('key', 'prices').maybeSingle();
  const v = (data?.value ?? {}) as Partial<Prices>;
  return { monthly: Number(v.monthly ?? 45), annual: Number(v.annual ?? 450), currency: v.currency ?? 'EUR' };
}

type M = { plan: string | null; free_until: string | null };

export function isFree(m: M, today = new Date().toISOString().slice(0, 10)) {
  return m.plan === 'free' || (m.free_until !== null && m.free_until >= today);
}

/** Estimate from members' plans and today's prices. Real payment figures arrive with subscriptions (Phase 8). */
export function monthlyRevenue(members: M[], p: Prices) {
  const paying = members.filter((m) => !isFree(m));
  const annual = paying.filter((m) => m.plan === 'annual').length;
  const monthly = paying.filter((m) => m.plan === 'monthly').length;
  const free = members.filter((m) => isFree(m)).length;
  const noPlan = members.length - annual - monthly - free;
  return { total: monthly * p.monthly + (annual * p.annual) / 12, annual, monthly, free, noPlan };
}
