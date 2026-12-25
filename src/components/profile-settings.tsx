'use client';

import { useState, useTransition } from 'react';
import { deleteActiveProfile, setPin, updateProfile, type Result } from '@/app/actions/profiles';
import { runAction } from '@/lib/run-action';
import { firstError, newPin, profileInput } from '@/lib/schemas';
import { Modal } from './modal';
import { draftToInput, HealthFields, IdentityFields, type ProfileDraft } from './profile-fields';
import { useToast } from './toast';

export function ProfileSettings({ initial, hasPin }: { initial: ProfileDraft; hasPin: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [pin, setPinValue] = useState('');
  const [pinError, setPinError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const patch = (p: Partial<ProfileDraft>) => setDraft((d) => ({ ...d, ...p }));

  const run = (action: () => Promise<Result>, onError: (m: string) => void, done: () => void) =>
    startTransition(async () => {
      const result = await runAction(action);
      onError(result?.error ?? '');
      if (!result?.error) done();
    });

  function save() {
    const parsed = profileInput.safeParse(draftToInput(draft));
    if (!parsed.success) return setError(firstError(parsed.error));
    run(() => updateProfile(parsed.data), setError, () => toast('Perfil actualizado'));
  }

  function savePin() {
    const parsed = newPin.safeParse(pin);
    if (!parsed.success) return setPinError(firstError(parsed.error));
    run(() => setPin(pin), setPinError, () => {
      setPinValue('');
      toast('PIN guardado');
    });
  }

  return (
    <>
      <form className="panel stack" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
        <h1>Editar perfil</h1>
        <IdentityFields draft={draft} onChange={patch} />
        <HealthFields draft={draft} onChange={patch} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={pending}>Guardar cambios</button>
      </form>

      <form className="panel stack" noValidate onSubmit={(e) => { e.preventDefault(); savePin(); }}>
        <div>
          <h2>PIN del perfil</h2>
          <p className="side-desc">{hasPin ? 'Este perfil pide PIN al entrar.' : 'Este perfil se abre sin PIN.'}</p>
          <label className="field-label" htmlFor="new-pin">{hasPin ? 'PIN nuevo' : 'Crear PIN'} (4 a 6 números)</label>
          <input className="input" id="new-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))} />
        </div>
        {pinError && <p className="form-error" role="alert">{pinError}</p>}
        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={pending}>Guardar PIN</button>
          {hasPin && (
            <button className="btn btn-beige" type="button" disabled={pending} onClick={() => run(() => setPin(null), setPinError, () => toast('PIN quitado'))}>Quitar PIN</button>
          )}
        </div>
      </form>

      <section className="panel">
        <h2>Eliminar perfil</h2>
        <p className="lead">Se borran sus medicamentos y todos sus registros.</p>
        <div className="actions">
          <a className="btn btn-beige" href="/api/exportar" download>Descargar respaldo</a>
          <button className="btn btn-danger-soft" type="button" onClick={() => setConfirming(true)}>Eliminar perfil</button>
        </div>
      </section>

      {confirming && (
        <Modal small title={`¿Eliminar a ${initial.name}?`} onClose={() => setConfirming(false)}>
          <p className="lead" style={{ marginTop: 0 }}>Esta acción no se puede deshacer.</p>
          <div className="actions">
            <button className="btn btn-beige" type="button" onClick={() => setConfirming(false)}>Conservar perfil</button>
            <button className="btn btn-danger-soft" type="button" disabled={pending} onClick={() => startTransition(() => deleteActiveProfile())}>Eliminar definitivamente</button>
          </div>
        </Modal>
      )}
    </>
  );
}
