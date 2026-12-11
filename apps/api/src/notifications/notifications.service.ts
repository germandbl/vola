import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser, Notification, NotificationKind } from '@vola/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import {
  DATABASE,
  type Database,
  type Transaction,
} from '../database/database.module.js';
import { drivers } from '../drivers/drivers.schema.js';
import { notifications } from './notifications.schema.js';

interface DriverNotification {
  driverId: number;
  orderId: number;
  kind: NotificationKind;
}

@Injectable()
export class NotificationsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  // Recibe la transacción de quien cambia la orden: el aviso existe solo si el cambio se guardó.
  async notifyDriver(
    transaction: Transaction,
    notification: DriverNotification,
  ): Promise<void> {
    const [driver] = await transaction
      .select({ userId: drivers.userId })
      .from(drivers)
      .where(eq(drivers.id, notification.driverId));
    if (!driver) {
      throw new NotFoundException(`Driver ${notification.driverId} not found`);
    }
    await transaction.insert(notifications).values({
      userId: driver.userId,
      orderId: notification.orderId,
      kind: notification.kind,
    });
  }

  async findUnread(user: AuthUser): Promise<Notification[]> {
    const rows = await this.database
      .select({
        id: notifications.id,
        kind: notifications.kind,
        orderId: notifications.orderId,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(
        and(eq(notifications.userId, user.id), isNull(notifications.readAt)),
      )
      .orderBy(asc(notifications.createdAt), asc(notifications.id));
    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  // Filtra por usuario: nadie puede marcar como leído el aviso de otro.
  async markAsRead(user: AuthUser, notificationId: number): Promise<void> {
    const updatedNotifications = await this.database
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, user.id),
        ),
      )
      .returning({ id: notifications.id });
    if (updatedNotifications.length === 0) {
      throw new NotFoundException(`Notification ${notificationId} not found`);
    }
  }
}
