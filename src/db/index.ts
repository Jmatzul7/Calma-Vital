import 'server-only';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) {
    throw new Error('Falta DATABASE_URL: en Vercel no se puede usar el archivo SQLite local.');
  }
  const client = createClient({
    url: url ?? 'file:./data/calmavital.db',
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return drizzle(client, { schema });
}

const store = globalThis as unknown as { __calmavitalDb?: ReturnType<typeof connect> };

/** Conexión perezosa: `next build` no necesita que la base exista. */
export function db() {
  return (store.__calmavitalDb ??= connect());
}
