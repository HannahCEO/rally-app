import { avatarColor, initials } from '@/lib/format';

export function Avatar({ id, name }: { id: string; name: string | null }) {
  return (
    <div className="av" style={{ background: avatarColor(id) }} aria-hidden="true">
      {initials(name)}
    </div>
  );
}
