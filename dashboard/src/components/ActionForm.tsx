'use client';
// A form that runs an owner action. The result message is shown by the page frame (see Toast).
import { useActionState } from 'react';
import type { ActionResult } from '@/app/(owner)/actions';

type Action = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

export function ActionForm({
  action, children, className, confirm,
}: { action: Action; children: React.ReactNode; className?: string; confirm?: string }) {
  const [, run, pending] = useActionState(action, null);
  return (
    <form
      action={run}
      className={className}
      aria-busy={pending}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      <fieldset disabled={pending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {children}
      </fieldset>
    </form>
  );
}
