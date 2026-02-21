import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";

type NotificationPrefs = {
  invoiceReminders: boolean;
  overdueTasks: boolean;
  staleClients: boolean;
  highPriorityTasks: boolean;
  stalenessThreshold: number;
  invoiceLeadTime: number;
};

const PREFS_KEY = "businessdash_notification_prefs";

const defaultPrefs: NotificationPrefs = {
  invoiceReminders: true,
  overdueTasks: true,
  staleClients: true,
  highPriorityTasks: true,
  stalenessThreshold: 14,
  invoiceLeadTime: 3
};

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(defaultPrefs);

  useEffect(() => {
    const load = async () => {
      const raw = await AsyncStorage.getItem(PREFS_KEY);
      if (!raw) {
        return;
      }
      setPrefs({ ...defaultPrefs, ...(JSON.parse(raw) as Partial<NotificationPrefs>) });
    };

    void load();
  }, []);

  const save = async (next: NotificationPrefs) => {
    setPrefs(next);
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next));
  };

  const toggleKey = async (key: keyof NotificationPrefs) => {
    if (typeof prefs[key] !== "boolean") {
      return;
    }

    const next = { ...prefs, [key]: !prefs[key] as boolean } as NotificationPrefs;
    await save(next);
  };

  const stepNumeric = async (key: "stalenessThreshold" | "invoiceLeadTime", delta: number) => {
    const min = key === "stalenessThreshold" ? 7 : 1;
    const max = key === "stalenessThreshold" ? 30 : 7;
    const nextValue = Math.max(min, Math.min(max, prefs[key] + delta));
    const next = { ...prefs, [key]: nextValue };
    await save(next);
  };

  return (
    <Screen>
      <Card>
        <SectionHeader title="Notification Preferences" />

        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceText}>Invoice reminders</Text>
          <Switch value={prefs.invoiceReminders} onValueChange={() => void toggleKey("invoiceReminders")} />
        </View>
        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceText}>Overdue tasks</Text>
          <Switch value={prefs.overdueTasks} onValueChange={() => void toggleKey("overdueTasks")} />
        </View>
        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceText}>Stale clients</Text>
          <Switch value={prefs.staleClients} onValueChange={() => void toggleKey("staleClients")} />
        </View>
        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceText}>High-priority task alerts</Text>
          <Switch value={prefs.highPriorityTasks} onValueChange={() => void toggleKey("highPriorityTasks")} />
        </View>

        <View style={styles.rangeRow}>
          <Text style={styles.preferenceText}>Staleness threshold: {prefs.stalenessThreshold} days</Text>
          <View style={styles.stepperRow}>
            <Pressable style={styles.stepButton} onPress={() => void stepNumeric("stalenessThreshold", -1)}>
              <Text style={styles.stepButtonText}>-</Text>
            </Pressable>
            <Pressable style={styles.stepButton} onPress={() => void stepNumeric("stalenessThreshold", 1)}>
              <Text style={styles.stepButtonText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.rangeRow}>
          <Text style={styles.preferenceText}>Invoice lead time: {prefs.invoiceLeadTime} days</Text>
          <View style={styles.stepperRow}>
            <Pressable style={styles.stepButton} onPress={() => void stepNumeric("invoiceLeadTime", -1)}>
              <Text style={styles.stepButtonText}>-</Text>
            </Pressable>
            <Pressable style={styles.stepButton} onPress={() => void stepNumeric("invoiceLeadTime", 1)}>
              <Text style={styles.stepButtonText}>+</Text>
            </Pressable>
          </View>
        </View>
      </Card>

      <Card>
        <SectionHeader title="App" />
        <Text style={styles.secondary}>Version: 1.0.0</Text>
        <Text style={styles.secondary}>Quiet hours: Placeholder</Text>
        <Text style={styles.secondary}>About: BusinessDash mobile-first operator dashboard.</Text>

        <Pressable style={styles.signOutButton} onPress={() => void signOut()}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preferenceRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md
  },
  preferenceText: {
    color: colors.text,
    fontWeight: "600",
    flex: 1
  },
  rangeRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  stepperRow: {
    flexDirection: "row",
    gap: spacing.xs
  },
  stepButton: {
    width: 30,
    height: 30,
    borderRadius: radii.md,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.panelAlt,
    justifyContent: "center",
    alignItems: "center"
  },
  stepButtonText: {
    color: colors.text,
    fontWeight: "800"
  },
  secondary: {
    color: colors.textMuted
  },
  signOutButton: {
    marginTop: spacing.md,
    alignSelf: "flex-start",
    borderRadius: radii.md,
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  signOutText: {
    color: colors.text,
    fontWeight: "800"
  }
});
