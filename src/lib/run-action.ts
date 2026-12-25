import { unstable_rethrow } from 'next/navigation';

/** Convierte un fallo de red en un mensaje, sin interferir con las redirecciones de Next. */
export async function runAction<T extends { error?: string }>(action: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    return { error: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.' };
  }
}
