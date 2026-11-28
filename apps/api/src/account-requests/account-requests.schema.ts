import { sql } from 'drizzle-orm';
import {
  bigint,
  bytea,
  check,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { countries } from '../countries/countries.schema.js';
import { users } from '../users/users.schema.js';

export const accountRequestType = pgEnum('account_request_types', [
  'merchant',
  'driver',
]);

export const accountRequestStatus = pgEnum('account_request_statuses', [
  'pending',
  'approved',
  'rejected',
]);

export const driverDocumentKind = pgEnum('driver_document_kinds', [
  'identity_document',
  'driver_license',
]);

export const accountRequests = pgTable(
  'account_requests',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    // Lo que la persona escribe en "Ver estado de mi solicitud"; es aleatorio para que nadie adivine el de otro.
    code: varchar('code').notNull().unique(),
    type: accountRequestType('type').notNull(),
    status: accountRequestStatus('status').notNull().default('pending'),
    name: varchar('name').notNull(),
    email: varchar('email').notNull(),
    phoneNumber: varchar('phone_number').notNull(),
    // Se borra al revisar la solicitud: ya quedó en la cuenta creada o no se va a usar.
    passwordHash: varchar('password_hash'),
    countryId: bigint('country_id', { mode: 'number' })
      .notNull()
      .references(() => countries.id, { onDelete: 'restrict' }),
    businessName: varchar('business_name'),
    rejectionReason: varchar('rejection_reason'),
    reviewedByUserId: bigint('reviewed_by_user_id', {
      mode: 'number',
    }).references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at'),
    createdUserId: bigint('created_user_id', { mode: 'number' }).references(
      () => users.id,
      { onDelete: 'set null' },
    ),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    // Una persona puede volver a pedir cuenta si la rechazaron, pero no tener dos solicitudes en revisión.
    uniqueIndex('account_requests_pending_email_unique')
      .on(table.email)
      .where(sql`${table.status} = 'pending'`),
    check('account_requests_name_not_blank', sql`btrim(${table.name}) <> ''`),
    check(
      'account_requests_email_lowercase',
      sql`${table.email} = lower(${table.email})`,
    ),
    check(
      'account_requests_business_name_only_for_merchants',
      sql`(${table.type} = 'merchant') = (${table.businessName} IS NOT NULL)`,
    ),
    check(
      'account_requests_pending_has_password',
      sql`${table.status} <> 'pending' OR ${table.passwordHash} IS NOT NULL`,
    ),
    check(
      'account_requests_reviewed_at_when_reviewed',
      sql`(${table.status} = 'pending') = (${table.reviewedAt} IS NULL)`,
    ),
    check(
      'account_requests_rejection_reason_when_rejected',
      sql`(${table.status} = 'rejected') = (${table.rejectionReason} IS NOT NULL)`,
    ),
  ],
);

// Los documentos van en la base porque hoy no hay almacenamiento de archivos y son pocos y livianos (ver docs/decisiones).
export const accountRequestDocuments = pgTable(
  'account_request_documents',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    accountRequestId: bigint('account_request_id', { mode: 'number' })
      .notNull()
      .references(() => accountRequests.id, { onDelete: 'cascade' }),
    kind: driverDocumentKind('kind').notNull(),
    fileName: varchar('file_name').notNull(),
    contentType: varchar('content_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    content: bytea('content').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    unique().on(table.accountRequestId, table.kind),
    check(
      'account_request_documents_content_type_allowed',
      sql`${table.contentType} IN ('application/pdf', 'image/jpeg', 'image/png')`,
    ),
    check(
      'account_request_documents_size_limit',
      sql`${table.sizeBytes} > 0 AND ${table.sizeBytes} <= 2097152`,
    ),
  ],
);
