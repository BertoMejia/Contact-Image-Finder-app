import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import ContactsListScreen from "@/screens/ContactsListScreen";
import ContactDetailScreen from "@/screens/ContactDetailScreen";
import ImageSourceScreen from "@/screens/ImageSourceScreen";
import ImageCropScreen from "@/screens/ImageCropScreen";
import WebViewBrowserScreen from "@/screens/WebViewBrowserScreen";
import PhotoHistoryScreen from "@/screens/PhotoHistoryScreen";
import BatchProcessingScreen from "@/screens/BatchProcessingScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useTheme } from "@/hooks/useTheme";
import { getCommonScreenOptions } from "@/navigation/screenOptions";
import { Contact, ImageCandidate, ImageSource } from "@/types";

export type ContactsStackParamList = {
  ContactsList: undefined;
  ContactDetail: { contactId: string };
  ImageSource: { source: ImageSource; contactId: string };
  ImageCrop: { imageCandidate: ImageCandidate; contactId: string };
  WebViewBrowser: { url: string; title: string; contactId: string };
  PhotoHistory: { contactId: string; contactName: string };
  BatchProcessing: { selectedContacts: string[]; photoUri: string; photoSource: ImageSource };
};

const Stack = createNativeStackNavigator<ContactsStackParamList>();

export default function ContactsStackNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        ...getCommonScreenOptions({ theme, isDark }),
      }}
    >
      <Stack.Screen
        name="ContactsList"
        component={ContactsListScreen}
        options={{
          headerTitle: () => <HeaderTitle title="ContactPic" />,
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
      <Stack.Screen
        name="PhotoHistory"
        component={PhotoHistoryScreen}
        options={{
          headerTitle: "Photo History",
        }}
      />
      <Stack.Screen
        name="BatchProcessing"
        component={BatchProcessingScreen}
        options={{
          headerTitle: "Batch Update",
        }}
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
