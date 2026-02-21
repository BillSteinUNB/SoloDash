import { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useClients } from "@/hooks/useClients";
import { useProjects } from "@/hooks/useProjects";
import { useTasks } from "@/hooks/useTasks";
import { formatCurrency } from "@/lib/format";
import { safeWrite } from "@/lib/write";
import { Project } from "@/types/domain";

export default function ProjectsScreen() {
  const { token } = useAuth();
  const { projects, refetch } = useProjects();
  const { clients } = useClients();
  const { tasks } = useTasks();
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [hoursInput, setHoursInput] = useState("");
  const [statusInput, setStatusInput] = useState("");

  const statuses = useMemo(() => ["All", ...new Set(projects.map((item) => item.status))], [projects]);
  const types = useMemo(() => ["All", ...new Set(projects.map((item) => item.type))], [projects]);
  const clientsList = useMemo(() => ["All", ...new Set(clients.map((item) => item.id))], [clients]);

  const filtered = useMemo(() => {
    return projects.filter((project) => {
      if (statusFilter !== "All" && project.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "All" && project.type !== typeFilter) {
        return false;
      }
      if (clientFilter !== "All" && project.clientId !== clientFilter) {
        return false;
      }
      return true;
    });
  }, [projects, statusFilter, typeFilter, clientFilter]);

  const clientName = (id: string) => clients.find((entry) => entry.id === id)?.name ?? "Unknown client";

  const openProject = (project: Project) => {
    setSelectedProject(project);
    setHoursInput(String(project.hoursSpent));
    setStatusInput(project.status);
  };

  const saveProject = async () => {
    if (!selectedProject) {
      return;
    }

    await safeWrite<{ success: boolean }>(
      `/api/projects/${selectedProject.id}`,
      "PATCH",
      {
        hoursSpent: Number(hoursInput),
        status: statusInput
      },
      token
    );

    setSelectedProject(null);
    await refetch();
  };

  return (
    <>
      <Screen>
        <Card>
          <SectionHeader title="Project Filters" />
          <View style={styles.filterRow}>
            {statuses.slice(0, 6).map((entry) => (
              <Pressable key={entry} onPress={() => setStatusFilter(entry)} style={[styles.pill, statusFilter === entry && styles.pillActive]}>
                <Text style={[styles.pillText, statusFilter === entry && styles.pillTextActive]}>{entry}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.filterRow}>
            {types.slice(0, 6).map((entry) => (
              <Pressable key={entry} onPress={() => setTypeFilter(entry)} style={[styles.pill, typeFilter === entry && styles.pillActive]}>
                <Text style={[styles.pillText, typeFilter === entry && styles.pillTextActive]}>{entry}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.filterRow}>
            {clientsList.slice(0, 6).map((entry) => (
              <Pressable key={entry} onPress={() => setClientFilter(entry)} style={[styles.pill, clientFilter === entry && styles.pillActive]}>
                <Text style={[styles.pillText, clientFilter === entry && styles.pillTextActive]}>
                  {entry === "All" ? "All Clients" : clientName(entry)}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {filtered.map((project) => {
          const denominator = project.hoursEstimated || 1;
          const progress = Math.min(1, project.hoursSpent / denominator);
          const relatedTasks = tasks.filter((task) => task.projectId === project.id);
          return (
            <Pressable key={project.id} onPress={() => openProject(project)}>
              <Card>
                <Text style={styles.projectTitle}>{project.projectName}</Text>
                <Text style={styles.meta}>{clientName(project.clientId)}</Text>
                <View style={styles.badgeRow}>
                  <StatusBadge label={project.status} />
                  <StatusBadge label={project.type} />
                  <StatusBadge label={project.priority} />
                </View>
                <Text style={styles.meta}>Budget: {formatCurrency(project.budget)}</Text>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
                </View>
                <Text style={styles.meta}>
                  {project.hoursSpent} of {project.hoursEstimated} hours • {relatedTasks.length} linked tasks
                </Text>
              </Card>
            </Pressable>
          );
        })}
      </Screen>

      <Modal visible={Boolean(selectedProject)} animationType="slide" onRequestClose={() => setSelectedProject(null)}>
        <View style={styles.modalContainer}>
          <Card>
            <Text style={styles.modalTitle}>{selectedProject?.projectName}</Text>
            <TextInput
              value={hoursInput}
              onChangeText={setHoursInput}
              keyboardType="numeric"
              style={styles.input}
              placeholder="Hours spent"
              placeholderTextColor={colors.textMuted}
            />
            <TextInput
              value={statusInput}
              onChangeText={setStatusInput}
              style={styles.input}
              placeholder="Status"
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setSelectedProject(null)}>
                <Text style={styles.secondaryButtonText}>Close</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void saveProject()}>
                <Text style={styles.primaryButtonText}>Save</Text>
              </Pressable>
            </View>
          </Card>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  filterRow: {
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
    fontSize: 12,
    fontWeight: "600"
  },
  pillTextActive: {
    color: colors.primary
  },
  projectTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  meta: {
    color: colors.textMuted
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  progressTrack: {
    width: "100%",
    height: 8,
    borderRadius: radii.pill,
    overflow: "hidden",
    backgroundColor: colors.panelAlt
  },
  progressBar: {
    height: "100%",
    backgroundColor: colors.primary
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg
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
    gap: spacing.sm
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
