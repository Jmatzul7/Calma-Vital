'use client';

import { useState, useTransition } from 'react';
import { clearDay, saveDay } from '@/app/actions/calendar';
import type { Result } from '@/app/actions/profiles';
import type { DayRecord, Medication } from '@/lib/calendar-types';
import { longDate } from '@/lib/dates';
import { runAction } from '@/lib/run-action';
import { Modal } from './modal';
import { useToast } from './toast';

const MEALS = [
  { key: 'breakfast', label: 'Desayuno', placeholder: 'Ej. Avena con fruta y café' },
  { key: 'lunch', label: 'Almuerzo', placeholder: 'Ej. Pollo, arroz y ensalada' },
  { key: 'dinner', label: 'Cena', placeholder: 'Ej. Sopa de verduras' },
  { key: 'snacks', label: 'Meriendas / snacks', placeholder: 'Ej. Almendras, manzana' },
] as const;

export function DayModal({ date, day, medications, exerciseGoal, onClose }: {
  date: string;
  day: DayRecord;
  medications: Medication[];
  exerciseGoal: number | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(day);
  const [minutes, setMinutes] = useState(day.exerciseMins ? String(day.exerciseMins) : '');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const patch = (p: Partial<DayRecord>) => setDraft((d) => ({ ...d, ...p }));

  const run = (action: () => Promise<Result>, message: string) =>
    startTransition(async () => {
      const result = await runAction(action);
      if (result.error) return setError(result.error);
      toast(message);
      onClose();
    });

  return (
    <Modal title={longDate(date)} subtitle="Registro diario" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveDay({ ...draft, date, exerciseMins: minutes.trim() === '' ? 0 : Number(minutes) }), 'Registro del día guardado');
        }}
      >
        <div className="section-block">
          <h3>✕ Cumplimiento del día</h3>
          <label className="check-row" style={{ marginBottom: 12 }}>
            <input type="checkbox" checked={draft.markedX} onChange={(e) => patch({ markedX: e.target.checked })} />
            <span><strong>Marcar este día con una &quot;X&quot;</strong> (día cumplido)</span>
          </label>
          <h3>💊 Medicamentos del día</h3>
          <div className="day-med-checklist">
            {medications.length === 0 && <p className="side-desc">Agrega medicamentos en el calendario para marcarlos aquí.</p>}
            {medications.map((m) => {
              const taken = draft.medsTaken.includes(m.id);
              return (
                <label className={`check-row ${taken ? 'taken' : ''}`} key={m.id}>
                  <input
                    type="checkbox"
                    checked={taken}
                    onChange={() => patch({ medsTaken: taken ? draft.medsTaken.filter((id) => id !== m.id) : [...draft.medsTaken, m.id] })}
                  />
                  <span className="med-label-text"><strong>{m.name}</strong> <small>({m.dose || 'Sin horario'})</small></span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="section-block">
          <h3>🏃 Minutos de ejercicio</h3>
          <label className="field-label" htmlFor="exercise">
            Minutos dedicados{exerciseGoal ? ` (tu meta es ${exerciseGoal})` : ''}
          </label>
          <input className="input" id="exercise" type="number" inputMode="numeric" min={0} max={1440} placeholder="Ej. 30" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </div>

        <div className="section-block">
          <h3>🥗 Alimentos del día</h3>
          <div className="meals-grid">
            {MEALS.map((m) => (
              <div key={m.key}>
                <label className="field-label" htmlFor={m.key}>{m.label}</label>
                <input className="input" id={m.key} maxLength={500} placeholder={m.placeholder} value={draft[m.key]} onChange={(e) => patch({ [m.key]: e.target.value })} />
              </div>
            ))}
          </div>
        </div>

        <div className="section-block">
          <h3>🩺 Síntomas y 📝 notas</h3>
          <label className="field-label" htmlFor="symptoms">Síntomas que sentiste</label>
          <input className="input" id="symptoms" maxLength={500} placeholder="Ej. Buen sueño, sin molestias" style={{ marginBottom: 10 }} value={draft.symptoms} onChange={(e) => patch({ symptoms: e.target.value })} />
          <label className="field-label" htmlFor="notes">Notas personales del día</label>
          <textarea className="textarea" id="notes" rows={3} maxLength={5000} placeholder="Escribe cómo te sentiste o recordatorios" value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} />
        </div>

        {error && <p className="form-error" role="alert" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="modal-footer">
          <button className="btn btn-danger-soft" type="button" disabled={pending} onClick={() => run(() => clearDay(date), 'Registros del día limpiados')}>Limpiar día</button>
          <button className="btn btn-beige" type="button" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </form>
    </Modal>
  );
}
