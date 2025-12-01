import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  Linking,
  TextInput,
  ActivityIndicator,
  FlatList,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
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
import { ImageCandidate, Contact } from "@/types";
import { getContactById } from "@/services/contacts";
import { searchGoogleImages, getSearchPresets } from "@/services/external/googleImages";
import { fetchWhatsAppProfileImage } from "@/services/external/whatsapp";
import { crawlPageForImages } from "@/services/external/webCrawler";
import {
  extractUrls,
  isInstagramUrl,
  getInstagramAppUrl,
  getInstagramWebUrl,
  generateId,
} from "@/utils/url";

type Props = {
  navigation: NativeStackNavigationProp<ContactsStackParamList, "ImageSource">;
  route: RouteProp<ContactsStackParamList, "ImageSource">;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function ImageSourceScreen({ navigation, route }: Props) {
  const { source, contactId } = route.params;
  const { theme } = useTheme();
  const { paddingTop, paddingBottom } = useScreenInsets();
  const { getApiKey, settings } = useAppContext();
  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<ImageCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [customQuery, setCustomQuery] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  useEffect(() => {
    loadContact();
  }, [contactId]);

  const loadContact = async () => {
    const data = await getContactById(contactId);
    setContact(data);
  };

  const handleGoogleSearch = async (query: string) => {
    setLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey("googleApiKey");
      const cx = settings.googleSearchCx;

      if (!apiKey || !cx) {
        Alert.alert(
          "API Key Required",
          "Please configure your Google API key and Search Engine ID in Settings.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Go to Settings",
              onPress: () => navigation.navigate("ContactsList"),
            },
          ]
        );
        return;
      }

      const results = await searchGoogleImages(query, apiKey, cx);
      setCandidates(results);

      if (results.length === 0) {
        setError("No images found for this search.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppFetch = async (phoneNumber: string) => {
    setLoading(true);
    setError(null);

    try {
      const apiKey = await getApiKey("whatsappApiKey");

      if (!apiKey) {
        Alert.alert(
          "API Key Required",
          "Please configure your WhatsApp API key in Settings.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Go to Settings",
              onPress: () => navigation.navigate("ContactsList"),
            },
          ]
        );
        return;
      }

      const result = await fetchWhatsAppProfileImage(
        phoneNumber,
        apiKey,
        settings.whatsappApiBaseUrl
      );

      if (result) {
        setCandidates([result]);
      } else {
        setError("No WhatsApp profile image found for this number.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleWebCrawl = async (url: string) => {
    setLoading(true);
    setError(null);

    try {
      const results = await crawlPageForImages(url);
      setCandidates(results);

      if (results.length === 0) {
        setError("No suitable images found on this page.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleInstagram = async () => {
    try {
      const canOpen = await Linking.canOpenURL(getInstagramAppUrl());
      if (canOpen) {
        await Linking.openURL(getInstagramAppUrl());
      } else {
        await Linking.openURL(getInstagramWebUrl());
      }
    } catch {
      Alert.alert("Error", "Could not open Instagram");
    }
  };

  const handleImageSelect = (candidate: ImageCandidate) => {
    navigation.navigate("ImageCrop", {
      imageCandidate: candidate,
      contactId,
    });
  };

  const renderGoogleContent = () => {
    if (!contact) return null;

    const presets = getSearchPresets(
      contact.displayName,
      contact.company,
      contact.jobTitle
    );

    return (
      <View style={styles.contentContainer}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Search Presets
        </ThemedText>
        <View style={styles.presetsContainer}>
          {presets.map((preset, index) => (
            <Pressable
              key={index}
              style={[styles.presetButton, { backgroundColor: theme.backgroundDefault }]}
              onPress={() => handleGoogleSearch(preset.query)}
            >
              <ThemedText style={styles.presetLabel}>{preset.label}</ThemedText>
              <ThemedText style={[styles.presetQuery, { color: theme.textSecondary }]} numberOfLines={1}>
                {preset.query}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        <ThemedText type="h4" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Custom Search
        </ThemedText>
        <View style={[styles.inputRow, { backgroundColor: theme.backgroundDefault }]}>
          <TextInput
            style={[styles.input, { color: theme.text }]}
            placeholder="Enter search query..."
            placeholderTextColor={theme.textTertiary}
            value={customQuery}
            onChangeText={setCustomQuery}
            returnKeyType="search"
            onSubmitEditing={() => customQuery && handleGoogleSearch(customQuery)}
          />
          <Pressable
            style={[styles.searchButton, { backgroundColor: theme.link }]}
            onPress={() => customQuery && handleGoogleSearch(customQuery)}
            disabled={!customQuery}
          >
            <Feather name="search" size={18} color={Colors.light.buttonText} />
          </Pressable>
        </View>
      </View>
    );
  };

  const renderWhatsAppContent = () => {
    if (!contact) return null;

    const phones = contact.phoneNumbers;

    if (phones.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Feather name="phone-off" size={48} color={theme.textTertiary} />
          <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
            No phone numbers found for this contact.
          </ThemedText>
        </View>
      );
    }

    return (
      <View style={styles.contentContainer}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Select Phone Number
        </ThemedText>
        {phones.map((phone, index) => (
          <Pressable
            key={index}
            style={[
              styles.phoneButton,
              { backgroundColor: theme.backgroundDefault },
              selectedPhone === phone.number && { borderColor: theme.link, borderWidth: 2 },
            ]}
            onPress={() => {
              setSelectedPhone(phone.number);
              handleWhatsAppFetch(phone.number);
            }}
          >
            <Feather name="phone" size={20} color={theme.textSecondary} />
            <View style={styles.phoneInfo}>
              <ThemedText style={styles.phoneLabel}>{phone.label || "Phone"}</ThemedText>
              <ThemedText style={{ color: theme.link }}>{phone.number}</ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textTertiary} />
          </Pressable>
        ))}
      </View>
    );
  };

  const renderWebContent = () => {
    if (!contact) return null;

    const urls = [
      ...contact.websiteUrls,
      ...extractUrls(contact.notes),
    ].filter((url, index, self) => self.indexOf(url) === index);

    return (
      <View style={styles.contentContainer}>
        {urls.length > 0 && (
          <>
            <ThemedText type="h4" style={styles.sectionTitle}>
              Known URLs
            </ThemedText>
            {urls.map((url, index) => (
              <Pressable
                key={index}
                style={[styles.urlButton, { backgroundColor: theme.backgroundDefault }]}
                onPress={() => handleWebCrawl(url)}
              >
                <Feather name="link" size={18} color={theme.textSecondary} />
                <ThemedText style={[styles.urlText, { color: theme.link }]} numberOfLines={1}>
                  {url}
                </ThemedText>
                <Feather name="chevron-right" size={20} color={theme.textTertiary} />
              </Pressable>
            ))}
          </>
        )}

        <ThemedText type="h4" style={[styles.sectionTitle, { marginTop: urls.length > 0 ? Spacing.xl : 0 }]}>
          Custom URL
        </ThemedText>
        <View style={[styles.inputRow, { backgroundColor: theme.backgroundDefault }]}>
          <TextInput
            style={[styles.input, { color: theme.text }]}
            placeholder="Enter URL..."
            placeholderTextColor={theme.textTertiary}
            value={customUrl}
            onChangeText={setCustomUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={() => customUrl && handleWebCrawl(customUrl)}
          />
          <Pressable
            style={[styles.searchButton, { backgroundColor: theme.link }]}
            onPress={() => customUrl && handleWebCrawl(customUrl)}
            disabled={!customUrl}
          >
            <Feather name="globe" size={18} color={Colors.light.buttonText} />
          </Pressable>
        </View>
      </View>
    );
  };

  const renderInstagramContent = () => {
    if (!contact) return null;

    const allUrls = [...contact.websiteUrls, ...extractUrls(contact.notes)];
    const instagramUrl = allUrls.find(isInstagramUrl);

    return (
      <View style={styles.contentContainer}>
        <View style={styles.instagramInfo}>
          <Feather name="info" size={20} color={theme.textSecondary} />
          <ThemedText style={[styles.instagramInfoText, { color: theme.textSecondary }]}>
            Instagram requires sharing profile or post URLs to this app. Open Instagram, find the profile, and share the link here.
          </ThemedText>
        </View>

        <Pressable
          style={[styles.actionButton, { backgroundColor: Colors.light.instagram }]}
          onPress={handleInstagram}
        >
          <Feather name="instagram" size={20} color={Colors.light.buttonText} />
          <ThemedText style={{ color: Colors.light.buttonText, fontWeight: "600" }}>
            {instagramUrl ? "Open Instagram Profile" : "Open Instagram"}
          </ThemedText>
        </Pressable>

        <ThemedText style={[styles.helperText, { color: theme.textTertiary }]}>
          After finding the profile, use the Share button and select ContactPic.
        </ThemedText>
      </View>
    );
  };

  const renderImageGrid = () => {
    if (candidates.length === 0) return null;

    return (
      <View style={styles.gridContainer}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Select an Image
        </ThemedText>
        <FlatList
          data={candidates}
          numColumns={3}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <ImageGridItem image={item} onPress={() => handleImageSelect(item)} />
          )}
          contentContainerStyle={styles.gridContent}
        />
      </View>
    );
  };

  const renderSourceContent = () => {
    switch (source) {
      case "google":
        return renderGoogleContent();
      case "whatsapp":
        return renderWhatsAppContent();
      case "web":
        return renderWebContent();
      case "instagram":
        return renderInstagramContent();
      default:
        return null;
    }
  };

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={[{ key: "content" }]}
        keyExtractor={(item) => item.key}
        renderItem={() => (
          <>
            {renderSourceContent()}
            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.link} />
                <ThemedText style={[styles.loadingText, { color: theme.textSecondary }]}>
                  Searching for images...
                </ThemedText>
              </View>
            )}
            {error && !loading && (
              <View style={styles.errorContainer}>
                <Feather name="alert-circle" size={48} color={theme.error} />
                <ThemedText style={[styles.errorText, { color: theme.error }]}>
                  {error}
                </ThemedText>
              </View>
            )}
            {!loading && renderImageGrid()}
          </>
        )}
        contentContainerStyle={{
          paddingTop,
          paddingBottom,
          paddingHorizontal: Spacing.md,
        }}
      />
    </ThemedView>
  );
}

function ImageGridItem({
  image,
  onPress,
}: {
  image: ImageCandidate;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const imageUri = image.thumbnailUrl || image.fullImageUrl || image.localUri;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.95);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[styles.gridItem, animatedStyle]}
    >
      <Image source={{ uri: imageUri }} style={styles.gridImage} contentFit="cover" />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  presetsContainer: {
    gap: Spacing.sm,
  },
  presetButton: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  presetLabel: {
    fontWeight: "600",
    marginBottom: 4,
  },
  presetQuery: {
    fontSize: 14,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.sm,
    paddingLeft: Spacing.md,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
  },
  searchButton: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  phoneButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  phoneInfo: {
    flex: 1,
  },
  phoneLabel: {
    fontSize: 12,
    opacity: 0.6,
  },
  urlButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  urlText: {
    flex: 1,
  },
  instagramInfo: {
    flexDirection: "row",
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  instagramInfoText: {
    flex: 1,
    fontSize: 14,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  helperText: {
    fontSize: 13,
    textAlign: "center",
    marginTop: Spacing.md,
  },
  loadingContainer: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  loadingText: {
    marginTop: Spacing.md,
  },
  errorContainer: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  errorText: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  emptyContainer: {
    alignItems: "center",
    padding: Spacing.xl,
  },
  emptyText: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  gridContainer: {
    marginTop: Spacing.md,
  },
  gridContent: {
    gap: Spacing.sm,
  },
  gridItem: {
    flex: 1 / 3,
    aspectRatio: 1,
    margin: 2,
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
});
