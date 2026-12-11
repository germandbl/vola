import Feather from "@expo/vector-icons/Feather";
import { colors, getNotificationMessage, radius, spacing, type Notification } from "@vola/shared";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";

const ICON_SIZE = 20;

interface NotificationBannerProps {
  notification: Notification;
  onDismiss: () => void;
}

export function NotificationBanner({ notification, onDismiss }: NotificationBannerProps) {
  return (
    <View accessibilityRole="alert" style={styles.banner}>
      <Feather name="bell" size={ICON_SIZE} color={colors.tinta} />
      <AppText style={styles.message}>{getNotificationMessage(notification)}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Marcar aviso como leído"
        hitSlop={spacing[2]}
        onPress={onDismiss}
        style={({ pressed }) => [styles.dismissButton, pressed && styles.pressed]}
      >
        <AppText variant="etiqueta">Entendido</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.linea,
    backgroundColor: colors.bruma,
  },
  message: { flex: 1 },
  dismissButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  pressed: { backgroundColor: colors.nube },
});
