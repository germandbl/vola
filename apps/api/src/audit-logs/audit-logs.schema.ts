import type { AuditSnapshot } from '@vola/shared';
import {
  bigint,
  index,
  jsonb,
  pgTable,
  smallint,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';

// Solo se insertan filas: la bitácora no se edita ni se borra desde la API.
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    // Sin usuario cuando la acción no pide sesión, por ejemplo un inicio de sesión fallido o pedir una cuenta.
    userId: bigint('user_id', { mode: 'number' }).references(() => users.id, {
      onDelete: 'restrict',
    }),
    organizationId: bigint('organization_id', { mode: 'number' }).references(
      () => organizations.id,
      { onDelete: 'restrict' },
    ),
    action: varchar('action').notNull(),
    statusCode: smallint('status_code').notNull(),
    details: jsonb('details').$type<Record<string, string>>().notNull(),
    // Sin antes ni después cuando la acción no cambia algo puntual (iniciar sesión) o cuando falló.
    before: jsonb('before').$type<AuditSnapshot>(),
    after: jsonb('after').$type<AuditSnapshot>(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_created_at_index').on(table.createdAt),
    index('audit_logs_organization_created_at_index').on(
      table.organizationId,
      table.createdAt,
    ),
  ],
);
