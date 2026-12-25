'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { enterProfile, resetPin } from '@/app/actions/profiles';
import { relationLabel } from '@/lib/profile-options';
import { runAction } from '@/lib/run-action';
import { Avatar } from './avatar';
import { Modal } from './modal';
import { useToast } from './toast';

type Item = { id: string; name: string; relation: string; avatar: string; color: string; hasPin: boolean };

export function ProfilePicker({ profiles }: { profiles: Item[] }) {
  const [locked, setLocked] = useState<Item | null>(null);
  const [forgot, setForgot] = useState(false);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  function choose(p: Item) {
    if (p.hasPin) {
      setLocked(p);
      setForgot(false);
      setSecret('');
      setError('');
      return;
    }
    startTransition(async () => {
      const result = await runAction(() => enterProfile(p.id, ''));
      if (result?.error) toast(result.error);
    });
  }

  function unlock(p: Item) {
    startTransition(async () => {
      const result = await runAction(() => (forgot ? resetPin(p.id, secret) : enterProfile(p.id, secret)));
      if (result?.error) {
        setError(result.error);
        setSecret('');
      }
    });
  }

  return (
    <>
      <div className="profile-grid">
        {profiles.map((p) => (
          <button className="profile-tile" type="button" key={p.id} disabled={pending} onClick={() => choose(p)}>
            <Avatar avatar={p.avatar} color={p.color} />
            <strong>{p.name}</strong>
            <small>{relationLabel(p.relation)}{p.hasPin && ' · 🔒 PIN'}</small>
          </button>
        ))}
        <Link className="profile-tile new" href="/perfiles/nuevo">+ Nuevo perfil</Link>
      </div>

      {locked && (
        <Modal small title={forgot ? 'Quitar el PIN' : `Perfil de ${locked.name}`} onClose={() => setLocked(null)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              unlock(locked);
            }}
          >
            <div>
              <label className="field-label" htmlFor="secret">{forgot ? 'Contraseña de tu cuenta' : 'Ingresa el PIN'}</label>
              <input
                key={String(forgot)}
                className="input"
                id="secret"
                type="password"
                autoFocus
                autoComplete={forgot ? 'current-password' : 'off'}
                required
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
              />
              {forgot && <p className="hint">El perfil quedará sin PIN. Podrás crear otro en “Editar perfil”.</p>}
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-primary" type="submit" disabled={pending}>
              {forgot ? 'Quitar PIN y entrar' : 'Entrar'}
            </button>
            <button
              className="link-btn"
              type="button"
              onClick={() => {
                setForgot(!forgot);
                setSecret('');
                setError('');
              }}
            >
              {forgot ? 'Volver a ingresar el PIN' : 'Olvidé el PIN'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
