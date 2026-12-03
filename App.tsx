import React from "react";
import { Platform, StyleSheet } from "react-native";
import {
  createNavigationContainerRef,
  NavigationContainer,
} from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppProvider } from "@/state/AppContext";

const navigationRef = createNavigationContainerRef<any>();
let pendingContactId: string | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function openContactFromNotification(contactId: string) {
  if (!navigationRef.isReady()) {
    pendingContactId = contactId;
    return;
  }

  navigationRef.navigate("ContactsTab", {
    screen: "ContactDetail",
    params: { contactId },
  });
}

export default function App() {
  React.useEffect(() => {
    if (Platform.OS === "web") return;
    const handledResponseIds = new Set<string>();

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse,
    ) => {
      const responseId = response.notification.request.identifier;
      if (handledResponseIds.has(responseId)) return;
      handledResponseIds.add(responseId);

      const contactId = response.notification.request.content.data?.contactId;
      if (typeof contactId === "string") {
        openContactFromNotification(contactId);
        void Notifications.clearLastNotificationResponseAsync().catch(
          (error) => {
            console.error(
              "Failed to clear the last notification response:",
              error,
            );
          },
        );
      }
    };

    const subscription = Notifications.addNotificationResponseReceivedListener(
      handleNotificationResponse,
    );

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) handleNotificationResponse(response);
      })
      .catch((error) => {
        console.error("Failed to read the last notification response:", error);
      });

    return () => subscription.remove();
  }, []);

  const handleNavigationReady = () => {
    if (pendingContactId) {
      const contactId = pendingContactId;
      pendingContactId = null;
      openContactFromNotification(contactId);
    }
  };

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.root}>
          <KeyboardProvider>
            <AppProvider>
              <NavigationContainer
                ref={navigationRef}
                onReady={handleNavigationReady}
              >
                <MainTabNavigator />
              </NavigationContainer>
            </AppProvider>
            <StatusBar style="auto" />
          </KeyboardProvider>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
