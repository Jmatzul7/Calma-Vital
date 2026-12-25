'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { localDateKey } from '@/lib/dates';

export function CurrentMonth() {
  const router = useRouter();
  useEffect(() => router.replace(`/calendario?mes=${localDateKey().slice(0, 7)}`), [router]);
  return <main className="page"><p className="lead" role="status">Abriendo tu calendario…</p></main>;
}
