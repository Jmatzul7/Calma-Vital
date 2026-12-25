import 'server-only';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const PARAMS = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const derive = (secret: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(secret.normalize('NFKC'), salt, 32, PARAMS, (err, key) => (err ? reject(err) : resolve(key))),
  );

export async function hashSecret(secret: string) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await derive(secret, salt)).toString('base64url')}`;
}

// Se compara contra este valor cuando el correo no existe, para que la respuesta tarde lo mismo.
const DUMMY = `${Buffer.alloc(16).toString('base64url')}.${Buffer.alloc(32).toString('base64url')}`;

export async function verifySecret(secret: string, stored: string | null | undefined) {
  const [salt, hash] = (stored ?? DUMMY).split('.').map((part) => Buffer.from(part, 'base64url'));
  return timingSafeEqual(await derive(secret, salt), hash) && Boolean(stored);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
