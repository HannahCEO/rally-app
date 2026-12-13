'use client';
import { useEffect, useState } from 'react';
import type { Flash } from '@/lib/flash';

export function Toast({ flash }: { flash: Flash | null }) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  const shown = flash && !dismissed.includes(flash.id) ? flash : null;
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setDismissed((d) => [...d, shown.id]), shown.message.length > 80 ? 10000 : 4000);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  return (
    <div className={`toast ${shown.ok ? '' : 'bad'}`} role="status">
      {shown.message}
      <button type="button" aria-label="Close message" onClick={() => setDismissed((d) => [...d, shown.id])}
        style={{ background: 'none', border: 0, marginLeft: 12, minWidth: 24, minHeight: 24, color: 'inherit' }}>×</button>
    </div>
  );
}
