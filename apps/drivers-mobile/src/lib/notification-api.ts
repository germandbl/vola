import { notificationSchema, type Notification } from "@vola/shared";
import { z } from "zod";
import { fetchApi } from "./api";

export async function requestUnreadNotifications(token: string): Promise<Notification[]> {
  const response = await fetchApi("/notifications/unread", { token });
  if (!response.ok) {
    throw new Error(`GET /notifications/unread failed with status ${response.status}`);
  }
  return z.array(notificationSchema).parse(await response.json());
}

export async function requestMarkNotificationAsRead(token: string, notificationId: number): Promise<void> {
  const response = await fetchApi(`/notifications/${notificationId}/read`, { method: "PUT", token });
  if (!response.ok) {
    throw new Error(`PUT /notifications/${notificationId}/read failed with status ${response.status}`);
  }
}
