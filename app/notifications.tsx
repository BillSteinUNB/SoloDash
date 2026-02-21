import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { colors, spacing } from "@/constants/theme";
import { useNotificationCenter } from "@/context/NotificationContext";
import { formatDateLabel } from "@/lib/format";

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, markAsRead } = useNotificationCenter();

  const handlePress = async (id: string, targetPath?: string) => {
    await markAsRead(id);
    if (targetPath) {
      router.push(targetPath as never);
    }
  };

  return (
    <Screen>
      <Card>
        <SectionHeader title="Notification Center" />
        {notifications.map((notification) => (
          <Pressable
            key={notification.id}
            onPress={() => void handlePress(notification.id, notification.targetPath)}
            style={[styles.row, !notification.read && styles.rowUnread]}
          >
            <Text style={styles.message}>{notification.message}</Text>
            <Text style={styles.meta}>{formatDateLabel(notification.createdAt)}</Text>
          </Pressable>
        ))}
        {!notifications.length ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.meta}>No notifications yet.</Text>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs
  },
  rowUnread: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingLeft: spacing.sm
  },
  message: {
    color: colors.text,
    fontWeight: "700"
  },
  meta: {
    color: colors.textMuted
  },
  emptyWrap: {
    paddingTop: spacing.md,
    alignItems: "center"
  }
});
