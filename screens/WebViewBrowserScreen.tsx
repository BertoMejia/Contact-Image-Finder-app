import React, { useState, useRef } from "react";
import { View, StyleSheet, Pressable, Alert, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useScreenInsets } from "@/hooks/useScreenInsets";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { ContactsStackParamList } from "@/navigation/ContactsStackNavigator";
import { ImageCandidate } from "@/types";
import { generateId } from "@/utils/url";

type Props = {
  navigation: NativeStackNavigationProp<ContactsStackParamList, "WebViewBrowser">;
  route: RouteProp<ContactsStackParamList, "WebViewBrowser">;
};

const INJECTED_JS = `
(function() {
  function findProfileImage() {
    // LinkedIn specific selectors
    const linkedInSelectors = [
      'img.pv-top-card-profile-picture__image',
      'img.presence-entity__image',
      'img.profile-photo-edit__preview',
      '.pv-top-card__photo img',
      'img[data-delayed-url]',
    ];
    
    for (const selector of linkedInSelectors) {
      const img = document.querySelector(selector);
      if (img && img.src && img.src.startsWith('http')) {
        return img.src;
      }
    }
    
    // Fallback: find largest image on page
    const images = Array.from(document.querySelectorAll('img'));
    let largest = null;
    let largestArea = 0;
    
    for (const img of images) {
      if (img.naturalWidth > 100 && img.naturalHeight > 100) {
        const area = img.naturalWidth * img.naturalHeight;
        if (area > largestArea && img.src.startsWith('http')) {
          largest = img;
          largestArea = area;
        }
      }
    }
    
    return largest ? largest.src : null;
  }
  
  window.extractProfileImage = function() {
    const imageUrl = findProfileImage();
    if (imageUrl) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'PROFILE_IMAGE_URL',
        url: imageUrl,
        pageUrl: window.location.href
      }));
    } else {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'NO_IMAGE_FOUND'
      }));
    }
  };
  
  true;
})();
`;

export default function WebViewBrowserScreen({ navigation, route }: Props) {
  const { url, title, contactId } = route.params;
  const { theme } = useTheme();
  const { paddingBottom } = useScreenInsets();
  const webViewRef = useRef<WebView>(null);
  const [currentUrl, setCurrentUrl] = useState(url);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === "PROFILE_IMAGE_URL" && data.url) {
        const imageCandidate: ImageCandidate = {
          id: generateId(),
          source: "linkedin",
          fullImageUrl: data.url,
          thumbnailUrl: data.url,
          originUrl: data.pageUrl || currentUrl,
          label: "LinkedIn profile photo",
        };

        navigation.navigate("ImageCrop", {
          imageCandidate,
          contactId,
        });
      } else if (data.type === "NO_IMAGE_FOUND") {
        Alert.alert(
          "No Image Found",
          "Could not find a profile image on this page. Try navigating to the profile page directly."
        );
      }
    } catch (error) {
      console.error("Failed to parse WebView message:", error);
    }
  };

  const handleExtractImage = () => {
    webViewRef.current?.injectJavaScript("window.extractProfileImage(); true;");
  };

  const handleBack = () => {
    if (canGoBack) {
      webViewRef.current?.goBack();
    }
  };

  const handleRefresh = () => {
    webViewRef.current?.reload();
  };

  if (Platform.OS === "web") {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.webFallback}>
          <Feather name="globe" size={64} color={theme.textTertiary} />
          <ThemedText type="h4" style={styles.webFallbackTitle}>
            WebView Not Available
          </ThemedText>
          <ThemedText style={[styles.webFallbackText, { color: theme.textSecondary }]}>
            In-app browser is not available on web. Please use the Expo Go app on your device.
          </ThemedText>
          <Pressable
            style={[styles.openButton, { backgroundColor: theme.link }]}
            onPress={() => {
              window.open(url, "_blank");
            }}
          >
            <ThemedText style={{ color: Colors.light.buttonText, fontWeight: "600" }}>
              Open in New Tab
            </ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={styles.webview}
        onNavigationStateChange={(navState) => {
          setCurrentUrl(navState.url);
          setCanGoBack(navState.canGoBack);
          setLoading(navState.loading);
        }}
        onMessage={handleMessage}
        injectedJavaScript={INJECTED_JS}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        sharedCookiesEnabled
      />

      <View
        style={[
          styles.toolbar,
          { backgroundColor: theme.backgroundDefault, paddingBottom: paddingBottom },
        ]}
      >
        <Pressable
          style={[styles.toolbarButton, !canGoBack && styles.toolbarButtonDisabled]}
          onPress={handleBack}
          disabled={!canGoBack}
        >
          <Feather
            name="chevron-left"
            size={24}
            color={canGoBack ? theme.text : theme.textTertiary}
          />
        </Pressable>

        <Pressable style={styles.toolbarButton} onPress={handleRefresh}>
          <Feather name="refresh-cw" size={20} color={theme.text} />
        </Pressable>

        <View style={styles.urlContainer}>
          <ThemedText style={[styles.urlText, { color: theme.textSecondary }]} numberOfLines={1}>
            {currentUrl}
          </ThemedText>
        </View>

        <Pressable
          style={[styles.extractButton, { backgroundColor: theme.link }, Shadows.fab]}
          onPress={handleExtractImage}
        >
          <Feather name="image" size={18} color={Colors.light.buttonText} />
          <ThemedText style={{ color: Colors.light.buttonText, fontWeight: "600", fontSize: 14 }}>
            Use Image
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(128,128,128,0.2)",
  },
  toolbarButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  toolbarButtonDisabled: {
    opacity: 0.5,
  },
  urlContainer: {
    flex: 1,
  },
  urlText: {
    fontSize: 12,
  },
  extractButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  webFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
  },
  webFallbackTitle: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  webFallbackText: {
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  openButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
});
