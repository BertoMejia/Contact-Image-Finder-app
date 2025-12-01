import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, Switch } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as SecureStore from "expo-secure-store";

import { ScreenScrollView } from "@/components/ScreenScrollView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { SettingsStackParamList } from "@/navigation/SettingsStackNavigator";
import { useAppContext } from "@/state/AppContext";

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParamList, "Settings">;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ApiKeyStatus {
  instagram: boolean;
  google: boolean;
  whatsapp: boolean;
}

export default function SettingsScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { settings } = useAppContext();
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus>({
    instagram: false,
    google: false,
    whatsapp: false,
  });

  useEffect(() => {
    checkApiKeys();
  }, []);

  const checkApiKeys = async () => {
    try {
      const [instagram, google, whatsapp] = await Promise.all([
        SecureStore.getItemAsync("instagramApiKey"),
        SecureStore.getItemAsync("googleApiKey"),
        SecureStore.getItemAsync("whatsappApiKey"),
      ]);

      setApiKeyStatus({
        instagram: !!instagram,
        google: !!google && !!settings.googleSearchCx,
        whatsapp: !!whatsapp,
      });
    } catch (error) {
      console.error("Failed to check API keys:", error);
    }
  };

  const handleApiKeyPress = (service: "instagram" | "google" | "whatsapp") => {
    navigation.navigate("ApiKey", { service });
  };

  const renderApiKeyRow = (
    service: "instagram" | "google" | "whatsapp",
    label: string,
    icon: keyof typeof Feather.glyphMap,
    color: string
  ) => {
    const isConfigured = apiKeyStatus[service];

    return (
      <SettingsRow
        key={service}
        icon={icon}
        iconColor={color}
        label={label}
        value={isConfigured ? "Configured" : "Not Set"}
        valueColor={isConfigured ? theme.success : theme.textTertiary}
        onPress={() => handleApiKeyPress(service)}
        showChevron
      />
    );
  };

  return (
    <ScreenScrollView>
      <View style={styles.section}>
        <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          API KEYS
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.backgroundDefault }]}>
          {renderApiKeyRow("instagram", "Instagram API", "instagram", Colors.light.instagram)}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderApiKeyRow("google", "Google Images API", "search", Colors.light.google)}
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          {renderApiKeyRow("whatsapp", "WhatsApp API", "message-circle", Colors.light.whatsapp)}
        </View>
        <ThemedText style={[styles.sectionFooter, { color: theme.textTertiary }]}>
          Configure your API keys to enable image search and profile photo fetching.
        </ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          DATA
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.backgroundDefault }]}>
          <SettingsRow
            icon="download"
            iconColor={theme.link}
            label="Export Data"
            onPress={() => navigation.navigate("Export")}
            showChevron
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          ABOUT
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.backgroundDefault }]}>
          <SettingsRow
            icon="info"
            iconColor={theme.link}
            label="About ContactPic"
            onPress={() => navigation.navigate("About")}
            showChevron
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          VERSION
        </ThemedText>
        <View style={[styles.sectionContent, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.settingsRow}>
            <View style={styles.rowContent}>
              <ThemedText>Version</ThemedText>
            </View>
            <ThemedText style={{ color: theme.textSecondary }}>1.0.0</ThemedText>
          </View>
        </View>
      </View>
    </ScreenScrollView>
  );
}

function SettingsRow({
  icon,
  iconColor,
  label,
  value,
  valueColor,
  onPress,
  showChevron,
}: {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  label: string;
  value?: string;
  valueColor?: string;
  onPress?: () => void;
  showChevron?: boolean;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!onPress) {
    return (
      <View style={styles.settingsRow}>
        <View style={[styles.iconContainer, { backgroundColor: iconColor }]}>
          <Feather name={icon} size={16} color={Colors.light.buttonText} />
        </View>
        <View style={styles.rowContent}>
          <ThemedText>{label}</ThemedText>
        </View>
        {value && (
          <ThemedText style={{ color: valueColor || theme.textSecondary }}>
            {value}
          </ThemedText>
        )}
      </View>
    );
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.98);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[styles.settingsRow, animatedStyle]}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconColor }]}>
        <Feather name={icon} size={16} color={Colors.light.buttonText} />
      </View>
      <View style={styles.rowContent}>
        <ThemedText>{label}</ThemedText>
      </View>
      {value && (
        <ThemedText style={{ color: valueColor || theme.textSecondary, marginRight: Spacing.sm }}>
          {value}
        </ThemedText>
      )}
      {showChevron && <Feather name="chevron-right" size={20} color={theme.textTertiary} />}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionContent: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  sectionFooter: {
    fontSize: 13,
    marginTop: Spacing.sm,
    marginHorizontal: Spacing.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  rowContent: {
    flex: 1,
  },
});
