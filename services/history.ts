import AsyncStorage from "@react-native-async-storage/async-storage";
import { ContactPhotoHistory, Contact } from "@/types";

const HISTORY_KEY_PREFIX = "contactpic_history_";
const HISTORY_INDEX_KEY = "contactpic_history_index";

export async function savePhotoToHistory(
  contactId: string,
  photoUri: string,
  source: string,
  base64?: string
): Promise<void> {
  try {
    const timestamp = Date.now();
    const historyItem: ContactPhotoHistory = {
      contactId,
      photoUri,
      timestamp,
      source: source as any,
      base64,
    };

    const key = `${HISTORY_KEY_PREFIX}${contactId}_${timestamp}`;
    await AsyncStorage.setItem(key, JSON.stringify(historyItem));

    const indexKey = `${HISTORY_INDEX_KEY}_${contactId}`;
    const indexStr = await AsyncStorage.getItem(indexKey);
    const index = indexStr ? JSON.parse(indexStr) : [];
    index.push(timestamp);
    await AsyncStorage.setItem(indexKey, JSON.stringify(index.slice(-50)));
  } catch (error) {
    console.error("Failed to save photo to history:", error);
    throw error;
  }
}

export async function getPhotoHistory(contactId: string): Promise<ContactPhotoHistory[]> {
  try {
    const indexKey = `${HISTORY_INDEX_KEY}_${contactId}`;
    const indexStr = await AsyncStorage.getItem(indexKey);
    if (!indexStr) return [];

    const timestamps: number[] = JSON.parse(indexStr);
    const history: ContactPhotoHistory[] = [];

    for (const timestamp of timestamps.sort((a, b) => b - a)) {
      const key = `${HISTORY_KEY_PREFIX}${contactId}_${timestamp}`;
      const itemStr = await AsyncStorage.getItem(key);
      if (itemStr) {
        history.push(JSON.parse(itemStr));
      }
    }

    return history;
  } catch (error) {
    console.error("Failed to get photo history:", error);
    return [];
  }
}

export async function deletePhotoFromHistory(contactId: string, timestamp: number): Promise<void> {
  try {
    const key = `${HISTORY_KEY_PREFIX}${contactId}_${timestamp}`;
    await AsyncStorage.removeItem(key);

    const indexKey = `${HISTORY_INDEX_KEY}_${contactId}`;
    const indexStr = await AsyncStorage.getItem(indexKey);
    if (indexStr) {
      const index: number[] = JSON.parse(indexStr);
      const updated = index.filter((t) => t !== timestamp);
      if (updated.length > 0) {
        await AsyncStorage.setItem(indexKey, JSON.stringify(updated));
      } else {
        await AsyncStorage.removeItem(indexKey);
      }
    }
  } catch (error) {
    console.error("Failed to delete photo from history:", error);
  }
}

export async function clearPhotoHistory(contactId: string): Promise<void> {
  try {
    const indexKey = `${HISTORY_INDEX_KEY}_${contactId}`;
    const indexStr = await AsyncStorage.getItem(indexKey);
    if (indexStr) {
      const timestamps: number[] = JSON.parse(indexStr);
      for (const timestamp of timestamps) {
        const key = `${HISTORY_KEY_PREFIX}${contactId}_${timestamp}`;
        await AsyncStorage.removeItem(key);
      }
      await AsyncStorage.removeItem(indexKey);
    }
  } catch (error) {
    console.error("Failed to clear photo history:", error);
  }
}
