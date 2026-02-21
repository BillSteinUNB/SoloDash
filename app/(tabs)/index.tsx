import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useNotificationCenter } from "@/context/NotificationContext";
import { useClients } from "@/hooks/useClients";
import { useInvoices } from "@/hooks/useInvoices";
import { useTasks } from "@/hooks/useTasks";
import { daysFromToday, formatCurrency } from "@/lib/format";

export default function HomeScreen() {
  const router = useRouter();
  const { clients, loading: clientsLoading, refetch: refetchClients } = useClients();
  const { tasks, loading: tasksLoading, refetch: refetchTasks } = useTasks();
  const { invoices, loading: invoicesLoading, refetch: refetchInvoices } = useInvoices();
  const { unreadCount } = useNotificationCenter();

  const activeClients = clients.filter((client) => client.status === "Active");
  const mrr = activeClients.reduce((sum, client) => sum + client.monthlyRevenue, 0);

  const overdueTasks = tasks.filter((task) => {
    const days = daysFromToday(task.dueDate);
    return days !== null && days < 0 && task.status !== "Done";
  });

  const upcomingInvoices = invoices
    .filter((invoice) => {
      const days = daysFromToday(invoice.dueDate);
      return days !== null && days >= 0 && days <= 14;
    })
    .sort((a, b) => {
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    });

  const staleClients = clients.filter((client) => {
    const days = daysFromToday(client.lastContacted);
    return days !== null && days < -14;
  });

  const todaysTasks = tasks.filter((task) => {
    const days = daysFromToday(task.dueDate);
    return task.status === "In Progress" || days === 0;
  });

  const clientMap = useMemo(
    () => new Map(clients.map((client) => [client.id, client.name])),
    [clients]
  );

  const loading = clientsLoading || tasksLoading || invoicesLoading;

  const refreshAll = async () => {
    await Promise.all([refetchClients(), refetchTasks(), refetchInvoices()]);
  };

  return (
    <Screen refreshing={loading} onRefresh={() => void refreshAll()}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Business health</Text>
        <Pressable style={styles.bellButton} onPress={() => router.push("/notifications")}> 
          <Ionicons name="notifications-outline" size={20} color={colors.text} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{Math.min(unreadCount, 99)}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.metricGrid}>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>MRR</Text>
          <Text style={styles.metricValue}>{formatCurrency(mrr, true)}/mo</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Active Clients</Text>
          <Text style={styles.metricValue}>{activeClients.length}</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Overdue Tasks</Text>
          <Text style={styles.metricValue}>{overdueTasks.length}</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.metricLabel}>Upcoming Invoices</Text>
          <Text style={styles.metricValue}>{upcomingInvoices.length}</Text>
        </Card>
      </View>

      <Card>
        <SectionHeader title="Upcoming Invoices" />
        {upcomingInvoices.slice(0, 3).map((invoice) => {
          const dueIn = daysFromToday(invoice.dueDate);
          return (
            <Pressable key={invoice.id} style={styles.listRow} onPress={() => router.push(`/(tabs)/clients/${invoice.clientId}`)}>
              <Text style={styles.rowTitle}>{invoice.invoice}</Text>
              <Text style={styles.rowMeta}>
                {clientMap.get(invoice.clientId) ?? "Unknown client"} • {formatCurrency(invoice.amount, true)} • due in {dueIn} days
              </Text>
            </Pressable>
          );
        })}
        {!upcomingInvoices.length ? <Text style={styles.empty}>No upcoming invoices in the next 14 days.</Text> : null}
      </Card>

      <Card>
        <SectionHeader title="Overdue Tasks" />
        {overdueTasks.slice(0, 3).map((task) => {
          const overdueBy = Math.abs(daysFromToday(task.dueDate) ?? 0);
          return (
            <Pressable key={task.id} style={styles.listRow} onPress={() => router.push(`/(tabs)/clients/${task.clientId}`)}>
              <Text style={styles.rowTitle}>{task.task}</Text>
              <Text style={styles.rowMeta}>
                {clientMap.get(task.clientId) ?? "Unknown client"} • {overdueBy} days overdue
              </Text>
              <StatusBadge label={task.priority} />
            </Pressable>
          );
        })}
        {!overdueTasks.length ? <Text style={styles.empty}>No overdue tasks.</Text> : null}
      </Card>

      <Card>
        <SectionHeader title="Today's Tasks" />
        {todaysTasks.slice(0, 3).map((task) => (
          <Pressable key={task.id} style={styles.listRow} onPress={() => router.push(`/(tabs)/clients/${task.clientId}`)}>
            <Text style={styles.rowTitle}>{task.task}</Text>
            <Text style={styles.rowMeta}>{clientMap.get(task.clientId) ?? "Unknown client"}</Text>
            <StatusBadge label={task.priority} />
          </Pressable>
        ))}
        {!todaysTasks.length ? <Text style={styles.empty}>No tasks due today.</Text> : null}
      </Card>

      <Card>
        <SectionHeader title="Stale Clients" />
        {staleClients.slice(0, 3).map((client) => {
          const age = Math.abs(daysFromToday(client.lastContacted) ?? 0);
          return (
            <Pressable key={client.id} style={styles.listRow} onPress={() => router.push(`/(tabs)/clients/${client.id}`)}>
              <Text style={styles.rowTitle}>{client.name}</Text>
              <Text style={styles.rowMeta}>Last contacted {age} days ago</Text>
            </Pressable>
          );
        })}
        {!staleClients.length ? <Text style={styles.empty}>No stale clients right now.</Text> : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800"
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.panelAlt
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: colors.danger,
    minWidth: 16,
    height: 16,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3
  },
  badgeText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "700"
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  metricCard: {
    width: "48%"
  },
  metricLabel: {
    color: colors.textMuted,
    fontWeight: "600"
  },
  metricValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800"
  },
  listRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs
  },
  rowTitle: {
    color: colors.text,
    fontWeight: "700"
  },
  rowMeta: {
    color: colors.textMuted
  },
  empty: {
    color: colors.textMuted,
    textAlign: "center"
  }
});
