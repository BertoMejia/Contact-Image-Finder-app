import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  SectionList,
  RefreshControl,
  Platform,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { ContactsStackParamList } from "@/navigation/ContactsStackNavigator";
import { useAppContext } from "@/state/AppContext";
import {
  getContacts,
  searchContacts,
  groupContactsByLetter,
  getContactInitials,
  requestContactsPermission,
  checkContactsPermission,
  openSettings,
} from "@/services/contacts";
import { Contact } from "@/types";

type Props = {
  navigation: NativeStackNavigationProp<ContactsStackParamList, "ContactsList">;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function ContactsListScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const { contacts, setContacts } = useAppContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const loadContacts = useCallback(async () => {
    try {
      const status = await checkContactsPermission();

      if (status !== "granted") {
        const granted = await requestContactsPermission();
        if (!granted) {
          setPermissionDenied(true);
          setIsLoading(false);
          return;
        }
      }

      setPermissionDenied(false);
      const data = await getContacts();
      setContacts(data);
    } catch (error) {
      console.error("Failed to load contacts:", error);
      if (Platform.OS === "web") {
        Alert.alert(
          "Not Available",
          "Contact access is not available on web. Please use the Expo Go app on your device."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [setContacts]);

  useFocusEffect(
    useCallback(() => {
      loadContacts();
    }, [loadContacts])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadContacts();
    setRefreshing(false);
  }, [loadContacts]);

  const filteredContacts = useMemo(() => {
    return searchContacts(contacts, searchQuery);
  }, [contacts, searchQuery]);

  const sections = useMemo(() => {
    const grouped = groupContactsByLetter(filteredContacts);
    return Array.from(grouped.entries()).map(([letter, data]) => ({
      title: letter,
      data,
    }));
  }, [filteredContacts]);

  const handleContactPress = (contact: Contact) => {
    if (batchMode) {
      toggleSelection(contact.id);
    } else {
      navigation.navigate("ContactDetail", { contactId: contact.id });
    }
  };

  const toggleSelection = (contactId: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(contactId)) {
      newSelected.delete(contactId);
    } else {
      newSelected.add(contactId);
    }
    setSelectedIds(newSelected);
  };

  const renderContactItem = ({ item }: { item: Contact }) => (
    <ContactListItem
      contact={item}
      onPress={() => handleContactPress(item)}
      selected={batchMode && selectedIds.has(item.id)}
      showCheckbox={batchMode}
    />
  );

  const renderSectionHeader = ({ section }: { section: { title: string } }) => (
    <View style={[styles.sectionHeader, { backgroundColor: theme.backgroundRoot }]}>
      <ThemedText style={[styles.sectionHeaderText, { color: theme.textSecondary }]}>
        {section.title}
      </ThemedText>
    </View>
  );

  if (permissionDenied) {
    return (
      <ThemedView style={[styles.container, { paddingTop }]}>
        <View style={styles.emptyContainer}>
          <Feather name="users" size={64} color={theme.textTertiary} />
          <ThemedText type="h4" style={styles.emptyTitle}>
            Contact Access Required
          </ThemedText>
          <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
            ContactPic needs access to your contacts to display and update profile photos.
          </ThemedText>
          {Platform.OS !== "web" && (
            <Pressable
              style={[styles.settingsButton, { backgroundColor: theme.link }]}
              onPress={openSettings}
            >
              <ThemedText style={{ color: Colors.light.buttonText, fontWeight: "600" }}>
                Open Settings
              </ThemedText>
            </Pressable>
          )}
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.searchContainer, { paddingTop: paddingTop + Spacing.sm }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="search" size={18} color={theme.textTertiary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search contacts..."
            placeholderTextColor={theme.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Feather name="x-circle" size={18} color={theme.textTertiary} />
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={() => {
            setBatchMode(!batchMode);
            setSelectedIds(new Set());
          }}
          style={{ paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md }}
        >
          <ThemedText style={{ color: theme.link, fontWeight: "600" }}>
            {batchMode ? "Done" : "Batch"}
          </ThemedText>
        </Pressable>
      </View>

      {batchMode && selectedIds.size > 0 && (
        <View style={[styles.batchBar, { backgroundColor: theme.backgroundDefault }]}>
          <ThemedText>{selectedIds.size} selected</ThemedText>
          <Pressable
            style={{ paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm }}
            onPress={() => {
              if (selectedIds.size === 0) return;
              Alert.alert("Start Batch Update", `Update ${selectedIds.size} contacts with the same photo?`, [
                { text: "Cancel" },
                {
                  text: "Continue",
                  onPress: () => {
                    navigation.navigate("ImageSource", {
                      source: "local",
                      contactId: Array.from(selectedIds)[0],
                      batchIds: Array.from(selectedIds),
                    } as any);
                  },
                },
              ]);
            }}
          >
            <ThemedText style={{ color: theme.link, fontWeight: "600" }}>Update</ThemedText>
          </Pressable>
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderContactItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled
        contentContainerStyle={{
          paddingBottom,
          paddingHorizontal: Spacing.md,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          isLoading ? null : (
            <View style={styles.emptyContainer}>
              <Feather name="users" size={64} color={theme.textTertiary} />
              <ThemedText type="h4" style={styles.emptyTitle}>
                {searchQuery ? "No contacts found" : "No contacts"}
              </ThemedText>
              <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
                {searchQuery
                  ? "Try a different search term"
                  : "Your contacts will appear here"}
              </ThemedText>
            </View>
          )
        }
      />
    </ThemedView>
  );
}

function ContactListItem({
  contact,
  onPress,
}: {
  contact: Contact;
  onPress: () => void;
}) {
  const { theme, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const initials = getContactInitials(contact);
  const subtitle = contact.phoneNumbers[0]?.number || contact.emails[0]?.email || "";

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
        styles.contactItem,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      {contact.photoUri ? (
        <Image
          source={{ uri: contact.photoUri }}
          style={styles.avatar}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.avatar,
            styles.avatarPlaceholder,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <ThemedText style={[styles.avatarInitials, { color: theme.textSecondary }]}>
            {initials}
          </ThemedText>
        </View>
      )}
      <View style={styles.contactInfo}>
        <ThemedText style={styles.contactName} numberOfLines={1}>
          {contact.displayName}
        </ThemedText>
        {subtitle ? (
          <ThemedText
            style={[styles.contactSubtitle, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <Feather name="chevron-right" size={20} color={theme.textTertiary} />
    </AnimatedPressable>
  );
}

function ContactListItem({
  contact,
  onPress,
  selected = false,
  showCheckbox = false,
}: {
  contact: Contact;
  onPress: () => void;
  selected?: boolean;
  showCheckbox?: boolean;
}) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.contactItem,
        { backgroundColor: pressed ? theme.backgroundDefault : theme.backgroundRoot },
      ]}
    >
      <View style={styles.contactItemContent}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <ThemedText style={styles.initials}>{getContactInitials(contact)}</ThemedText>
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText style={styles.contactName}>{contact.displayName}</ThemedText>
          {contact.company && (
            <ThemedText style={[styles.contactCompany, { color: theme.textTertiary }]}>
              {contact.company}
            </ThemedText>
          )}
        </View>
        {showCheckbox && (
          <View
            style={[
              styles.checkbox,
              { borderColor: theme.border, backgroundColor: selected ? theme.link : theme.backgroundRoot },
            ]}
          >
            {selected && <Feather name="check" size={16} color={Colors.light.buttonText} />}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: "100%",
  },
  sectionHeader: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  sectionHeaderText: {
    fontSize: 14,
    fontWeight: "600",
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: "600",
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: "500",
  },
  contactSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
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
  settingsButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
});
