import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { colors, radii, spacing } from "@/constants/theme";

const entries = [
  { label: "Projects", icon: "briefcase-outline", path: "/(tabs)/more/projects" },
  { label: "Documents", icon: "document-text-outline", path: "/(tabs)/more/documents" },
  { label: "Settings", icon: "settings-outline", path: "/(tabs)/more/settings" }
] as const;

export default function MoreScreen() {
  const router = useRouter();

  return (
    <Screen>
      <Card>
        {entries.map((entry) => (
          <Pressable key={entry.label} style={styles.row} onPress={() => router.push(entry.path)}>
            <View style={styles.rowLeft}>
              <View style={styles.iconWrap}>
                <Ionicons name={entry.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.label}>{entry.label}</Text>
            </View>
            <Ionicons name="chevron-forward-outline" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: `${colors.primary}20`,
    justifyContent: "center",
    alignItems: "center"
  },
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700"
  }
});
