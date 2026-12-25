'use client';

import { useState, useTransition } from 'react';
import { addMedication, removeMedication } from '@/app/actions/calendar';
import type { Medication } from '@/lib/calendar-types';
import { localDateKey } from '@/lib/dates';
import { runAction } from '@/lib/run-action';
import { useToast } from './toast';

export function MedicationCard({ medications, healthNotes }: { medications: Medication[]; healthNotes: string }) {
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  function add() {
    startTransition(async () => {
      const result = await runAction(() => addMedication({ name, dose }));
      if (result.error) return toast(result.error);
      setName('');
      setDose('');
      toast(`"${name.trim()}" agregado a tu listado`);
    });
  }

  function remove(med: Medication) {
    startTransition(async () => {
      const result = await runAction(() => removeMedication(med.id, localDateKey()));
      toast(result.error ?? `"${med.name}" quitado. Su historial se conserva.`);
    });
  }

  return (
    <section className="side-card">
      <h2>💊 Mis medicamentos</h2>
      <p className="side-desc">Aparecen en cada día para marcarlos.</p>
      <form className="med-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="input" aria-label="Nombre del medicamento" placeholder="Nombre (ej. Vitamina D)" maxLength={120} required value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" aria-label="Dosis y hora" placeholder="Dosis / hora (ej. 1 tableta · 8:00 AM)" maxLength={120} value={dose} onChange={(e) => setDose(e.target.value)} />
        <button className="btn btn-primary" type="submit" disabled={pending}>+ Agregar medicamento</button>
      </form>
      <div className="med-catalog-list">
        {medications.length === 0 && <p className="side-desc">Aún no has agregado medicamentos.</p>}
        {medications.map((m) => (
          <div className="med-catalog-item" key={m.id}>
            <div>
              <div className="med-name">{m.name}</div>
              <div className="med-dose">{m.dose || 'Sin horario específico'}</div>
            </div>
            <button className="btn btn-danger-soft" type="button" style={{ padding: '5px 8px', fontSize: '0.74rem' }} aria-label={`Quitar ${m.name}`} disabled={pending} onClick={() => remove(m)}>Quitar</button>
          </div>
        ))}
      </div>
      {healthNotes && <p className="health-note"><strong>A tener presente:</strong> {healthNotes}</p>}
    </section>
  );
}
