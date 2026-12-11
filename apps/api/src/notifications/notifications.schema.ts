import {
  bigint,
  index,
  pgEnum,
  pgTable,
  timestamp,
} from 'drizzle-orm/pg-core';
import { orders } from '../orders/orders.schema.js';
import { users } from '../users/users.schema.js';

export const notificationKind = pgEnum('notification_kinds', [
  'order_assigned',
  'order_unassigned',
]);

export const notifications = pgTable(
  'notifications',
  {
    id: bigint('id', { mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: notificationKind('kind').notNull(),
    orderId: bigint('order_id', { mode: 'number' })
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    // Sin fecha mientras el motorista no la marque como leída.
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('notifications_user_read_at_index').on(table.userId, table.readAt),
  ],
);
