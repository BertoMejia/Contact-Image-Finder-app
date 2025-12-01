import React from "react";
import { View, StyleSheet, Linking, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

export default function AboutScreen() {
  const { theme } = useTheme();

  return (
    <ScreenScrollView>
      <View style={styles.header}>
        <Image
          source={require("../assets/images/icon.png")}
          style={styles.appIcon}
          contentFit="contain"
        />
        <ThemedText type="h3" style={styles.appName}>
          ContactPic
        </ThemedText>
        <ThemedText style={[styles.version, { color: theme.textSecondary }]}>
          Version 1.0.0
        </ThemedText>
      </View>

      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText style={styles.sectionText}>
          ContactPic helps you add profile pictures to your phone contacts by leveraging social networks, web search, and your photo library.
        </ThemedText>
      </View>

      <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        FEATURES
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <FeatureItem
          icon="users"
          title="Contact Management"
          description="Browse and search all your device contacts"
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <FeatureItem
          icon="camera"
          title="Multiple Image Sources"
          description="Facebook, LinkedIn, Instagram, WhatsApp, Google Images, and more"
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <FeatureItem
          icon="crop"
          title="Smart Cropping"
          description="Pinch-to-zoom and pan to get the perfect crop"
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <FeatureItem
          icon="shield"
          title="Privacy First"
          description="All data stays on your device, API keys are stored securely"
        />
      </View>

      <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        HOW IT WORKS
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText style={styles.sectionText}>
          1. Select a contact from your phone{"\n\n"}
          2. Choose an image source (social network, web search, or photos){"\n\n"}
          3. Find the perfect profile picture{"\n\n"}
          4. Crop and save it to your contact
        </ThemedText>
      </View>

      <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        API CONFIGURATION
      </ThemedText>
      <View style={[styles.section, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText style={styles.sectionText}>
          Some features require you to configure your own API keys:{"\n\n"}
          - Google Images: Requires a Google Cloud API key and Custom Search Engine ID{"\n\n"}
          - Instagram/WhatsApp: Requires third-party API services
        </ThemedText>
      </View>

      <View style={styles.footer}>
        <ThemedText style={[styles.footerText, { color: theme.textTertiary }]}>
          Made with care for managing your contacts
        </ThemedText>
      </View>
    </ScreenScrollView>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  description: string;
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.featureItem}>
      <View style={[styles.featureIcon, { backgroundColor: theme.link }]}>
        <Feather name={icon} size={18} color={Colors.light.buttonText} />
      </View>
      <View style={styles.featureContent}>
        <ThemedText style={styles.featureTitle}>{title}</ThemedText>
        <ThemedText style={[styles.featureDescription, { color: theme.textSecondary }]}>
          {description}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  appIcon: {
    width: 80,
    height: 80,
    borderRadius: 18,
    marginBottom: Spacing.md,
  },
  appName: {
    marginBottom: Spacing.xs,
  },
  version: {
    fontSize: 14,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: Spacing.lg,
  },
  section: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionText: {
    fontSize: 15,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.md,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontWeight: "600",
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 14,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  footerText: {
    fontSize: 13,
    textAlign: "center",
  },
});
