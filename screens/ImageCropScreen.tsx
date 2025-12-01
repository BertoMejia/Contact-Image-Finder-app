import React, { useState, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  Dimensions,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImageManipulator from "expo-image-manipulator";
import * as Haptics from "expo-haptics";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { ContactsStackParamList } from "@/navigation/ContactsStackNavigator";
import { useAppContext } from "@/state/AppContext";
import { setContactPhoto, updateContactNotes, getContactById } from "@/services/contacts";

type Props = {
  navigation: NativeStackNavigationProp<ContactsStackParamList, "ImageCrop">;
  route: RouteProp<ContactsStackParamList, "ImageCrop">;
};

const SCREEN_WIDTH = Dimensions.get("window").width;
const CROP_SIZE = SCREEN_WIDTH - Spacing.xl * 2;

export default function ImageCropScreen({ navigation, route }: Props) {
  const { imageCandidate, contactId } = route.params;
  const { theme } = useTheme();
  const { addRecentUpdate, refreshContacts } = useAppContext();
  const [saving, setSaving] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const imageUri = imageCandidate.localUri || imageCandidate.fullImageUrl || imageCandidate.thumbnailUrl;

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, []);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(Math.max(savedScale.value * event.scale, 0.5), 4);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleReset = () => {
    scale.value = withSpring(1);
    savedScale.value = 1;
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleSave = async () => {
    if (!imageUri) return;

    setSaving(true);

    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { resize: { width: 500, height: 500 } },
        ],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG }
      );

      if (Platform.OS === "web") {
        Alert.alert(
          "Not Available",
          "Saving contact photos is not available on web. Please use the Expo Go app on your device."
        );
        setSaving(false);
        return;
      }

      await setContactPhoto(contactId, manipResult.uri);

      if (imageCandidate.originUrl) {
        await updateContactNotes(contactId, `Photo source: ${imageCandidate.originUrl}`);
      }

      const contact = await getContactById(contactId);
      if (contact) {
        await addRecentUpdate({
          contactId: contact.id,
          contactName: contact.displayName,
          photoUri: manipResult.uri,
          timestamp: Date.now(),
          source: imageCandidate.source,
        });
      }

      triggerHaptic();
      refreshContacts();

      Alert.alert("Success", "Contact photo updated successfully!", [
        {
          text: "OK",
          onPress: () => {
            navigation.popToTop();
          },
        },
      ]);
    } catch (error) {
      console.error("Failed to save photo:", error);
      Alert.alert("Error", "Failed to save contact photo. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={handleCancel} style={styles.headerButton}>
          <ThemedText style={[styles.headerButtonText, { color: theme.link }]}>
            Cancel
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={handleSave}
          style={[styles.headerButton, styles.saveButton, { backgroundColor: theme.link }]}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color={Colors.light.buttonText} />
          ) : (
            <ThemedText style={[styles.headerButtonText, { color: Colors.light.buttonText }]}>
              Use Photo
            </ThemedText>
          )}
        </Pressable>
      </View>

      <View style={styles.cropArea}>
        <GestureDetector gesture={composed}>
          <View style={styles.gestureContainer}>
            <Animated.View style={[styles.imageContainer, animatedImageStyle]}>
              <Image
                source={{ uri: imageUri }}
                style={styles.image}
                contentFit="contain"
                onLoad={() => setImageLoaded(true)}
              />
            </Animated.View>
          </View>
        </GestureDetector>

        <View style={styles.cropOverlay} pointerEvents="none">
          <View style={[styles.cropFrame, { borderColor: Colors.light.buttonText }]}>
            <View style={[styles.cropCorner, styles.topLeft]} />
            <View style={[styles.cropCorner, styles.topRight]} />
            <View style={[styles.cropCorner, styles.bottomLeft]} />
            <View style={[styles.cropCorner, styles.bottomRight]} />
          </View>
        </View>
      </View>

      <View style={[styles.toolbar, Shadows.fab]}>
        <Pressable
          style={[styles.toolButton, { backgroundColor: theme.backgroundSecondary }]}
          onPress={handleReset}
        >
          <Feather name="refresh-cw" size={20} color={theme.text} />
          <ThemedText style={styles.toolButtonText}>Reset</ThemedText>
        </Pressable>
      </View>

      {!imageLoaded && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={theme.link} />
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    minWidth: 80,
    alignItems: "center",
  },
  saveButton: {
    minWidth: 100,
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  cropArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  gestureContainer: {
    width: CROP_SIZE,
    height: CROP_SIZE,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  imageContainer: {
    width: CROP_SIZE,
    height: CROP_SIZE,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  cropOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  cropFrame: {
    width: CROP_SIZE,
    height: CROP_SIZE,
    borderWidth: 2,
    borderRadius: CROP_SIZE / 2,
    position: "relative",
  },
  cropCorner: {
    position: "absolute",
    width: 20,
    height: 20,
    borderColor: Colors.light.buttonText,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: CROP_SIZE / 2,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: CROP_SIZE / 2,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: CROP_SIZE / 2,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: CROP_SIZE / 2,
  },
  toolbar: {
    position: "absolute",
    bottom: Spacing.xl * 3,
    alignSelf: "center",
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
  },
  toolButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    gap: Spacing.xs,
  },
  toolButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
});
