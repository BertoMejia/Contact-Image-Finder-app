import React, { useState, useEffect } from "react";
import { FlatList, Pressable, Alert, ActivityIndicator } from "react-native";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useAppContext } from "@/state/AppContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";
import { Contact } from "@/types";
import { Feather } from "@expo/vector-icons";
import { setContactPhoto } from "@/services/contacts";
import { savePhotoToHistory } from "@/services/history";

export default function BatchProcessingScreen({ route }: any) {
  const { selectedContacts, photoUri, photoSource } = route.params;
  const { contacts, refreshContacts, addRecentUpdate } = useAppContext();
  const { theme } = useTheme();
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<Map<string, "pending" | "success" | "failed">>(new Map());

  const handleBatchUpdate = async () => {
    if (!photoUri) return;

    setProcessing(true);
    const newProgress = new Map<string, "pending" | "success" | "failed">();

    for (const contactId of selectedContacts) {
      newProgress.set(contactId, "pending");
    }
    setProgress(newProgress);

    let successCount = 0;
    for (const contactId of selectedContacts) {
      try {
        await setContactPhoto(contactId, photoUri);
        const contact = contacts.find((c) => c.id === contactId);
        if (contact) {
          await savePhotoToHistory(contactId, photoUri, photoSource);
          await addRecentUpdate({
            contactId,
            contactName: contact.displayName,
            photoUri,
            timestamp: Date.now(),
            source: photoSource,
          });
          newProgress.set(contactId, "success");
          successCount++;
        }
      } catch (error) {
        console.error(`Failed to update contact ${contactId}:`, error);
        newProgress.set(contactId, "failed");
      }
      setProgress(new Map(newProgress));
    }

    setProcessing(false);
    refreshContacts();
    Alert.alert("Batch Complete", `Updated ${successCount} of ${selectedContacts.length} contacts`, [
      { text: "OK" },
    ]);
  };

  const contactsToUpdate = contacts.filter((c) => selectedContacts.includes(c.id));
  const successCount = Array.from(progress.values()).filter((s) => s === "success").length;
  const failureCount = Array.from(progress.values()).filter((s) => s === "failed").length;

  return (
    <ScreenScrollView>
      <ThemedView style={{ padding: Spacing.lg }}>
        <ThemedText style={{ fontSize: 18, fontWeight: "600", marginBottom: Spacing.md }}>
          Update {selectedContacts.length} Contacts
        </ThemedText>

        {processing && (
          <ThemedView style={{ alignItems: "center", marginBottom: Spacing.lg }}>
            <ActivityIndicator size="large" color={theme.primary} />
            <ThemedText style={{ marginTop: Spacing.md }}>
              Progress: {successCount + failureCount}/{selectedContacts.length}
            </ThemedText>
          </ThemedView>
        )}

        <FlatList
          data={contactsToUpdate}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const status = progress.get(item.id) || "pending";
            const statusColor =
              status === "success" ? theme.success : status === "failed" ? theme.destructive : theme.textSecondary;

            return (
              <Card style={{ marginBottom: Spacing.sm }}>
                <ThemedView style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <ThemedText numberOfLines={1} style={{ flex: 1 }}>
                    {item.displayName}
                  </ThemedText>
                  <Feather
                    name={status === "success" ? "check-circle" : status === "failed" ? "x-circle" : "clock"}
                    size={20}
                    color={statusColor}
                  />
                </ThemedView>
              </Card>
            );
          }}
          scrollEnabled={false}
        />

        <Button
          onPress={handleBatchUpdate}
          disabled={processing}
          style={{ marginTop: Spacing.lg }}
          title={processing ? "Updating..." : "Start Batch Update"}
        />
      </ThemedView>
    </ScreenScrollView>
  );
}
