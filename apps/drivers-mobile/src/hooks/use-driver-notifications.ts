import type { Notification } from "@vola/shared";
import { useEffect, useRef, useState } from "react";
import { Vibration } from "react-native";
import { ApiUnreachableError } from "@/lib/api";
import { requestMarkNotificationAsRead, requestUnreadNotifications } from "@/lib/notification-api";
import { useSignedInSession } from "@/session/SessionProvider";

// Sin conexión la lista de órdenes ya muestra el aviso; los avisos se piden de nuevo en la próxima recarga.
function handleLoadError(loadError: unknown): void {
  if (loadError instanceof ApiUnreachableError) return;
  throw loadError;
}

// Recibe el ciclo de recarga de la lista de órdenes: los avisos se piden junto con las órdenes.
export function useDriverNotifications(cycle: number) {
  const { token } = useSignedInSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const knownNotificationIds = useRef(new Set<number>());

  useEffect(() => {
    function showNotifications(unreadNotifications: Notification[]) {
      const hasNewNotification = unreadNotifications.some(
        (notification) => !knownNotificationIds.current.has(notification.id),
      );
      unreadNotifications.forEach((notification) => knownNotificationIds.current.add(notification.id));
      // El motorista suele ir manejando con el teléfono en el soporte: la vibración avisa sin mirar la pantalla.
      if (hasNewNotification) Vibration.vibrate();
      setNotifications(unreadNotifications);
    }

    requestUnreadNotifications(token).then(showNotifications, handleLoadError);
  }, [cycle, token]);

  async function dismiss(notificationId: number) {
    setNotifications((current) => current.filter((notification) => notification.id !== notificationId));
    await requestMarkNotificationAsRead(token, notificationId);
  }

  return { notifications, dismiss };
}
