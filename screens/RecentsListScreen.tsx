import React from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ScreenFlatList } from "@/components/ScreenFlatList";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { RecentsStackParamList } from "@/navigation/RecentsStackNavigator";
import { useAppContext } from "@/state/AppContext";
import { RecentUpdate, ImageSource } from "@/types";

type Props = {
  navigation: NativeStackNavigationProp<RecentsStackParamList, "RecentsList">;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getSourceIcon(source: ImageSource): keyof typeof Feather.glyphMap {
  switch (source) {
    case "facebook":
      return "facebook";
    case "linkedin":
      return "linkedin";
    case "instagram":
      return "instagram";
    case "whatsapp":
      return "message-circle";
    case "google":
      return "search";
    case "web":
      return "globe";
    case "local":
      return "image";
    default:
      return "camera";
  }
}

function getSourceColor(source: ImageSource): string {
  switch (source) {
    case "facebook":
      return Colors.light.facebook;
    case "linkedin":
      return Colors.light.linkedin;
    case "instagram":
      return Colors.light.instagram;
    case "whatsapp":
      return Colors.light.whatsapp;
    case "google":
      return Colors.light.google;
    case "web":
      return Colors.light.web;
    case "local":
      return Colors.light.local;
    default:
      return Colors.light.info;
  }
}

function formatTimestamp(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return new Date(timestamp).toLocaleDateString();
}

export default function RecentsListScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { recentUpdates, clearRecentUpdates } = useAppContext();

  const handleRecentPress = (recent: RecentUpdate) => {
    navigation.navigate("ContactDetail", { contactId: recent.contactId });
  };

  const handleClearAll = () => {
    Alert.alert(
      "Clear History",
      "Are you sure you want to clear all recent updates?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: () => clearRecentUpdates(),
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: RecentUpdate }) => (
    <RecentItem recent={item} onPress={() => handleRecentPress(item)} />
  );

  return (
    <ScreenFlatList
      data={recentUpdates}
      keyExtractor={(item) => `${item.contactId}-${item.timestamp}`}
      renderItem={renderItem}
      ListHeaderComponent={
        recentUpdates.length > 0 ? (
          <View style={styles.header}>
            <Pressable onPress={handleClearAll}>
              <ThemedText style={[styles.clearButton, { color: theme.error }]}>
                Clear All
              </ThemedText>
            </Pressable>
          </View>
        ) : null
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Feather name="clock" size={64} color={theme.textTertiary} />
          <ThemedText type="h4" style={styles.emptyTitle}>
            No Recent Updates
          </ThemedText>
          <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
            Photos you update will appear here
          </ThemedText>
        </View>
      }
    />
  );
}

function RecentItem({
  recent,
  onPress,
}: {
  recent: RecentUpdate;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const sourceIcon = getSourceIcon(recent.source);
  const sourceColor = getSourceColor(recent.source);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.98);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[
        styles.recentItem,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      {recent.photoUri ? (
        <Image source={{ uri: recent.photoUri }} style={styles.avatar} contentFit="cover" />
      ) : (
        <View
          style={[
            styles.avatar,
            styles.avatarPlaceholder,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <Feather name="user" size={24} color={theme.textSecondary} />
        </View>
      )}

      <View style={styles.recentInfo}>
        <ThemedText style={styles.contactName} numberOfLines={1}>
          {recent.contactName}
        </ThemedText>
        <View style={styles.sourceRow}>
          <View style={[styles.sourceBadge, { backgroundColor: sourceColor }]}>
            <Feather name={sourceIcon} size={12} color={Colors.light.buttonText} />
          </View>
          <ThemedText style={[styles.timestamp, { color: theme.textSecondary }]}>
            {formatTimestamp(recent.timestamp)}
          </ThemedText>
        </View>
      </View>

      <Feather name="chevron-right" size={20} color={theme.textTertiary} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: Spacing.md,
  },
  clearButton: {
    fontSize: 14,
    fontWeight: "500",
  },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  recentInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  sourceBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  timestamp: {
    fontSize: 13,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
  },
  emptyTitle: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  emptyText: {
    marginTop: Spacing.sm,
    textAlign: "center",
  },
});
