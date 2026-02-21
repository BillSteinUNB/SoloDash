import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useClients } from "@/hooks/useClients";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { formatDateLabel } from "@/lib/format";
import { safeWrite } from "@/lib/write";
import { Priority, TaskStatus } from "@/types/domain";

const statusFilters: Array<TaskStatus | "All"> = ["All", "To Do", "In Progress", "Blocked", "Done"];
const priorityFilters: Array<Priority | "All"> = ["All", "Urgent", "High", "Medium", "Low"];
const groupByOptions = ["None", "By Client", "By Project"] as const;

type CreateTaskInput = {
  task: string;
  clientId: string;
  projectId: string;
  priority: Priority;
  dueDate: string;
  timeEstimate: string;
  notes: string;
};

const defaultCreateInput: CreateTaskInput = {
  task: "",
  clientId: "",
  projectId: "",
  priority: "Medium",
  dueDate: "",
  timeEstimate: "",
  notes: ""
};

export default function TasksScreen() {
  const { token } = useAuth();
  const { tasks, loading, refetch } = useTasks();
  const { clients } = useClients();
  const { projects } = useProjects();
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "All">("All");
  const [groupBy, setGroupBy] = useState<(typeof groupByOptions)[number]>("None");
  const [showCreate, setShowCreate] = useState(false);
  const [input, setInput] = useState<CreateTaskInput>(defaultCreateInput);

  const filteredTasks = useMemo(() => {
    return [...tasks]
      .filter((task) => (statusFilter === "All" ? true : task.status === statusFilter))
      .filter((task) => (priorityFilter === "All" ? true : task.priority === priorityFilter))
      .sort((a, b) => {
        const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        return aDue - bDue;
      });
  }, [tasks, statusFilter, priorityFilter]);

  const clientName = (clientId: string) => clients.find((entry) => entry.id === clientId)?.name ?? "Unknown client";
  const projectName = (projectId: string) => projects.find((entry) => entry.id === projectId)?.projectName ?? "No project";

  const grouped = useMemo(() => {
    if (groupBy === "None") {
      return [{ key: "All Tasks", tasks: filteredTasks }];
    }

    const map = new Map<string, typeof filteredTasks>();
    filteredTasks.forEach((task) => {
      const key = groupBy === "By Client" ? clientName(task.clientId) : projectName(task.projectId);
      const list = map.get(key) ?? [];
      map.set(key, [...list, task]);
    });

    return Array.from(map.entries()).map(([key, groupedTasks]) => ({ key, tasks: groupedTasks }));
  }, [filteredTasks, groupBy, clients, projects]);

  const markDone = async (id: string) => {
    await safeWrite<{ success: boolean }>(
      `/api/tasks/${id}`,
      "PATCH",
      { status: "Done" },
      token
    );
    await refetch();
  };

  const createTask = async () => {
    if (!input.task.trim() || !input.clientId) {
      return;
    }

    await safeWrite<{ taskId: string }>(
      "/api/tasks",
      "POST",
      {
        task: input.task,
        clientId: input.clientId,
        projectId: input.projectId || undefined,
        priority: input.priority,
        dueDate: input.dueDate || undefined,
        timeEstimate: input.timeEstimate ? Number(input.timeEstimate) : undefined,
        notes: input.notes
      },
      token
    );

    setShowCreate(false);
    setInput(defaultCreateInput);
    await refetch();
  };

  return (
    <>
      <Screen refreshing={loading} onRefresh={() => void refetch()}>
        <Card>
          <SectionHeader title="Tasks" actionLabel="Add Task" onAction={() => setShowCreate(true)} />

          <View style={styles.rowWrap}>
            {groupByOptions.map((option) => (
              <Pressable key={option} onPress={() => setGroupBy(option)} style={[styles.pill, groupBy === option && styles.pillActive]}>
                <Text style={[styles.pillText, groupBy === option && styles.pillTextActive]}>{option}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.rowWrap}>
            {statusFilters.map((option) => (
              <Pressable key={option} onPress={() => setStatusFilter(option)} style={[styles.pill, statusFilter === option && styles.pillActive]}>
                <Text style={[styles.pillText, statusFilter === option && styles.pillTextActive]}>{option}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.rowWrap}>
            {priorityFilters.map((option) => (
              <Pressable
                key={option}
                onPress={() => setPriorityFilter(option)}
                style={[styles.pill, priorityFilter === option && styles.pillActive]}
              >
                <Text style={[styles.pillText, priorityFilter === option && styles.pillTextActive]}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {grouped.map((group) => (
          <Card key={group.key}>
            <Text style={styles.groupTitle}>{group.key}</Text>
            {group.tasks.map((task) => (
              <View key={task.id} style={styles.taskRow}>
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Text style={styles.taskName}>{task.task}</Text>
                  <Text style={styles.taskMeta}>
                    {clientName(task.clientId)} • {formatDateLabel(task.dueDate)}
                  </Text>
                  <View style={styles.badgeRow}>
                    <StatusBadge label={task.priority} />
                    <StatusBadge label={task.status} />
                  </View>
                </View>
                {task.status !== "Done" ? (
                  <Pressable style={styles.doneButton} onPress={() => void markDone(task.id)}>
                    <Text style={styles.doneButtonText}>Mark Done</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
            {!group.tasks.length ? <Text style={styles.empty}>No tasks in this group.</Text> : null}
          </Card>
        ))}
      </Screen>

      <Modal visible={showCreate} animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <View style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Task</Text>

            <TextInput
              value={input.task}
              onChangeText={(text) => setInput((previous) => ({ ...previous, task: text }))}
              placeholder="Task name"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.clientId}
              onChangeText={(text) => setInput((previous) => ({ ...previous, clientId: text }))}
              placeholder="Client ID"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.projectId}
              onChangeText={(text) => setInput((previous) => ({ ...previous, projectId: text }))}
              placeholder="Project ID (optional)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.priority}
              onChangeText={(text) => setInput((previous) => ({ ...previous, priority: text as Priority }))}
              placeholder="Priority"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.dueDate}
              onChangeText={(text) => setInput((previous) => ({ ...previous, dueDate: text }))}
              placeholder="Due date YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.timeEstimate}
              onChangeText={(text) => setInput((previous) => ({ ...previous, timeEstimate: text }))}
              placeholder="Time estimate (hours)"
              keyboardType="numeric"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.notes}
              onChangeText={(text) => setInput((previous) => ({ ...previous, notes: text }))}
              placeholder="Notes"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
              multiline
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setShowCreate(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void createTask()}>
                <Text style={styles.primaryButtonText}>Create</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  pill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.panelAlt,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6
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
  groupTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  taskRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "center"
  },
  taskName: {
    color: colors.text,
    fontWeight: "700"
  },
  taskMeta: {
    color: colors.textMuted
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  doneButton: {
    backgroundColor: colors.success,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  doneButtonText: {
    color: colors.background,
    fontWeight: "800"
  },
  empty: {
    color: colors.textMuted,
    textAlign: "center"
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
    fontWeight: "800",
    marginBottom: spacing.sm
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
