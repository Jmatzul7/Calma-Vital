'use client';

import { Brand } from '@/components/brand';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <Brand />
      <section className="panel">
        <h1>No se pudo cargar la página</h1>
        <p className="lead">Lo que ya habías guardado sigue en la base de datos. Inténtalo de nuevo en unos segundos.</p>
        <button className="btn btn-primary" type="button" onClick={reset}>Reintentar</button>
      </section>
    </main>
  );
}
