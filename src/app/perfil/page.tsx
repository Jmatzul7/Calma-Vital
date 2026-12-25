import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { ProfileSettings } from '@/components/profile-settings';
import { requireProfile } from '@/lib/session';

export const metadata: Metadata = { title: 'Editar perfil' };

export default async function ProfilePage() {
  const p = await requireProfile();
  return (
    <main className="page">
      <Brand />
      <p style={{ marginBottom: 14 }}><Link className="link" href="/calendario">← Volver al calendario</Link></p>
      <ProfileSettings
        hasPin={Boolean(p.pinHash)}
        initial={{
          name: p.name,
          relation: p.relation,
          avatar: p.avatar,
          color: p.color,
          birthDate: p.birthDate ?? '',
          exerciseGoal: p.exerciseGoal ? String(p.exerciseGoal) : '',
          healthNotes: p.healthNotes,
        }}
      />
    </main>
  );
}
