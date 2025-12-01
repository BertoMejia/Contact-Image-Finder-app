import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";

import { ScreenKeyboardAwareScrollView } from "@/components/ScreenKeyboardAwareScrollView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { SettingsStackParamList } from "@/navigation/SettingsStackNavigator";
import { useAppContext } from "@/state/AppContext";
import { testGoogleApi } from "@/services/external/googleImages";
import { testWhatsAppApi } from "@/services/external/whatsapp";

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParamList, "ApiKey">;
  route: RouteProp<SettingsStackParamList, "ApiKey">;
};

interface ServiceConfig {
  title: string;
  description: string;
  fields: Array<{
    key: string;
    label: string;
    placeholder: string;
    secure?: boolean;
    isSecureStore?: boolean;
  }>;
  helpUrl?: string;
}

const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  instagram: {
    title: "Instagram API",
    description:
      "Configure a third-party Instagram API service to fetch profile and post images. You need to provide your own API key from a compatible service.",
    fields: [
      {
        key: "instagramApiKey",
        label: "API Key",
        placeholder: "Enter your Instagram API key",
        secure: true,
        isSecureStore: true,
      },
      {
        key: "instagramApiBaseUrl",
        label: "API Base URL (Optional)",
        placeholder: "https://your-instagram-api.example.com",
      },
    ],
  },
  google: {
    title: "Google Images API",
    description:
      "Use Google Custom Search API to find images. You need a Google Cloud API key and a Custom Search Engine ID.",
    fields: [
      {
        key: "googleApiKey",
        label: "API Key",
        placeholder: "Enter your Google API key",
        secure: true,
        isSecureStore: true,
      },
      {
        key: "googleSearchCx",
        label: "Search Engine ID (CX)",
        placeholder: "Enter your Custom Search Engine ID",
      },
    ],
    helpUrl: "https://developers.google.com/custom-search/v1/overview",
  },
  whatsapp: {
    title: "WhatsApp API",
    description:
      "Configure a third-party WhatsApp API service to fetch profile photos using phone numbers.",
    fields: [
      {
        key: "whatsappApiKey",
        label: "API Key",
        placeholder: "Enter your WhatsApp API key",
        secure: true,
        isSecureStore: true,
      },
      {
        key: "whatsappApiBaseUrl",
        label: "API Base URL (Optional)",
        placeholder: "https://your-whatsapp-api.example.com",
      },
    ],
  },
};

export default function ApiKeyScreen({ navigation, route }: Props) {
  const { service } = route.params;
  const { theme } = useTheme();
  const { settings, updateSettings } = useAppContext();
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showSecure, setShowSecure] = useState<Record<string, boolean>>({});

  const config = SERVICE_CONFIGS[service];

  useEffect(() => {
    loadValues();
  }, []);

  const loadValues = async () => {
    const loadedValues: Record<string, string> = {};

    for (const field of config.fields) {
      if (field.isSecureStore) {
        try {
          const value = await SecureStore.getItemAsync(field.key);
          if (value) {
            loadedValues[field.key] = value;
          }
        } catch (error) {
          console.error(`Failed to load ${field.key}:`, error);
        }
      } else {
        loadedValues[field.key] = (settings as any)[field.key] || "";
      }
    }

    setValues(loadedValues);
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const settingsToUpdate: Record<string, string | undefined> = {};

      for (const field of config.fields) {
        const value = values[field.key]?.trim();
        
        if (field.isSecureStore) {
          if (value) {
            await SecureStore.setItemAsync(field.key, value);
          } else {
            await SecureStore.deleteItemAsync(field.key);
          }
        } else {
          settingsToUpdate[field.key] = value || undefined;
        }
      }

      await updateSettings(settingsToUpdate);

      Alert.alert("Saved", "API configuration saved successfully.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert("Error", "Failed to save configuration. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);

    try {
      let result: { success: boolean; message: string };

      switch (service) {
        case "google":
          result = await testGoogleApi(
            values.googleApiKey || "",
            values.googleSearchCx || ""
          );
          break;
        case "whatsapp":
          result = await testWhatsAppApi(
            values.whatsappApiKey || "",
            values.whatsappApiBaseUrl
          );
          break;
        default:
          result = {
            success: true,
            message: "Test not available for this service. Configuration saved.",
          };
      }

      Alert.alert(
        result.success ? "Success" : "Failed",
        result.message
      );
    } catch (error) {
      Alert.alert("Error", (error as Error).message);
    } finally {
      setTesting(false);
    }
  };

  const handleClear = () => {
    Alert.alert(
      "Clear Configuration",
      "Are you sure you want to remove all settings for this API?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            const clearedValues: Record<string, string> = {};
            
            for (const field of config.fields) {
              clearedValues[field.key] = "";
              if (field.isSecureStore) {
                await SecureStore.deleteItemAsync(field.key);
              }
            }

            setValues(clearedValues);
            await updateSettings(
              Object.fromEntries(
                config.fields
                  .filter((f) => !f.isSecureStore)
                  .map((f) => [f.key, undefined])
              )
            );

            Alert.alert("Cleared", "API configuration has been removed.");
          },
        },
      ]
    );
  };

  return (
    <ScreenKeyboardAwareScrollView>
      <ThemedText type="h4" style={styles.title}>
        {config.title}
      </ThemedText>
      <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
        {config.description}
      </ThemedText>

      <View style={styles.form}>
        {config.fields.map((field) => (
          <View key={field.key} style={styles.fieldContainer}>
            <ThemedText style={styles.label}>{field.label}</ThemedText>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
              ]}
            >
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder={field.placeholder}
                placeholderTextColor={theme.textTertiary}
                value={values[field.key] || ""}
                onChangeText={(text) =>
                  setValues((prev) => ({ ...prev, [field.key]: text }))
                }
                secureTextEntry={field.secure && !showSecure[field.key]}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {field.secure && (
                <Pressable
                  onPress={() =>
                    setShowSecure((prev) => ({
                      ...prev,
                      [field.key]: !prev[field.key],
                    }))
                  }
                  style={styles.eyeButton}
                >
                  <Feather
                    name={showSecure[field.key] ? "eye-off" : "eye"}
                    size={20}
                    color={theme.textTertiary}
                  />
                </Pressable>
              )}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.buttonContainer}>
        <Pressable
          style={[styles.button, styles.saveButton, { backgroundColor: theme.link }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color={Colors.light.buttonText} />
          ) : (
            <ThemedText style={{ color: Colors.light.buttonText, fontWeight: "600" }}>
              Save Configuration
            </ThemedText>
          )}
        </Pressable>

        <Pressable
          style={[styles.button, styles.testButton, { backgroundColor: theme.backgroundDefault }]}
          onPress={handleTest}
          disabled={testing}
        >
          {testing ? (
            <ActivityIndicator size="small" color={theme.link} />
          ) : (
            <>
              <Feather name="check-circle" size={18} color={theme.link} />
              <ThemedText style={{ color: theme.link, fontWeight: "600" }}>
                Test Connection
              </ThemedText>
            </>
          )}
        </Pressable>

        <Pressable
          style={[styles.button, styles.clearButton, { backgroundColor: theme.backgroundDefault }]}
          onPress={handleClear}
        >
          <Feather name="trash-2" size={18} color={theme.error} />
          <ThemedText style={{ color: theme.error, fontWeight: "500" }}>
            Clear Configuration
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.infoSection}>
        <Feather name="info" size={16} color={theme.textTertiary} />
        <ThemedText style={[styles.infoText, { color: theme.textTertiary }]}>
          API keys are stored securely on your device and never sent to our servers.
        </ThemedText>
      </View>
    </ScreenKeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: Spacing.sm,
  },
  description: {
    marginBottom: Spacing.xl,
  },
  form: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  fieldContainer: {},
  label: {
    fontWeight: "500",
    marginBottom: Spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  eyeButton: {
    padding: Spacing.md,
  },
  buttonContainer: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
    minHeight: 48,
  },
  saveButton: {},
  testButton: {},
  clearButton: {},
  infoSection: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
  },
});
