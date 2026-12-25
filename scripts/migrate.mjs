// Aplica las migraciones pendientes de ./drizzle a la base de datos configurada.
import { mkdirSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';

for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(file);
  } catch {}
}

const url = process.env.DATABASE_URL ?? 'file:./data/calmavital.db';
if (!process.env.DATABASE_URL) mkdirSync('./data', { recursive: true });

const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
await migrate(drizzle(client), { migrationsFolder: './drizzle' });
client.close();
console.log('Base de datos lista.');
