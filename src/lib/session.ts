import 'server-only';
import { and, asc, eq, gt, lt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from '@/db';
import { profiles, sessions, users } from '@/db/schema';
import { newToken, sha256 } from './crypto';

const COOKIE = 'calmavital_sesion';
const MAX_AGE = 60 * 60 * 24 * 30;

export async function startSession(userId: string) {
  const token = newToken();
  // Si solo hay un perfil y no tiene PIN, se entra directo a él.
  const own = await db()
    .select({ id: profiles.id, pinHash: profiles.pinHash })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(2);
  const activeProfileId = own.length === 1 && !own[0].pinHash ? own[0].id : null;

  await db().delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db().insert(sessions).values({
    tokenHash: sha256(token),
    userId,
    activeProfileId,
    expiresAt: new Date(Date.now() + MAX_AGE * 1000),
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  jar.delete(COOKIE);
}

export const getSession = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db()
    .select({
      tokenHash: sessions.tokenHash,
      activeProfileId: sessions.activeProfileId,
      user: { id: users.id, name: users.name, email: users.email },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  return row ?? null;
});

export async function requireSession() {
  return (await getSession()) ?? redirect('/ingresar');
}

/** Perfil desbloqueado. Todas las lecturas y escrituras de salud pasan por aquí. */
export async function requireProfile() {
  const session = await requireSession();
  if (!session.activeProfileId) redirect('/perfiles');
  const [profile] = await db()
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, session.activeProfileId), eq(profiles.userId, session.user.id)));
  return profile ?? redirect('/perfiles');
}

export async function activateProfile(tokenHash: string, profileId: string | null) {
  await db().update(sessions).set({ activeProfileId: profileId }).where(eq(sessions.tokenHash, tokenHash));
}

export const listProfiles = (userId: string) =>
  db().select().from(profiles).where(eq(profiles.userId, userId)).orderBy(asc(profiles.createdAt));
