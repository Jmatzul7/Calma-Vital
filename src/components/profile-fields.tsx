'use client';

import { AVATARS, COLORS, RELATIONS, relationLabel } from '@/lib/profile-options';
import { Avatar } from './avatar';

/** Valores tal como se escriben en el formulario. */
export type ProfileDraft = {
  name: string;
  relation: string;
  avatar: string;
  color: string;
  birthDate: string;
  exerciseGoal: string;
  healthNotes: string;
};
type Props = { draft: ProfileDraft; onChange: (patch: Partial<ProfileDraft>) => void };

export const draftToInput = (d: ProfileDraft) => ({
  ...d,
  exerciseGoal: d.exerciseGoal.trim() === '' ? null : Number(d.exerciseGoal),
});

export function IdentityFields({ draft, onChange }: Props) {
  return (
    <div className="stack">
      <div className="preview">
        <Avatar avatar={draft.avatar} color={draft.color} />
        <div style={{ minWidth: 0 }}>
          <strong>{draft.name.trim() || 'Nuevo perfil'}</strong>
          <span className="side-desc">{relationLabel(draft.relation)}</span>
        </div>
      </div>
      <fieldset>
        <legend className="field-label">¿Para quién es?</legend>
        <div className="options">
          {RELATIONS.map((r) => (
            <label className="option" key={r.id}>
              <input type="radio" name="relation" checked={draft.relation === r.id} onChange={() => onChange({ relation: r.id })} />
              <span><i aria-hidden="true" style={{ fontStyle: 'normal' }}>{r.icon}</i>{r.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="field-label" htmlFor="profile-name">Nombre del perfil</label>
        <input className="input" id="profile-name" value={draft.name} maxLength={60} placeholder="Ej. Andrea" onChange={(e) => onChange({ name: e.target.value })} />
      </div>
      <fieldset>
        <legend className="field-label">Avatar</legend>
        <div className="options">
          {AVATARS.map((a, i) => (
            <label className="option glyph" key={a}>
              <input type="radio" name="avatar" aria-label={`Avatar ${i + 1}: ${a}`} checked={draft.avatar === a} onChange={() => onChange({ avatar: a })} />
              <span>{a}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="field-label">Color</legend>
        <div className="options">
          {COLORS.map((c) => (
            <label className="option swatch" key={c.id}>
              <input type="radio" name="color" aria-label={c.label} checked={draft.color === c.id} onChange={() => onChange({ color: c.id })} />
              <span style={{ background: c.value }}>{draft.color === c.id && '✓'}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function HealthFields({ draft, onChange }: Props) {
  return (
    <div className="stack">
      <div className="two-col">
        <div>
          <label className="field-label" htmlFor="birth-date">Fecha de nacimiento (opcional)</label>
          <input className="input" id="birth-date" type="date" min="1900-01-01" value={draft.birthDate} onChange={(e) => onChange({ birthDate: e.target.value })} />
        </div>
        <div>
          <label className="field-label" htmlFor="exercise-goal">Meta de ejercicio al día (opcional)</label>
          <input className="input" id="exercise-goal" type="number" inputMode="numeric" min={1} max={600} placeholder="Minutos, ej. 30" value={draft.exerciseGoal} onChange={(e) => onChange({ exerciseGoal: e.target.value })} />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="health-notes">Alergias o condiciones a tener presentes (opcional)</label>
        <textarea className="textarea" id="health-notes" rows={3} maxLength={500} placeholder="Ej. Alergia a la penicilina" value={draft.healthNotes} onChange={(e) => onChange({ healthNotes: e.target.value })} />
        <p className="hint">Se muestra junto a los medicamentos, como recordatorio.</p>
      </div>
    </div>
  );
}
