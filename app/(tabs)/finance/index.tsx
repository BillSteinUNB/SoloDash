import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useClients } from "@/hooks/useClients";
import { useExpenses } from "@/hooks/useExpenses";
import { useInvoices } from "@/hooks/useInvoices";
import { calculateClientExpenses } from "@/lib/finance";
import { daysFromToday, formatCurrency } from "@/lib/format";
import { safeWrite } from "@/lib/write";
import { Expense } from "@/types/domain";

type ExpenseInput = {
  expense: string;
  totalCost: string;
  clients: string;
  splitType: "Even Split" | "Full";
  category: "Hosting" | "Software" | "Domain" | "Tooling" | "Other";
  recurring: boolean;
  notes: string;
};

const defaultExpenseInput: ExpenseInput = {
  expense: "",
  totalCost: "",
  clients: "",
  splitType: "Even Split",
  category: "Software",
  recurring: true,
  notes: ""
};

function sumAllocated(expenses: Expense[], clientIds: string[]) {
  return clientIds.reduce((sum, id) => sum + calculateClientExpenses(id, expenses), 0);
}

export default function FinanceScreen() {
  const { token } = useAuth();
  const { clients } = useClients();
  const { invoices, loading: invoicesLoading, refetch: refetchInvoices } = useInvoices();
  const { expenses, loading: expensesLoading, refetch: refetchExpenses } = useExpenses();
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseInput, setExpenseInput] = useState<ExpenseInput>(defaultExpenseInput);

  const activeClients = clients.filter((client) => client.status === "Active");
  const activeClientIds = activeClients.map((client) => client.id);

  const mrr = activeClients.reduce((sum, client) => sum + client.monthlyRevenue, 0);
  const totalMonthlyCosts = sumAllocated(expenses, activeClientIds);
  const netMargin = mrr - totalMonthlyCosts;
  const outstandingInvoices = invoices.filter((invoice) => invoice.status === "Sent").length;

  const clientNames = useMemo(() => new Map(clients.map((client) => [client.id, client.name])), [clients]);

  const upcoming = invoices.filter((invoice) => {
    const days = daysFromToday(invoice.dueDate);
    return (invoice.status === "Draft" || invoice.status === "Sent") && days !== null && days >= 0;
  });

  const overdue = invoices.filter((invoice) => {
    const days = daysFromToday(invoice.dueDate);
    return days !== null && days < 0 && invoice.status !== "Paid" && invoice.status !== "Cancelled";
  });

  const paid = [...invoices]
    .filter((invoice) => invoice.status === "Paid")
    .sort((a, b) => {
      const aTime = a.paidDate ? new Date(a.paidDate).getTime() : 0;
      const bTime = b.paidDate ? new Date(b.paidDate).getTime() : 0;
      return bTime - aTime;
    });

  const updateInvoiceStatus = async (id: string, status: "Sent" | "Paid") => {
    await safeWrite<{ success: boolean }>(
      `/api/invoices/${id}`,
      "PATCH",
      { status },
      token
    );
    await refetchInvoices();
  };

  const addExpense = async () => {
    if (!expenseInput.expense || !expenseInput.totalCost) {
      return;
    }

    const clientsRaw = expenseInput.clients
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    await safeWrite<{ expenseId: string }>(
      "/api/expenses",
      "POST",
      {
        expense: expenseInput.expense,
        totalCost: Number(expenseInput.totalCost),
        clients: clientsRaw,
        splitType: expenseInput.splitType,
        category: expenseInput.category,
        recurring: expenseInput.recurring,
        notes: expenseInput.notes
      },
      token
    );

    setShowExpenseModal(false);
    setExpenseInput(defaultExpenseInput);
    await refetchExpenses();
  };

  const loading = invoicesLoading || expensesLoading;

  return (
    <>
      <Screen refreshing={loading} onRefresh={() => void Promise.all([refetchInvoices(), refetchExpenses()])}>
        <View style={styles.metricGrid}>
          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Total MRR</Text>
            <Text style={styles.metricValue}>{formatCurrency(mrr, true)}</Text>
          </Card>
          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Monthly Costs</Text>
            <Text style={styles.metricValue}>{formatCurrency(totalMonthlyCosts, true)}</Text>
          </Card>
          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Net Margin</Text>
            <Text style={[styles.metricValue, { color: netMargin >= 0 ? colors.success : colors.danger }]}>
              {formatCurrency(netMargin, true)}
            </Text>
          </Card>
          <Card style={styles.metricCard}>
            <Text style={styles.metricLabel}>Outstanding</Text>
            <Text style={styles.metricValue}>{outstandingInvoices}</Text>
          </Card>
        </View>

        <Card>
          <SectionHeader title="MRR Breakdown" />
          {activeClients.map((client) => {
            const allocated = calculateClientExpenses(client.id, expenses);
            const clientMargin = client.monthlyRevenue - allocated;
            return (
              <View key={client.id} style={styles.row}>
                <Text style={styles.rowTitle}>{client.name}</Text>
                <Text style={styles.rowMeta}>
                  {formatCurrency(client.monthlyRevenue)} • Costs {formatCurrency(allocated)} • Margin {formatCurrency(clientMargin)}
                </Text>
              </View>
            );
          })}
        </Card>

        <Card>
          <SectionHeader title="Invoice Tracker" />
          <Text style={styles.subheading}>Upcoming</Text>
          {upcoming.slice(0, 6).map((invoice) => (
            <View key={invoice.id} style={styles.row}>
              <Text style={styles.rowTitle}>{invoice.invoice}</Text>
              <Text style={styles.rowMeta}>
                {clientNames.get(invoice.clientId)} • {formatCurrency(invoice.amount)} • due in {daysFromToday(invoice.dueDate)} days
              </Text>
              <View style={styles.actionRow}>
                <StatusBadge label={invoice.status} />
                {invoice.status === "Draft" ? (
                  <Pressable style={styles.actionButton} onPress={() => void updateInvoiceStatus(invoice.id, "Sent")}>
                    <Text style={styles.actionButtonText}>Mark Sent</Text>
                  </Pressable>
                ) : null}
                {invoice.status === "Sent" ? (
                  <Pressable style={styles.actionButton} onPress={() => void updateInvoiceStatus(invoice.id, "Paid")}>
                    <Text style={styles.actionButtonText}>Mark Paid</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}

          <Text style={styles.subheading}>Overdue</Text>
          {overdue.slice(0, 6).map((invoice) => (
            <View key={invoice.id} style={styles.row}>
              <Text style={[styles.rowTitle, { color: colors.danger }]}>{invoice.invoice}</Text>
              <Text style={styles.rowMeta}>
                {clientNames.get(invoice.clientId)} • {formatCurrency(invoice.amount)} • {Math.abs(daysFromToday(invoice.dueDate) ?? 0)} days overdue
              </Text>
            </View>
          ))}

          <Text style={styles.subheading}>Paid History</Text>
          {paid.slice(0, 6).map((invoice) => (
            <View key={invoice.id} style={styles.row}>
              <Text style={styles.rowTitle}>{invoice.invoice}</Text>
              <Text style={styles.rowMeta}>
                {clientNames.get(invoice.clientId)} • {formatCurrency(invoice.amount)} • paid {invoice.paidDate ?? "-"}
              </Text>
            </View>
          ))}
        </Card>

        <Card>
          <SectionHeader title="Expenses" actionLabel="Add Expense" onAction={() => setShowExpenseModal(true)} />
          {expenses.map((expense) => (
            <View key={expense.id} style={styles.row}>
              <Text style={styles.rowTitle}>{expense.expense}</Text>
              <Text style={styles.rowMeta}>
                {formatCurrency(expense.totalCost)} • {expense.category} • {expense.clients.length} clients
              </Text>
              <View style={styles.actionRow}>
                <StatusBadge label={expense.splitType} />
                {expense.recurring ? <StatusBadge label="Recurring" /> : null}
              </View>
            </View>
          ))}
          {!expenses.length ? <Text style={styles.rowMeta}>No expenses yet.</Text> : null}
        </Card>
      </Screen>

      <Modal visible={showExpenseModal} animationType="slide" onRequestClose={() => setShowExpenseModal(false)}>
        <View style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Expense</Text>
            <TextInput
              value={expenseInput.expense}
              onChangeText={(text) => setExpenseInput((previous) => ({ ...previous, expense: text }))}
              placeholder="Expense name"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={expenseInput.totalCost}
              onChangeText={(text) => setExpenseInput((previous) => ({ ...previous, totalCost: text }))}
              placeholder="Total cost"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              style={styles.input}
            />
            <TextInput
              value={expenseInput.clients}
              onChangeText={(text) => setExpenseInput((previous) => ({ ...previous, clients: text }))}
              placeholder="Client IDs (comma-separated)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={expenseInput.splitType}
              onChangeText={(text) =>
                setExpenseInput((previous) => ({ ...previous, splitType: text === "Full" ? "Full" : "Even Split" }))
              }
              placeholder="Split type"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={expenseInput.category}
              onChangeText={(text) =>
                setExpenseInput((previous) => ({
                  ...previous,
                  category: ["Hosting", "Software", "Domain", "Tooling", "Other"].includes(text)
                    ? (text as ExpenseInput["category"])
                    : "Other"
                }))
              }
              placeholder="Category"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={expenseInput.notes}
              onChangeText={(text) => setExpenseInput((previous) => ({ ...previous, notes: text }))}
              placeholder="Notes"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
              multiline
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setShowExpenseModal(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void addExpense()}>
                <Text style={styles.primaryButtonText}>Save</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: "800",
    fontSize: 24
  },
  row: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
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
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
    alignItems: "center"
  },
  actionButton: {
    backgroundColor: colors.panelAlt,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6
  },
  actionButtonText: {
    color: colors.text,
    fontWeight: "700"
  },
  subheading: {
    color: colors.text,
    fontWeight: "800",
    marginTop: spacing.md
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background
  },
  modalContent: {
    padding: spacing.lg,
    gap: spacing.sm
  },
  modalTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800"
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.panelAlt,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.md
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  secondaryButtonText: {
    color: colors.textMuted,
    fontWeight: "700"
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  primaryButtonText: {
    color: colors.text,
    fontWeight: "700"
  }
});
