'use client';

import { useRouter } from 'next/navigation';
import { useRef, useTransition } from 'react';
import { importBackup } from '@/app/actions/profiles';
import { runAction } from '@/lib/run-action';
import { useToast } from './toast';

export function ImportBackup({ label = 'Importar respaldo' }: { label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function onFile(file: File) {
    if (file.size > 4_000_000) return toast('El archivo supera el máximo de 4 MB.');
    startTransition(async () => {
      const result = await runAction(async () => importBackup(await file.text()));
      if (result.error) return toast(result.error);
      const count = 'imported' in result ? result.imported : 0;
      toast(count === 1 ? 'Se agregó 1 perfil' : `Se agregaron ${count} perfiles`);
      router.push('/perfiles');
    });
  }

  return (
    <>
      <button className="btn btn-beige" type="button" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? 'Importando…' : label}
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        aria-label="Archivo de respaldo"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}
