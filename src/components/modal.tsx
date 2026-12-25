'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

export function Modal({ title, subtitle, small, onClose, children }: {
  title: string;
  subtitle?: string;
  small?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal-card ${small ? 'small' : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // El navegador puede cerrar el diálogo por su cuenta (Esc repetido).
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
    >
      <div className="modal-header">
        <div>
          <h2 className="modal-title" id={titleId}>{title}</h2>
          {subtitle && <small style={{ color: 'var(--text-muted)' }}>{subtitle}</small>}
        </div>
        <button className="close-btn" type="button" aria-label="Cerrar" onClick={onClose}>✕</button>
      </div>
      {children}
    </dialog>
  );
}
