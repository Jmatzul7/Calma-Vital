import { colorValue } from '@/lib/profile-options';

export function Avatar({ avatar, color }: { avatar: string; color: string }) {
  return (
    <span className="avatar" style={{ background: colorValue(color) }} aria-hidden="true">
      {avatar}
    </span>
  );
}
