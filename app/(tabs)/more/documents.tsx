import { useMemo, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { colors, radii, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useClients } from "@/hooks/useClients";
import { useDocs } from "@/hooks/useDocs";
import { formatDateLabel } from "@/lib/format";
import { safeWrite } from "@/lib/write";

type CreateDocInput = {
  document: string;
  clientId: string;
  docType: string;
  status: string;
  tags: string;
  fileLink: string;
  notes: string;
};

const defaultCreateDoc: CreateDocInput = {
  document: "",
  clientId: "",
  docType: "Proposal",
  status: "Draft",
  tags: "",
  fileLink: "",
  notes: ""
};

export default function DocumentsScreen() {
  const { token } = useAuth();
  const { docs, refetch } = useDocs();
  const { clients } = useClients();
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [input, setInput] = useState<CreateDocInput>(defaultCreateDoc);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return docs;
    }
    return docs.filter((doc) => doc.document.toLowerCase().includes(normalized));
  }, [docs, query]);

  const clientName = (id: string) => clients.find((entry) => entry.id === id)?.name ?? "Unknown client";

  const createDoc = async () => {
    if (!input.document || !input.clientId) {
      return;
    }

    await safeWrite<{ docId: string }>(
      "/api/docs",
      "POST",
      {
        document: input.document,
        clientId: input.clientId,
        docType: input.docType,
        status: input.status,
        tags: input.tags
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean),
        fileLink: input.fileLink,
        notes: input.notes
      },
      token
    );

    setShowModal(false);
    setInput(defaultCreateDoc);
    await refetch();
  };

  return (
    <>
      <Screen>
        <Card>
          <SectionHeader title="Documents" actionLabel="Add Document" onAction={() => setShowModal(true)} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search document name"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
        </Card>

        {filtered.map((doc) => (
          <Pressable key={doc.id} onPress={() => (doc.fileLink ? void Linking.openURL(doc.fileLink) : undefined)}>
            <Card>
              <Text style={styles.title}>{doc.document}</Text>
              <Text style={styles.meta}>{clientName(doc.clientId)} • {formatDateLabel(doc.created)}</Text>
              <View style={styles.badges}>
                <StatusBadge label={doc.docType} />
                <StatusBadge label={doc.status} />
              </View>
            </Card>
          </Pressable>
        ))}
      </Screen>

      <Modal visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalContainer}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Document</Text>
            <TextInput
              value={input.document}
              onChangeText={(text) => setInput((previous) => ({ ...previous, document: text }))}
              placeholder="Document name"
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
              value={input.docType}
              onChangeText={(text) => setInput((previous) => ({ ...previous, docType: text }))}
              placeholder="Doc Type"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.status}
              onChangeText={(text) => setInput((previous) => ({ ...previous, status: text }))}
              placeholder="Status"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.tags}
              onChangeText={(text) => setInput((previous) => ({ ...previous, tags: text }))}
              placeholder="Tags (comma-separated)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={input.fileLink}
              onChangeText={(text) => setInput((previous) => ({ ...previous, fileLink: text }))}
              placeholder="File URL"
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
              <Pressable style={styles.secondaryButton} onPress={() => setShowModal(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryButton} onPress={() => void createDoc()}>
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.panelAlt,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  meta: {
    color: colors.textMuted
  },
  badges: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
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
