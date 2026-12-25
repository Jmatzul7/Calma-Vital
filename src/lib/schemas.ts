import { z } from 'zod';
import { isDateKey } from './dates';
import { AVATARS, COLORS, RELATIONS } from './profile-options';

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((x) => x.id) as [T, ...T[]];

export const dateKey = z.string().refine(isDateKey, 'Fecha no válida.');
export const newPin = z.string().regex(/^\d{4,6}$/, 'El PIN debe tener de 4 a 6 números.');

export const medicationInput = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre del medicamento.').max(120, 'El nombre es demasiado largo.'),
  dose: z.string().trim().max(120, 'La dosis es demasiado larga.'),
});

export const profileInput = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre para el perfil.').max(60, 'El nombre es demasiado largo.'),
  relation: z.enum(ids(RELATIONS), 'Elige para quién es el perfil.'),
  avatar: z.enum(AVATARS, 'Elige un avatar.'),
  color: z.enum(ids(COLORS), 'Elige un color.'),
  birthDate: z
    .union([z.literal(''), dateKey])
    // Un día de margen: el servidor puede ir en otra zona horaria.
    .refine((v) => !v || Date.parse(v) <= Date.now() + 86_400_000, 'La fecha de nacimiento no puede ser futura.'),
  exerciseGoal: z
    .number('La meta debe ser un número.')
    .int('La meta debe ser un número entero.')
    .min(1, 'La meta debe ser de al menos 1 minuto.')
    .max(600, 'La meta no puede pasar de 600 minutos.')
    .nullable(),
  healthNotes: z.string().trim().max(500, 'Usa 500 caracteres como máximo.'),
});
export type ProfileInput = z.infer<typeof profileInput>;

export const newProfileInput = profileInput.extend({
  pin: z.union([z.literal(''), newPin]),
  medications: z.array(medicationInput).max(30, 'Puedes agregar hasta 30 medicamentos.'),
});
export type NewProfileInput = z.infer<typeof newProfileInput>;

const shortText = z.string().trim().max(500, 'Ese texto es demasiado largo.');

export const dayInput = z.object({
  date: dateKey,
  markedX: z.boolean(),
  medsTaken: z.array(z.string().max(64)).max(200),
  exerciseMins: z.number('Escribe los minutos en números.').int('Usa minutos enteros.').min(0).max(1440, 'Un día tiene 1440 minutos.'),
  breakfast: shortText,
  lunch: shortText,
  dinner: shortText,
  snacks: shortText,
  symptoms: shortText,
  notes: z.string().trim().max(5000, 'La nota es demasiado larga.'),
});
export type DayInput = z.infer<typeof dayInput>;

export const registerInput = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre.').max(60, 'El nombre es demasiado largo.'),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Escribe un correo válido.')),
  password: z.string().min(8, 'Usa al menos 8 caracteres.').max(200, 'La contraseña es demasiado larga.'),
});

/** Respaldo JSON: el de la versión HTML original y el que exporta esta app. */
const text = (max: number) => z.string().catch('').transform((s) => s.slice(0, max));
export const backupInput = z.object({
  profiles: z.record(
    z.string(),
    z.object({
      name: z.string().trim().min(1).transform((s) => s.slice(0, 60)),
      pin: z.string().max(64).catch(''),
      relation: profileInput.shape.relation.catch('otro'),
      avatar: profileInput.shape.avatar.catch('🌿'),
      color: profileInput.shape.color.catch('verde'),
      birthDate: profileInput.shape.birthDate.catch(''),
      exerciseGoal: profileInput.shape.exerciseGoal.catch(null),
      healthNotes: text(500),
      medications: z
        .array(
          z.object({
            id: z.string(),
            name: z.string().trim().min(1).transform((s) => s.slice(0, 120)),
            dose: text(120),
            archivedOn: dateKey.nullable().catch(null),
          }),
        )
        .max(500)
        .catch([]),
      days: z.record(
        z.string(),
        z.object({
          markedX: z.boolean().catch(false),
          medsTaken: z.array(z.string()).catch([]),
          exerciseMins: z.coerce.number().catch(0).transform((n) => Math.min(1440, Math.max(0, Math.round(n) || 0))),
          breakfast: text(500),
          lunch: text(500),
          dinner: text(500),
          snacks: text(500),
          symptoms: text(500),
          notes: text(5000),
        }),
      ),
    }),
  ),
});

export const firstError = (error: z.ZodError) => error.issues[0]?.message ?? 'Revisa los datos.';
