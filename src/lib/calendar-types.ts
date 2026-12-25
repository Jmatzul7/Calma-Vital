export type Medication = { id: string; name: string; dose: string; archivedOn: string | null };

export type DayRecord = {
  markedX: boolean;
  exerciseMins: number;
  breakfast: string;
  lunch: string;
  dinner: string;
  snacks: string;
  symptoms: string;
  notes: string;
  medsTaken: string[];
};

export const EMPTY_DAY: DayRecord = {
  markedX: false, exerciseMins: 0, breakfast: '', lunch: '', dinner: '', snacks: '', symptoms: '', notes: '', medsTaken: [],
};

/** Medicamentos que corresponden a un día: los vigentes y los ya tomados ese día. */
export const medsForDay = (meds: Medication[], date: string, day: DayRecord) =>
  meds.filter((m) => !m.archivedOn || date < m.archivedOn || day.medsTaken.includes(m.id));

export const hasNotes = (d: DayRecord) =>
  Boolean(d.notes || d.symptoms || d.breakfast || d.lunch || d.dinner || d.snacks);
