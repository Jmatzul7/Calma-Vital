import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { register } from '@/app/actions/account';
import { AccountForm } from '@/components/account-form';
import { Brand } from '@/components/brand';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Crear cuenta' };

export default async function RegisterPage() {
  if (await getSession()) redirect('/calendario');
  return (
    <main className="page">
      <Brand />
      <section className="panel">
        <h1>Crea tu cuenta</h1>
        <p className="lead">Después crearás un perfil para ti o para alguien a quien cuidas.</p>
        <AccountForm action={register} mode="register" />
      </section>
      <p className="lead" style={{ textAlign: 'center' }}>
        ¿Ya tienes cuenta? <Link className="link" href="/ingresar">Entra aquí</Link>
      </p>
    </main>
  );
}
