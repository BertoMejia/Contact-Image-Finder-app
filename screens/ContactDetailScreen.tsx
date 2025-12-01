import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  Linking,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { ContactsStackParamList } from "@/navigation/ContactsStackNavigator";
import { useAppContext } from "@/state/AppContext";
import { getContactById, getContactInitials } from "@/services/contacts";
import { Contact, ImageSource, ImageCandidate } from "@/types";
import {
  extractUrls,
  isFacebookUrl,
  isLinkedInUrl,
  getFacebookSearchUrl,
  getLinkedInSearchUrl,
  generateId,
} from "@/utils/url";

type Props = {
  navigation: NativeStackNavigationProp<ContactsStackParamList, "ContactDetail">;
  route: RouteProp<ContactsStackParamList, "ContactDetail">;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SourceOption {
  id: ImageSource;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

const SOURCE_OPTIONS: SourceOption[] = [
  { id: "facebook", label: "Facebook", icon: "facebook", color: Colors.light.facebook },
  { id: "linkedin", label: "LinkedIn", icon: "linkedin", color: Colors.light.linkedin },
  { id: "instagram", label: "Instagram", icon: "instagram", color: Colors.light.instagram },
  { id: "whatsapp", label: "WhatsApp", icon: "message-circle", color: Colors.light.whatsapp },
  { id: "google", label: "Google", icon: "search", color: Colors.light.google },
  { id: "web", label: "Web", icon: "globe", color: Colors.light.web },
  { id: "local", label: "Photos", icon: "image", color: Colors.light.local },
];

export default function ContactDetailScreen({ navigation, route }: Props) {
  const { theme, isDark } = useTheme();
  const { setCurrentContact, addRecentUpdate } = useAppContext();
  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);

  const loadContact = useCallback(async () => {
    try {
      const data = await getContactById(route.params.contactId);
      setContact(data);
      if (data) {
        setCurrentContact(data);
      }
    } catch (error) {
      console.error("Failed to load contact:", error);
    } finally {
      setLoading(false);
    }
  }, [route.params.contactId, setCurrentContact]);

  useFocusEffect(
    useCallback(() => {
      loadContact();
    }, [loadContact])
  );

  const handleSourcePress = async (source: ImageSource) => {
    if (!contact) return;

    switch (source) {
      case "facebook":
        handleFacebook();
        break;
      case "linkedin":
        handleLinkedIn();
        break;
      case "instagram":
        handleInstagram();
        break;
      case "local":
        await handleLocalPhotos();
        break;
      default:
        navigation.navigate("ImageSource", {
          source,
          contactId: contact.id,
        });
    }
  };

  const handleFacebook = async () => {
    if (!contact) return;

    const allUrls = [
      ...contact.websiteUrls,
      ...extractUrls(contact.notes),
    ];
    const facebookUrl = allUrls.find(isFacebookUrl);

    if (facebookUrl) {
      try {
        await Linking.openURL(facebookUrl);
      } catch {
        Alert.alert("Error", "Could not open Facebook");
      }
    } else {
      const searchUrl = getFacebookSearchUrl(contact.displayName);
      try {
        await Linking.openURL(searchUrl);
      } catch {
        Alert.alert("Error", "Could not open Facebook search");
      }
    }
  };

  const handleLinkedIn = async () => {
    if (!contact) return;

    const allUrls = [
      ...contact.websiteUrls,
      ...extractUrls(contact.notes),
    ];
    const linkedInUrl = allUrls.find(isLinkedInUrl);

    if (linkedInUrl) {
      navigation.navigate("WebViewBrowser", {
        url: linkedInUrl,
        title: "LinkedIn",
        contactId: contact.id,
      });
    } else {
      const searchUrl = getLinkedInSearchUrl(
        contact.displayName,
        contact.company
      );
      navigation.navigate("WebViewBrowser", {
        url: searchUrl,
        title: "LinkedIn Search",
        contactId: contact.id,
      });
    }
  };

  const handleInstagram = async () => {
    if (!contact) return;

    navigation.navigate("ImageSource", {
      source: "instagram",
      contactId: contact.id,
    });
  };

  const handleLocalPhotos = async () => {
    if (!contact) return;

    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please grant photo library access to select images.",
          Platform.OS !== "web"
            ? [
                { text: "Cancel", style: "cancel" },
                { text: "Settings", onPress: () => Linking.openSettings() },
              ]
            : [{ text: "OK" }]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const imageCandidate: ImageCandidate = {
          id: generateId(),
          source: "local",
          localUri: asset.uri,
          width: asset.width,
          height: asset.height,
          label: "Photo Library",
        };

        navigation.navigate("ImageCrop", {
          imageCandidate,
          contactId: contact.id,
        });
      }
    } catch (error) {
      console.error("Failed to pick image:", error);
      Alert.alert("Error", "Failed to select image from photo library");
    }
  };

  if (loading || !contact) {
    return (
      <ScreenScrollView>
        <View style={styles.loadingContainer}>
          <ThemedText style={{ color: theme.textSecondary }}>Loading...</ThemedText>
        </View>
      </ScreenScrollView>
    );
  }

  const initials = getContactInitials(contact);

  return (
    <ScreenScrollView>
      <View style={styles.headerSection}>
        <View style={styles.avatarContainer}>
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
          <View style={[styles.editBadge, { backgroundColor: theme.link }]}>
            <Feather name="camera" size={14} color={Colors.light.buttonText} />
          </View>
        </View>
        <ThemedText type="h3" style={styles.contactName}>
          {contact.displayName}
        </ThemedText>
        {contact.company ? (
          <ThemedText style={[styles.company, { color: theme.textSecondary }]}>
            {contact.jobTitle ? `${contact.jobTitle} at ` : ""}
            {contact.company}
          </ThemedText>
        ) : null}
      </View>

      {(contact.phoneNumbers.length > 0 || contact.emails.length > 0) && (
        <View style={[styles.infoSection, { backgroundColor: theme.backgroundDefault }]}>
          {contact.phoneNumbers.map((phone, index) => (
            <View key={`phone-${index}`} style={styles.infoRow}>
              <Feather name="phone" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>
                  {phone.label || "Phone"}
                </ThemedText>
                <ThemedText style={{ color: theme.link }}>{phone.number}</ThemedText>
              </View>
            </View>
          ))}
          {contact.emails.map((email, index) => (
            <View key={`email-${index}`} style={styles.infoRow}>
              <Feather name="mail" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>
                  {email.label || "Email"}
                </ThemedText>
                <ThemedText style={{ color: theme.link }}>{email.email}</ThemedText>
              </View>
            </View>
          ))}
          {contact.websiteUrls.map((url, index) => (
            <Pressable
              key={`url-${index}`}
              style={styles.infoRow}
              onPress={() => Linking.openURL(url)}
            >
              <Feather name="link" size={18} color={theme.textSecondary} />
              <View style={styles.infoContent}>
                <ThemedText style={styles.infoLabel}>Website</ThemedText>
                <ThemedText style={{ color: theme.link }} numberOfLines={1}>
                  {url}
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.lg }}>
        <Button
          title="Photo History"
          onPress={() =>
            navigation.navigate("PhotoHistory", {
              contactId: contact.id,
              contactName: contact.displayName,
            })
          }
          style={{ flex: 1 }}
        />
        <Button
          title="Batch Update"
          onPress={() => {
            navigation.getParent()?.navigate("ContactsTab", {
              screen: "ContactsList",
              params: { selectedContactId: contact.id, batchMode: true },
            });
          }}
          style={{ flex: 1 }}
        />
      </View>

      <ThemedText type="h4" style={styles.sectionTitle}>
        Add Profile Photo
      </ThemedText>

      <View style={styles.sourcesGrid}>
        {SOURCE_OPTIONS.map((option) => (
          <SourceCard
            key={option.id}
            option={option}
            onPress={() => handleSourcePress(option.id)}
          />
        ))}
      </View>
    </ScreenScrollView>
  );
}

function SourceCard({
  option,
  onPress,
}: {
  option: SourceOption;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.95);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[
        styles.sourceCard,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      <View style={[styles.sourceIconContainer, { backgroundColor: option.color }]}>
        <Feather name={option.icon} size={24} color={Colors.light.buttonText} />
      </View>
      <ThemedText style={styles.sourceLabel}>{option.label}</ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 100,
  },
  headerSection: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  avatarContainer: {
    position: "relative",
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 40,
    fontWeight: "600",
  },
  editBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  contactName: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  company: {
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  infoSection: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    opacity: 0.6,
    marginBottom: 2,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  sourcesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  sourceCard: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.sm,
  },
  sourceIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  sourceLabel: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
});
