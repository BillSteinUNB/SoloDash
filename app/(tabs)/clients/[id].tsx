import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useActivityLog } from "@/hooks/useActivityLog";
import { useClients } from "@/hooks/useClients";
import { useDocs } from "@/hooks/useDocs";
import { useExpenses } from "@/hooks/useExpenses";
import { useInvoices } from "@/hooks/useInvoices";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { calculateClientExpenses } from "@/lib/finance";
import { formatCurrency, formatDateLabel, isoToday } from "@/lib/format";
import { safeWrite } from "@/lib/write";

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.actionButton}>
      <Text style={styles.actionButtonText}>{label}</Text>
    </Pressable>
  );
}

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { clients, refetch: refetchClients } = useClients();
  const { tasks } = useTasks();
  const { projects } = useProjects();
  const { docs } = useDocs();
  const { invoices } = useInvoices(id);
  const { expenses } = useExpenses();
  const { entries, refetch: refetchEntries } = useActivityLog(id);
  const [expanded, setExpanded] = useState({
    financial: true,
    tasks: true,
    documents: false,
    projects: false,
    notes: false,
    activity: false
  });

  const client = useMemo(() => clients.find((entry) => entry.id === id), [clients, id]);

  const clientTasks = useMemo(() => tasks.filter((task) => task.clientId === id), [tasks, id]);
  const clientProjects = useMemo(() => projects.filter((project) => project.clientId === id), [projects, id]);
  const clientDocs = useMemo(() => docs.filter((doc) => doc.clientId === id), [docs, id]);

  if (!client) {
    return (
      <Screen>
        <Text style={styles.empty}>Client not found.</Text>
      </Screen>
    );
  }

  const allocatedCosts = calculateClientExpenses(client.id, expenses);
  const netMargin = client.monthlyRevenue - allocatedCosts;
  const totalHours = entries.reduce((sum, entry) => sum + entry.hours, 0);

  const toggle = (key: keyof typeof expanded) => {
    setExpanded((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const markContacted = async () => {
    await safeWrite<{ success: boolean }>(
      `/api/clients/${client.id}`,
      "PATCH",
      { lastContacted: isoToday() },
      token
    );
    await refetchClients();
  };

  const onAddActivity = async () => {
    await safeWrite<{ entryId: string }>(
      "/api/activity-log",
      "POST",
      {
        entry: `Work log for ${client.name}`,
        clientId: client.id,
        date: isoToday(),
        tags: ["Admin"],
        notes: "Added from quick action"
      },
      token
    );

    await refetchEntries();
  };

  return (
    <Screen>
      <Card>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.clientTitle}>{client.name}</Text>
            <Text style={styles.meta}>{client.contactName || "No contact name"}</Text>
          </View>
          <StatusBadge label={client.status} />
        </View>

        <View style={styles.quickActionRow}>
          {client.contactEmail ? (
            <ActionButton label="Email" onPress={() => void Linking.openURL(`mailto:${client.contactEmail}`)} />
          ) : null}
          {client.contactPhone ? (
            <ActionButton label="Call" onPress={() => void Linking.openURL(`tel:${client.contactPhone}`)} />
          ) : null}
          {client.contactPhone ? (
            <ActionButton label="SMS" onPress={() => void Linking.openURL(`sms:${client.contactPhone}`)} />
          ) : null}
          <ActionButton label="Mark Contacted" onPress={() => void markContacted()} />
        </View>
      </Card>

      <Card>
        <Pressable onPress={() => toggle("financial")}>
          <SectionHeader title="Financial Summary" actionLabel={expanded.financial ? "Collapse" : "Expand"} onAction={() => toggle("financial")} />
        </Pressable>
        {expanded.financial ? (
          <>
            <Text style={styles.meta}>Billing Model: {client.billingModel || "-"}</Text>
            <Text style={styles.meta}>Invoice Cycle: {client.invoiceCycle || "-"}</Text>
            <Text style={styles.amount}>{formatCurrency(client.monthlyRevenue, true)}/mo</Text>
            <Text style={styles.meta}>Next Invoice: {formatDateLabel(client.nextInvoice)} ({formatCurrency(client.invoiceAmount, true)})</Text>
            <Text style={styles.meta}>Allocated Costs: {formatCurrency(allocatedCosts)}</Text>
            <Text style={[styles.meta, { color: netMargin >= 0 ? colors.success : colors.danger }]}>Net Margin: {formatCurrency(netMargin)}</Text>
            <Text style={styles.meta}>Invoices: {invoices.length}</Text>
          </>
        ) : null}
      </Card>

      <Card>
        <SectionHeader title="Tasks" actionLabel={expanded.tasks ? "Collapse" : "Expand"} onAction={() => toggle("tasks")} />
        {expanded.tasks ? (
          <>
            {clientTasks.slice(0, 6).map((task) => (
              <View key={task.id} style={styles.listRow}>
                <Text style={styles.rowTitle}>{task.task}</Text>
                <View style={styles.badgeRow}>
                  <StatusBadge label={task.status} />
                  <StatusBadge label={task.priority} />
                </View>
              </View>
            ))}
            {!clientTasks.length ? <Text style={styles.meta}>No tasks yet.</Text> : null}
          </>
        ) : null}
      </Card>

      <Card>
        <SectionHeader title={`Activity Log (${totalHours.toFixed(1)}h)`} actionLabel={expanded.activity ? "Collapse" : "Expand"} onAction={() => toggle("activity")} />
        {expanded.activity ? (
          <>
            {entries.map((entry) => (
              <View key={entry.id} style={styles.listRow}>
                <Text style={styles.rowTitle}>{entry.entry}</Text>
                <Text style={styles.meta}>{formatDateLabel(entry.date)} {entry.hours ? `• ${entry.hours}h` : ""}</Text>
              </View>
            ))}
            {!entries.length ? <Text style={styles.meta}>No activity log entries yet.</Text> : null}
            <ActionButton label="Add Entry" onPress={() => void onAddActivity()} />
          </>
        ) : null}
      </Card>

      <Card>
        <SectionHeader title="Documents" actionLabel={expanded.documents ? "Collapse" : "Expand"} onAction={() => toggle("documents")} />
        {expanded.documents ? (
          <>
            {clientDocs.map((doc) => (
              <Pressable key={doc.id} onPress={() => (doc.fileLink ? void Linking.openURL(doc.fileLink) : undefined)} style={styles.listRow}>
                <Text style={styles.rowTitle}>{doc.document}</Text>
                <View style={styles.badgeRow}>
                  <StatusBadge label={doc.docType} />
                  <StatusBadge label={doc.status} />
                </View>
              </Pressable>
            ))}
            {!clientDocs.length ? <Text style={styles.meta}>No documents linked.</Text> : null}
          </>
        ) : null}
      </Card>

      <Card>
        <SectionHeader title="Projects" actionLabel={expanded.projects ? "Collapse" : "Expand"} onAction={() => toggle("projects")} />
        {expanded.projects ? (
          <>
            {clientProjects.map((project) => {
              const denominator = project.hoursEstimated || 1;
              const progress = Math.min(1, project.hoursSpent / denominator);
              return (
                <View key={project.id} style={styles.listRow}>
                  <Text style={styles.rowTitle}>{project.projectName}</Text>
                  <Text style={styles.meta}>{project.type} • Budget {formatCurrency(project.budget)}</Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
                  </View>
                  <Text style={styles.meta}>
                    {project.hoursSpent}h / {project.hoursEstimated}h
                  </Text>
                </View>
              );
            })}
            {!clientProjects.length ? <Text style={styles.meta}>No projects linked.</Text> : null}
          </>
        ) : null}
      </Card>

      <Card>
        <SectionHeader title="Notes" actionLabel={expanded.notes ? "Collapse" : "Expand"} onAction={() => toggle("notes")} />
        {expanded.notes ? <Text style={styles.meta}>{client.notes || "No notes yet."}</Text> : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    color: colors.textMuted,
    textAlign: "center"
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md
  },
  clientTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800"
  },
  meta: {
    color: colors.textMuted,
    lineHeight: 20
  },
  amount: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800"
  },
  quickActionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  actionButton: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panelAlt,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md
  },
  actionButtonText: {
    color: colors.text,
    fontWeight: "700"
  },
  listRow: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.xs
  },
  rowTitle: {
    color: colors.text,
    fontWeight: "700"
  },
  badgeRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  progressTrack: {
    width: "100%",
    height: 8,
    backgroundColor: colors.panelAlt,
    borderRadius: radii.pill,
    overflow: "hidden"
  },
  progressBar: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radii.pill
  }
});
