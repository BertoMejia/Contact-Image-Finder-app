import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import RecentsListScreen from "@/screens/RecentsListScreen";
import ContactDetailScreen from "@/screens/ContactDetailScreen";
import ImageSourceScreen from "@/screens/ImageSourceScreen";
import ImageCropScreen from "@/screens/ImageCropScreen";
import WebViewBrowserScreen from "@/screens/WebViewBrowserScreen";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";
import { ImageCandidate, ImageSource } from "@/types";

export type RecentsStackParamList = {
  RecentsList: undefined;
  ContactDetail: { contactId: string };
  ImageSource: { source: ImageSource; contactId: string };
  ImageCrop: { imageCandidate: ImageCandidate; contactId: string };
  WebViewBrowser: { url: string; title: string; contactId: string };
};

const Stack = createNativeStackNavigator<RecentsStackParamList>();

export default function RecentsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="RecentsList"
        component={RecentsListScreen}
        options={{
          headerTitle: "Recent Updates",
        }}
      />
      <Stack.Screen
        name="ContactDetail"
        component={ContactDetailScreen}
        options={{
          headerTitle: "Contact",
        }}
      />
      <Stack.Screen
        name="ImageSource"
        component={ImageSourceScreen}
        options={({ route }) => ({
          headerTitle: getSourceTitle(route.params.source),
        })}
      />
      <Stack.Screen
        name="ImageCrop"
        component={ImageCropScreen}
        options={{
          headerTitle: "Crop Photo",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="WebViewBrowser"
        component={WebViewBrowserScreen}
        options={({ route }) => ({
          headerTitle: route.params.title,
          ...getCommonScreenOptions({ theme, isDark, transparent: false }),
        })}
      />
    </Stack.Navigator>
  );
}

function getSourceTitle(source: ImageSource): string {
  switch (source) {
    case "facebook":
      return "Facebook";
    case "linkedin":
      return "LinkedIn";
    case "instagram":
      return "Instagram";
    case "whatsapp":
      return "WhatsApp";
    case "google":
      return "Google Images";
    case "web":
      return "Web Images";
    case "local":
      return "Photo Library";
    default:
      return "Select Image";
  }
}
