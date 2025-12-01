import React, { useState } from "react";
import { View, Alert, ActivityIndicator } from "react-native";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useAppContext } from "@/state/AppContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import {
  exportContactsAsJSON,
  exportContactsAsCSV,
  shareFile,
  exportRecentUpdates,
} from "@/services/export";

export default function ExportScreen() {
  const { contacts, recentUpdates } = useAppContext();
  const { theme } = useTheme();
  const [exporting, setExporting] = useState(false);

  const handleExport = async (format: "json" | "csv", type: "contacts" | "recents") => {
    setExporting(true);
    try {
      let content: string;
      let fileName: string;

      if (type === "contacts") {
        if (format === "json") {
          content = await exportContactsAsJSON(contacts);
          fileName = `contacts_${new Date().getTime()}.json`;
        } else {
          content = await exportContactsAsCSV(contacts);
          fileName = `contacts_${new Date().getTime()}.csv`;
        }
      } else {
        content = await exportRecentUpdates(recentUpdates);
        fileName = `recent-updates_${new Date().getTime()}.json`;
      }

      await shareFile(content, fileName);
      Alert.alert("Export Successful", `Exported ${fileName}`);
    } catch (error) {
      console.error("Export failed:", error);
      Alert.alert("Export Failed", "Could not export data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScreenScrollView>
      <ThemedView style={{ padding: Spacing.lg }}>
        {exporting && (
          <ThemedView style={{ alignItems: "center", marginBottom: Spacing.lg }}>
            <ActivityIndicator size="large" color={theme.primary} />
            <ThemedText style={{ marginTop: Spacing.md }}>Exporting...</ThemedText>
          </ThemedView>
        )}

        <ThemedText style={{ fontSize: 18, fontWeight: "600", marginBottom: Spacing.md }}>
          Export Contacts
        </ThemedText>
        <ThemedText style={{ fontSize: 12, color: theme.textSecondary, marginBottom: Spacing.lg }}>
          Total contacts: {contacts.length}
        </ThemedText>

        <Card style={{ marginBottom: Spacing.md }}>
          <ThemedView style={{ gap: Spacing.md }}>
            <Button
              title="Export as JSON"
              onPress={() => handleExport("json", "contacts")}
              disabled={exporting || contacts.length === 0}
            />
            <Button
              title="Export as CSV"
              onPress={() => handleExport("csv", "contacts")}
              disabled={exporting || contacts.length === 0}
            />
          </ThemedView>
        </Card>

        <ThemedText style={{ fontSize: 18, fontWeight: "600", marginBottom: Spacing.md, marginTop: Spacing.lg }}>
          Export Recent Updates
        </ThemedText>
        <ThemedText style={{ fontSize: 12, color: theme.textSecondary, marginBottom: Spacing.lg }}>
          Total updates: {recentUpdates.length}
        </ThemedText>

        <Card>
          <Button
            title="Export Recent Updates"
            onPress={() => handleExport("json", "recents")}
            disabled={exporting || recentUpdates.length === 0}
          />
        </Card>
      </ThemedView>
    </ScreenScrollView>
  );
}
