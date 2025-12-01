import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SettingsScreen from "@/screens/SettingsScreen";
import ApiKeyScreen from "@/screens/ApiKeyScreen";
import AboutScreen from "@/screens/AboutScreen";
import ExportScreen from "@/screens/ExportScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";

export type SettingsStackParamList = {
  Settings: undefined;
  ApiKey: { service: "instagram" | "google" | "whatsapp" };
  About: undefined;
  Export: undefined;
};

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export default function SettingsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerTitle: "Settings",
        }}
      />
      <Stack.Screen
        name="ApiKey"
        component={ApiKeyScreen}
        options={({ route }) => ({
          headerTitle: getApiKeyTitle(route.params.service),
        })}
      />
      <Stack.Screen
        name="About"
        component={AboutScreen}
        options={{
          headerTitle: "About",
        }}
      />
      <Stack.Screen
        name="Export"
        component={ExportScreen}
        options={{
          headerTitle: "Export Data",
        }}
      />
    </Stack.Navigator>
  );
}

function getApiKeyTitle(service: "instagram" | "google" | "whatsapp"): string {
  switch (service) {
    case "instagram":
      return "Instagram API";
    case "google":
      return "Google Images API";
    case "whatsapp":
      return "WhatsApp API";
    default:
      return "API Configuration";
  }
}
