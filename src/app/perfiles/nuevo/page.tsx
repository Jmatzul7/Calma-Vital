import type { Metadata } from 'next';
import { Brand } from '@/components/brand';
import { ImportBackup } from '@/components/import-backup';
import { ProfileWizard } from '@/components/profile-wizard';
import { listProfiles, requireSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Nuevo perfil' };

export default async function NewProfilePage() {
  const { user } = await requireSession();
  const existing = await listProfiles(user.id);
  return (
    <main className="page">
      <Brand />
      <ProfileWizard
        defaultName={existing.some((p) => p.relation === 'yo') ? '' : user.name}
        canCancel={existing.length > 0}
      />
      {existing.length === 0 && (
        <section className="panel">
          <h2>¿Ya usabas CalmaVital?</h2>
          <p className="lead">Trae tus registros con el archivo JSON que descargaste con el botón Exportar.</p>
          <ImportBackup />
        </section>
      )}
    </main>
  );
}
