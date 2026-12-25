# CalmaVital

Calendario de salud y bienestar: medicamentos, ejercicio, comidas, síntomas y notas, con cuentas y varios perfiles.

Next.js 16 (App Router) · React 19 · TypeScript · Drizzle ORM · SQLite / Turso

## Ponerlo en marcha

Necesitas Node 20.9 o superior.

```bash
npm install
npm run dev
```

Abre <http://localhost:3000>. La base de datos se crea sola en `data/calmavital.db`; no hay que configurar nada.

## Traer los datos de la versión HTML

1. Abre el `index.html` original en el navegador donde lo usabas y pulsa **Exportar**.
2. En la app nueva, crea tu cuenta y pulsa **Importar respaldo**.

Cada perfil del archivo se agrega como un perfil nuevo. Importar nunca sobrescribe los perfiles que ya existen, así que importar dos veces el mismo archivo los duplica.

## Publicarlo

El archivo SQLite local sirve en tu computadora o en un servidor propio con disco persistente. En Vercel y servicios parecidos el disco no se conserva: usa una base [Turso](https://turso.tech), compatible con SQLite.

1. Crea la base y copia su URL y su token.
2. Copia `.env.example` como `.env.local`, rellena `DATABASE_URL` y `DATABASE_AUTH_TOKEN`, y crea las tablas con `npm run db:migrate`.
3. Agrega las mismas dos variables en el panel del servicio y publica.

En producción la cookie de sesión exige HTTPS (los navegadores suelen hacer una excepción con `localhost`).

## Dónde está cada cosa

| Ruta | Contenido |
| --- | --- |
| `src/db/schema.ts` | Tablas |
| `src/app/actions/` | Escrituras: cuenta, perfiles y calendario |
| `src/lib/session.ts` | Sesiones y control de acceso al perfil |
| `src/lib/schemas.ts` | Validaciones, compartidas por formularios y servidor |
| `src/components/profile-wizard.tsx` | Creación de perfil en 4 pasos |
| `src/components/calendar.tsx` | Calendario |
| `src/app/globals.css` | Estilos |

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run dev` | Desarrollo |
| `npm run build` y `npm start` | Producción |
| `npm run db:generate` | Crear una migración después de cambiar `schema.ts` |
| `npm run db:migrate` | Aplicar las migraciones pendientes |
| `npm run db:studio` | Explorar la base de datos |
| `npm run lint` · `npm run typecheck` | Revisar el código |

## Seguridad y límites

- Las contraseñas y los PIN se guardan con scrypt. Hay un límite de intentos por cada 15 minutos.
- El PIN se comprueba en el servidor: sin él no se pueden leer ni exportar los datos del perfil desde la app.
- Los registros de salud no se cifran dentro de la base; protege el archivo o el acceso a Turso.
- Falta recuperar la contraseña por correo y verificar el correo: ambas cosas necesitan un servicio de envío.
