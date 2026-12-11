import { z } from "zod";

export const NotificationKind = {
  OrderAssigned: "order_assigned",
  OrderUnassigned: "order_unassigned",
} as const;

export type NotificationKind = (typeof NotificationKind)[keyof typeof NotificationKind];

export const notificationKindSchema = z.enum(NotificationKind);

export const notificationSchema = z.object({
  id: z.number(),
  kind: notificationKindSchema,
  orderId: z.number(),
  createdAt: z.string(),
});

export type Notification = z.infer<typeof notificationSchema>;

export function getNotificationMessage(notification: Notification): string {
  if (notification.kind === NotificationKind.OrderAssigned) {
    return `Te asignaron la orden #${notification.orderId}.`;
  }
  return `Te quitaron la orden #${notification.orderId}.`;
}
