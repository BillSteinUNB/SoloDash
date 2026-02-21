import { StyleSheet, Text, View } from "react-native";

import { colors, radii } from "@/constants/theme";

const colorMap: Record<string, string> = {
  Active: colors.success,
  Paused: colors.warning,
  Completed: colors.primary,
  Lead: colors.textMuted,
  "To Do": colors.textMuted,
  "In Progress": colors.primary,
  Blocked: colors.danger,
  Done: colors.success,
  Urgent: colors.danger,
  High: colors.warning,
  Medium: colors.primary,
  Low: colors.textMuted,
  Draft: colors.textMuted,
  Sent: colors.primary,
  Paid: colors.success,
  Overdue: colors.danger,
  Cancelled: colors.textMuted
};

export function StatusBadge({ label }: { label: string }) {
  const color = colorMap[label] ?? colors.textMuted;

  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: `${color}20` }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start"
  },
  text: {
    fontSize: 12,
    fontWeight: "700"
  }
});
