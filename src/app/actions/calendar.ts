'use server';

import { randomUUID } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { dayEntries, medicationIntakes, medications } from '@/db/schema';
import { dateKey, dayInput, firstError, medicationInput, type DayInput } from '@/lib/schemas';
import { requireProfile } from '@/lib/session';
import type { Result } from './profiles';

export async function saveDay(input: DayInput): Promise<Result> {
  const profile = await requireProfile();
  const parsed = dayInput.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { date, medsTaken, ...fields } = parsed.data;

  const own = medsTaken.length
    ? await db()
        .select({ id: medications.id })
        .from(medications)
        .where(and(eq(medications.profileId, profile.id), inArray(medications.id, medsTaken)))
    : [];

  await db().batch([
    db()
      .insert(dayEntries)
      .values({ ...fields, id: randomUUID(), profileId: profile.id, date })
      .onConflictDoUpdate({ target: [dayEntries.profileId, dayEntries.date], set: fields }),
    db()
      .delete(medicationIntakes)
      .where(and(eq(medicationIntakes.profileId, profile.id), eq(medicationIntakes.date, date))),
    ...(own.length
      ? [db().insert(medicationIntakes).values(own.map((m) => ({ medicationId: m.id, profileId: profile.id, date })))]
      : []),
  ]);
  revalidatePath('/calendario');
  return {};
}

export async function setDayMark(date: string, markedX: boolean): Promise<Result> {
  const profile = await requireProfile();
  const parsed = dateKey.safeParse(date);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const mark = Boolean(markedX);
  await db()
    .insert(dayEntries)
    .values({ id: randomUUID(), profileId: profile.id, date: parsed.data, markedX: mark })
    .onConflictDoUpdate({ target: [dayEntries.profileId, dayEntries.date], set: { markedX: mark } });
  revalidatePath('/calendario');
  return {};
}

export async function clearDay(date: string): Promise<Result> {
  const profile = await requireProfile();
  const day = String(date);
  await db().batch([
    db().delete(dayEntries).where(and(eq(dayEntries.profileId, profile.id), eq(dayEntries.date, day))),
    db().delete(medicationIntakes).where(and(eq(medicationIntakes.profileId, profile.id), eq(medicationIntakes.date, day))),
  ]);
  revalidatePath('/calendario');
  return {};
}

export async function addMedication(input: { name: string; dose: string }): Promise<Result> {
  const profile = await requireProfile();
  const parsed = medicationInput.safeParse(input);
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db().insert(medications).values({ ...parsed.data, id: randomUUID(), profileId: profile.id });
  revalidatePath('/calendario');
  return {};
}

/** Se archiva desde `today` (fecha del dispositivo); los días anteriores conservan su historial. */
export async function removeMedication(id: string, today: string): Promise<Result> {
  const profile = await requireProfile();
  const parsed = dateKey.safeParse(today);
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db()
    .update(medications)
    .set({ archivedOn: parsed.data })
    .where(and(eq(medications.id, String(id)), eq(medications.profileId, profile.id)));
  revalidatePath('/calendario');
  return {};
}
