'use server';

import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { dayEntries, medicationIntakes, medications, profiles, users } from '@/db/schema';
import { hashSecret, verifySecret } from '@/lib/crypto';
import { isDateKey } from '@/lib/dates';
import { allowAttempt, clearAttempts, TOO_MANY } from '@/lib/rate-limit';
import {
  backupInput, firstError, newPin, newProfileInput, profileInput,
  type NewProfileInput, type ProfileInput,
} from '@/lib/schemas';
import { activateProfile, requireProfile, requireSession } from '@/lib/session';

export type Result = { error?: string };

export async function createProfile(input: NewProfileInput): Promise<Result> {
  const session = await requireSession();
  const parsed = newProfileInput.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };

  const { pin, medications: meds, birthDate, ...data } = parsed.data;
  const id = randomUUID();
  const now = Date.now();
  await db().batch([
    db().insert(profiles).values({
      ...data,
      id,
      userId: session.user.id,
      birthDate: birthDate || null,
      pinHash: pin ? await hashSecret(pin) : null,
    }),
    ...meds.map((m, i) =>
      db().insert(medications).values({ ...m, id: randomUUID(), profileId: id, createdAt: new Date(now + i) }),
    ),
  ]);
  await activateProfile(session.tokenHash, id);
  redirect('/calendario');
}

export async function updateProfile(input: ProfileInput): Promise<Result> {
  const profile = await requireProfile();
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db()
    .update(profiles)
    .set({ ...parsed.data, birthDate: parsed.data.birthDate || null })
    .where(eq(profiles.id, profile.id));
  revalidatePath('/', 'layout');
  return {};
}

/** `null` quita el PIN. */
export async function setPin(pin: string | null): Promise<Result> {
  const profile = await requireProfile();
  if (pin !== null) {
    const parsed = newPin.safeParse(pin);
    if (!parsed.success) return { error: firstError(parsed.error) };
  }
  await db()
    .update(profiles)
    .set({ pinHash: pin === null ? null : await hashSecret(pin) })
    .where(eq(profiles.id, profile.id));
  revalidatePath('/perfil');
  return {};
}

export async function deleteActiveProfile() {
  const profile = await requireProfile();
  await db().delete(profiles).where(eq(profiles.id, profile.id));
  redirect('/perfiles');
}

async function ownProfile(userId: string, profileId: string) {
  const [profile] = await db()
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, String(profileId)), eq(profiles.userId, userId)));
  return profile;
}

export async function enterProfile(profileId: string, pin: string): Promise<Result> {
  const session = await requireSession();
  const profile = await ownProfile(session.user.id, profileId);
  if (!profile) return { error: 'Ese perfil ya no existe.' };
  if (profile.pinHash) {
    const key = `pin:${profile.id}`;
    if (!(await allowAttempt(key, 5))) return { error: TOO_MANY };
    if (!(await verifySecret(String(pin).slice(0, 64), profile.pinHash))) return { error: 'PIN incorrecto.' };
    await clearAttempts(key);
  }
  await activateProfile(session.tokenHash, profile.id);
  redirect('/calendario');
}

/** PIN olvidado: con la contraseña de la cuenta se quita el PIN y se entra. */
export async function resetPin(profileId: string, password: string): Promise<Result> {
  const session = await requireSession();
  const profile = await ownProfile(session.user.id, profileId);
  if (!profile) return { error: 'Ese perfil ya no existe.' };
  const key = `login:${session.user.email}`;
  if (!(await allowAttempt(key, 10))) return { error: TOO_MANY };
  const [user] = await db().select().from(users).where(eq(users.id, session.user.id));
  if (!(await verifySecret(String(password).slice(0, 200), user?.passwordHash))) {
    return { error: 'La contraseña no coincide.' };
  }
  await clearAttempts(key);
  await db().update(profiles).set({ pinHash: null }).where(eq(profiles.id, profile.id));
  await activateProfile(session.tokenHash, profile.id);
  redirect('/calendario');
}

/** Bloquea el perfil actual antes de elegir otro. */
export async function leaveProfile() {
  const session = await requireSession();
  await activateProfile(session.tokenHash, null);
  redirect('/perfiles');
}

/** Agrega los perfiles de un respaldo como perfiles nuevos; nunca sobrescribe los existentes. */
export async function importBackup(json: string): Promise<Result & { imported?: number }> {
  const session = await requireSession();
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: 'El archivo no es un JSON válido.' };
  }
  const parsed = backupInput.safeParse(raw);
  if (!parsed.success) return { error: 'El archivo no parece un respaldo de CalmaVital.' };
  const incoming = Object.values(parsed.data.profiles);
  if (!incoming.length) return { error: 'El respaldo no contiene perfiles.' };
  if (incoming.length > 20) return { error: 'El respaldo tiene demasiados perfiles (máximo 20).' };

  const inserts: BatchItem<'sqlite'>[] = [];
  const addRows = <T>(rows: T[], build: (chunk: T[]) => BatchItem<'sqlite'>) => {
    for (let i = 0; i < rows.length; i += 200) inserts.push(build(rows.slice(i, i + 200)));
  };
  const now = Date.now();

  for (const [index, { pin, days, medications: meds, birthDate, ...data }] of incoming.entries()) {
    const profileId = randomUUID();
    inserts.push(
      db().insert(profiles).values({
        ...data,
        id: profileId,
        userId: session.user.id,
        birthDate: birthDate || null,
        pinHash: pin ? await hashSecret(pin) : null,
        createdAt: new Date(now + index),
      }),
    );

    const medIds = new Map(meds.map((m) => [m.id, randomUUID()]));
    const medRows = [...new Map(meds.map((m) => [m.id, m])).values()].map((m, i) => ({
      ...m, id: medIds.get(m.id)!, profileId, createdAt: new Date(now + i),
    }));
    addRows(medRows, (chunk) => db().insert(medications).values(chunk));

    const validDays = Object.entries(days).filter(([date]) => isDateKey(date));
    addRows(
      validDays.map(([date, { medsTaken: _taken, ...day }]) => ({ ...day, id: randomUUID(), profileId, date })),
      (chunk) => db().insert(dayEntries).values(chunk),
    );
    addRows(
      validDays.flatMap(([date, day]) =>
        [...new Set(day.medsTaken)].flatMap((old) => {
          const medicationId = medIds.get(old);
          return medicationId ? [{ medicationId, profileId, date }] : [];
        }),
      ),
      (chunk) => db().insert(medicationIntakes).values(chunk),
    );
  }

  await db().batch(inserts as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]]);
  revalidatePath('/perfiles');
  return { imported: incoming.length };
}
