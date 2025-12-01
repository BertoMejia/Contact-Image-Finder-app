import React, { useEffect, useState } from "react";
import { FlatList, Pressable, Image, Alert } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { getPhotoHistory, deletePhotoFromHistory } from "@/services/history";
import { ContactPhotoHistory } from "@/types";
import { Feather } from "@expo/vector-icons";
import { Spacing } from "@/constants/theme";

export default function PhotoHistoryScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const { contactId, contactName } = route.params;
  const [history, setHistory] = useState<ContactPhotoHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const items = await getPhotoHistory(contactId);
      setHistory(items);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (timestamp: number) => {
    Alert.alert("Delete Photo", "Remove this photo from history?", [
      { text: "Cancel", onPress: () => {} },
      {
        text: "Delete",
        onPress: async () => {
          await deletePhotoFromHistory(contactId, timestamp);
          setHistory(history.filter((h) => h.timestamp !== timestamp));
        },
        style: "destructive",
      },
    ]);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString() + " " + new Date(timestamp).toLocaleTimeString();
  };

  if (loading) {
    return (
      <ScreenScrollView>
        <ThemedText style={{ padding: Spacing.xl }}>Loading history...</ThemedText>
      </ScreenScrollView>
    );
  }

  return (
    <FlatList
      data={history}
      keyExtractor={(item) => item.timestamp.toString()}
      renderItem={({ item }) => (
        <Card style={{ marginHorizontal: Spacing.md, marginVertical: Spacing.sm }}>
          <ThemedView style={{ flexDirection: "row", gap: Spacing.md }}>
            {item.photoUri && (
              <Image
                source={{ uri: item.photoUri }}
                style={{ width: 60, height: 60, borderRadius: 8 }}
              />
            )}
            <ThemedView style={{ flex: 1 }}>
              <ThemedText style={{ fontWeight: "600" }}>{item.source}</ThemedText>
              <ThemedText style={{ fontSize: 12, opacity: 0.7 }}>{formatDate(item.timestamp)}</ThemedText>
            </ThemedView>
            <Pressable onPress={() => handleDelete(item.timestamp)}>
              <Feather name="trash-2" size={20} color={theme.destructive} />
            </Pressable>
          </ThemedView>
        </Card>
      )}
      ListEmptyComponent={
        <ThemedView style={{ padding: Spacing.xl, alignItems: "center" }}>
          <ThemedText>No photo history for {contactName}</ThemedText>
        </ThemedView>
      }
      contentContainerStyle={{ padding: Spacing.md }}
    />
  );
}
