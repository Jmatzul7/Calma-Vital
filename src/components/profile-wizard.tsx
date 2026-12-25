'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { createProfile } from '@/app/actions/profiles';
import { relationLabel } from '@/lib/profile-options';
import { runAction } from '@/lib/run-action';
import { firstError, newProfileInput, type NewProfileInput } from '@/lib/schemas';
import { draftToInput, HealthFields, IdentityFields, type ProfileDraft } from './profile-fields';

const STEPS = [
  { short: 'Identidad', title: '¿A quién vas a cuidar?', lead: 'Elige cómo se verá este perfil.' },
  { short: 'Salud', title: 'Datos de salud', lead: 'Todo es opcional. Puedes completarlo más adelante.' },
  { short: 'Pastillas', title: 'Medicamentos', lead: 'Aparecerán en cada día para marcarlos. También puedes agregarlos después.' },
  { short: 'Privacidad', title: 'Privacidad y resumen', lead: 'Protege el perfil si compartes la cuenta o el dispositivo.' },
];
const STEP_FIELDS = [
  { name: true, relation: true, avatar: true, color: true },
  { birthDate: true, exerciseGoal: true, healthNotes: true },
  { medications: true },
  { pin: true },
] as const;

export function ProfileWizard({ defaultName, canCancel }: { defaultName: string; canCancel: boolean }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileDraft>({
    name: defaultName, relation: 'yo', avatar: '🌿', color: 'verde', birthDate: '', exerciseGoal: '', healthNotes: '',
  });
  const [meds, setMeds] = useState<{ name: string; dose: string }[]>([]);
  const [med, setMed] = useState({ name: '', dose: '' });
  const [pin, setPin] = useState('');
  const [pinAgain, setPinAgain] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef(0);

  // Al cambiar de paso, el foco va al título para que el lector de pantalla lo anuncie.
  useEffect(() => {
    if (lastStep.current !== step) heading.current?.focus();
    lastStep.current = step;
  }, [step]);

  const patch = (p: Partial<ProfileDraft>) => {
    setError('');
    setDraft((d) => {
      const next = { ...d, ...p };
      // El nombre de la cuenta solo sirve de sugerencia cuando el perfil es para uno mismo.
      if (p.relation && p.relation !== 'yo' && d.name === defaultName) next.name = '';
      if (p.relation === 'yo' && !d.name) next.name = defaultName;
      return next;
    });
  };

  /** Incluye el medicamento que quedó escrito sin pulsar "Agregar". */
  const allMeds = () => (med.name.trim() ? [...meds, med] : meds);

  function addMed() {
    if (!med.name.trim()) return setError('Escribe el nombre del medicamento.');
    setMeds([...meds, { name: med.name.trim(), dose: med.dose.trim() }]);
    setMed({ name: '', dose: '' });
    setError('');
  }

  function go(to: number) {
    setError('');
    setStep(to);
  }

  function next() {
    const input = { ...draftToInput(draft), medications: allMeds(), pin };
    const check = newProfileInput.pick(STEP_FIELDS[step] as { name: true }).safeParse(input);
    if (!check.success) return setError(firstError(check.error));

    if (step === 2) {
      if (!med.name.trim() && med.dose.trim()) return setError('Escribe el nombre del medicamento.');
      setMeds(allMeds());
      setMed({ name: '', dose: '' });
    }
    if (step < STEPS.length - 1) return go(step + 1);

    if (pin !== pinAgain) return setError('Los dos PIN no coinciden.');
    setError('');
    startTransition(async () => {
      const result = await runAction(() => createProfile(input as NewProfileInput));
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form
      className="panel"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <ol className="steps" aria-label="Pasos">
        {STEPS.map((s, i) => (
          <li key={s.short} className={i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>{s.short}</li>
        ))}
      </ol>
      <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }}>{STEPS[step].title}</h1>
      <p className="lead">{STEPS[step].lead}</p>

      <div className="stack">
        {step === 0 && <IdentityFields draft={draft} onChange={patch} />}
        {step === 1 && <HealthFields draft={draft} onChange={patch} />}
        {step === 2 && (
          <>
            {meds.length > 0 && (
              <div className="med-catalog-list">
                {meds.map((m, i) => (
                  <div className="med-catalog-item" key={i}>
                    <div>
                      <div className="med-name">{m.name}</div>
                      <div className="med-dose">{m.dose || 'Sin horario específico'}</div>
                    </div>
                    <button className="btn btn-danger-soft" type="button" aria-label={`Quitar ${m.name}`} onClick={() => setMeds(meds.filter((_, j) => j !== i))}>Quitar</button>
                  </div>
                ))}
              </div>
            )}
            <div className="two-col">
              <div>
                <label className="field-label" htmlFor="med-name">Medicamento</label>
                <input className="input" id="med-name" maxLength={120} placeholder="Ej. Vitamina D" value={med.name} onChange={(e) => setMed({ ...med, name: e.target.value })} />
              </div>
              <div>
                <label className="field-label" htmlFor="med-dose">Dosis / hora</label>
                <input className="input" id="med-dose" maxLength={120} placeholder="Ej. 1 tableta · 8:00 AM" value={med.dose} onChange={(e) => setMed({ ...med, dose: e.target.value })} />
              </div>
            </div>
            <button className="btn btn-sky" type="button" onClick={addMed}>+ Agregar medicamento</button>
          </>
        )}
        {step === 3 && (
          <>
            <div className="two-col">
              <div>
                <label className="field-label" htmlFor="pin">PIN de 4 a 6 números (opcional)</label>
                <input className="input" id="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
              </div>
              <div>
                <label className="field-label" htmlFor="pin-again">Repite el PIN</label>
                <input className="input" id="pin-again" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pinAgain} onChange={(e) => setPinAgain(e.target.value.replace(/\D/g, ''))} />
              </div>
            </div>
            <div className="section-block" style={{ margin: 0 }}>
              <h3>Resumen</h3>
              <dl className="summary">
                <dt>Perfil</dt><dd>{draft.avatar} {draft.name} · {relationLabel(draft.relation)}</dd>
                <dt>Nacimiento</dt><dd>{draft.birthDate ? draft.birthDate.split('-').reverse().join('/') : 'Sin indicar'}</dd>
                <dt>Meta diaria</dt><dd>{draft.exerciseGoal ? `${draft.exerciseGoal} min de ejercicio` : 'Sin meta'}</dd>
                <dt>Alergias</dt><dd>{draft.healthNotes.trim() || 'Sin indicar'}</dd>
                <dt>Medicamentos</dt><dd>{meds.map((m) => m.name).join(', ') || 'Ninguno todavía'}</dd>
              </dl>
            </div>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          {step > 0 ? (
            <button className="btn btn-beige" type="button" onClick={() => go(step - 1)} disabled={pending}>← Atrás</button>
          ) : canCancel ? (
            <Link className="btn btn-beige" href="/perfiles">Cancelar</Link>
          ) : <span />}
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? 'Creando…' : step === STEPS.length - 1 ? 'Crear perfil' : 'Continuar →'}
          </button>
        </div>
      </div>
    </form>
  );
}
