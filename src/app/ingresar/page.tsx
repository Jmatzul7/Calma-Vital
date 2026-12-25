import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { login } from '@/app/actions/account';
import { AccountForm } from '@/components/account-form';
import { Brand } from '@/components/brand';
import { getSession } from '@/lib/session';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage() {
  if (await getSession()) redirect('/calendario');
  return (
    <main className="page">
      <Brand />
      <section className="panel">
        <h1>Entra a tu cuenta</h1>
        <p className="lead">Tus registros te esperan en cualquier dispositivo.</p>
        <AccountForm action={login} mode="login" />
      </section>
      <p className="lead" style={{ textAlign: 'center' }}>
        ¿Primera vez aquí? <Link className="link" href="/registro">Crea una cuenta</Link>
      </p>
    </main>
  );
}
