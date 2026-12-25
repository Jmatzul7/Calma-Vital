import { sql } from 'drizzle-orm';
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const createdAt = () =>
  integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`);

/** Cuenta con la que se inicia sesión. Una cuenta puede tener varios perfiles. */
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

/** Persona a la que se le lleva el seguimiento (uno mismo, un hijo, la madre...). */
export const profiles = sqliteTable(
  'profiles',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    relation: text('relation').notNull(),
    avatar: text('avatar').notNull(),
    color: text('color').notNull(),
    birthDate: text('birth_date'),
    exerciseGoal: integer('exercise_goal'),
    healthNotes: text('health_notes').notNull().default(''),
    pinHash: text('pin_hash'),
    createdAt: createdAt(),
  },
  (t) => [index('profiles_user_idx').on(t.userId)],
);

export const sessions = sqliteTable(
  'sessions',
  {
    /** SHA-256 del token; el token en claro solo vive en la cookie. */
    tokenHash: text('token_hash').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    /** Perfil desbloqueado en este dispositivo. */
    activeProfileId: text('active_profile_id').references(() => profiles.id, { onDelete: 'set null' }),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const medications = sqliteTable(
  'medications',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    dose: text('dose').notNull().default(''),
    /** Al quitar un medicamento se archiva, para no perder las tomas ya registradas. */
    archivedOn: text('archived_on'),
    createdAt: createdAt(),
  },
  (t) => [index('medications_profile_idx').on(t.profileId)],
);

export const dayEntries = sqliteTable(
  'day_entries',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    /** Fecha local en formato AAAA-MM-DD. */
    date: text('date').notNull(),
    markedX: integer('marked_x', { mode: 'boolean' }).notNull().default(false),
    exerciseMins: integer('exercise_mins').notNull().default(0),
    breakfast: text('breakfast').notNull().default(''),
    lunch: text('lunch').notNull().default(''),
    dinner: text('dinner').notNull().default(''),
    snacks: text('snacks').notNull().default(''),
    symptoms: text('symptoms').notNull().default(''),
    notes: text('notes').notNull().default(''),
  },
  (t) => [uniqueIndex('day_entries_profile_date_idx').on(t.profileId, t.date)],
);

export const medicationIntakes = sqliteTable(
  'medication_intakes',
  {
    medicationId: text('medication_id').notNull().references(() => medications.id, { onDelete: 'cascade' }),
    profileId: text('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.medicationId, t.date] }),
    index('intakes_profile_date_idx').on(t.profileId, t.date),
  ],
);

/** Contador de intentos fallidos de contraseña y PIN. */
export const authAttempts = sqliteTable('auth_attempts', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetAt: integer('reset_at', { mode: 'timestamp_ms' }).notNull(),
});
