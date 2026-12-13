// Keeps track of who is signed in, their profile status and their application status.
// The app decides which screen to show from this.
import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { checkDob, cleanHandle } from './application.ts';
import { clearDraft, loadDraft, saveDraft } from './draft.ts';
import { isConfigured, supabase } from './supabase.ts';

export type MemberStatus = 'applicant' | 'member' | 'warned' | 'suspended' | 'removed';
export type ApplicationStatus = 'pending' | 'approved' | 'waitlisted' | 'declined';

type State = {
  ready: boolean;
  session: Session | null;
  profileStatus: MemberStatus | null;
  firstName: string | null;
  applicationStatus: ApplicationStatus | null;
  submitting: boolean;
  submitError: string | null;
};

type Ctx = State & {
  refresh: () => Promise<void>;
  submit: () => Promise<boolean>;
  signOut: () => Promise<void>;
  clearSubmitError: () => void;
};

const SessionContext = createContext<Ctx | null>(null);

const initial: State = {
  ready: false, session: null, profileStatus: null, firstName: null,
  applicationStatus: null, submitting: false, submitError: null,
};

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = useState<State>(initial);
  const submittingRef = useRef(false);

  const loadStatus = useCallback(async (session: Session | null) => {
    if (!session) {
      setSt((p) => ({ ...p, ready: true, session: null, profileStatus: null, firstName: null, applicationStatus: null }));
      return;
    }
    // Lift any 30-day suspension that has ended before reading the status.
    await supabase.rpc('expire_suspensions');
    const [{ data: profile }, { data: app }] = await Promise.all([
      supabase.from('profiles').select('status, first_name').eq('id', session.user.id).maybeSingle(),
      supabase.rpc('my_application'),
    ]);
    const appRow = Array.isArray(app) ? app[0] : app;
    setSt((p) => ({
      ...p,
      ready: true,
      session,
      profileStatus: (profile?.status as MemberStatus) ?? null,
      firstName: profile?.first_name ?? null,
      applicationStatus: (appRow?.status as ApplicationStatus) ?? null,
    }));
  }, []);

  const submit = useCallback(async (): Promise<boolean> => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setSt((p) => ({ ...p, submitting: true, submitError: null }));
    try {
      const { draft: d } = await loadDraft();
      const dob = checkDob(d.dob);
      if (!dob.ok) throw new Error('Rally members must be 21 or older.');
      const { error } = await supabase.rpc('submit_application', {
        p_first_name: d.first, p_last_name: d.last, p_title: d.role, p_city: d.city,
        p_date_of_birth: dob.iso, p_linkedin: cleanHandle(d.li), p_instagram: cleanHandle(d.ig),
        p_invited_by: d.by, p_interests: d.interests, p_note: d.note,
        p_accepted_rules: d.agreeRules, p_accepted_terms: d.agreeTerms,
      });
      if (error) {
        if (/already applied/i.test(error.message)) {
          await clearDraft();
        } else {
          throw new Error(
            /21 or older/i.test(error.message) ? 'Rally members must be 21 or older.'
              : /already a member/i.test(error.message) ? 'You are already a member. Welcome back.'
              : 'We could not send your application. Check your connection and try again.',
          );
        }
      } else {
        await clearDraft();
      }
      const { data } = await supabase.auth.getSession();
      await loadStatus(data.session);
      return true;
    } catch (e) {
      const stored = await loadDraft();
      await saveDraft({ ...stored, readyToSubmit: false });
      setSt((p) => ({ ...p, submitError: (e as Error).message }));
      return false;
    } finally {
      submittingRef.current = false;
      setSt((p) => ({ ...p, submitting: false }));
    }
  }, [loadStatus]);

  useEffect(() => {
    if (!isConfigured) {
      setSt((p) => ({ ...p, ready: true }));
      return;
    }
    supabase.auth.getSession().then(({ data }) => loadStatus(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') {
        setSt((p) => ({ ...p, session }));
        return;
      }
      // Run outside the auth callback, as Supabase recommends.
      setTimeout(async () => {
        await loadStatus(session);
        if (session && event === 'SIGNED_IN') {
          const stored = await loadDraft();
          if (stored.readyToSubmit) await submit();
        }
      }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadStatus, submit]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await loadStatus(data.session);
  }, [loadStatus]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value: Ctx = {
    ...st, refresh, submit, signOut, clearSubmitError: () => setSt((p) => ({ ...p, submitError: null })),
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Ctx {
  const v = useContext(SessionContext);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}

/** Which part of the app this person belongs in right now. */
export type Area = 'setup' | 'loading' | 'public' | 'apply' | 'status' | 'member';

export function areaFor(s: Pick<State, 'ready' | 'session' | 'profileStatus' | 'applicationStatus' | 'submitting'>, configured = isConfigured): Area {
  if (!configured) return 'setup';
  if (!s.ready || s.submitting) return 'loading';
  if (!s.session) return 'public';
  if (s.profileStatus === 'member' || s.profileStatus === 'warned') return 'member';
  if (s.applicationStatus || s.profileStatus) return 'status';
  return 'apply';
}
