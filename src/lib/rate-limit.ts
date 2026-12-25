import 'server-only';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { authAttempts } from '@/db/schema';

const WINDOW_MS = 15 * 60 * 1000;

/** Registra un intento y responde si todavía está permitido. Es atómico. */
export async function allowAttempt(key: string, max: number) {
  const now = Date.now();
  const [row] = await db()
    .insert(authAttempts)
    .values({ key, count: 1, resetAt: new Date(now + WINDOW_MS) })
    .onConflictDoUpdate({
      target: authAttempts.key,
      set: {
        count: sql`case when ${authAttempts.resetAt} <= ${now} then 1 else ${authAttempts.count} + 1 end`,
        resetAt: sql`case when ${authAttempts.resetAt} <= ${now} then ${now + WINDOW_MS} else ${authAttempts.resetAt} end`,
      },
    })
    .returning({ count: authAttempts.count });
  return row.count <= max;
}

export const clearAttempts = (key: string) => db().delete(authAttempts).where(eq(authAttempts.key, key));

export const TOO_MANY = 'Demasiados intentos. Espera 15 minutos y vuelve a probar.';
