'use client';

import { useActionState } from 'react';
import type { FormState } from '@/app/actions/account';

export function AccountForm({ action, mode }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  mode: 'login' | 'register';
}) {
  const [state, submit, pending] = useActionState(action, {});
  const isNew = mode === 'register';

  return (
    <form action={submit} className="stack">
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {isNew && (
        <div>
          <label className="field-label" htmlFor="name">Tu nombre</label>
          <input className="input" id="name" name="name" autoComplete="name" maxLength={60} required defaultValue={state.name} />
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="email">Correo</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      </div>
      <div>
        <label className="field-label" htmlFor="password">Contraseña</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={isNew ? 8 : undefined}
          aria-describedby={isNew ? 'password-hint' : undefined}
          required
        />
        {isNew && <p className="hint" id="password-hint">Al menos 8 caracteres.</p>}
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Un momento…' : isNew ? 'Crear cuenta' : 'Entrar'}
      </button>
    </form>
  );
}
