'use server';

import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users } from '@/db/schema';
import { hashSecret, verifySecret } from '@/lib/crypto';
import { allowAttempt, clearAttempts, TOO_MANY } from '@/lib/rate-limit';
import { firstError, registerInput } from '@/lib/schemas';
import { endSession, startSession } from '@/lib/session';

export type FormState = { error?: string; name?: string; email?: string };

const field = (form: FormData, key: string) => String(form.get(key) ?? '');

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const echo = { name: field(form, 'name'), email: field(form, 'email') };
  const parsed = registerInput.safeParse({ ...echo, password: field(form, 'password') });
  if (!parsed.success) return { ...echo, error: firstError(parsed.error) };

  const { name, email, password } = parsed.data;
  const id = randomUUID();
  const created = await db()
    .insert(users)
    .values({ id, name, email, passwordHash: await hashSecret(password) })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!created.length) return { ...echo, error: 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.' };

  await startSession(id);
  redirect('/perfiles/nuevo');
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = field(form, 'email').trim().toLowerCase().slice(0, 254);
  const password = field(form, 'password').slice(0, 200);
  const key = `login:${email}`;
  if (!(await allowAttempt(key, 10))) return { email, error: TOO_MANY };

  const [user] = await db().select().from(users).where(eq(users.email, email));
  if (!(await verifySecret(password, user?.passwordHash))) {
    return { email, error: 'El correo o la contraseña no coinciden.' };
  }
  await clearAttempts(key);
  await startSession(user.id);
  redirect('/calendario');
}

export async function logout() {
  await endSession();
  redirect('/ingresar');
}
