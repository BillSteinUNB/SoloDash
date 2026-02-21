import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useClients } from "@/hooks/useClients";
import { daysFromToday, formatCurrency, formatDateLabel } from "@/lib/format";
import type { Client, ClientStatus } from "@/types/domain";

const statuses: Array<ClientStatus | "All"> = ["All", "Active", "Paused", "Completed", "Lead"];
const sortOptions = ["Name", "Revenue", "Last Contacted"] as const;

function stalenessColor(client: Client) {
  const days = daysFromToday(client.lastContacted);
  if (days === null) {
    return colors.danger;
  }

  const age = Math.abs(days);
  if (age <= 7) {
    return colors.success;
  }

  if (age <= 14) {
    return colors.warning;
  }

  return colors.danger;
}

export default function ClientsScreen() {
  const router = useRouter();
  const { clients, loading, refetch } = useClients();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ClientStatus | "All">("All");
  const [sortBy, setSortBy] = useState<(typeof sortOptions)[number]>("Name");

  const filteredClients = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    let list = [...clients];

    if (status !== "All") {
      list = list.filter((client) => client.status === status);
    }

    if (normalizedSearch) {
      list = list.filter((client) => client.name.toLowerCase().includes(normalizedSearch));
    }

    list.sort((a, b) => {
      if (sortBy === "Revenue") {
        return b.monthlyRevenue - a.monthlyRevenue;
      }

      if (sortBy === "Last Contacted") {
        const aTime = a.lastContacted ? new Date(a.lastContacted).getTime() : 0;
        const bTime = b.lastContacted ? new Date(b.lastContacted).getTime() : 0;
        return aTime - bTime;
      }

      return a.name.localeCompare(b.name);
    });

    return list;
  }, [clients, search, status, sortBy]);

  return (
    <Screen refreshing={loading} onRefresh={() => void refetch()}>
      <Card>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search clients"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <View style={styles.rowWrap}>
          {statuses.map((entry) => (
            <Pressable
              key={entry}
              onPress={() => setStatus(entry)}
              style={[styles.pill, status === entry && styles.pillActive]}
            >
              <Text style={[styles.pillText, status === entry && styles.pillTextActive]}>{entry}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.rowWrap}>
          {sortOptions.map((entry) => (
            <Pressable
              key={entry}
              onPress={() => setSortBy(entry)}
              style={[styles.pill, sortBy === entry && styles.pillActive]}
            >
              <Text style={[styles.pillText, sortBy === entry && styles.pillTextActive]}>Sort: {entry}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {filteredClients.map((client) => (
        <Pressable key={client.id} onPress={() => router.push(`/(tabs)/clients/${client.id}`)}>
          <Card>
            <View style={styles.cardHeader}>
              <Text style={styles.clientName}>{client.name}</Text>
              <StatusBadge label={client.status} />
            </View>

            <View style={styles.tagsRow}>
              {client.services.slice(0, 4).map((service) => (
                <View key={service} style={styles.tag}>
                  <Text style={styles.tagText}>{service}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.metaText}>MRR: {formatCurrency(client.monthlyRevenue, true)}/mo</Text>

            <View style={styles.lastContactRow}>
              <View style={[styles.dot, { backgroundColor: stalenessColor(client) }]} />
              <Text style={styles.metaText}>Last contacted: {formatDateLabel(client.lastContacted)}</Text>
            </View>
          </Card>
        </Pressable>
      ))}

      {!filteredClients.length ? <Text style={styles.empty}>No clients match your filters.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelAlt,
    color: colors.text,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  pill: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.panelAlt
  },
  pillActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}1F`
  },
  pillText: {
    color: colors.textMuted,
    fontWeight: "600",
    fontSize: 12
  },
  pillTextActive: {
    color: colors.primary
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  clientName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    flex: 1
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  tag: {
    backgroundColor: colors.panelAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4
  },
  tagText: {
    color: colors.textMuted,
    fontSize: 12
  },
  metaText: {
    color: colors.textMuted
  },
  lastContactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill
  },
  empty: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.md
  }
});
