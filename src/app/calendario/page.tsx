import type { Metadata } from 'next';
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { Calendar } from '@/components/calendar';
import { CurrentMonth } from '@/components/current-month';
import { db } from '@/db';
import { dayEntries, medicationIntakes, medications } from '@/db/schema';
import { EMPTY_DAY, type DayRecord } from '@/lib/calendar-types';
import { isMonthKey, monthGrid, monthTitle } from '@/lib/dates';
import { requireProfile } from '@/lib/session';

type Props = { searchParams: Promise<{ mes?: string | string[] }> };

const readMonth = async (searchParams: Props['searchParams']) => {
  const { mes } = await searchParams;
  return typeof mes === 'string' && isMonthKey(mes) ? mes : null;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const month = await readMonth(searchParams);
  return { title: month ? monthTitle(month) : 'Calendario' };
}

export default async function CalendarPage({ searchParams }: Props) {
  const profile = await requireProfile();
  const month = await readMonth(searchParams);
  // Solo el dispositivo sabe qué día es para la persona; el servidor puede estar en otra zona horaria.
  if (!month) return <CurrentMonth />;

  const grid = monthGrid(month);
  const [from, to] = [grid[0], grid[grid.length - 1]];
  const [meds, entries, intakes] = await Promise.all([
    db()
      .select({ id: medications.id, name: medications.name, dose: medications.dose, archivedOn: medications.archivedOn })
      .from(medications)
      .where(eq(medications.profileId, profile.id))
      .orderBy(asc(medications.createdAt)),
    db()
      .select()
      .from(dayEntries)
      .where(and(eq(dayEntries.profileId, profile.id), gte(dayEntries.date, from), lte(dayEntries.date, to))),
    db()
      .select({ date: medicationIntakes.date, id: medicationIntakes.medicationId })
      .from(medicationIntakes)
      .where(and(eq(medicationIntakes.profileId, profile.id), gte(medicationIntakes.date, from), lte(medicationIntakes.date, to))),
  ]);

  const days: Record<string, DayRecord> = {};
  for (const { id: _id, profileId: _profileId, date, ...day } of entries) days[date] = { ...day, medsTaken: [] };
  for (const { date, id } of intakes) (days[date] ??= { ...EMPTY_DAY, medsTaken: [] }).medsTaken.push(id);

  return (
    <Calendar
      month={month}
      days={days}
      medications={meds}
      profile={{
        name: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        exerciseGoal: profile.exerciseGoal,
        healthNotes: profile.healthNotes,
      }}
    />
  );
}
