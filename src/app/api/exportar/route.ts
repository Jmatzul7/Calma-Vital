import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { dayEntries, medicationIntakes, medications } from '@/db/schema';
import { requireProfile } from '@/lib/session';

/** Respaldo del perfil activo, en un formato que la propia app puede volver a importar. */
export async function GET() {
  const p = await requireProfile();
  const [meds, days, intakes] = await Promise.all([
    db().select().from(medications).where(eq(medications.profileId, p.id)).orderBy(asc(medications.createdAt)),
    db().select().from(dayEntries).where(eq(dayEntries.profileId, p.id)).orderBy(asc(dayEntries.date)),
    db().select().from(medicationIntakes).where(eq(medicationIntakes.profileId, p.id)),
  ]);

  const taken = new Map<string, string[]>();
  for (const i of intakes) taken.set(i.date, [...(taken.get(i.date) ?? []), i.medicationId]);

  const backup = {
    version: 2,
    activeProfile: p.id,
    profiles: {
      [p.id]: {
        name: p.name,
        relation: p.relation,
        avatar: p.avatar,
        color: p.color,
        birthDate: p.birthDate ?? '',
        exerciseGoal: p.exerciseGoal,
        healthNotes: p.healthNotes,
        medications: meds.map(({ id, name, dose, archivedOn }) => ({ id, name, dose, archivedOn })),
        days: Object.fromEntries(
          days.map(({ id: _id, profileId: _profileId, date, ...day }) => [date, { ...day, medsTaken: taken.get(date) ?? [] }]),
        ),
      },
    },
  };

  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="calmavital-respaldo-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
