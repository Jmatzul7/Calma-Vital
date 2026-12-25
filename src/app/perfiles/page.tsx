import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { logout } from '@/app/actions/account';
import { Brand } from '@/components/brand';
import { ImportBackup } from '@/components/import-backup';
import { ProfilePicker } from '@/components/profile-picker';
import { listProfiles, requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Perfiles' };

export default async function ProfilesPage() {
  const { user } = await requireSession();
  const rows = await listProfiles(user.id);
  if (!rows.length) redirect('/perfiles/nuevo');

  return (
    <main className="page wide">
      <Brand />
      <section className="panel">
        <h1>¿Quién registra hoy?</h1>
        <ProfilePicker
          profiles={rows.map(({ id, name, relation, avatar, color, pinHash }) => ({
            id, name, relation, avatar, color, hasPin: Boolean(pinHash),
          }))}
        />
        <div className="actions">
          <ImportBackup />
          <form action={logout}>
            <button className="btn btn-beige" type="submit">Cerrar sesión</button>
          </form>
        </div>
        <p className="hint">Sesión iniciada como {user.email}</p>
      </section>
    </main>
  );
}
